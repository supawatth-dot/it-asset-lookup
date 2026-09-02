import { NextResponse } from "next/server";
import * as XLSX from "xlsx";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth/session";
import { can, canSeeMoney } from "@/lib/auth/rbac";
import { buildAssetWhere, type AssetFilters } from "@/lib/services/queries";
import { ASSET_STATUS, CONDITION_GRADE } from "@/lib/constants";
import { toNumber } from "@/lib/format";

function iso(value: Date | null): string {
  return value ? value.toISOString().slice(0, 10) : "";
}

export async function GET(request: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  if (!can(user, "asset:read")) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const params = new URL(request.url).searchParams;
  const filters: AssetFilters = {
    q: params.get("q") ?? undefined,
    category: params.get("category") ?? undefined,
    status: params.get("status") ?? undefined,
    department: params.get("department") ?? undefined,
    costCenter: params.get("costCenter") ?? undefined,
    warranty: (params.get("warranty") as AssetFilters["warranty"]) ?? undefined,
  };

  const assets = await prisma.asset.findMany({
    where: buildAssetWhere(user, filters),
    include: { currentEmployee: { select: { fullName: true, employeeCode: true, department: true } } },
    orderBy: { assetTag: "asc" },
  });

  const showMoney = canSeeMoney(user);

  const rows = assets.map((asset) => {
    const row: Record<string, string | number> = {
      "Asset Tag": asset.assetTag,
      "Serial Number": asset.serialNumber ?? "",
      Category: asset.category,
      Subcategory: asset.subcategory ?? "",
      Brand: asset.brand ?? "",
      Model: asset.model ?? "",
      Specification: asset.specification ?? "",
      Status: ASSET_STATUS[asset.currentStatus].label,
      Condition: CONDITION_GRADE[asset.conditionGrade].label,
      "Holder Employee Code": asset.currentEmployee?.employeeCode ?? "",
      "Holder Name": asset.currentEmployee?.fullName ?? "",
      Department: asset.currentDepartment ?? "",
      "Cost Center": asset.currentCostCenter ?? "",
      "Warranty Expiry": iso(asset.warrantyExpiryDate),
      Supplier: asset.supplier ?? "",
      "TOPdesk ID": asset.topdeskId ?? "",
    };
    if (showMoney) {
      row["Purchase Date"] = iso(asset.purchaseDate);
      row["Purchase Price"] = toNumber(asset.purchasePrice);
      row.Currency = asset.currency;
      row["Finance Asset Number"] = asset.financeAssetNumber ?? "";
    }
    return row;
  });

  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Assets");
  const buffer = XLSX.write(workbook, { type: "buffer", bookType: "xlsx" }) as Buffer;

  const stamp = new Date().toISOString().slice(0, 10);
  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="hat-asset-register-${stamp}.xlsx"`,
      "Cache-Control": "no-store",
    },
  });
}
