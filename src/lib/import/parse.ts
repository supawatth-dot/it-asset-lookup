import "server-only";
import * as XLSX from "xlsx";

export type SheetPreview = {
  name: string;
  headers: string[];
  /** Row values keyed by header, built with a null-prototype object. */
  rows: Record<string, string>[];
  totalRows: number;
};

export type WorkbookPreview = {
  fileName: string;
  sheets: SheetPreview[];
};

export const SUPPORTED_EXTENSIONS = [".xlsx", ".xls", ".csv"] as const;

export function isSupportedFile(fileName: string): boolean {
  const lower = fileName.toLowerCase();
  return SUPPORTED_EXTENSIONS.some((ext) => lower.endsWith(ext));
}

function cellToString(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return "";
    // Keep the calendar date the spreadsheet showed, independent of timezone.
    return value.toISOString().slice(0, 10);
  }
  if (typeof value === "number") return String(value);
  if (typeof value === "boolean") return value ? "true" : "false";
  return String(value).trim();
}

/**
 * Reads a workbook into plain rows.
 *
 * SheetJS' keyed output mode is intentionally not used: headers come from an
 * uploaded file, and building objects from them is the vector behind the
 * library's prototype-pollution advisory. Rows are assembled here on
 * null-prototype objects instead.
 */
export function parseWorkbook(buffer: Buffer, fileName: string, maxPreviewRows = 20): WorkbookPreview {
  const workbook = XLSX.read(buffer, { type: "buffer", cellDates: true, raw: false });

  const sheets: SheetPreview[] = workbook.SheetNames.map((name) => {
    const sheet = workbook.Sheets[name];
    const matrix = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
      header: 1,
      blankrows: false,
      defval: null,
      raw: true,
    });

    const headerIndex = matrix.findIndex((row) => row.filter((cell) => cellToString(cell) !== "").length >= 2);
    if (headerIndex === -1) {
      return { name, headers: [], rows: [], totalRows: 0 };
    }

    const rawHeaders = matrix[headerIndex].map(cellToString);
    const headers = dedupeHeaders(rawHeaders);
    const dataRows = matrix.slice(headerIndex + 1).filter((row) => row.some((cell) => cellToString(cell) !== ""));

    const rows = dataRows.slice(0, maxPreviewRows).map((row) => buildRow(headers, row));

    return { name, headers, rows, totalRows: dataRows.length };
  });

  return { fileName, sheets };
}

/** Full row set for one sheet — used when the import is committed. */
export function readSheetRows(buffer: Buffer, sheetName: string): { headers: string[]; rows: Record<string, string>[] } {
  const workbook = XLSX.read(buffer, { type: "buffer", cellDates: true, raw: false });
  const sheet = workbook.Sheets[sheetName];
  if (!sheet) throw new Error(`Sheet "${sheetName}" was not found in the uploaded file.`);

  const matrix = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, blankrows: false, defval: null, raw: true });
  const headerIndex = matrix.findIndex((row) => row.filter((cell) => cellToString(cell) !== "").length >= 2);
  if (headerIndex === -1) return { headers: [], rows: [] };

  const headers = dedupeHeaders(matrix[headerIndex].map(cellToString));
  const rows = matrix
    .slice(headerIndex + 1)
    .filter((row) => row.some((cell) => cellToString(cell) !== ""))
    .map((row) => buildRow(headers, row));

  return { headers, rows };
}

function buildRow(headers: string[], row: unknown[]): Record<string, string> {
  const record = Object.create(null) as Record<string, string>;
  headers.forEach((header, index) => {
    if (!header) return;
    record[header] = cellToString(row[index]);
  });
  return record;
}

/** Blank or repeated headers are given stable, visible names. */
function dedupeHeaders(headers: string[]): string[] {
  const seen = new Map<string, number>();
  return headers.map((header, index) => {
    const base = header || `Column ${index + 1}`;
    const count = seen.get(base) ?? 0;
    seen.set(base, count + 1);
    return count === 0 ? base : `${base} (${count + 1})`;
  });
}
