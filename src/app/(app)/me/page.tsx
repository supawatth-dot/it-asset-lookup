import { Boxes, ShieldCheck } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/empty-state";
import { StatusBadge } from "@/components/status-badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { requireUser } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { ASSET_STATUS, ASSIGNMENT_REASON, CHECKLIST_ITEM_STATUS, CONDITION_GRADE, RETURN_PROGRESS } from "@/lib/constants";
import { formatDate } from "@/lib/format";
import { ConfirmReceiptForm, HandBackForm } from "./confirm-forms";

export const dynamic = "force-dynamic";

function accessoryList(value: unknown): string[] {
  return Array.isArray(value) ? value.map(String) : [];
}

export default async function MyAssetsPage() {
  const user = await requireUser();

  if (!user.employeeId) {
    return (
      <>
        <PageHeader title="My assets" description="Equipment issued to you." />
        <EmptyState
          icon={ShieldCheck}
          title="Your account is not linked to an employee record"
          description="Ask IT to link your login to your employee profile so your equipment shows up here."
        />
      </>
    );
  }

  const [assignments, offboarding] = await Promise.all([
    prisma.assetAssignment.findMany({
      where: { employeeId: user.employeeId },
      include: { asset: true },
      orderBy: [{ returnedAt: "asc" }, { assignedAt: "desc" }],
    }),
    prisma.hrRequest.findFirst({
      where: { employeeId: user.employeeId, requestType: "offboarding", status: { notIn: ["completed", "cancelled"] } },
      include: { items: { include: { asset: true } } },
    }),
  ]);

  const open = assignments.filter((assignment) => assignment.returnedAt === null);
  const past = assignments.filter((assignment) => assignment.returnedAt !== null);

  return (
    <>
      <PageHeader
        title="My assets"
        description="Everything currently issued to you, and what you have returned. Confirm receipt so the record matches what you actually hold."
      />

      {offboarding ? (
        <Card className="border-amber-300 bg-amber-50/60">
          <CardHeader>
            <CardTitle className="flex flex-wrap items-center gap-3">
              Equipment to return before you leave
              {offboarding.returnProgress ? (
                <StatusBadge
                  label={RETURN_PROGRESS[offboarding.returnProgress].label}
                  tone={RETURN_PROGRESS[offboarding.returnProgress].tone}
                />
              ) : null}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <p className="text-navy-800">Last working date {formatDate(offboarding.lastWorkingDate)}.</p>
            <ul className="space-y-1.5">
              {offboarding.items.map((item) => (
                <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-white/70 px-3 py-2">
                  <span className="text-navy-900">{item.description ?? item.category}</span>
                  <StatusBadge label={CHECKLIST_ITEM_STATUS[item.status].label} tone={CHECKLIST_ITEM_STATUS[item.status].tone} />
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>Currently issued to me ({open.length})</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {open.length === 0 ? (
            <EmptyState icon={Boxes} title="Nothing is issued to you" description="Equipment appears here as soon as IT hands it over." />
          ) : (
            <ul className="divide-y divide-border">
              {open.map((assignment) => (
                <li key={assignment.id} className="space-y-2 px-5 py-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-medium text-navy-900">
                        {assignment.asset.assetTag} · {[assignment.asset.brand, assignment.asset.model].filter(Boolean).join(" ") || assignment.asset.category}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {assignment.asset.category} · Serial {assignment.asset.serialNumber ?? "—"} · Issued{" "}
                        {formatDate(assignment.assignedAt)} · {ASSIGNMENT_REASON[assignment.assignmentReason].label}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Accessories: {accessoryList(assignment.accessoriesGiven).join(", ") || "none recorded"}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Condition at handover:{" "}
                        {assignment.handoverCondition ? CONDITION_GRADE[assignment.handoverCondition].label : "—"}
                      </p>
                    </div>
                    <StatusBadge
                      label={ASSET_STATUS[assignment.asset.currentStatus].label}
                      tone={ASSET_STATUS[assignment.asset.currentStatus].tone}
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-4">
                    {assignment.signedByEmployeeAt ? (
                      <StatusBadge label={`Signed ${formatDate(assignment.signedByEmployeeAt)}`} tone="available" />
                    ) : (
                      <ConfirmReceiptForm assignmentId={assignment.id} />
                    )}
                    <HandBackForm assignmentId={assignment.id} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      {past.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle>Returned ({past.length})</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <ul className="divide-y divide-border">
              {past.map((assignment) => (
                <li key={assignment.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 text-sm">
                  <div className="min-w-0">
                    <p className="font-medium text-navy-900">{assignment.asset.assetTag}</p>
                    <p className="text-xs text-muted-foreground">
                      {assignment.asset.category} · held {formatDate(assignment.assignedAt)} → {formatDate(assignment.returnedAt)}
                    </p>
                  </div>
                  <StatusBadge
                    label={assignment.returnCondition ? `Returned — ${CONDITION_GRADE[assignment.returnCondition].label}` : "Returned"}
                    tone="available"
                  />
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      ) : null}
    </>
  );
}
