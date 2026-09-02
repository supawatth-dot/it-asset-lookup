import "server-only";
import { Prisma, type AssetStatus, type ConditionGrade } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import type { ColumnMapping } from "@/lib/import/fields";
import { stageRows, type RowIssue, type StagedRow } from "@/lib/import/validate";

type Actor = { id: string; fullName: string; email: string };

export type PreflightRow = StagedRow & { existingAssetId?: string };

export type PreflightResult = {
  rows: PreflightRow[];
  summary: {
    totalRows: number;
    createCount: number;
    updateCount: number;
    rejectCount: number;
    warningCount: number;
  };
};

/**
 * Applies the mapping, then checks each row against the existing register.
 * Rows already present by asset tag become updates, which is what makes a
 * repeated import of the same file a no-op rather than a duplicate.
 */
export async function preflightImport(rows: Record<string, string>[], mapping: ColumnMapping): Promise<PreflightResult> {
  const staged = stageRows(rows, mapping) as PreflightRow[];

  const tags = staged.map((row) => String(row.values.assetTag ?? "")).filter(Boolean);
  const serials = staged.map((row) => String(row.values.serialNumber ?? "")).filter(Boolean);

  const [existingByTag, existingBySerial] = await Promise.all([
    tags.length
      ? prisma.asset.findMany({ where: { assetTag: { in: tags } }, select: { id: true, assetTag: true, serialNumber: true } })
      : Promise.resolve([]),
    serials.length
      ? prisma.asset.findMany({ where: { serialNumber: { in: serials } }, select: { id: true, assetTag: true, serialNumber: true } })
      : Promise.resolve([]),
  ]);

  const tagIndex = new Map(existingByTag.map((asset) => [asset.assetTag, asset]));
  const serialIndex = new Map(existingBySerial.filter((a) => a.serialNumber).map((asset) => [asset.serialNumber!, asset]));

  for (const row of staged) {
    if (row.action === "reject") continue;

    const assetTag = String(row.values.assetTag ?? "");
    const serial = row.values.serialNumber ? String(row.values.serialNumber) : "";
    const existing = tagIndex.get(assetTag);

    if (serial) {
      const serialOwner = serialIndex.get(serial);
      if (serialOwner && serialOwner.assetTag !== assetTag) {
        row.issues.push({
          level: "error",
          code: "serial_belongs_to_other_asset",
          field: "serialNumber",
          message: `Serial "${serial}" is already registered to asset tag ${serialOwner.assetTag}`,
        } satisfies RowIssue);
        row.action = "reject";
        continue;
      }
    }

    if (existing) {
      row.existingAssetId = existing.id;
      row.action = "update";
      if (serial && existing.serialNumber && existing.serialNumber !== serial) {
        row.issues.push({
          level: "warning",
          code: "serial_changed",
          field: "serialNumber",
          message: `Serial will change from "${existing.serialNumber}" to "${serial}"`,
        });
      }
    }
  }

  return {
    rows: staged,
    summary: {
      totalRows: staged.length,
      createCount: staged.filter((r) => r.action === "create").length,
      updateCount: staged.filter((r) => r.action === "update").length,
      rejectCount: staged.filter((r) => r.action === "reject").length,
      warningCount: staged.reduce((sum, r) => sum + r.issues.filter((i) => i.level === "warning").length, 0),
    },
  };
}

function asString(value: unknown): string | undefined {
  if (value === null || value === undefined) return undefined;
  const text = String(value).trim();
  return text || undefined;
}

function asDate(value: unknown): Date | undefined {
  return value instanceof Date ? value : undefined;
}

export type CommitResult = {
  batchId: string;
  created: number;
  updated: number;
  rejected: number;
  unchanged: number;
};

/** Writes the accepted rows. Rejected rows are stored on the batch, never applied. */
export async function commitImport(
  params: {
    fileName: string;
    sheetName: string;
    mapping: ColumnMapping;
    rows: Record<string, string>[];
  },
  actor: Actor,
): Promise<CommitResult> {
  const preflight = await preflightImport(params.rows, params.mapping);
  const accepted = preflight.rows.filter((row) => row.action !== "reject");

  const employeeCodes = accepted.map((r) => asString(r.values.currentEmployeeCode)).filter(Boolean) as string[];
  const employeeEmails = accepted.map((r) => asString(r.values.currentEmployeeEmail)).filter(Boolean) as string[];

  const employees = await prisma.employee.findMany({
    where: { OR: [{ employeeCode: { in: employeeCodes } }, { email: { in: employeeEmails } }] },
  });
  const byCode = new Map(employees.map((e) => [e.employeeCode, e]));
  const byEmail = new Map(employees.filter((e) => e.email).map((e) => [e.email!, e]));

  const batch = await prisma.importBatch.create({
    data: {
      sourceFileName: params.fileName,
      sourceSheet: params.sheetName,
      importedBy: `${actor.fullName} <${actor.email}>`,
      totalRows: preflight.rows.length,
      failedRows: preflight.summary.rejectCount,
      mappingConfig: params.mapping as Prisma.InputJsonValue,
      errorReport: preflight.rows
        .filter((row) => row.action === "reject")
        .map((row) => ({ row: row.rowNumber, issues: row.issues })) as Prisma.InputJsonValue,
    },
  });

  let created = 0;
  let updated = 0;
  let unchanged = 0;

  for (const row of accepted) {
    const assetTag = String(row.values.assetTag);
    const holder =
      (asString(row.values.currentEmployeeCode) ? byCode.get(asString(row.values.currentEmployeeCode)!) : undefined) ??
      (asString(row.values.currentEmployeeEmail) ? byEmail.get(asString(row.values.currentEmployeeEmail)!) : undefined);

    const status = (asString(row.values.currentStatus) as AssetStatus | undefined) ?? (holder ? "assigned" : "available");
    const condition = (asString(row.values.conditionGrade) as ConditionGrade | undefined) ?? "good";

    const data = {
      serialNumber: asString(row.values.serialNumber) ?? null,
      category: String(row.values.category),
      subcategory: asString(row.values.subcategory) ?? null,
      brand: asString(row.values.brand) ?? null,
      model: asString(row.values.model) ?? null,
      specification: asString(row.values.specification) ?? null,
      purchaseDate: asDate(row.values.purchaseDate) ?? null,
      purchasePrice: typeof row.values.purchasePrice === "number" ? new Prisma.Decimal(row.values.purchasePrice) : null,
      currency: asString(row.values.currency) ?? process.env.DEFAULT_CURRENCY ?? "THB",
      warrantyExpiryDate: asDate(row.values.warrantyExpiryDate) ?? null,
      supplier: asString(row.values.supplier) ?? null,
      financeAssetNumber: asString(row.values.financeAssetNumber) ?? null,
      currentStatus: status,
      conditionGrade: condition,
      currentEmployeeId: holder?.id ?? null,
      currentDepartment: asString(row.values.currentDepartment) ?? holder?.department ?? null,
      currentCostCenter: asString(row.values.currentCostCenter) ?? holder?.costCenter ?? null,
      topdeskId: asString(row.values.topdeskId) ?? null,
      notes: asString(row.values.notes) ?? null,
      importedAt: new Date(),
      importBatchId: batch.id,
    };

    await prisma.$transaction(async (tx) => {
      const existing = row.existingAssetId ? await tx.asset.findUnique({ where: { id: row.existingAssetId } }) : null;

      if (!existing) {
        const asset = await tx.asset.create({ data: { assetTag, ...data } });
        await tx.assetEvent.create({
          data: {
            assetId: asset.id,
            eventType: "imported",
            newValue: { assetTag, ...serializable(data) },
            performedBy: `${actor.fullName} <${actor.email}>`,
            remarks: `Imported from ${params.fileName} — sheet "${params.sheetName}"`,
          },
        });
        created += 1;
        return;
      }

      const changes = diff(existing, data);
      if (Object.keys(changes).length === 0) {
        // Re-importing the same file leaves the register — and the audit log — untouched.
        await tx.asset.update({ where: { id: existing.id }, data: { importedAt: data.importedAt, importBatchId: batch.id } });
        unchanged += 1;
        return;
      }

      // An asset that IT has already handed out keeps its live assignment state;
      // the import only refreshes catalogue and finance attributes.
      const isAssigned = existing.currentStatus === "assigned";
      const safeData = isAssigned
        ? { ...data, currentStatus: existing.currentStatus, currentEmployeeId: existing.currentEmployeeId }
        : data;

      await tx.asset.update({ where: { id: existing.id }, data: safeData });
      await tx.assetEvent.create({
        data: {
          assetId: existing.id,
          eventType: "imported",
          previousValue: serializable(pick(existing, Object.keys(changes))) as Prisma.InputJsonValue,
          newValue: serializable(changes) as Prisma.InputJsonValue,
          performedBy: `${actor.fullName} <${actor.email}>`,
          remarks: `Updated by import from ${params.fileName}`,
        },
      });
      updated += 1;
    });
  }

  await prisma.importBatch.update({
    where: { id: batch.id },
    data: { successfulRows: created + updated + unchanged, createdRows: created, updatedRows: updated },
  });

  return { batchId: batch.id, created, updated, rejected: preflight.summary.rejectCount, unchanged };
}

const COMPARED_FIELDS = [
  "serialNumber", "category", "subcategory", "brand", "model", "specification",
  "purchaseDate", "purchasePrice", "currency", "warrantyExpiryDate", "supplier",
  "financeAssetNumber", "currentStatus", "conditionGrade", "currentEmployeeId",
  "currentDepartment", "currentCostCenter", "topdeskId", "notes",
] as const;

function normalizeForCompare(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  if (typeof value === "object" && value !== null && "toFixed" in (value as object)) return String(value);
  return String(value);
}

function diff(existing: Record<string, unknown>, incoming: Record<string, unknown>): Record<string, unknown> {
  const changes: Record<string, unknown> = {};
  for (const field of COMPARED_FIELDS) {
    if (normalizeForCompare(existing[field]) !== normalizeForCompare(incoming[field])) {
      changes[field] = incoming[field];
    }
  }
  return changes;
}

function pick(source: Record<string, unknown>, keys: string[]): Record<string, unknown> {
  return Object.fromEntries(keys.map((key) => [key, source[key]]));
}

function serializable(value: Record<string, unknown>): Prisma.InputJsonObject {
  return JSON.parse(
    JSON.stringify(value, (_key, val) => (val instanceof Date ? val.toISOString() : typeof val === "object" && val !== null && "toFixed" in val ? String(val) : val)),
  );
}
