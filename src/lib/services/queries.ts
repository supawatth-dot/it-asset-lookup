import "server-only";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { assetScope, employeeScope, type SessionUser } from "@/lib/auth/rbac";
import { WARRANTY_WARNING_DAYS } from "@/lib/constants";
import { toNumber } from "@/lib/format";

function inDays(days: number): Date {
  const date = new Date();
  date.setHours(23, 59, 59, 999);
  date.setDate(date.getDate() + days);
  return date;
}

function startOfToday(): Date {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  return date;
}

export async function getDashboardData(user: SessionUser) {
  const scope = assetScope(user);
  const active: Prisma.AssetWhereInput = { AND: [scope, { currentStatus: { not: "disposed" } }] };

  const [total, assigned, available, repair, lost, disposed, reserved, nearWarranty, pendingOffboarding] = await Promise.all([
    prisma.asset.count({ where: active }),
    prisma.asset.count({ where: { AND: [scope, { currentStatus: "assigned" }] } }),
    prisma.asset.count({ where: { AND: [scope, { currentStatus: "available" }] } }),
    prisma.asset.count({ where: { AND: [scope, { currentStatus: "repair" }] } }),
    prisma.asset.count({ where: { AND: [scope, { currentStatus: "lost" }] } }),
    prisma.asset.count({ where: { AND: [scope, { currentStatus: "disposed" }] } }),
    prisma.asset.count({ where: { AND: [scope, { currentStatus: "reserved" }] } }),
    prisma.asset.count({
      where: { AND: [scope, { currentStatus: { not: "disposed" } }, { warrantyExpiryDate: { gte: startOfToday(), lte: inDays(WARRANTY_WARNING_DAYS) } }] },
    }),
    prisma.hrChecklistItem.count({
      where: { status: "pending", request: { requestType: "offboarding", status: { notIn: ["completed", "cancelled"] } } },
    }),
  ]);

  const [byCategory, byDepartment, byCostCenter] = await Promise.all([
    prisma.asset.groupBy({ by: ["category"], where: active, _count: { _all: true }, orderBy: { _count: { id: "desc" } } }),
    prisma.asset.groupBy({ by: ["currentDepartment"], where: active, _count: { _all: true }, orderBy: { _count: { id: "desc" } }, take: 10 }),
    prisma.asset.groupBy({ by: ["currentCostCenter"], where: active, _sum: { purchasePrice: true }, orderBy: { _sum: { purchasePrice: "desc" } }, take: 10 }),
  ]);

  const warrantyRows = await prisma.asset.findMany({
    where: { AND: [scope, { currentStatus: { not: "disposed" } }, { warrantyExpiryDate: { gte: startOfToday(), lte: inDays(WARRANTY_WARNING_DAYS) } }] },
    select: { id: true, assetTag: true, model: true, category: true, warrantyExpiryDate: true, currentEmployee: { select: { fullName: true } } },
    orderBy: { warrantyExpiryDate: "asc" },
    take: 50,
  });

  const recentEvents = await prisma.assetEvent.findMany({
    where: { asset: scope },
    orderBy: { eventAt: "desc" },
    take: 12,
    include: { asset: { select: { id: true, assetTag: true, category: true, model: true } } },
  });

  // Warranty expiries bucketed into 30-day windows for the next 90 days.
  const warrantyBuckets = [
    { bucket: "0–30 days", count: 0 },
    { bucket: "31–60 days", count: 0 },
    { bucket: "61–90 days", count: 0 },
  ];
  const today = startOfToday().getTime();
  for (const row of warrantyRows) {
    if (!row.warrantyExpiryDate) continue;
    const days = Math.round((row.warrantyExpiryDate.getTime() - today) / 86_400_000);
    const index = days <= 30 ? 0 : days <= 60 ? 1 : 2;
    warrantyBuckets[index].count += 1;
  }

  return {
    kpis: {
      total,
      assigned,
      available,
      repair,
      lost,
      disposed,
      reserved,
      nearWarranty,
      pendingOffboarding,
    },
    charts: {
      byCategory: byCategory.map((row) => ({ name: row.category, value: row._count._all })),
      byDepartment: byDepartment.map((row) => ({ name: row.currentDepartment ?? "Unassigned", value: row._count._all })),
      byCostCenter: byCostCenter.map((row) => ({ name: row.currentCostCenter ?? "Unassigned", value: toNumber(row._sum.purchasePrice) })),
      statusDistribution: [
        { name: "Available", value: available, key: "available" },
        { name: "Assigned", value: assigned, key: "assigned" },
        { name: "Under Repair", value: repair, key: "repair" },
        { name: "Reserved", value: reserved, key: "reserved" },
        { name: "Lost", value: lost, key: "lost" },
        { name: "Disposed", value: disposed, key: "disposed" },
      ].filter((entry) => entry.value > 0),
      warrantyBuckets,
    },
    warrantyRows,
    recentEvents,
  };
}

export type AssetFilters = {
  q?: string;
  category?: string;
  status?: string;
  department?: string;
  costCenter?: string;
  warranty?: "expiring" | "expired" | "active" | "none";
  page?: number;
  pageSize?: number;
};

export function buildAssetWhere(user: SessionUser, filters: AssetFilters): Prisma.AssetWhereInput {
  const and: Prisma.AssetWhereInput[] = [assetScope(user)];

  if (filters.q) {
    const q = filters.q.trim();
    and.push({
      OR: [
        { assetTag: { contains: q, mode: "insensitive" } },
        { serialNumber: { contains: q, mode: "insensitive" } },
        { model: { contains: q, mode: "insensitive" } },
        { brand: { contains: q, mode: "insensitive" } },
        { financeAssetNumber: { contains: q, mode: "insensitive" } },
        { currentEmployee: { fullName: { contains: q, mode: "insensitive" } } },
        { currentEmployee: { employeeCode: { contains: q, mode: "insensitive" } } },
      ],
    });
  }
  if (filters.category) and.push({ category: filters.category });
  if (filters.status) and.push({ currentStatus: filters.status as Prisma.EnumAssetStatusFilter["equals"] });
  if (filters.department) and.push({ currentDepartment: filters.department });
  if (filters.costCenter) and.push({ currentCostCenter: filters.costCenter });

  if (filters.warranty === "expiring") and.push({ warrantyExpiryDate: { gte: startOfToday(), lte: inDays(WARRANTY_WARNING_DAYS) } });
  if (filters.warranty === "expired") and.push({ warrantyExpiryDate: { lt: startOfToday() } });
  if (filters.warranty === "active") and.push({ warrantyExpiryDate: { gt: inDays(WARRANTY_WARNING_DAYS) } });
  if (filters.warranty === "none") and.push({ warrantyExpiryDate: null });

  return { AND: and };
}

export async function listAssets(user: SessionUser, filters: AssetFilters) {
  const where = buildAssetWhere(user, filters);
  const pageSize = Math.min(filters.pageSize ?? 25, 200);
  const page = Math.max(filters.page ?? 1, 1);

  const [items, total] = await Promise.all([
    prisma.asset.findMany({
      where,
      include: { currentEmployee: { select: { id: true, fullName: true, employeeCode: true } } },
      orderBy: [{ assetTag: "asc" }],
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.asset.count({ where }),
  ]);

  return { items, total, page, pageSize, pageCount: Math.max(Math.ceil(total / pageSize), 1) };
}

export async function getFilterOptions(user: SessionUser) {
  const scope = assetScope(user);
  const [categories, departments, costCenters] = await Promise.all([
    prisma.asset.findMany({ where: scope, select: { category: true }, distinct: ["category"], orderBy: { category: "asc" } }),
    prisma.asset.findMany({ where: scope, select: { currentDepartment: true }, distinct: ["currentDepartment"], orderBy: { currentDepartment: "asc" } }),
    prisma.asset.findMany({ where: scope, select: { currentCostCenter: true }, distinct: ["currentCostCenter"], orderBy: { currentCostCenter: "asc" } }),
  ]);

  return {
    categories: categories.map((row) => row.category).filter(Boolean),
    departments: departments.map((row) => row.currentDepartment).filter((value): value is string => Boolean(value)),
    costCenters: costCenters.map((row) => row.currentCostCenter).filter((value): value is string => Boolean(value)),
  };
}

export async function getAssetDetail(user: SessionUser, id: string) {
  const asset = await prisma.asset.findFirst({
    where: { AND: [assetScope(user), { id }] },
    include: {
      currentEmployee: true,
      importBatch: true,
      assignments: {
        orderBy: { assignedAt: "desc" },
        include: { employee: { select: { id: true, fullName: true, employeeCode: true, department: true } } },
      },
      repairs: { orderBy: { createdAt: "desc" } },
      events: { orderBy: { eventAt: "desc" }, take: 100 },
    },
  });
  return asset;
}

export async function listEmployees(user: SessionUser, q?: string) {
  const and: Prisma.EmployeeWhereInput[] = [employeeScope(user)];
  if (q) {
    and.push({
      OR: [
        { fullName: { contains: q, mode: "insensitive" } },
        { employeeCode: { contains: q, mode: "insensitive" } },
        { email: { contains: q, mode: "insensitive" } },
        { department: { contains: q, mode: "insensitive" } },
      ],
    });
  }

  return prisma.employee.findMany({
    where: { AND: and },
    include: { _count: { select: { assetsHeld: true } } },
    orderBy: [{ employmentStatus: "asc" }, { fullName: "asc" }],
    take: 200,
  });
}

export async function getEmployeeDetail(user: SessionUser, id: string) {
  const employee = await prisma.employee.findFirst({
    where: { AND: [employeeScope(user), { id }] },
    include: {
      assetsHeld: { orderBy: { category: "asc" } },
      assignments: {
        orderBy: { assignedAt: "desc" },
        include: { asset: { select: { id: true, assetTag: true, category: true, model: true, currentStatus: true } } },
      },
      hrRequests: { orderBy: { createdAt: "desc" }, include: { items: { include: { asset: true } } } },
    },
  });
  if (!employee) return null;

  const totalValue = employee.assetsHeld.reduce((sum, asset) => sum + toNumber(asset.purchasePrice), 0);
  const openOffboarding = employee.hrRequests.find(
    (request) => request.requestType === "offboarding" && request.status !== "completed" && request.status !== "cancelled",
  );

  return { employee, totalValue, openOffboarding };
}

export async function listAvailableAssets(q?: string) {
  return prisma.asset.findMany({
    where: {
      currentStatus: { in: ["available", "reserved"] },
      ...(q
        ? {
            OR: [
              { assetTag: { contains: q, mode: "insensitive" } },
              { serialNumber: { contains: q, mode: "insensitive" } },
              { model: { contains: q, mode: "insensitive" } },
              { category: { contains: q, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    orderBy: [{ category: "asc" }, { assetTag: "asc" }],
    take: 200,
  });
}

export async function listAssignedAssets(q?: string) {
  return prisma.asset.findMany({
    where: {
      currentStatus: "assigned",
      ...(q
        ? {
            OR: [
              { assetTag: { contains: q, mode: "insensitive" } },
              { serialNumber: { contains: q, mode: "insensitive" } },
              { currentEmployee: { fullName: { contains: q, mode: "insensitive" } } },
            ],
          }
        : {}),
    },
    include: { currentEmployee: { select: { id: true, fullName: true, employeeCode: true, department: true } } },
    orderBy: [{ assetTag: "asc" }],
    take: 200,
  });
}

export async function getReportData(user: SessionUser) {
  const scope = assetScope(user);
  const active: Prisma.AssetWhereInput = { AND: [scope, { currentStatus: { not: "disposed" } }] };

  const [valueByCostCenter, valueByCategory, valueByDepartment, disposed, repairSpend, totals] = await Promise.all([
    prisma.asset.groupBy({ by: ["currentCostCenter"], where: active, _sum: { purchasePrice: true }, _count: { _all: true }, orderBy: { _sum: { purchasePrice: "desc" } } }),
    prisma.asset.groupBy({ by: ["category"], where: active, _sum: { purchasePrice: true }, _count: { _all: true }, orderBy: { _sum: { purchasePrice: "desc" } } }),
    prisma.asset.groupBy({ by: ["currentDepartment"], where: active, _sum: { purchasePrice: true }, _count: { _all: true }, orderBy: { _sum: { purchasePrice: "desc" } } }),
    prisma.asset.findMany({ where: { AND: [scope, { currentStatus: "disposed" }] }, orderBy: { updatedAt: "desc" }, take: 50 }),
    prisma.repair.aggregate({ _sum: { repairCost: true }, _count: { _all: true } }),
    prisma.asset.aggregate({ where: active, _sum: { purchasePrice: true }, _count: { _all: true } }),
  ]);

  const openOffboarding = await prisma.hrRequest.findMany({
    where: { requestType: "offboarding", status: { notIn: ["completed", "cancelled"] } },
    include: { employee: true, items: { include: { asset: true } } },
    orderBy: { lastWorkingDate: "asc" },
  });

  return { valueByCostCenter, valueByCategory, valueByDepartment, disposed, repairSpend, totals, openOffboarding };
}
