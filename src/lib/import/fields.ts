/**
 * Target fields an imported column can be mapped onto.
 *
 * Nothing here is inferred from a source file: until a user maps a column
 * explicitly, every target field stays "Not mapped".
 */
export type FieldType = "string" | "date" | "money" | "enum";

export type TargetField = {
  key: TargetFieldKey;
  label: string;
  labelTh: string;
  type: FieldType;
  required?: boolean;
  group: "identity" | "specification" | "finance" | "status" | "holder";
  hint?: string;
  enumValues?: readonly string[];
};

export const TARGET_FIELD_KEYS = [
  "assetTag",
  "serialNumber",
  "topdeskId",
  "category",
  "subcategory",
  "brand",
  "model",
  "specification",
  "purchaseDate",
  "purchasePrice",
  "currency",
  "warrantyExpiryDate",
  "supplier",
  "financeAssetNumber",
  "currentStatus",
  "conditionGrade",
  "currentEmployeeCode",
  "currentEmployeeName",
  "currentEmployeeEmail",
  "currentDepartment",
  "currentCostCenter",
  "notes",
] as const;

export type TargetFieldKey = (typeof TARGET_FIELD_KEYS)[number];

export const ASSET_STATUS_VALUES = ["available", "assigned", "repair", "lost", "disposed", "reserved"] as const;
export const CONDITION_VALUES = ["new", "good", "fair", "damaged"] as const;

export const TARGET_FIELDS: TargetField[] = [
  { key: "assetTag", label: "Asset Tag", labelTh: "รหัสทรัพย์สิน", type: "string", required: true, group: "identity", hint: "Primary key for idempotent import" },
  { key: "serialNumber", label: "Serial Number", labelTh: "หมายเลขซีเรียล", type: "string", group: "identity", hint: "Used as a cross-check against the asset tag" },
  { key: "topdeskId", label: "TOPdesk ID", labelTh: "รหัสใน TOPdesk", type: "string", group: "identity" },
  { key: "category", label: "Category", labelTh: "ประเภทอุปกรณ์", type: "string", required: true, group: "identity" },
  { key: "subcategory", label: "Subcategory", labelTh: "ประเภทย่อย", type: "string", group: "identity" },
  { key: "brand", label: "Brand", labelTh: "ยี่ห้อ", type: "string", group: "specification" },
  { key: "model", label: "Model", labelTh: "รุ่น", type: "string", group: "specification" },
  { key: "specification", label: "Specification", labelTh: "สเปก", type: "string", group: "specification" },
  { key: "purchaseDate", label: "Purchase Date", labelTh: "วันที่ซื้อ", type: "date", group: "finance" },
  { key: "purchasePrice", label: "Purchase Price", labelTh: "ราคาซื้อ", type: "money", group: "finance" },
  { key: "currency", label: "Currency", labelTh: "สกุลเงิน", type: "string", group: "finance" },
  { key: "warrantyExpiryDate", label: "Warranty Expiry Date", labelTh: "วันหมดประกัน", type: "date", group: "finance" },
  { key: "supplier", label: "Supplier", labelTh: "ผู้ขาย", type: "string", group: "finance" },
  { key: "financeAssetNumber", label: "Finance Asset Number", labelTh: "เลขทรัพย์สินฝ่ายบัญชี", type: "string", group: "finance" },
  { key: "currentStatus", label: "Current Status", labelTh: "สถานะปัจจุบัน", type: "enum", group: "status", enumValues: ASSET_STATUS_VALUES, hint: "available / assigned / repair / lost / disposed / reserved" },
  { key: "conditionGrade", label: "Condition Grade", labelTh: "สภาพอุปกรณ์", type: "enum", group: "status", enumValues: CONDITION_VALUES, hint: "new / good / fair / damaged" },
  { key: "currentEmployeeCode", label: "Holder — Employee Code", labelTh: "รหัสพนักงานผู้ถือครอง", type: "string", group: "holder" },
  { key: "currentEmployeeName", label: "Holder — Full Name", labelTh: "ชื่อผู้ถือครอง", type: "string", group: "holder" },
  { key: "currentEmployeeEmail", label: "Holder — Email", labelTh: "อีเมลผู้ถือครอง", type: "string", group: "holder" },
  { key: "currentDepartment", label: "Department", labelTh: "แผนก", type: "string", group: "holder" },
  { key: "currentCostCenter", label: "Cost Center", labelTh: "ศูนย์ต้นทุน", type: "string", group: "holder" },
  { key: "notes", label: "Notes", labelTh: "หมายเหตุ", type: "string", group: "specification" },
];

export const FIELD_GROUP_LABELS: Record<TargetField["group"], string> = {
  identity: "Identity",
  specification: "Specification",
  finance: "Finance",
  status: "Status & condition",
  holder: "Current holder",
};

export type ColumnMapping = Partial<Record<TargetFieldKey, string>>;

/**
 * Exact, case-insensitive match between a source header and a target field's
 * key or English label. Deliberately not fuzzy: an unmatched field is reported
 * as "Not mapped" rather than guessed.
 */
export function exactAutoMatch(headers: string[]): ColumnMapping {
  const normalize = (value: string) => value.trim().toLowerCase().replace(/[\s_-]+/g, "");
  const byNormalized = new Map<string, string>();
  for (const header of headers) {
    const key = normalize(header);
    if (!byNormalized.has(key)) byNormalized.set(key, header);
  }

  const mapping: ColumnMapping = {};
  for (const field of TARGET_FIELDS) {
    const candidate = byNormalized.get(normalize(field.key)) ?? byNormalized.get(normalize(field.label));
    if (candidate) mapping[field.key] = candidate;
  }
  return mapping;
}
