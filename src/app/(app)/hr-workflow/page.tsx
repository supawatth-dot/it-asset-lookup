import Link from "next/link";
import { redirect } from "next/navigation";
import { ClipboardList, LogOut, UserPlus, ArrowLeftRight } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { StatusBadge } from "@/components/status-badge";
import { EmptyState } from "@/components/empty-state";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth/session";
import { can } from "@/lib/auth/rbac";
import { prisma } from "@/lib/prisma";
import { CHECKLIST_ITEM_STATUS, HR_REQUEST_STATUS, RETURN_PROGRESS } from "@/lib/constants";
import { formatDate } from "@/lib/format";
import { ChecklistItemForm, OffboardingForm, OnboardingForm, TransferForm } from "./forms";

export const dynamic = "force-dynamic";

export default async function HrWorkflowPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const user = await requireUser();
  if (!can(user, "hr:write") && !can(user, "asset:write")) redirect("/dashboard");

  const params = await searchParams;
  const tab = ["onboarding", "transfer", "offboarding"].includes(params.tab ?? "") ? params.tab! : "offboarding";
  const canWriteHr = can(user, "hr:write");
  const canWriteAsset = can(user, "asset:write");

  const [employees, kits, requests] = await Promise.all([
    prisma.employee.findMany({ orderBy: { fullName: "asc" } }),
    prisma.assetKit.findMany({ where: { isActive: true }, orderBy: { name: "asc" } }),
    prisma.hrRequest.findMany({
      include: { employee: true, assetKit: true, items: { include: { asset: true } } },
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
  ]);

  const activeEmployees = employees
    .filter((employee) => employee.employmentStatus !== "resigned")
    .map((employee) => ({
      id: employee.id,
      label: `${employee.fullName} (${employee.employeeCode})`,
      hint: [employee.department, employee.costCenter].filter(Boolean).join(" / "),
    }));

  const byType = (type: "onboarding" | "transfer" | "offboarding") => requests.filter((request) => request.requestType === type);

  return (
    <>
      <PageHeader
        title="HR lifecycle workflow"
        description="Onboarding, department transfers and offboarding — each one connected to the equipment the employee actually holds."
      />

      <Tabs defaultValue={tab}>
        <TabsList>
          <TabsTrigger value="onboarding">Onboarding ({byType("onboarding").length})</TabsTrigger>
          <TabsTrigger value="transfer">Transfer ({byType("transfer").length})</TabsTrigger>
          <TabsTrigger value="offboarding">Offboarding ({byType("offboarding").length})</TabsTrigger>
        </TabsList>

        {/* ---------------------------------------------------------------- */}
        <TabsContent value="onboarding">
          <div className="grid gap-4 lg:grid-cols-[380px_1fr]">
            {canWriteHr ? (
              <Card>
                <CardHeader>
                  <CardTitle>Raise an onboarding request</CardTitle>
                </CardHeader>
                <CardContent>
                  <OnboardingForm
                    employees={activeEmployees}
                    kits={kits.map((kit) => ({ id: kit.id, label: kit.name }))}
                  />
                </CardContent>
              </Card>
            ) : null}

            <div className="space-y-3">
              {byType("onboarding").length === 0 ? (
                <EmptyState icon={UserPlus} title="No onboarding requests" description="HR raises a request and IT prepares the kit." />
              ) : (
                byType("onboarding").map((request) => (
                  <Card key={request.id}>
                    <CardHeader>
                      <CardTitle className="flex flex-wrap items-center justify-between gap-3">
                        <Link href={`/employees/${request.employeeId}`} className="hover:underline">
                          {request.employee.fullName}
                        </Link>
                        <StatusBadge label={HR_REQUEST_STATUS[request.status].label} tone={HR_REQUEST_STATUS[request.status].tone} />
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3 text-sm">
                      <p className="text-muted-foreground">
                        Starts {formatDate(request.effectiveDate)} · {request.toDepartment ?? "—"} · {request.toCostCenter ?? "—"}
                        {request.assetKit ? ` · Kit: ${request.assetKit.name}` : ""}
                      </p>
                      {request.notes ? <p className="text-navy-800">{request.notes}</p> : null}
                      <ul className="divide-y divide-border rounded-md border border-border">
                        {request.items.map((item) => (
                          <li key={item.id} className="flex items-center justify-between gap-3 px-3 py-2">
                            <span className="text-navy-900">
                              {item.quantity}× {item.category}
                              {item.description ? <span className="text-xs text-muted-foreground"> — {item.description}</span> : null}
                            </span>
                            <StatusBadge label={CHECKLIST_ITEM_STATUS[item.status].label} tone={CHECKLIST_ITEM_STATUS[item.status].tone} />
                          </li>
                        ))}
                        {request.items.length === 0 ? (
                          <li className="px-3 py-3 text-xs text-muted-foreground">No kit selected — IT decides the equipment.</li>
                        ) : null}
                      </ul>
                      {canWriteAsset ? (
                        <Button asChild size="sm">
                          <Link href={`/handover?employee=${request.employeeId}`}>Prepare handover</Link>
                        </Button>
                      ) : null}
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          </div>
        </TabsContent>

        {/* ---------------------------------------------------------------- */}
        <TabsContent value="transfer">
          <div className="grid gap-4 lg:grid-cols-[380px_1fr]">
            {canWriteHr ? (
              <Card>
                <CardHeader>
                  <CardTitle>Record a transfer</CardTitle>
                </CardHeader>
                <CardContent>
                  <TransferForm employees={activeEmployees} />
                </CardContent>
              </Card>
            ) : null}

            <div className="space-y-3">
              {byType("transfer").length === 0 ? (
                <EmptyState
                  icon={ArrowLeftRight}
                  title="No transfers recorded"
                  description="Moving an employee re-tags their equipment so Finance sees the right cost centre."
                />
              ) : (
                byType("transfer").map((request) => (
                  <Card key={request.id}>
                    <CardHeader>
                      <CardTitle className="flex flex-wrap items-center justify-between gap-3">
                        <Link href={`/employees/${request.employeeId}`} className="hover:underline">
                          {request.employee.fullName}
                        </Link>
                        <StatusBadge label={HR_REQUEST_STATUS[request.status].label} tone={HR_REQUEST_STATUS[request.status].tone} />
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2 text-sm">
                      <p className="text-navy-800">
                        {request.fromDepartment ?? "—"} ({request.fromCostCenter ?? "—"}) → <strong>{request.toDepartment}</strong> (
                        {request.toCostCenter})
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Effective {formatDate(request.effectiveDate)} · {request.items.length} asset
                        {request.items.length === 1 ? "" : "s"} re-tagged
                      </p>
                      {request.notes ? <p className="text-navy-800">{request.notes}</p> : null}
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          </div>
        </TabsContent>

        {/* ---------------------------------------------------------------- */}
        <TabsContent value="offboarding">
          <div className="grid gap-4 lg:grid-cols-[380px_1fr]">
            {canWriteHr ? (
              <Card>
                <CardHeader>
                  <CardTitle>Start offboarding</CardTitle>
                </CardHeader>
                <CardContent>
                  <OffboardingForm employees={activeEmployees} />
                </CardContent>
              </Card>
            ) : null}

            <div className="space-y-3">
              {byType("offboarding").length === 0 ? (
                <EmptyState icon={LogOut} title="No offboarding cases" description="Enter a last working date to build the return checklist." />
              ) : (
                byType("offboarding").map((request) => {
                  const outstanding = request.items.filter((item) => item.status === "pending");
                  return (
                    <Card key={request.id} className={outstanding.length ? "border-amber-300" : undefined}>
                      <CardHeader>
                        <CardTitle className="flex flex-wrap items-center justify-between gap-3">
                          <Link href={`/employees/${request.employeeId}`} className="hover:underline">
                            {request.employee.fullName}
                          </Link>
                          {request.returnProgress ? (
                            <StatusBadge
                              label={RETURN_PROGRESS[request.returnProgress].label}
                              tone={RETURN_PROGRESS[request.returnProgress].tone}
                            />
                          ) : null}
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-3 text-sm">
                        <p className="text-muted-foreground">
                          Last working date {formatDate(request.lastWorkingDate)} · {request.fromDepartment ?? "—"} ·{" "}
                          {request.fromCostCenter ?? "—"}
                        </p>
                        {request.notes ? <p className="text-navy-800">{request.notes}</p> : null}

                        <ul className="divide-y divide-border rounded-md border border-border">
                          {request.items.map((item) => (
                            <li key={item.id} className="space-y-2 px-3 py-2.5">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="min-w-0">
                                  {item.asset ? (
                                    <Link href={`/assets/${item.asset.id}`} className="font-medium text-navy-900 hover:underline">
                                      {item.description ?? item.category}
                                    </Link>
                                  ) : (
                                    <span className="font-medium text-navy-900">{item.description ?? item.category}</span>
                                  )}
                                  {item.remarks ? <span className="block text-xs text-muted-foreground">{item.remarks}</span> : null}
                                </span>
                                <div className="flex items-center gap-2">
                                  <StatusBadge
                                    label={CHECKLIST_ITEM_STATUS[item.status].label}
                                    tone={CHECKLIST_ITEM_STATUS[item.status].tone}
                                  />
                                  {canWriteAsset && item.status === "pending" && item.asset ? (
                                    <Button asChild size="sm" variant="outline">
                                      <Link href={`/return?asset=${encodeURIComponent(item.asset.assetTag)}`}>Return</Link>
                                    </Button>
                                  ) : null}
                                </div>
                              </div>
                              {canWriteAsset ? <ChecklistItemForm itemId={item.id} currentStatus={item.status} /> : null}
                            </li>
                          ))}
                          {request.items.length === 0 ? (
                            <li className="px-3 py-3 text-xs text-muted-foreground">The employee held no equipment.</li>
                          ) : null}
                        </ul>

                        {outstanding.length > 0 ? (
                          <p className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                            Finance should not clear this exit: {outstanding.length} item
                            {outstanding.length === 1 ? " is" : "s are"} still outstanding.
                          </p>
                        ) : (
                          <p className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-900">
                            All equipment settled — the exit can be cleared.
                          </p>
                        )}
                      </CardContent>
                    </Card>
                  );
                })
              )}
            </div>
          </div>
        </TabsContent>
      </Tabs>

      {!canWriteHr ? (
        <p className="flex items-center gap-2 text-xs text-muted-foreground">
          <ClipboardList className="h-3.5 w-3.5" /> Your role can act on checklists but cannot raise HR requests.
        </p>
      ) : null}
    </>
  );
}
