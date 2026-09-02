import Link from "next/link";
import { redirect } from "next/navigation";
import { CheckCircle2, QrCode, Search } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/empty-state";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { requireUser } from "@/lib/auth/session";
import { can } from "@/lib/auth/rbac";
import { prisma } from "@/lib/prisma";
import { listAssignedAssets } from "@/lib/services/queries";
import { ASSIGNMENT_REASON, CONDITION_GRADE } from "@/lib/constants";
import { formatDate } from "@/lib/format";
import { ReturnForm } from "./return-form";

export const dynamic = "force-dynamic";

function accessoryList(value: unknown): string[] {
  return Array.isArray(value) ? value.map(String) : [];
}

export default async function ReturnPage({
  searchParams,
}: {
  searchParams: Promise<{ asset?: string; q?: string; done?: string }>;
}) {
  const user = await requireUser();
  if (!can(user, "assignment:write")) redirect("/dashboard");

  const params = await searchParams;

  const selected = params.asset
    ? await prisma.asset.findFirst({
        where: { assetTag: { equals: params.asset, mode: "insensitive" }, currentStatus: "assigned" },
        include: {
          currentEmployee: true,
          assignments: { where: { returnedAt: null }, orderBy: { assignedAt: "desc" }, take: 1 },
        },
      })
    : null;

  const candidates = selected ? [] : await listAssignedAssets(params.q);

  return (
    <>
      <PageHeader
        title="Return"
        description="Take equipment back into IT stock. The open assignment is closed, the asset state is updated and the audit trail is appended in one transaction."
      />

      {params.done ? (
        <p className="flex items-center gap-2 rounded-md border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {params.done} was returned successfully.
        </p>
      ) : null}

      {selected ? (
        <>
          <Card>
            <CardHeader>
              <CardTitle className="flex flex-wrap items-center gap-3">
                {selected.assetTag}
                <StatusBadge label="Currently assigned" tone="assigned" />
              </CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
              <Field label="Equipment" value={[selected.brand, selected.model].filter(Boolean).join(" ") || selected.category} />
              <Field label="Serial number" value={selected.serialNumber ?? "—"} />
              <Field
                label="Held by"
                value={selected.currentEmployee ? `${selected.currentEmployee.fullName} (${selected.currentEmployee.employeeCode})` : "—"}
              />
              <Field
                label="Held since"
                value={
                  selected.assignments[0]
                    ? `${formatDate(selected.assignments[0].assignedAt)} · ${ASSIGNMENT_REASON[selected.assignments[0].assignmentReason].label}`
                    : "—"
                }
              />
              <Field
                label="Condition at handover"
                value={
                  selected.assignments[0]?.handoverCondition
                    ? CONDITION_GRADE[selected.assignments[0].handoverCondition].label
                    : "—"
                }
              />
              <Field
                label="Accessories issued"
                value={accessoryList(selected.assignments[0]?.accessoriesGiven).join(", ") || "None recorded"}
              />
            </CardContent>
          </Card>

          <ReturnForm
            assetId={selected.id}
            assetTag={selected.assetTag}
            accessoriesGiven={accessoryList(selected.assignments[0]?.accessoriesGiven)}
          />

          <Button asChild variant="ghost" size="sm">
            <Link href="/return">Choose a different asset</Link>
          </Button>
        </>
      ) : (
        <>
          <Card>
            <CardContent className="space-y-3 p-5">
              <p className="flex items-start gap-2 text-sm text-muted-foreground">
                <QrCode className="mt-0.5 h-4 w-4 shrink-0" />
                Scan the QR sticker with a phone to open the asset page, then choose <strong className="mx-1">Record return</strong>. Or find
                the asset by tag, serial or holder below.
              </p>
              <form className="flex gap-2" action="/return">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input name="q" defaultValue={params.q ?? ""} placeholder="Asset tag, serial number or employee name…" className="pl-9" />
                </div>
                <Button type="submit" variant="secondary">
                  Search
                </Button>
              </form>
            </CardContent>
          </Card>

          {candidates.length === 0 ? (
            <EmptyState
              icon={QrCode}
              title="No assigned asset matches"
              description="Only assets that are currently assigned can be returned."
            />
          ) : (
            <Card>
              <CardContent className="p-0">
                <ul className="divide-y divide-border">
                  {candidates.map((asset) => (
                    <li key={asset.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                      <div className="min-w-0">
                        <p className="font-medium text-navy-900">{asset.assetTag}</p>
                        <p className="truncate text-xs text-muted-foreground">
                          {asset.category}
                          {asset.model ? ` · ${asset.model}` : ""} · held by {asset.currentEmployee?.fullName ?? "—"}
                          {asset.currentEmployee?.department ? ` (${asset.currentEmployee.department})` : ""}
                        </p>
                      </div>
                      <Button asChild size="sm">
                        <Link href={`/return?asset=${encodeURIComponent(asset.assetTag)}`}>Start return</Link>
                      </Button>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}
        </>
      )}
    </>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="text-navy-900">{value}</p>
    </div>
  );
}
