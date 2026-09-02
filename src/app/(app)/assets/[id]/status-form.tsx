"use client";

import { useActionState } from "react";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { SubmitButton } from "@/components/submit-button";
import { changeStatusAction, type ActionState } from "./actions";

export function StatusForm({ assetId, disabledReason }: { assetId: string; disabledReason?: string }) {
  const [state, formAction] = useActionState<ActionState, FormData>(changeStatusAction, {});

  return (
    <form action={formAction} className="space-y-3">
      <input type="hidden" name="assetId" value={assetId} />
      {state.error ? (
        <p className="flex items-start gap-2 rounded-md border border-red-200 bg-red-50 p-2.5 text-xs text-red-800">
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          {state.error}
        </p>
      ) : null}
      {state.success ? (
        <p className="flex items-start gap-2 rounded-md border border-emerald-200 bg-emerald-50 p-2.5 text-xs text-emerald-800">
          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          {state.success}
        </p>
      ) : null}
      {disabledReason ? <p className="text-xs text-muted-foreground">{disabledReason}</p> : null}

      <div className="space-y-1.5">
        <Label htmlFor="status">New status</Label>
        <Select id="status" name="status" defaultValue="available" disabled={Boolean(disabledReason)}>
          <option value="available">Available — back in stock</option>
          <option value="reserved">Reserved — held for a specific request</option>
          <option value="lost">Lost — cannot be located</option>
          <option value="disposed">Disposed — written off (record is kept)</option>
        </Select>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="remarks">Remarks</Label>
        <Input id="remarks" name="remarks" placeholder="Reason for the change" disabled={Boolean(disabledReason)} />
      </div>
      <SubmitButton variant="secondary" size="sm" disabled={Boolean(disabledReason)}>
        Apply status change
      </SubmitButton>
    </form>
  );
}
