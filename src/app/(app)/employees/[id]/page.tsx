import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Boxes, CircleDollarSign, PackageCheck, Undo2 } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { KpiCard } from "@/components/kpi-card";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableEmpty, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { requireUser } from "@/lib/auth/session";
import { can, canSeeMoney } from "@/lib/auth/rbac";
import { getEmployeeDetail } from "@/lib/services/queries";
import {
  ASSET_STATUS,
  ASSIGNMENT_REASON,
  CHECKLIST_ITEM_STATUS,
  EMPLOYMENT_STATUS,
  RETURN_PROGRESS,
} from "@/lib/constants";
import { formatDate, formatMoney } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function EmployeeDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const detail = await getEmployeeDetail(user, id);
  if (!detail) notFound();

  const { employee, totalValue, openOffboarding } = detail;
  const showMoney = canSeeMoney(user);
  const canHandover = can(user, "assignment:write");
  const outstanding = openOffboarding?.items.filter((item) => item.status === "pending") ?? [];
  const returnedHistory = employee.assignments.filter((assignment) => assignment.returnedAt !== null);

  return (
    <>
      <div>
        <Button asChild variant="ghost" size="sm" className="-ml-2 mb-1">
          <Link href="/employees">
            <ArrowLeft className="h-4 w-4" /> Back to employees
          </Link>
        </Button>
      </div>

      <PageHeader
        title={employee.fullName}
        description={`${employee.employeeCode}${employee.jobTitle ? ` · ${employee.jobTitle}` : ""} · ${employee.department ?? "No department"} · ${employee.costCenter ?? "No cost centre"}`}
        actions={
          <>
            <StatusBadge
              label={EMPLOYMENT_STATUS[employee.employmentStatus].label}
              tone={EMPLOYMENT_STATUS[employee.employmentStatus].tone}
            />
            {canHandover ? (
              <Button asChild size="sm">
                <Link href={`/handover?employee=${employee.id}`}>
                  <PackageCheck className="h-4 w-4" /> Hand over assets
                </Link>
              </Button>
            ) : null}
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard label="Assets held" value={employee.assetsHeld.length} icon={Boxes} tone="info" />
        <KpiCard label="Items to return" value={outstanding.length} icon={Undo2} tone={outstanding.length ? "danger" : "positive"} />
        <KpiCard
          label="Value held"
          value={showMoney ? formatMoney(totalValue, "THB") : "Restricted"}
          icon={CircleDollarSign}
          tone="neutral"
          hint={showMoney ? "Sum of purchase prices" : "Finance roles only"}
        />
        <KpiCard label="Handovers on record" value={employee.assignments.length} icon={PackageCheck} tone="neutral" />
      </div>

      {openOffboarding ? (
        <Card className="border-amber-300 bg-amber-50/60">
          <CardHeader>
            <CardTitle className="flex flex-wrap items-center gap-3">
              Offboarding in progress
              {openOffboarding.returnProgress ? (
                <StatusBadge
                  label={RETURN_PROGRESS[openOffboarding.returnProgress].label}
                  tone={RETURN_PROGRESS[openOffboarding.returnProgress].tone}
                />
              ) : null}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <p className="text-navy-800">
              Last working date <strong>{formatDate(openOffboarding.lastWorkingDate)}</strong>.
              {outstanding.length > 0
                ? ` ${outstanding.length} item${outstanding.length === 1 ? "" : "s"} still outstanding — Finance should not clear this exit yet.`
                : " All listed items have been settled."}
            </p>
            <ul className="space-y-1.5">
              {openOffboarding.items.map((item) => (
                <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-white/70 px-3 py-2">
                  <span className="text-navy-900">{item.description ?? item.category}</span>
                  <StatusBadge
                    label={CHECKLIST_ITEM_STATUS[item.status].label}
                    tone={CHECKLIST_ITEM_STATUS[item.status].tone}
                  />
                </li>
              ))}
            </ul>
            <Button asChild size="sm" variant="outline">
              <Link href="/hr-workflow?tab=offboarding">Open the return checklist</Link>
            </Button>
          </CardContent>
        </Card>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>Assets currently held</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Asset Tag</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Brand / Model</TableHead>
                <TableHead>Serial</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Held since</TableHead>
                {showMoney ? <TableHead className="text-right">Value</TableHead> : null}
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {employee.assetsHeld.length === 0 ? (
                <TableEmpty colSpan={showMoney ? 8 : 7}>This employee holds no assets.</TableEmpty>
              ) : (
                employee.assetsHeld.map((asset) => {
                  const openAssignment = employee.assignments.find(
                    (assignment) => assignment.assetId === asset.id && assignment.returnedAt === null,
                  );
                  return (
                    <TableRow key={asset.id}>
                      <TableCell>
                        <Link href={`/assets/${asset.id}`} className="font-medium text-navy-900 hover:underline">
                          {asset.assetTag}
                        </Link>
                      </TableCell>
                      <TableCell className="text-muted-foreground">{asset.category}</TableCell>
                      <TableCell className="text-navy-800">{[asset.brand, asset.model].filter(Boolean).join(" ") || "—"}</TableCell>
                      <TableCell className="font-mono text-xs text-muted-foreground">{asset.serialNumber ?? "—"}</TableCell>
                      <TableCell>
                        <StatusBadge label={ASSET_STATUS[asset.currentStatus].label} tone={ASSET_STATUS[asset.currentStatus].tone} />
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-muted-foreground">
                        {openAssignment ? formatDate(openAssignment.assignedAt) : "—"}
                      </TableCell>
                      {showMoney ? (
                        <TableCell className="text-right tabular-nums">
                          {asset.purchasePrice ? formatMoney(asset.purchasePrice, asset.currency) : "—"}
                        </TableCell>
                      ) : null}
                      <TableCell className="text-right">
                        {canHandover ? (
                          <Button asChild size="sm" variant="outline">
                            <Link href={`/return?asset=${asset.assetTag}`}>Return</Link>
                          </Button>
                        ) : null}
                      </TableCell>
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
          <CardTitle>Handover and return history</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Asset</TableHead>
                <TableHead>Reason</TableHead>
                <TableHead>Assigned</TableHead>
                <TableHead>Returned</TableHead>
                <TableHead>Notes</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {returnedHistory.length === 0 ? (
                <TableEmpty colSpan={5}>Nothing has been returned yet.</TableEmpty>
              ) : (
                returnedHistory.map((assignment) => (
                  <TableRow key={assignment.id}>
                    <TableCell>
                      <Link href={`/assets/${assignment.asset.id}`} className="font-medium text-navy-900 hover:underline">
                        {assignment.asset.assetTag}
                      </Link>
                      <p className="text-xs text-muted-foreground">{assignment.asset.category}</p>
                    </TableCell>
                    <TableCell>
                      <StatusBadge
                        label={ASSIGNMENT_REASON[assignment.assignmentReason].label}
                        tone={ASSIGNMENT_REASON[assignment.assignmentReason].tone}
                      />
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-muted-foreground">{formatDate(assignment.assignedAt)}</TableCell>
                    <TableCell className="whitespace-nowrap text-muted-foreground">{formatDate(assignment.returnedAt)}</TableCell>
                    <TableCell className="max-w-[320px] text-xs text-muted-foreground">{assignment.notes ?? "—"}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </>
  );
}
