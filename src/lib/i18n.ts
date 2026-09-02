/**
 * Minimal label layer. English is the primary UI language; every label carries a
 * Thai counterpart so the interface can be switched without touching components.
 */
export type Locale = "en" | "th";

export const DEFAULT_LOCALE: Locale = "en";

type Label = { en: string; th: string };

export const labels = {
  app: { en: "HAT Asset Lifecycle Hub", th: "ศูนย์จัดการวงจรทรัพย์สิน HAT" },
  dashboard: { en: "Dashboard", th: "แดชบอร์ด" },
  assets: { en: "Asset Register", th: "ทะเบียนทรัพย์สิน" },
  employees: { en: "Employees", th: "พนักงาน" },
  handover: { en: "Handover", th: "ส่งมอบอุปกรณ์" },
  return: { en: "Return", th: "รับคืนอุปกรณ์" },
  hrWorkflow: { en: "HR Workflow", th: "กระบวนการ HR" },
  repairs: { en: "Repairs", th: "งานซ่อม" },
  imports: { en: "TOPdesk Import", th: "นำเข้าข้อมูล TOPdesk" },
  reports: { en: "Reports", th: "รายงาน" },
  assetKits: { en: "Asset Kits", th: "ชุดอุปกรณ์มาตรฐาน" },
  myAssets: { en: "My Assets", th: "อุปกรณ์ของฉัน" },
  totalAssets: { en: "Total Assets", th: "ทรัพย์สินทั้งหมด" },
  assignedAssets: { en: "Assigned Assets", th: "จ่ายออกแล้ว" },
  availableStock: { en: "Available Stock", th: "คงเหลือในคลัง" },
  underRepair: { en: "Under Repair", th: "อยู่ระหว่างซ่อม" },
  missingLost: { en: "Missing / Lost", th: "สูญหาย" },
  nearWarranty: { en: "Near Warranty Expiry", th: "ใกล้หมดประกัน" },
  offboardingPending: { en: "Offboarding Pending Return", th: "รอคืนของจากการลาออก" },
  notMapped: { en: "Not mapped", th: "ยังไม่จับคู่" },
} satisfies Record<string, Label>;

export type LabelKey = keyof typeof labels;

export function t(key: LabelKey, locale: Locale = DEFAULT_LOCALE): string {
  return labels[key][locale];
}
