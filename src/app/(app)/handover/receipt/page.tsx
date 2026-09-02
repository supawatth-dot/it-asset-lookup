import Link from "next/link";
import { notFound } from "next/navigation";
import { Printer } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { requireUser } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { assetQrSvg } from "@/lib/qr";
import { ASSIGNMENT_REASON, CONDITION_GRADE } from "@/lib/constants";
import { formatDate, formatDateTime } from "@/lib/format";

export const dynamic = "force-dynamic";

/** Printable handover form produced immediately after a confirmed handover. */
export default async function HandoverReceiptPage({
  searchParams,
}: {
  searchParams: Promise<{ ids?: string }>;
}) {
  await requireUser();
  const { ids } = await searchParams;
  const assignmentIds = (ids ?? "").split(",").map((value) => value.trim()).filter(Boolean);
  if (assignmentIds.length === 0) notFound();

  const assignments = await prisma.assetAssignment.findMany({
    where: { id: { in: assignmentIds } },
    include: { asset: true, employee: true },
    orderBy: { asset: { category: "asc" } },
  });
  if (assignments.length === 0) notFound();

  const employee = assignments[0].employee;
  const accessories = new Set<string>();
  for (const assignment of assignments) {
    if (Array.isArray(assignment.accessoriesGiven)) {
      for (const item of assignment.accessoriesGiven) accessories.add(String(item));
    }
  }
  const qrCodes = await Promise.all(assignments.map((assignment) => assetQrSvg(assignment.asset.id, assignment.asset.assetTag)));

  return (
    <>
      <div className="no-print">
        <PageHeader
          title="Handover recorded"
          description={`${assignments.length} asset${assignments.length === 1 ? "" : "s"} issued to ${employee.fullName}.`}
          actions={
            <>
              <Button asChild variant="outline">
                <Link href={`/employees/${employee.id}`}>Open employee view</Link>
              </Button>
              <Button asChild>
                <Link href="/handover">New handover</Link>
              </Button>
            </>
          }
        />
        <p className="mt-3 flex items-center gap-2 text-sm text-muted-foreground">
          <Printer className="h-4 w-4" /> Print this page for the signed copy.
        </p>
      </div>

      <Card className="mx-auto w-full max-w-3xl">
        <CardContent className="space-y-6 p-6">
          <header className="flex items-start justify-between gap-4 border-b border-border pb-4">
            <div>
              <h2 className="text-lg font-semibold text-navy-900">IT Equipment Handover Form</h2>
              <p className="text-sm text-muted-foreground">HAT Asset Lifecycle Hub</p>
            </div>
            <div className="text-right text-xs text-muted-foreground">
              <p>Issued {formatDateTime(assignments[0].assignedAt)}</p>
              <p>Reference {assignments[0].id.slice(0, 8).toUpperCase()}</p>
            </div>
          </header>

          <section className="grid gap-3 sm:grid-cols-2">
            <Field label="Employee" value={employee.fullName} />
            <Field label="Employee ID" value={employee.employeeCode} />
            <Field label="Department" value={employee.department ?? "—"} />
            <Field label="Cost centre" value={employee.costCenter ?? "—"} />
          </section>

          <section>
            <h3 className="mb-2 text-sm font-semibold text-navy-900">Equipment issued</h3>
            <div className="space-y-2">
              {assignments.map((assignment, index) => (
                <div key={assignment.id} className="flex items-start gap-4 rounded-md border border-border p-3">
                  <div className="shrink-0" dangerouslySetInnerHTML={{ __html: qrCodes[index].replace('width="160"', 'width="72"').replace('height="160"', 'height="72"') }} />
                  <div className="min-w-0 flex-1 text-sm">
                    <p className="font-mono font-semibold text-navy-900">{assignment.asset.assetTag}</p>
                    <p className="text-navy-800">
                      {assignment.asset.category}
                      {assignment.asset.brand || assignment.asset.model ? ` · ${[assignment.asset.brand, assignment.asset.model].filter(Boolean).join(" ")}` : ""}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Serial {assignment.asset.serialNumber ?? "—"} · Condition{" "}
                      {assignment.handoverCondition ? CONDITION_GRADE[assignment.handoverCondition].label : "—"} · Reason{" "}
                      {ASSIGNMENT_REASON[assignment.assignmentReason].label}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section>
            <h3 className="mb-1 text-sm font-semibold text-navy-900">Accessories</h3>
            <p className="text-sm text-navy-800">{accessories.size ? [...accessories].join(", ") : "None"}</p>
          </section>

          {assignments[0].notes ? (
            <section>
              <h3 className="mb-1 text-sm font-semibold text-navy-900">Notes</h3>
              <p className="text-sm text-navy-800">{assignments[0].notes}</p>
            </section>
          ) : null}

          <section className="grid gap-8 border-t border-border pt-6 sm:grid-cols-2">
            <SignatureBlock
              role="Received by employee"
              name={employee.fullName}
              date={assignments[0].signedByEmployeeAt ? formatDate(assignments[0].signedByEmployeeAt) : ""}
            />
            <SignatureBlock
              role="Issued by IT"
              name={assignments[0].createdBy ?? ""}
              date={assignments[0].signedByItAt ? formatDate(assignments[0].signedByItAt) : ""}
            />
          </section>

          <p className="text-[11px] leading-relaxed text-muted-foreground">
            The employee confirms receipt of the equipment listed above in the stated condition and undertakes to return it to the IT
            department on request, at transfer, or on the last working day. Loss or damage must be reported to the IT Service Desk
            immediately.
          </p>
        </CardContent>
      </Card>
    </>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="text-sm font-medium text-navy-900">{value}</p>
    </div>
  );
}

function SignatureBlock({ role, name, date }: { role: string; name: string; date: string }) {
  return (
    <div className="space-y-1">
      <div className="h-12 border-b border-navy-400" />
      <p className="text-xs font-medium text-navy-900">{role}</p>
      <p className="text-xs text-muted-foreground">{name}</p>
      <p className="text-xs text-muted-foreground">{date ? `Signed ${date}` : "Date: ____________"}</p>
    </div>
  );
}
