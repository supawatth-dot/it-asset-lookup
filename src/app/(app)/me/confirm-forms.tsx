"use client";

import { useActionState } from "react";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { SubmitButton } from "@/components/submit-button";
import { confirmHandBack, confirmReceipt, type ConfirmState } from "./actions";

function Feedback({ state }: { state: ConfirmState }) {
  if (state.error) {
    return (
      <p className="flex items-start gap-1.5 text-xs text-red-700">
        <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {state.error}
      </p>
    );
  }
  if (state.success) {
    return (
      <p className="flex items-start gap-1.5 text-xs text-emerald-700">
        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {state.success}
      </p>
    );
  }
  return null;
}

export function ConfirmReceiptForm({ assignmentId }: { assignmentId: string }) {
  const [state, formAction] = useActionState<ConfirmState, FormData>(confirmReceipt, {});
  return (
    <form action={formAction} className="space-y-1">
      <input type="hidden" name="assignmentId" value={assignmentId} />
      <SubmitButton size="sm">Confirm I received this</SubmitButton>
      <Feedback state={state} />
    </form>
  );
}

export function HandBackForm({ assignmentId }: { assignmentId: string }) {
  const [state, formAction] = useActionState<ConfirmState, FormData>(confirmHandBack, {});
  return (
    <form action={formAction} className="space-y-1">
      <input type="hidden" name="assignmentId" value={assignmentId} />
      <div className="flex flex-wrap items-center gap-2">
        <Input name="note" placeholder="Where did you leave it?" className="h-8 w-auto min-w-[180px] text-xs" />
        <SubmitButton size="sm" variant="outline">
          Tell IT I handed it back
        </SubmitButton>
      </div>
      <Feedback state={state} />
    </form>
  );
}
