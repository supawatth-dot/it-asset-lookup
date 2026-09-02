import Link from "next/link";
import { redirect } from "next/navigation";
import { Wrench } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/empty-state";
import { StatusBadge } from "@/components/status-badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { requireUser } from "@/lib/auth/session";
import { can, canSeeMoney } from "@/lib/auth/rbac";
import { prisma } from "@/lib/prisma";
import { listRepairs } from "@/lib/services/repairs";
import { REPAIR_STATUS } from "@/lib/constants";
import { formatDate, formatMoney, toNumber } from "@/lib/format";
import { OpenRepairForm, UpdateRepairForm } from "./forms";

export const dynamic = "force-dynamic";

export default async function RepairsPage() {
  const user = await requireUser();
  if (!can(user, "repair:write")) redirect("/dashboard");

  const [repairs, repairable] = await Promise.all([
    listRepairs(),
    prisma.asset.findMany({
      where: { currentStatus: { in: ["available", "reserved", "repair"] } },
      orderBy: [{ category: "asc" }, { assetTag: "asc" }],
      take: 300,
    }),
  ]);

  const showMoney = canSeeMoney(user);
  const open = repairs.filter((repair) => repair.repairStatus !== "completed" && repair.repairStatus !== "cancelled");
  const closed = repairs.filter((repair) => repair.repairStatus === "completed" || repair.repairStatus === "cancelled");
  const totalSpend = repairs.reduce((sum, repair) => sum + toNumber(repair.repairCost), 0);

  return (
    <>
      <PageHeader
        title="Repairs"
        description={`${open.length} open · ${closed.length} closed${showMoney ? ` · ${formatMoney(totalSpend)} spent to date` : ""}`}
      />

      <div className="grid gap-4 lg:grid-cols-[380px_1fr]">
        <Card className="h-fit">
          <CardHeader>
            <CardTitle>Open a repair</CardTitle>
          </CardHeader>
          <CardContent>
            <OpenRepairForm
              assets={repairable.map((asset) => ({
                id: asset.id,
                label: `${asset.assetTag} — ${[asset.brand, asset.model].filter(Boolean).join(" ") || asset.category}`,
              }))}
            />
          </CardContent>
        </Card>

        <div className="space-y-3">
          {open.length === 0 ? (
            <EmptyState icon={Wrench} title="No open repairs" description="Damaged returns open a repair record automatically." />
          ) : (
            open.map((repair) => (
              <Card key={repair.id}>
                <CardHeader>
                  <CardTitle className="flex flex-wrap items-center justify-between gap-3">
                    <Link href={`/assets/${repair.assetId}`} className="hover:underline">
                      {repair.asset.assetTag}
                    </Link>
                    <StatusBadge label={REPAIR_STATUS[repair.repairStatus].label} tone={REPAIR_STATUS[repair.repairStatus].tone} />
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 text-sm">
                  <p className="text-navy-800">{repair.issueDescription ?? "No description recorded."}</p>
                  <p className="text-xs text-muted-foreground">
                    {[repair.asset.brand, repair.asset.model].filter(Boolean).join(" ") || repair.asset.category}
                    {repair.ticketReference ? ` · Ticket ${repair.ticketReference}` : ""}
                    {repair.vendor ? ` · ${repair.vendor}` : ""} · Sent {formatDate(repair.sentDate)}
                    {showMoney && repair.repairCost ? ` · ${formatMoney(repair.repairCost)}` : ""}
                  </p>
                  <UpdateRepairForm
                    repairId={repair.id}
                    currentStatus={repair.repairStatus}
                    vendor={repair.vendor}
                    cost={repair.repairCost ? String(toNumber(repair.repairCost)) : null}
                    showMoney={showMoney}
                  />
                </CardContent>
              </Card>
            ))
          )}

          {closed.length > 0 ? (
            <Card>
              <CardHeader>
                <CardTitle>Closed repairs</CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <ul className="divide-y divide-border">
                  {closed.map((repair) => (
                    <li key={repair.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 text-sm">
                      <div className="min-w-0">
                        <Link href={`/assets/${repair.assetId}`} className="font-medium text-navy-900 hover:underline">
                          {repair.asset.assetTag}
                        </Link>
                        <p className="truncate text-xs text-muted-foreground">
                          {repair.issueDescription ?? "—"} · returned {formatDate(repair.returnedDate)}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        {showMoney && repair.repairCost ? (
                          <span className="tabular-nums text-xs text-muted-foreground">{formatMoney(repair.repairCost)}</span>
                        ) : null}
                        <StatusBadge label={REPAIR_STATUS[repair.repairStatus].label} tone={REPAIR_STATUS[repair.repairStatus].tone} />
                      </div>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          ) : null}
        </div>
      </div>
    </>
  );
}
