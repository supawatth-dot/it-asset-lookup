import type {
  AssetStatus,
  AssignmentReason,
  ChecklistItemStatus,
  ConditionGrade,
  EmploymentStatus,
  AssetEventType,
  HrRequestStatus,
  HrRequestType,
  RepairStatus,
  ReturnProgress,
  UserRole,
} from "@prisma/client";

type Display = { label: string; labelTh: string; tone: StatusTone };

export type StatusTone = "available" | "assigned" | "repair" | "lost" | "disposed" | "reserved" | "neutral";

export const ASSET_STATUS: Record<AssetStatus, Display> = {
  available: { label: "Available", labelTh: "พร้อมใช้งาน", tone: "available" },
  assigned: { label: "Assigned", labelTh: "จ่ายออกแล้ว", tone: "assigned" },
  repair: { label: "Under Repair", labelTh: "ซ่อม", tone: "repair" },
  lost: { label: "Lost", labelTh: "สูญหาย", tone: "lost" },
  disposed: { label: "Disposed", labelTh: "จำหน่ายแล้ว", tone: "disposed" },
  reserved: { label: "Reserved", labelTh: "จอง", tone: "reserved" },
};

export const CONDITION_GRADE: Record<ConditionGrade, Display> = {
  new: { label: "New", labelTh: "ใหม่", tone: "available" },
  good: { label: "Good", labelTh: "ดี", tone: "assigned" },
  fair: { label: "Fair", labelTh: "พอใช้", tone: "repair" },
  damaged: { label: "Damaged", labelTh: "ชำรุด", tone: "lost" },
};

export const EMPLOYMENT_STATUS: Record<EmploymentStatus, Display> = {
  active: { label: "Active", labelTh: "ปฏิบัติงาน", tone: "available" },
  transferred: { label: "Transferred", labelTh: "ย้ายแผนก", tone: "reserved" },
  resigned: { label: "Resigned", labelTh: "ลาออก", tone: "disposed" },
};

export const ASSIGNMENT_REASON: Record<AssignmentReason, Display> = {
  onboarding: { label: "Onboarding", labelTh: "เริ่มงาน", tone: "assigned" },
  replacement: { label: "Replacement", labelTh: "ทดแทนเครื่องเดิม", tone: "repair" },
  transfer: { label: "Transfer", labelTh: "ย้ายแผนก", tone: "reserved" },
  temporary: { label: "Temporary", labelTh: "ใช้ชั่วคราว", tone: "neutral" },
  loan: { label: "Loan", labelTh: "ยืมใช้งาน", tone: "neutral" },
};

export const EVENT_TYPE: Record<AssetEventType, Display> = {
  imported: { label: "Imported", labelTh: "นำเข้าข้อมูล", tone: "neutral" },
  received_stock: { label: "Received into stock", labelTh: "รับเข้าคลัง", tone: "available" },
  assigned: { label: "Assigned", labelTh: "ส่งมอบ", tone: "assigned" },
  returned: { label: "Returned", labelTh: "รับคืน", tone: "available" },
  transferred: { label: "Transferred", labelTh: "ย้ายผู้ถือครอง", tone: "reserved" },
  repair_started: { label: "Repair started", labelTh: "เริ่มซ่อม", tone: "repair" },
  repair_completed: { label: "Repair completed", labelTh: "ซ่อมเสร็จ", tone: "available" },
  lost: { label: "Reported lost", labelTh: "แจ้งสูญหาย", tone: "lost" },
  disposed: { label: "Disposed", labelTh: "จำหน่ายออก", tone: "disposed" },
  edited: { label: "Edited", labelTh: "แก้ไขข้อมูล", tone: "neutral" },
};

export const REPAIR_STATUS: Record<RepairStatus, Display> = {
  reported: { label: "Reported", labelTh: "แจ้งซ่อม", tone: "repair" },
  sent_to_vendor: { label: "Sent to vendor", labelTh: "ส่งผู้ให้บริการ", tone: "repair" },
  in_progress: { label: "In progress", labelTh: "กำลังซ่อม", tone: "repair" },
  completed: { label: "Completed", labelTh: "เสร็จสิ้น", tone: "available" },
  cancelled: { label: "Cancelled", labelTh: "ยกเลิก", tone: "disposed" },
};

export const HR_REQUEST_TYPE: Record<HrRequestType, Display> = {
  onboarding: { label: "Onboarding", labelTh: "เริ่มงาน", tone: "available" },
  transfer: { label: "Transfer", labelTh: "ย้ายแผนก", tone: "reserved" },
  offboarding: { label: "Offboarding", labelTh: "ลาออก", tone: "lost" },
};

export const HR_REQUEST_STATUS: Record<HrRequestStatus, Display> = {
  draft: { label: "Draft", labelTh: "ฉบับร่าง", tone: "neutral" },
  submitted: { label: "Submitted", labelTh: "ส่งคำขอแล้ว", tone: "assigned" },
  in_progress: { label: "In progress", labelTh: "กำลังดำเนินการ", tone: "repair" },
  completed: { label: "Completed", labelTh: "เสร็จสิ้น", tone: "available" },
  cancelled: { label: "Cancelled", labelTh: "ยกเลิก", tone: "disposed" },
};

export const RETURN_PROGRESS: Record<ReturnProgress, Display> = {
  pending_it_return: { label: "Pending IT Return", labelTh: "รอคืนอุปกรณ์", tone: "repair" },
  partially_returned: { label: "Partially Returned", labelTh: "คืนบางส่วน", tone: "reserved" },
  returned_complete: { label: "Returned Complete", labelTh: "คืนครบแล้ว", tone: "available" },
  exception: { label: "Exception / Lost / Damaged", labelTh: "มีปัญหา / สูญหาย / ชำรุด", tone: "lost" },
};

export const CHECKLIST_ITEM_STATUS: Record<ChecklistItemStatus, Display> = {
  pending: { label: "Pending", labelTh: "รอดำเนินการ", tone: "repair" },
  returned: { label: "Returned", labelTh: "คืนแล้ว", tone: "available" },
  lost: { label: "Lost", labelTh: "สูญหาย", tone: "lost" },
  damaged: { label: "Damaged", labelTh: "ชำรุด", tone: "lost" },
  waived: { label: "Waived", labelTh: "ยกเว้น", tone: "disposed" },
};

export const USER_ROLE: Record<UserRole, Display> = {
  it_admin: { label: "IT Admin", labelTh: "ผู้ดูแลระบบไอที", tone: "assigned" },
  hr: { label: "HR", labelTh: "ฝ่ายบุคคล", tone: "reserved" },
  finance: { label: "Finance", labelTh: "ฝ่ายการเงิน", tone: "available" },
  manager: { label: "Manager", labelTh: "ผู้จัดการ", tone: "neutral" },
  employee: { label: "Employee", labelTh: "พนักงาน", tone: "neutral" },
};

/** Accessory checklist offered by the handover and return wizards. */
export const ACCESSORY_OPTIONS = [
  "Power adapter / charger",
  "Laptop bag",
  "Mouse",
  "Keyboard",
  "Docking station",
  "HDMI / DisplayPort cable",
  "USB-C cable",
  "Headset",
  "SIM card",
  "Screen protector",
  "Original box",
] as const;

export const ASSET_CATEGORIES = [
  "Laptop",
  "Desktop",
  "Monitor",
  "Docking Station",
  "Mouse",
  "Keyboard",
  "Mobile Phone",
  "SIM",
  "Headset",
  "Printer",
  "Accessories",
] as const;

/** Warranty expiring inside this window counts as "near expiry" on the dashboard. */
export const WARRANTY_WARNING_DAYS = 90;

/**
 * Categorical series colours, assigned in fixed order and never cycled.
 * Validated for lightness band, chroma, CVD separation and normal-vision
 * separation on a white chart surface.
 */
export const CHART_COLORS = [
  "#2a78d6", // blue
  "#eb6834", // orange
  "#1baf7a", // aqua
  "#eda100", // yellow
  "#e87ba4", // magenta
  "#008300", // green
  "#4a3aa7", // violet
  "#e34948", // red
] as const;

/** Reserved status colours. Always paired with a written label, never colour alone. */
export const STATUS_CHART_COLOR: Record<StatusTone, string> = {
  available: "#0ca30c",
  assigned: "#2a78d6",
  repair: "#fab219",
  reserved: "#4a3aa7",
  lost: "#d03b3b",
  disposed: "#94a3b8",
  neutral: "#94a3b8",
};

export const CHART_INK = {
  axis: "#61748c",
  grid: "#e6ecf3",
  surface: "#ffffff",
} as const;
