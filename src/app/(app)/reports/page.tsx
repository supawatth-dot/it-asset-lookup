import Link from "next/link";
import { AlertTriangle, Boxes, CircleDollarSign, Wrench } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { KpiCard } from "@/components/kpi-card";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableEmpty, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { CategoryBar } from "@/components/charts/category-bar";
import { ChartFrame } from "@/components/charts/chart-primitives";
import { requireUser } from "@/lib/auth/session";
import { canSeeMoney } from "@/lib/auth/rbac";
import { getReportData } from "@/lib/services/queries";
import { RETURN_PROGRESS } from "@/lib/constants";
import { formatDate, formatMoney, formatNumber, toNumber } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function ReportsPage() {
  const user = await requireUser();
  const showMoney = canSeeMoney(user);
  const { valueByCostCenter, valueByCategory, disposed, repairSpend, totals, openOffboarding } = await getReportData(user);

  const totalValue = toNumber(totals._sum.purchasePrice);
  const outstandingByEmployee = openOffboarding
    .map((request) => ({
      request,
      outstanding: request.items.filter((item) => item.status === "pending"),
    }))
    .filter((entry) => entry.outstanding.length > 0);

  return (
    <>
      <PageHeader
        title="Reports"
        description="Portfolio value, cost-centre allocation, repair spend and the equipment still outstanding against leavers."
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard label="Assets in service" value={totals._count._all} icon={Boxes} tone="info" />
        <KpiCard
          label="Portfolio value"
          value={showMoney ? formatMoney(totalValue) : "Restricted"}
          icon={CircleDollarSign}
          tone="neutral"
          hint={showMoney ? "Sum of purchase prices" : "Finance and IT Admin only"}
        />
        <KpiCard
          label="Repair spend"
          value={showMoney ? formatMoney(toNumber(repairSpend._sum.repairCost)) : "Restricted"}
          icon={Wrench}
          tone="warning"
          hint={`${repairSpend._count._all} repair records`}
        />
        <KpiCard
          label="Leavers not cleared"
          value={outstandingByEmployee.length}
          icon={AlertTriangle}
          tone={outstandingByEmployee.length ? "danger" : "positive"}
          href="/hr-workflow?tab=offboarding"
        />
      </div>

      {showMoney ? (
        <div className="grid items-start gap-4 lg:grid-cols-2">
          <ChartFrame title="Value by cost centre" description="Purchase value currently carried by each cost centre.">
            <CategoryBar
              data={valueByCostCenter.map((row) => ({ name: row.currentCostCenter ?? "Unassigned", value: toNumber(row._sum.purchasePrice) }))}
              format="money"
            />
          </ChartFrame>
          <ChartFrame title="Value by category" description="Where the money sits by equipment type.">
            <CategoryBar
              data={valueByCategory.map((row) => ({ name: row.category, value: toNumber(row._sum.purchasePrice) }))}
              format="money"
            />
          </ChartFrame>
        </div>
      ) : (
        <Card>
          <CardContent className="p-6 text-sm text-muted-foreground">
            Financial breakdowns are visible to the Finance and IT Admin roles. The operational reports below are available to your role.
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Cost-centre allocation</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Cost centre</TableHead>
                <TableHead className="text-right">Assets</TableHead>
                {showMoney ? <TableHead className="text-right">Value</TableHead> : null}
                {showMoney ? <TableHead className="text-right">Share</TableHead> : null}
              </TableRow>
            </TableHeader>
            <TableBody>
              {valueByCostCenter.length === 0 ? (
                <TableEmpty colSpan={showMoney ? 4 : 2}>No assets carry a cost centre yet.</TableEmpty>
              ) : (
                valueByCostCenter.map((row) => {
                  const value = toNumber(row._sum.purchasePrice);
                  return (
                    <TableRow key={row.currentCostCenter ?? "unassigned"}>
                      <TableCell className="font-medium text-navy-900">{row.currentCostCenter ?? "Unassigned"}</TableCell>
                      <TableCell className="text-right tabular-nums">{formatNumber(row._count._all)}</TableCell>
                      {showMoney ? <TableCell className="text-right tabular-nums">{formatMoney(value)}</TableCell> : null}
                      {showMoney ? (
                        <TableCell className="text-right tabular-nums text-muted-foreground">
                          {totalValue ? `${Math.round((value / totalValue) * 100)}%` : "—"}
                        </TableCell>
                      ) : null}
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Equipment outstanding against leavers</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Employee</TableHead>
                <TableHead>Last working date</TableHead>
                <TableHead>Cost centre</TableHead>
                <TableHead>Return status</TableHead>
                <TableHead>Outstanding items</TableHead>
                {showMoney ? <TableHead className="text-right">Value at risk</TableHead> : null}
              </TableRow>
            </TableHeader>
            <TableBody>
              {outstandingByEmployee.length === 0 ? (
                <TableEmpty colSpan={showMoney ? 6 : 5}>Every leaver has settled their equipment.</TableEmpty>
              ) : (
                outstandingByEmployee.map(({ request, outstanding }) => (
                  <TableRow key={request.id}>
                    <TableCell>
                      <Link href={`/employees/${request.employeeId}`} className="font-medium text-navy-900 hover:underline">
                        {request.employee.fullName}
                      </Link>
                      <p className="text-xs text-muted-foreground">{request.employee.employeeCode}</p>
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-muted-foreground">{formatDate(request.lastWorkingDate)}</TableCell>
                    <TableCell className="text-muted-foreground">{request.fromCostCenter ?? "—"}</TableCell>
                    <TableCell>
                      {request.returnProgress ? (
                        <StatusBadge
                          label={RETURN_PROGRESS[request.returnProgress].label}
                          tone={RETURN_PROGRESS[request.returnProgress].tone}
                        />
                      ) : (
                        "—"
                      )}
                    </TableCell>
                    <TableCell className="max-w-[280px] text-xs text-muted-foreground">
                      {outstanding.map((item) => item.description ?? item.category).join(", ")}
                    </TableCell>
                    {showMoney ? (
                      <TableCell className="text-right tabular-nums">
                        {formatMoney(outstanding.reduce((sum, item) => sum + toNumber(item.asset?.purchasePrice), 0))}
                      </TableCell>
                    ) : null}
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Disposed assets</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Asset Tag</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Model</TableHead>
                <TableHead>Purchased</TableHead>
                {showMoney ? <TableHead className="text-right">Original value</TableHead> : null}
                <TableHead>Disposed on</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {disposed.length === 0 ? (
                <TableEmpty colSpan={showMoney ? 6 : 5}>Nothing has been written off.</TableEmpty>
              ) : (
                disposed.map((asset) => (
                  <TableRow key={asset.id}>
                    <TableCell>
                      <Link href={`/assets/${asset.id}`} className="font-medium text-navy-900 hover:underline">
                        {asset.assetTag}
                      </Link>
                    </TableCell>
                    <TableCell className="text-muted-foreground">{asset.category}</TableCell>
                    <TableCell className="text-navy-800">{[asset.brand, asset.model].filter(Boolean).join(" ") || "—"}</TableCell>
                    <TableCell className="whitespace-nowrap text-muted-foreground">{formatDate(asset.purchaseDate)}</TableCell>
                    {showMoney ? (
                      <TableCell className="text-right tabular-nums">
                        {asset.purchasePrice ? formatMoney(asset.purchasePrice, asset.currency) : "—"}
                      </TableCell>
                    ) : null}
                    <TableCell className="whitespace-nowrap text-muted-foreground">{formatDate(asset.updatedAt)}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <div>
        <Button asChild variant="outline">
          <a href="/api/assets/export">Export the full register to Excel</a>
        </Button>
      </div>
    </>
  );
}
