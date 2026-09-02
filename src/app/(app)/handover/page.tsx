import { redirect } from "next/navigation";
import { PageHeader } from "@/components/page-header";
import { requireUser } from "@/lib/auth/session";
import { can, canSeeMoney } from "@/lib/auth/rbac";
import { prisma } from "@/lib/prisma";
import { listAvailableAssets } from "@/lib/services/queries";
import { toNumber } from "@/lib/format";
import { HandoverWizard } from "./handover-wizard";

export const dynamic = "force-dynamic";

export default async function HandoverPage({
  searchParams,
}: {
  searchParams: Promise<{ employee?: string; asset?: string }>;
}) {
  const user = await requireUser();
  if (!can(user, "assignment:write")) redirect("/dashboard");

  const params = await searchParams;
  const [employees, assets, kits] = await Promise.all([
    prisma.employee.findMany({
      where: { employmentStatus: { not: "resigned" } },
      select: { id: true, fullName: true, employeeCode: true, department: true, costCenter: true, jobTitle: true },
      orderBy: { fullName: "asc" },
    }),
    listAvailableAssets(),
    prisma.assetKit.findMany({
      where: { isActive: true },
      include: { items: { select: { category: true, quantity: true, isMandatory: true } } },
      orderBy: { name: "asc" },
    }),
  ]);

  return (
    <>
      <PageHeader
        title="Handover"
        description="Issue equipment to an employee. The assignment, the asset state and the audit trail are written together."
      />
      <HandoverWizard
        employees={employees}
        assets={assets.map((asset) => ({
          id: asset.id,
          assetTag: asset.assetTag,
          category: asset.category,
          brand: asset.brand,
          model: asset.model,
          serialNumber: asset.serialNumber,
          currentStatus: asset.currentStatus,
          purchasePrice: asset.purchasePrice ? String(toNumber(asset.purchasePrice)) : null,
          currency: asset.currency,
        }))}
        kits={kits.map((kit) => ({ id: kit.id, name: kit.name, items: kit.items }))}
        showMoney={canSeeMoney(user)}
        initialEmployeeId={params.employee}
        initialAssetId={params.asset}
      />
    </>
  );
}
