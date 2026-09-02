import Link from "next/link";
import {
  AlertTriangle,
  Boxes,
  CheckCircle2,
  LogOut,
  PackageSearch,
  ShieldAlert,
  Wrench,
} from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { KpiCard } from "@/components/kpi-card";
import { StatusBadge } from "@/components/status-badge";
import { CategoryBar } from "@/components/charts/category-bar";
import { StatusDonut } from "@/components/charts/status-donut";
import { WarrantyBuckets } from "@/components/charts/warranty-buckets";
import { ChartFrame } from "@/components/charts/chart-primitives";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { requireUser } from "@/lib/auth/session";
import { canSeeMoney } from "@/lib/auth/rbac";
import { getDashboardData } from "@/lib/services/queries";
import { EVENT_TYPE, WARRANTY_WARNING_DAYS } from "@/lib/constants";
import { formatDate, formatDateTime, warrantyState } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await requireUser();
  const { kpis, charts, warrantyRows, recentEvents } = await getDashboardData(user);
  const showMoney = canSeeMoney(user);

  return (
    <>
      <PageHeader
        title="Asset overview"
        description={
          user.role === "manager"
            ? "Assets held by your team, and what needs attention."
            : "Where the estate stands right now — holdings, stock, exceptions and expiring cover."
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-7">
        <KpiCard label="Total Assets" value={kpis.total} icon={Boxes} tone="neutral" href="/assets" hint="Excluding disposed" />
        <KpiCard label="Assigned" value={kpis.assigned} icon={CheckCircle2} tone="info" href="/assets?status=assigned" />
        <KpiCard label="Available Stock" value={kpis.available} icon={PackageSearch} tone="positive" href="/assets?status=available" />
        <KpiCard label="Under Repair" value={kpis.repair} icon={Wrench} tone="warning" href="/repairs" />
        <KpiCard label="Missing / Lost" value={kpis.lost} icon={ShieldAlert} tone="danger" href="/assets?status=lost" />
        <KpiCard
          label="Near Warranty Expiry"
          value={kpis.nearWarranty}
          icon={AlertTriangle}
          tone="warning"
          href="/assets?warranty=expiring"
          hint={`Within ${WARRANTY_WARNING_DAYS} days`}
        />
        <KpiCard
          label="Offboarding Pending"
          value={kpis.pendingOffboarding}
          icon={LogOut}
          tone={kpis.pendingOffboarding > 0 ? "danger" : "neutral"}
          href="/hr-workflow?tab=offboarding"
          hint="Items not yet returned"
        />
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-2">
        <ChartFrame title="Asset status distribution" description="Every asset by its current state.">
          <StatusDonut data={charts.statusDistribution} />
        </ChartFrame>

        <ChartFrame title="Assets by category" description="How the estate is composed.">
          <CategoryBar data={charts.byCategory} />
        </ChartFrame>

        <ChartFrame title="Assets by department" description="Top 10 departments by unit count.">
          <CategoryBar data={charts.byDepartment} />
        </ChartFrame>

        {showMoney ? (
          <ChartFrame
            title="Asset value by cost centre"
            description="Purchase value of assets currently carried by each cost centre."
            footer="Source: purchase price on the asset record. Assets with no price are counted as zero."
          >
            <CategoryBar data={charts.byCostCenter} format="money" />
          </ChartFrame>
        ) : (
          <ChartFrame title="Asset value by cost centre" description="Restricted to Finance and IT Admin roles.">
            <div className="grid h-[240px] place-items-center px-5 text-center text-sm text-muted-foreground">
              Financial figures are not visible to your role.
            </div>
          </ChartFrame>
        )}

        <ChartFrame
          title={`Warranty expiry in the next ${WARRANTY_WARNING_DAYS} days`}
          description="Assets whose cover lapses soon, grouped into 30-day windows."
        >
          <WarrantyBuckets data={charts.warrantyBuckets} />
        </ChartFrame>

        <Card className="flex flex-col">
          <CardHeader>
            <CardTitle>Recent asset movement</CardTitle>
          </CardHeader>
          <CardContent className="flex-1">
            {recentEvents.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">No movement recorded yet.</p>
            ) : (
              <ol className="space-y-3">
                {recentEvents.map((event) => (
                  <li key={event.id} className="flex items-start gap-3 text-sm">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-navy-400" />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link href={`/assets/${event.asset.id}`} className="font-medium text-navy-900 hover:underline">
                          {event.asset.assetTag}
                        </Link>
                        <StatusBadge label={EVENT_TYPE[event.eventType].label} tone={EVENT_TYPE[event.eventType].tone} />
                      </div>
                      <p className="truncate text-xs text-muted-foreground">
                        {event.asset.category}
                        {event.asset.model ? ` · ${event.asset.model}` : ""} · {formatDateTime(event.eventAt)}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </CardContent>
        </Card>
      </div>

      {warrantyRows.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle>Warranty expiring soon</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="divide-y divide-border">
              {warrantyRows.slice(0, 8).map((row) => {
                const warranty = warrantyState(row.warrantyExpiryDate, WARRANTY_WARNING_DAYS);
                return (
                  <li key={row.id} className="flex flex-wrap items-center justify-between gap-3 py-2.5 text-sm">
                    <div className="min-w-0">
                      <Link href={`/assets/${row.id}`} className="font-medium text-navy-900 hover:underline">
                        {row.assetTag}
                      </Link>
                      <p className="truncate text-xs text-muted-foreground">
                        {row.category}
                        {row.model ? ` · ${row.model}` : ""}
                        {row.currentEmployee ? ` · held by ${row.currentEmployee.fullName}` : " · in stock"}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-xs text-muted-foreground">{formatDate(row.warrantyExpiryDate)}</span>
                      <StatusBadge label={warranty.label} tone={warranty.days !== null && warranty.days <= 30 ? "lost" : "repair"} />
                    </div>
                  </li>
                );
              })}
            </ul>
          </CardContent>
        </Card>
      ) : null}
    </>
  );
}
