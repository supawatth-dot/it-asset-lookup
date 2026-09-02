import { TARGET_FIELDS, type ColumnMapping, type TargetFieldKey } from "./fields";

export type IssueLevel = "error" | "warning";

export type RowIssue = {
  level: IssueLevel;
  code: string;
  message: string;
  field?: TargetFieldKey;
};

export type StagedValues = Partial<Record<TargetFieldKey, string | number | Date | null>>;

export type StagedRow = {
  rowNumber: number;
  raw: Record<string, string>;
  values: StagedValues;
  issues: RowIssue[];
  /** Decided after the row is checked against the existing register. */
  action: "create" | "update" | "reject";
};

export type ValidationSummary = {
  totalRows: number;
  createCount: number;
  updateCount: number;
  rejectCount: number;
  warningCount: number;
  unmappedRequiredFields: TargetFieldKey[];
};

const MONTHS: Record<string, number> = {
  jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5,
  jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11,
};

/** Excel stores dates as days since 1899-12-30. */
function fromExcelSerial(serial: number): Date | null {
  if (!Number.isFinite(serial) || serial <= 0 || serial > 60_000) return null;
  return new Date(Math.round((serial - 25_569) * 86_400_000));
}

export function parseDateValue(raw: string): { value: Date | null; error?: string } {
  const input = raw.trim();
  if (!input) return { value: null };

  if (/^\d{4}-\d{2}-\d{2}/.test(input)) {
    const date = new Date(`${input.slice(0, 10)}T00:00:00.000Z`);
    return Number.isNaN(date.getTime()) ? { value: null, error: `"${raw}" is not a valid date` } : { value: date };
  }

  if (/^\d+(\.\d+)?$/.test(input)) {
    const date = fromExcelSerial(Number(input));
    return date ? { value: date } : { value: null, error: `"${raw}" is not a valid date` };
  }

  // Day-first formats: 31/12/2025, 31-12-2025, 31.12.2025
  const dayFirst = input.match(/^(\d{1,2})[/.\-](\d{1,2})[/.\-](\d{2,4})$/);
  if (dayFirst) {
    const day = Number(dayFirst[1]);
    const month = Number(dayFirst[2]);
    let year = Number(dayFirst[3]);
    if (year < 100) year += year < 70 ? 2000 : 1900;
    if (year > 2400) year -= 543; // Buddhist Era year present in some Thai exports
    if (day >= 1 && day <= 31 && month >= 1 && month <= 12) {
      return { value: new Date(Date.UTC(year, month - 1, day)) };
    }
    return { value: null, error: `"${raw}" is not a valid date` };
  }

  // 31 Dec 2025 / Dec 31 2025
  const named = input.match(/^(\d{1,2})[\s-]+([A-Za-z]{3,})[\s-]+(\d{4})$/) ?? input.match(/^([A-Za-z]{3,})[\s-]+(\d{1,2})[,\s-]+(\d{4})$/);
  if (named) {
    const isDayFirst = /^\d/.test(named[1]);
    const day = Number(isDayFirst ? named[1] : named[2]);
    const month = MONTHS[(isDayFirst ? named[2] : named[1]).slice(0, 3).toLowerCase()];
    const year = Number(named[3]);
    if (month !== undefined && day >= 1 && day <= 31) {
      return { value: new Date(Date.UTC(year, month, day)) };
    }
  }

  return { value: null, error: `"${raw}" is not a recognised date format` };
}

export function parseMoneyValue(raw: string): { value: number | null; error?: string } {
  const input = raw.trim();
  if (!input) return { value: null };
  const cleaned = input.replace(/[^\d.\-]/g, "");
  if (!cleaned || cleaned === "-" || cleaned === ".") return { value: null, error: `"${raw}" is not a number` };
  const value = Number(cleaned);
  if (!Number.isFinite(value)) return { value: null, error: `"${raw}" is not a number` };
  if (value < 0) return { value: null, error: `"${raw}" is negative` };
  return { value };
}

export function normalizeEnum(raw: string, allowed: readonly string[]): string | null {
  const key = raw.trim().toLowerCase().replace(/[\s-]+/g, "_");
  return allowed.includes(key) ? key : null;
}

function requiredFieldKeys(): TargetFieldKey[] {
  return TARGET_FIELDS.filter((field) => field.required).map((field) => field.key);
}

export function unmappedRequiredFields(mapping: ColumnMapping): TargetFieldKey[] {
  return requiredFieldKeys().filter((key) => !mapping[key]);
}

/**
 * Applies the user's column mapping to raw rows and reports every problem found
 * before anything is written. No column is read unless it was mapped.
 */
export function stageRows(rows: Record<string, string>[], mapping: ColumnMapping): StagedRow[] {
  const staged: StagedRow[] = [];

  const seenTags = new Map<string, number>();
  const seenSerials = new Map<string, number>();

  rows.forEach((raw, index) => {
    const rowNumber = index + 1;
    const issues: RowIssue[] = [];
    const values: StagedValues = {};

    for (const field of TARGET_FIELDS) {
      const sourceColumn = mapping[field.key];
      if (!sourceColumn) continue;
      const cell = (raw[sourceColumn] ?? "").trim();
      if (!cell) continue;

      switch (field.type) {
        case "date": {
          const { value, error } = parseDateValue(cell);
          if (error) issues.push({ level: "error", code: "invalid_date", field: field.key, message: `${field.label}: ${error}` });
          else values[field.key] = value;
          break;
        }
        case "money": {
          const { value, error } = parseMoneyValue(cell);
          if (error) issues.push({ level: "error", code: "invalid_number", field: field.key, message: `${field.label}: ${error}` });
          else values[field.key] = value;
          break;
        }
        case "enum": {
          const normalized = normalizeEnum(cell, field.enumValues ?? []);
          if (!normalized) {
            issues.push({
              level: "warning",
              code: "unknown_enum",
              field: field.key,
              message: `${field.label}: "${cell}" is not one of ${(field.enumValues ?? []).join(", ")} — the default will be used`,
            });
          } else {
            values[field.key] = normalized;
          }
          break;
        }
        default:
          values[field.key] = cell;
      }
    }

    const assetTag = typeof values.assetTag === "string" ? values.assetTag : "";
    if (!assetTag) {
      issues.push({ level: "error", code: "missing_asset_tag", field: "assetTag", message: "Asset Tag is empty" });
    } else {
      const previous = seenTags.get(assetTag.toLowerCase());
      if (previous) {
        issues.push({ level: "error", code: "duplicate_asset_tag_in_file", field: "assetTag", message: `Asset Tag "${assetTag}" already appears on row ${previous} of this file` });
      } else {
        seenTags.set(assetTag.toLowerCase(), rowNumber);
      }
    }

    if (!values.category) {
      issues.push({ level: "error", code: "missing_category", field: "category", message: "Category is empty" });
    }

    const serial = typeof values.serialNumber === "string" ? values.serialNumber : "";
    if (serial) {
      const previous = seenSerials.get(serial.toLowerCase());
      if (previous) {
        issues.push({ level: "error", code: "duplicate_serial_in_file", field: "serialNumber", message: `Serial Number "${serial}" already appears on row ${previous} of this file` });
      } else {
        seenSerials.set(serial.toLowerCase(), rowNumber);
      }
    }

    if (values.currentEmployeeCode || values.currentEmployeeName || values.currentEmployeeEmail) {
      if (!values.currentEmployeeCode && !values.currentEmployeeEmail) {
        issues.push({
          level: "warning",
          code: "holder_without_key",
          message: "A holder name was given without an employee code or email — the holder cannot be linked reliably and will be skipped",
        });
      }
    }

    staged.push({
      rowNumber,
      raw,
      values,
      issues,
      action: issues.some((issue) => issue.level === "error") ? "reject" : "create",
    });
  });

  return staged;
}

export function summarize(staged: StagedRow[], mapping: ColumnMapping): ValidationSummary {
  return {
    totalRows: staged.length,
    createCount: staged.filter((row) => row.action === "create").length,
    updateCount: staged.filter((row) => row.action === "update").length,
    rejectCount: staged.filter((row) => row.action === "reject").length,
    warningCount: staged.reduce((sum, row) => sum + row.issues.filter((i) => i.level === "warning").length, 0),
    unmappedRequiredFields: unmappedRequiredFields(mapping),
  };
}
