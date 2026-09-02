"use client";

import { useActionState, useMemo, useState } from "react";
import { AlertCircle, Check, ChevronLeft, ChevronRight, Search } from "lucide-react";
import type { AssetStatus } from "@prisma/client";
import { cn } from "@/lib/utils";
import { ACCESSORY_OPTIONS, ASSIGNMENT_REASON, CONDITION_GRADE } from "@/lib/constants";
import { formatMoney } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { SubmitButton } from "@/components/submit-button";
import { submitHandover, type HandoverState } from "./actions";

export type WizardEmployee = {
  id: string;
  fullName: string;
  employeeCode: string;
  department: string | null;
  costCenter: string | null;
  jobTitle: string | null;
};

export type WizardAsset = {
  id: string;
  assetTag: string;
  category: string;
  brand: string | null;
  model: string | null;
  serialNumber: string | null;
  currentStatus: AssetStatus;
  purchasePrice: string | null;
  currency: string;
};

export type WizardKit = {
  id: string;
  name: string;
  items: { category: string; quantity: number; isMandatory: boolean }[];
};

const STEPS = ["Employee", "Assets", "Accessories & condition", "Review"] as const;

export function HandoverWizard({
  employees,
  assets,
  kits,
  showMoney,
  initialEmployeeId,
  initialAssetId,
}: {
  employees: WizardEmployee[];
  assets: WizardAsset[];
  kits: WizardKit[];
  showMoney: boolean;
  initialEmployeeId?: string;
  initialAssetId?: string;
}) {
  const [step, setStep] = useState(initialEmployeeId ? 1 : 0);
  const [employeeId, setEmployeeId] = useState(initialEmployeeId ?? "");
  const [assetIds, setAssetIds] = useState<string[]>(initialAssetId ? [initialAssetId] : []);
  const [accessories, setAccessories] = useState<string[]>(["Power adapter / charger"]);
  const [employeeQuery, setEmployeeQuery] = useState("");
  const [assetQuery, setAssetQuery] = useState("");
  const [kitId, setKitId] = useState("");
  const [state, formAction] = useActionState<HandoverState, FormData>(submitHandover, {});

  const employee = employees.find((row) => row.id === employeeId);
  const selectedAssets = useMemo(() => assets.filter((asset) => assetIds.includes(asset.id)), [assets, assetIds]);
  const kit = kits.find((row) => row.id === kitId);

  const filteredEmployees = useMemo(() => {
    const q = employeeQuery.trim().toLowerCase();
    if (!q) return employees.slice(0, 40);
    return employees
      .filter((row) =>
        [row.fullName, row.employeeCode, row.department, row.jobTitle].filter(Boolean).join(" ").toLowerCase().includes(q),
      )
      .slice(0, 40);
  }, [employees, employeeQuery]);

  const filteredAssets = useMemo(() => {
    const q = assetQuery.trim().toLowerCase();
    let rows = assets;
    if (kit) {
      const categories = new Set(kit.items.map((item) => item.category.toLowerCase()));
      rows = rows.filter((asset) => categories.has(asset.category.toLowerCase()));
    }
    if (q) {
      rows = rows.filter((asset) =>
        [asset.assetTag, asset.serialNumber, asset.brand, asset.model, asset.category]
          .filter(Boolean)
          .join(" ")
          .toLowerCase()
          .includes(q),
      );
    }
    return rows.slice(0, 80);
  }, [assets, assetQuery, kit]);

  const canContinue = step === 0 ? Boolean(employeeId) : step === 1 ? assetIds.length > 0 : true;

  function toggleAsset(id: string) {
    setAssetIds((current) => (current.includes(id) ? current.filter((value) => value !== id) : [...current, id]));
  }

  function toggleAccessory(value: string) {
    setAccessories((current) => (current.includes(value) ? current.filter((item) => item !== value) : [...current, value]));
  }

  return (
    <form action={formAction} className="space-y-5">
      <ol className="flex flex-wrap items-center gap-x-2 gap-y-2 text-sm">
        {STEPS.map((label, index) => (
          <li key={label} className="flex items-center gap-2">
            <span
              className={cn(
                "grid h-6 w-6 place-items-center rounded-full text-xs font-semibold",
                index < step ? "bg-emerald-600 text-white" : index === step ? "bg-navy-800 text-white" : "bg-muted text-muted-foreground",
              )}
            >
              {index < step ? <Check className="h-3.5 w-3.5" /> : index + 1}
            </span>
            <span className={cn("whitespace-nowrap", index === step ? "font-medium text-navy-900" : "text-muted-foreground")}>
              {label}
            </span>
            {index < STEPS.length - 1 ? <ChevronRight className="h-4 w-4 text-navy-300" /> : null}
          </li>
        ))}
      </ol>

      {state.error ? (
        <p className="flex items-start gap-2 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          {state.error}
        </p>
      ) : null}

      {/* Step 1 — employee -------------------------------------------------- */}
      <div className={step === 0 ? "block" : "hidden"}>
        <Card>
          <CardContent className="space-y-3 p-5">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={employeeQuery}
                onChange={(event) => setEmployeeQuery(event.target.value)}
                placeholder="Search by name, employee ID, department or job title…"
                className="pl-9"
              />
            </div>
            <ul className="max-h-[360px] space-y-1.5 overflow-y-auto pr-1">
              {filteredEmployees.map((row) => (
                <li key={row.id}>
                  <button
                    type="button"
                    onClick={() => setEmployeeId(row.id)}
                    className={cn(
                      "flex w-full items-center justify-between gap-3 rounded-md border px-3 py-2.5 text-left transition-colors",
                      employeeId === row.id ? "border-navy-700 bg-accent" : "border-border hover:bg-muted",
                    )}
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium text-navy-900">{row.fullName}</span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {row.employeeCode} · {row.department ?? "No department"} · {row.costCenter ?? "No cost centre"}
                      </span>
                    </span>
                    {employeeId === row.id ? <Check className="h-4 w-4 shrink-0 text-navy-700" /> : null}
                  </button>
                </li>
              ))}
              {filteredEmployees.length === 0 ? (
                <li className="py-6 text-center text-sm text-muted-foreground">No active employee matches that search.</li>
              ) : null}
            </ul>
          </CardContent>
        </Card>
      </div>

      {/* Step 2 — assets ---------------------------------------------------- */}
      <div className={step === 1 ? "block" : "hidden"}>
        <Card>
          <CardContent className="space-y-3 p-5">
            <div className="grid gap-2 sm:grid-cols-[1fr_240px]">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={assetQuery}
                  onChange={(event) => setAssetQuery(event.target.value)}
                  placeholder="Search available stock…"
                  className="pl-9"
                />
              </div>
              <Select value={kitId} onChange={(event) => setKitId(event.target.value)} aria-label="Asset kit template">
                <option value="">No kit filter</option>
                {kits.map((row) => (
                  <option key={row.id} value={row.id}>
                    {row.name}
                  </option>
                ))}
              </Select>
            </div>

            {kit ? (
              <p className="rounded-md border border-navy-200 bg-accent px-3 py-2 text-xs text-navy-800">
                <strong>{kit.name}</strong> expects{" "}
                {kit.items.map((item) => `${item.quantity}× ${item.category}${item.isMandatory ? "" : " (optional)"}`).join(", ")}. Adjust the
                selection freely — the template is a starting point, not a rule.
              </p>
            ) : null}

            <ul className="max-h-[360px] space-y-1.5 overflow-y-auto pr-1">
              {filteredAssets.map((asset) => {
                const selected = assetIds.includes(asset.id);
                return (
                  <li key={asset.id}>
                    <button
                      type="button"
                      onClick={() => toggleAsset(asset.id)}
                      className={cn(
                        "flex w-full items-center justify-between gap-3 rounded-md border px-3 py-2.5 text-left transition-colors",
                        selected ? "border-navy-700 bg-accent" : "border-border hover:bg-muted",
                      )}
                    >
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-medium text-navy-900">
                          {asset.assetTag} · {[asset.brand, asset.model].filter(Boolean).join(" ") || asset.category}
                        </span>
                        <span className="block truncate text-xs text-muted-foreground">
                          {asset.category}
                          {asset.serialNumber ? ` · SN ${asset.serialNumber}` : ""}
                          {showMoney && asset.purchasePrice ? ` · ${formatMoney(asset.purchasePrice, asset.currency)}` : ""}
                        </span>
                      </span>
                      {selected ? <Check className="h-4 w-4 shrink-0 text-navy-700" /> : null}
                    </button>
                  </li>
                );
              })}
              {filteredAssets.length === 0 ? (
                <li className="py-6 text-center text-sm text-muted-foreground">
                  No available asset matches. Only assets in <em>available</em> or <em>reserved</em> state can be handed over.
                </li>
              ) : null}
            </ul>
          </CardContent>
        </Card>
      </div>

      {/* Step 3 — accessories & condition ----------------------------------- */}
      <div className={step === 2 ? "block" : "hidden"}>
        <Card>
          <CardContent className="grid gap-5 p-5 lg:grid-cols-2">
            <fieldset className="space-y-2">
              <legend className="mb-2 text-sm font-medium text-navy-900">Accessories handed over</legend>
              <div className="grid gap-2 sm:grid-cols-2">
                {ACCESSORY_OPTIONS.map((option) => (
                  <label key={option} className="flex items-center gap-2.5 rounded-md border border-border px-3 py-2 text-sm">
                    <Checkbox checked={accessories.includes(option)} onCheckedChange={() => toggleAccessory(option)} />
                    <span className="text-navy-800">{option}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            <div className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="handoverCondition">Condition at handover</Label>
                <Select id="handoverCondition" name="handoverCondition" defaultValue="good">
                  {Object.entries(CONDITION_GRADE).map(([value, display]) => (
                    <option key={value} value={value}>
                      {display.label}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="assignmentReason">Reason for the handover</Label>
                <Select id="assignmentReason" name="assignmentReason" defaultValue="onboarding">
                  {Object.entries(ASSIGNMENT_REASON).map(([value, display]) => (
                    <option key={value} value={value}>
                      {display.label}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="notes">Notes</Label>
                <Textarea id="notes" name="notes" placeholder="Anything the record should carry — visible marks, agreed return date, ticket reference…" />
              </div>
              <label className="flex items-start gap-2.5 rounded-md border border-border px-3 py-2.5 text-sm">
                <Checkbox name="signedByEmployee" value="on" defaultChecked />
                <span className="text-navy-800">
                  The employee has signed for the equipment
                  <span className="block text-xs text-muted-foreground">
                    Leave unticked to record the handover as pending the employee&apos;s signature.
                  </span>
                </span>
              </label>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Step 4 — review ---------------------------------------------------- */}
      <div className={step === 3 ? "block" : "hidden"}>
        <Card>
          <CardContent className="space-y-4 p-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <p className="text-xs uppercase tracking-wide text-muted-foreground">Receiving employee</p>
                <p className="text-sm font-medium text-navy-900">{employee?.fullName ?? "—"}</p>
                <p className="text-xs text-muted-foreground">
                  {employee?.employeeCode} · {employee?.department ?? "—"} · {employee?.costCenter ?? "—"}
                </p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wide text-muted-foreground">Accessories</p>
                <p className="text-sm text-navy-900">{accessories.length ? accessories.join(", ") : "None"}</p>
              </div>
            </div>

            <div>
              <p className="mb-2 text-xs uppercase tracking-wide text-muted-foreground">
                Equipment ({selectedAssets.length})
              </p>
              <ul className="divide-y divide-border rounded-md border border-border">
                {selectedAssets.map((asset) => (
                  <li key={asset.id} className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
                    <span className="min-w-0">
                      <span className="block truncate font-medium text-navy-900">{asset.assetTag}</span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {asset.category} · {[asset.brand, asset.model].filter(Boolean).join(" ")}
                      </span>
                    </span>
                    {showMoney && asset.purchasePrice ? (
                      <span className="shrink-0 tabular-nums text-xs text-muted-foreground">
                        {formatMoney(asset.purchasePrice, asset.currency)}
                      </span>
                    ) : null}
                  </li>
                ))}
                {selectedAssets.length === 0 ? (
                  <li className="px-3 py-6 text-center text-sm text-muted-foreground">No asset selected.</li>
                ) : null}
              </ul>
            </div>

            <p className="rounded-md border border-navy-200 bg-accent px-3 py-2 text-xs text-navy-800">
              Confirming writes the assignment, moves each asset to <strong>assigned</strong> and appends an audit event — all in one
              database transaction. A printable handover form is produced next.
            </p>
          </CardContent>
        </Card>
      </div>

      <input type="hidden" name="employeeId" value={employeeId} />
      {assetIds.map((id) => (
        <input key={id} type="hidden" name="assetIds" value={id} />
      ))}
      {accessories.map((value) => (
        <input key={value} type="hidden" name="accessories" value={value} />
      ))}

      <div className="flex items-center justify-between gap-3">
        <Button type="button" variant="outline" onClick={() => setStep((value) => Math.max(value - 1, 0))} disabled={step === 0}>
          <ChevronLeft className="h-4 w-4" /> Back
        </Button>

        {step < STEPS.length - 1 ? (
          <Button type="button" onClick={() => setStep((value) => value + 1)} disabled={!canContinue}>
            Continue <ChevronRight className="h-4 w-4" />
          </Button>
        ) : (
          <SubmitButton disabled={!employeeId || assetIds.length === 0}>Confirm handover</SubmitButton>
        )}
      </div>
    </form>
  );
}
