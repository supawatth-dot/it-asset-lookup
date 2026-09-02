import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Printer } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableEmpty, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { requireUser } from "@/lib/auth/session";
import { can, canSeeMoney } from "@/lib/auth/rbac";
import { getAssetDetail } from "@/lib/services/queries";
import { assetQrSvg } from "@/lib/qr";
import {
  ASSET_STATUS,
  ASSIGNMENT_REASON,
  CONDITION_GRADE,
  EVENT_TYPE,
  REPAIR_STATUS,
  WARRANTY_WARNING_DAYS,
} from "@/lib/constants";
import { formatDate, formatDateTime, formatMoney, warrantyState } from "@/lib/format";
import { StatusForm } from "./status-form";

export const dynamic = "force-dynamic";

function accessoryList(value: unknown): string[] {
  return Array.isArray(value) ? value.map(String) : [];
}

export default async function AssetDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const asset = await getAssetDetail(user, id);
  if (!asset) notFound();

  const showMoney = canSeeMoney(user);
  const canWrite = can(user, "asset:write");
  const qr = await assetQrSvg(asset.id, asset.assetTag);
  const warranty = warrantyState(asset.warrantyExpiryDate, WARRANTY_WARNING_DAYS);
  const openAssignment = asset.assignments.find((assignment) => assignment.returnedAt === null);

  const facts: Array<[string, React.ReactNode]> = [
    ["Serial number", asset.serialNumber ?? "—"],
    ["Category", asset.category],
    ["Subcategory", asset.subcategory ?? "—"],
    ["Brand", asset.brand ?? "—"],
    ["Model", asset.model ?? "—"],
    ["Specification", asset.specification ?? "—"],
    ["Condition", <StatusBadge key="c" label={CONDITION_GRADE[asset.conditionGrade].label} tone={CONDITION_GRADE[asset.conditionGrade].tone} />],
    ["Supplier", asset.supplier ?? "—"],
    ["Warranty expiry", asset.warrantyExpiryDate ? `${formatDate(asset.warrantyExpiryDate)} · ${warranty.label}` : "—"],
    ["Department", asset.currentDepartment ?? "—"],
    ["Cost centre", asset.currentCostCenter ?? "—"],
    ["TOPdesk ID", asset.topdeskId ?? "—"],
    ["Imported at", asset.importedAt ? formatDateTime(asset.importedAt) : "Not imported"],
    ["Source file", asset.importBatch?.sourceFileName ?? "—"],
  ];

  if (showMoney) {
    facts.splice(9, 0,
      ["Purchase date", formatDate(asset.purchaseDate)],
      ["Purchase price", asset.purchasePrice ? formatMoney(asset.purchasePrice, asset.currency) : "—"],
      ["Finance asset number", asset.financeAssetNumber ?? "—"],
    );
  }

  return (
    <>
      <div className="no-print">
        <Button asChild variant="ghost" size="sm" className="-ml-2 mb-1">
          <Link href="/assets">
            <ArrowLeft className="h-4 w-4" /> Back to register
          </Link>
        </Button>
      </div>

      <PageHeader
        title={asset.assetTag}
        description={[asset.brand, asset.model, asset.specification].filter(Boolean).join(" · ") || asset.category}
        actions={
          <>
            <StatusBadge label={ASSET_STATUS[asset.currentStatus].label} tone={ASSET_STATUS[asset.currentStatus].tone} />
            {canWrite && asset.currentStatus === "assigned" ? (
              <Button asChild size="sm" variant="outline" className="no-print">
                <Link href={`/return?asset=${asset.assetTag}`}>Record return</Link>
              </Button>
            ) : null}
            {canWrite && (asset.currentStatus === "available" || asset.currentStatus === "reserved") ? (
              <Button asChild size="sm" className="no-print">
                <Link href={`/handover?asset=${asset.id}`}>Hand over</Link>
              </Button>
            ) : null}
          </>
        }
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Asset details</CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="grid grid-cols-1 gap-x-8 gap-y-3 sm:grid-cols-2">
              {facts.map(([label, value]) => (
                <div key={label} className="flex flex-col gap-0.5 border-b border-border/70 pb-2 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                  <dt className="text-xs uppercase tracking-wide text-muted-foreground">{label}</dt>
                  <dd className="text-sm text-navy-900 sm:text-right">{value}</dd>
                </div>
              ))}
            </dl>
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Current holder</CardTitle>
            </CardHeader>
            <CardContent>
              {asset.currentEmployee ? (
                <div className="space-y-2 text-sm">
                  <Link href={`/employees/${asset.currentEmployee.id}`} className="block font-medium text-navy-900 hover:underline">
                    {asset.currentEmployee.fullName}
                  </Link>
                  <p className="text-muted-foreground">
                    {asset.currentEmployee.employeeCode}
                    {asset.currentEmployee.jobTitle ? ` · ${asset.currentEmployee.jobTitle}` : ""}
                  </p>
                  <p className="text-muted-foreground">
                    {asset.currentEmployee.department ?? "—"} · {asset.currentEmployee.costCenter ?? "—"}
                  </p>
                  {openAssignment ? (
                    <p className="text-xs text-muted-foreground">
                      Held since {formatDate(openAssignment.assignedAt)} · {ASSIGNMENT_REASON[openAssignment.assignmentReason].label}
                    </p>
                  ) : null}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">Not currently assigned to anyone.</p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Device label</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center gap-4">
                <div className="shrink-0 rounded-md border border-border bg-white p-2" dangerouslySetInnerHTML={{ __html: qr }} />
                <div className="min-w-0 text-sm">
                  <p className="font-mono font-medium text-navy-900">{asset.assetTag}</p>
                  <p className="truncate text-xs text-muted-foreground">{asset.serialNumber ?? "No serial"}</p>
                  <p className="mt-1 text-xs text-muted-foreground">Scan to open this asset record.</p>
                </div>
              </div>
              <Button asChild variant="outline" size="sm" className="no-print">
                <Link href={`/assets/${asset.id}/label`}>
                  <Printer className="h-4 w-4" /> Printable label
                </Link>
              </Button>
            </CardContent>
          </Card>

          {canWrite ? (
            <Card className="no-print">
              <CardHeader>
                <CardTitle>Change status</CardTitle>
              </CardHeader>
              <CardContent>
                <StatusForm
                  assetId={asset.id}
                  disabledReason={
                    asset.currentStatus === "assigned"
                      ? "This asset is assigned. Record the return before changing its status."
                      : undefined
                  }
                />
              </CardContent>
            </Card>
          ) : null}
        </div>
      </div>

      <Tabs defaultValue="assignments">
        <TabsList>
          <TabsTrigger value="assignments">Handover history ({asset.assignments.length})</TabsTrigger>
          <TabsTrigger value="repairs">Repairs ({asset.repairs.length})</TabsTrigger>
          <TabsTrigger value="audit">Audit log ({asset.events.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="assignments">
          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Employee</TableHead>
                    <TableHead>Reason</TableHead>
                    <TableHead>Assigned</TableHead>
                    <TableHead>Returned</TableHead>
                    <TableHead>Condition out → in</TableHead>
                    <TableHead>Accessories</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {asset.assignments.length === 0 ? (
                    <TableEmpty colSpan={6}>This asset has never been handed out.</TableEmpty>
                  ) : (
                    asset.assignments.map((assignment) => (
                      <TableRow key={assignment.id}>
                        <TableCell>
                          <Link href={`/employees/${assignment.employee.id}`} className="font-medium text-navy-900 hover:underline">
                            {assignment.employee.fullName}
                          </Link>
                          <p className="text-xs text-muted-foreground">{assignment.employee.employeeCode}</p>
                        </TableCell>
                        <TableCell>
                          <StatusBadge
                            label={ASSIGNMENT_REASON[assignment.assignmentReason].label}
                            tone={ASSIGNMENT_REASON[assignment.assignmentReason].tone}
                          />
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-muted-foreground">{formatDate(assignment.assignedAt)}</TableCell>
                        <TableCell className="whitespace-nowrap">
                          {assignment.returnedAt ? (
                            <span className="text-muted-foreground">{formatDate(assignment.returnedAt)}</span>
                          ) : (
                            <StatusBadge label="Still held" tone="assigned" />
                          )}
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                          {assignment.handoverCondition ? CONDITION_GRADE[assignment.handoverCondition].label : "—"} →{" "}
                          {assignment.returnCondition ? CONDITION_GRADE[assignment.returnCondition].label : "—"}
                        </TableCell>
                        <TableCell className="max-w-[240px] text-xs text-muted-foreground">
                          {accessoryList(assignment.accessoriesGiven).join(", ") || "—"}
                          {assignment.returnedAt ? (
                            <span className="block">Returned: {accessoryList(assignment.accessoriesReturned).join(", ") || "none"}</span>
                          ) : null}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="repairs">
          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Ticket</TableHead>
                    <TableHead>Vendor</TableHead>
                    <TableHead>Issue</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Sent</TableHead>
                    <TableHead>Returned</TableHead>
                    {showMoney ? <TableHead className="text-right">Cost</TableHead> : null}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {asset.repairs.length === 0 ? (
                    <TableEmpty colSpan={showMoney ? 7 : 6}>No repair has been recorded.</TableEmpty>
                  ) : (
                    asset.repairs.map((repair) => (
                      <TableRow key={repair.id}>
                        <TableCell className="font-mono text-xs">{repair.ticketReference ?? "—"}</TableCell>
                        <TableCell>{repair.vendor ?? "—"}</TableCell>
                        <TableCell className="max-w-[280px] text-sm text-muted-foreground">{repair.issueDescription ?? "—"}</TableCell>
                        <TableCell>
                          <StatusBadge label={REPAIR_STATUS[repair.repairStatus].label} tone={REPAIR_STATUS[repair.repairStatus].tone} />
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-muted-foreground">{formatDate(repair.sentDate)}</TableCell>
                        <TableCell className="whitespace-nowrap text-muted-foreground">{formatDate(repair.returnedDate)}</TableCell>
                        {showMoney ? (
                          <TableCell className="text-right tabular-nums">
                            {repair.repairCost ? formatMoney(repair.repairCost, asset.currency) : "—"}
                          </TableCell>
                        ) : null}
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="audit">
          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>When</TableHead>
                    <TableHead>Event</TableHead>
                    <TableHead>Performed by</TableHead>
                    <TableHead>Change</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {asset.events.length === 0 ? (
                    <TableEmpty colSpan={4}>No audit entries.</TableEmpty>
                  ) : (
                    asset.events.map((event) => (
                      <TableRow key={event.id}>
                        <TableCell className="whitespace-nowrap text-xs text-muted-foreground">{formatDateTime(event.eventAt)}</TableCell>
                        <TableCell>
                          <StatusBadge label={EVENT_TYPE[event.eventType].label} tone={EVENT_TYPE[event.eventType].tone} />
                        </TableCell>
                        <TableCell className="max-w-[200px] truncate text-xs text-muted-foreground">{event.performedBy ?? "—"}</TableCell>
                        <TableCell className="max-w-[420px]">
                          {event.remarks ? <p className="text-xs text-navy-800">{event.remarks}</p> : null}
                          {event.newValue ? (
                            <pre className="mt-1 overflow-x-auto rounded bg-muted p-2 font-mono text-[11px] leading-relaxed text-muted-foreground">
                              {JSON.stringify(event.newValue, null, 0)}
                            </pre>
                          ) : null}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </>
  );
}
