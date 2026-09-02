import type { Prisma, UserRole } from "@prisma/client";

export type SessionUser = {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  employeeId: string | null;
  employeeName: string | null;
  department: string | null;
};

export type Permission =
  | "asset:read"
  | "asset:write"
  | "asset:finance"
  | "assignment:write"
  | "assignment:confirm"
  | "repair:write"
  | "employee:read"
  | "employee:write"
  | "hr:write"
  | "import:write"
  | "kit:write"
  | "report:read";

const MATRIX: Record<UserRole, Permission[]> = {
  it_admin: [
    "asset:read",
    "asset:write",
    "asset:finance",
    "assignment:write",
    "assignment:confirm",
    "repair:write",
    "employee:read",
    "employee:write",
    "hr:write",
    "import:write",
    "kit:write",
    "report:read",
  ],
  hr: ["asset:read", "employee:read", "employee:write", "hr:write", "report:read"],
  finance: ["asset:read", "asset:finance", "employee:read", "report:read"],
  manager: ["asset:read", "employee:read", "report:read"],
  employee: ["asset:read", "assignment:confirm"],
};

export function can(user: Pick<SessionUser, "role">, permission: Permission): boolean {
  return MATRIX[user.role].includes(permission);
}

export function assertCan(user: Pick<SessionUser, "role">, permission: Permission): void {
  if (!can(user, permission)) {
    throw new Error(`Forbidden: role "${user.role}" is not allowed to perform "${permission}".`);
  }
}

/**
 * Row-level scope applied to every asset query.
 * - employee  : only assets they currently hold
 * - manager   : assets held by their direct reports, plus their own
 * - others    : the whole register
 */
export function assetScope(user: SessionUser): Prisma.AssetWhereInput {
  if (user.role === "employee") {
    return { currentEmployeeId: user.employeeId ?? "__no_employee_record__" };
  }
  if (user.role === "manager") {
    const orClauses: Prisma.AssetWhereInput[] = [];
    if (user.employeeName) orClauses.push({ currentEmployee: { managerName: user.employeeName } });
    if (user.employeeId) orClauses.push({ currentEmployeeId: user.employeeId });
    if (user.department) orClauses.push({ currentDepartment: user.department });
    return orClauses.length ? { OR: orClauses } : { id: "__no_scope__" };
  }
  return {};
}

export function employeeScope(user: SessionUser): Prisma.EmployeeWhereInput {
  if (user.role === "employee") {
    return { id: user.employeeId ?? "__no_employee_record__" };
  }
  if (user.role === "manager") {
    const orClauses: Prisma.EmployeeWhereInput[] = [];
    if (user.employeeName) orClauses.push({ managerName: user.employeeName });
    if (user.employeeId) orClauses.push({ id: user.employeeId });
    if (user.department) orClauses.push({ department: user.department });
    return orClauses.length ? { OR: orClauses } : { id: "__no_scope__" };
  }
  return {};
}

/** Finance figures are hidden from roles without the `asset:finance` permission. */
export function canSeeMoney(user: Pick<SessionUser, "role">): boolean {
  return can(user, "asset:finance");
}

export const ROLE_LANDING: Record<UserRole, string> = {
  it_admin: "/dashboard",
  hr: "/hr-workflow",
  finance: "/reports",
  manager: "/dashboard",
  employee: "/me",
};

/**
 * Navigation entries offered to each role.
 *
 * This drives the sidebar, not authorisation: pages that change data check
 * `can()` and redirect, and every read is narrowed by `assetScope` /
 * `employeeScope`, so a deep link never widens what a role can see.
 */
export const ROLE_ROUTES: Record<UserRole, string[]> = {
  it_admin: ["/dashboard", "/assets", "/employees", "/handover", "/return", "/hr-workflow", "/repairs", "/imports/topdesk", "/reports", "/settings/asset-kits", "/me"],
  hr: ["/dashboard", "/assets", "/employees", "/hr-workflow", "/reports", "/me"],
  finance: ["/dashboard", "/assets", "/employees", "/reports", "/me"],
  manager: ["/dashboard", "/assets", "/employees", "/reports", "/me"],
  employee: ["/me"],
};
