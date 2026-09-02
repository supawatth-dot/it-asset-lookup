"use client";

import { useActionState } from "react";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { SubmitButton } from "@/components/submit-button";
import { startOffboarding, startOnboarding, startTransfer, updateChecklistItem, type HrState } from "./actions";

type Option = { id: string; label: string; hint?: string };

function Feedback({ state }: { state: HrState }) {
  if (state.error) {
    return (
      <p className="flex items-start gap-2 rounded-md border border-red-200 bg-red-50 p-2.5 text-xs text-red-800">
        <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
        {state.error}
      </p>
    );
  }
  if (state.success) {
    return (
      <p className="flex items-start gap-2 rounded-md border border-emerald-200 bg-emerald-50 p-2.5 text-xs text-emerald-800">
        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
        {state.success}
      </p>
    );
  }
  return null;
}

function EmployeePicker({ employees, label }: { employees: Option[]; label: string }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor="employeeId">{label}</Label>
      <Select id="employeeId" name="employeeId" defaultValue="">
        <option value="" disabled>
          Select an employee…
        </option>
        {employees.map((employee) => (
          <option key={employee.id} value={employee.id}>
            {employee.label}
            {employee.hint ? ` — ${employee.hint}` : ""}
          </option>
        ))}
      </Select>
    </div>
  );
}

export function OnboardingForm({ employees, kits }: { employees: Option[]; kits: Option[] }) {
  const [state, formAction] = useActionState<HrState, FormData>(startOnboarding, {});
  return (
    <form action={formAction} className="space-y-4">
      <Feedback state={state} />
      <EmployeePicker employees={employees} label="New starter" />
      <div className="space-y-1.5">
        <Label htmlFor="assetKitId">Standard kit for the role</Label>
        <Select id="assetKitId" name="assetKitId" defaultValue="">
          <option value="">No kit — IT will decide</option>
          {kits.map((kit) => (
            <option key={kit.id} value={kit.id}>
              {kit.label}
            </option>
          ))}
        </Select>
        <p className="text-xs text-muted-foreground">The kit becomes IT&apos;s preparation list. IT can change it before handover.</p>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="effectiveDate">Start date</Label>
        <Input id="effectiveDate" name="effectiveDate" type="date" />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="notes">Notes for IT</Label>
        <Textarea id="notes" name="notes" placeholder="Seating location, special software, shift pattern…" />
      </div>
      <SubmitButton>Raise onboarding request</SubmitButton>
    </form>
  );
}

export function TransferForm({ employees }: { employees: Option[] }) {
  const [state, formAction] = useActionState<HrState, FormData>(startTransfer, {});
  return (
    <form action={formAction} className="space-y-4">
      <Feedback state={state} />
      <EmployeePicker employees={employees} label="Employee moving" />
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="toDepartment">New department</Label>
          <Input id="toDepartment" name="toDepartment" placeholder="Operations" required />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="toCostCenter">New cost centre</Label>
          <Input id="toCostCenter" name="toCostCenter" placeholder="CC-2000" required />
        </div>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="effectiveDate">Effective date</Label>
        <Input id="effectiveDate" name="effectiveDate" type="date" />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="notes">Notes</Label>
        <Textarea id="notes" name="notes" placeholder="Reason for the move, equipment that should follow the employee…" />
      </div>
      <p className="rounded-md border border-navy-200 bg-accent px-3 py-2 text-xs text-navy-800">
        Saving re-tags every asset the employee holds with the new department and cost centre, and writes an audit event per asset so
        Finance can reconcile the change.
      </p>
      <SubmitButton>Record transfer</SubmitButton>
    </form>
  );
}

export function OffboardingForm({ employees }: { employees: Option[] }) {
  const [state, formAction] = useActionState<HrState, FormData>(startOffboarding, {});
  return (
    <form action={formAction} className="space-y-4">
      <Feedback state={state} />
      <EmployeePicker employees={employees} label="Employee leaving" />
      <div className="space-y-1.5">
        <Label htmlFor="lastWorkingDate">Last working date</Label>
        <Input id="lastWorkingDate" name="lastWorkingDate" type="date" required />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="notes">Notes</Label>
        <Textarea id="notes" name="notes" placeholder="Handover arrangements, forwarding address for equipment collection…" />
      </div>
      <p className="rounded-md border border-navy-200 bg-accent px-3 py-2 text-xs text-navy-800">
        The return checklist is built from the assets the employee actually holds right now — not from a template.
      </p>
      <SubmitButton>Create offboarding case</SubmitButton>
    </form>
  );
}

export function ChecklistItemForm({ itemId, currentStatus }: { itemId: string; currentStatus: string }) {
  const [state, formAction] = useActionState<HrState, FormData>(updateChecklistItem, {});
  return (
    <form action={formAction} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="itemId" value={itemId} />
      <Select name="status" defaultValue={currentStatus} className="h-8 w-auto min-w-[140px] text-xs" aria-label="Outcome">
        <option value="pending">Still outstanding</option>
        <option value="lost">Lost</option>
        <option value="damaged">Returned damaged</option>
        <option value="waived">Waived</option>
      </Select>
      <Input name="remarks" placeholder="Remarks" className="h-8 w-auto min-w-[160px] text-xs" />
      <SubmitButton size="sm" variant="outline">
        Save
      </SubmitButton>
      {state.error ? <span className="text-xs text-red-700">{state.error}</span> : null}
    </form>
  );
}
