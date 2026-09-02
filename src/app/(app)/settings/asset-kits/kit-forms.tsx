"use client";

import { useActionState } from "react";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { SubmitButton } from "@/components/submit-button";
import { saveKit, toggleKit, type KitState } from "./actions";

function Feedback({ state }: { state: KitState }) {
  if (state.error) {
    return (
      <p className="flex items-start gap-2 rounded-md border border-red-200 bg-red-50 p-2.5 text-xs text-red-800">
        <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {state.error}
      </p>
    );
  }
  if (state.success) {
    return (
      <p className="flex items-start gap-2 rounded-md border border-emerald-200 bg-emerald-50 p-2.5 text-xs text-emerald-800">
        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {state.success}
      </p>
    );
  }
  return null;
}

export function KitForm({
  kit,
}: {
  kit?: { id: string; name: string; description: string | null; jobTitle: string | null; itemsText: string };
}) {
  const [state, formAction] = useActionState<KitState, FormData>(saveKit, {});

  return (
    <form action={formAction} className="space-y-3">
      <Feedback state={state} />
      {kit ? <input type="hidden" name="id" value={kit.id} /> : null}

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor={`name-${kit?.id ?? "new"}`}>Kit name</Label>
          <Input id={`name-${kit?.id ?? "new"}`} name="name" defaultValue={kit?.name} placeholder="Office Employee" required />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={`jobTitle-${kit?.id ?? "new"}`}>Applies to job title</Label>
          <Input id={`jobTitle-${kit?.id ?? "new"}`} name="jobTitle" defaultValue={kit?.jobTitle ?? ""} placeholder="Optional" />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor={`description-${kit?.id ?? "new"}`}>Description</Label>
        <Input
          id={`description-${kit?.id ?? "new"}`}
          name="description"
          defaultValue={kit?.description ?? ""}
          placeholder="Standard desk setup for office-based staff"
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor={`items-${kit?.id ?? "new"}`}>Contents — one line per item</Label>
        <Textarea
          id={`items-${kit?.id ?? "new"}`}
          name="items"
          defaultValue={kit?.itemsText}
          rows={5}
          placeholder={"1 x Laptop\n2 x Monitor\n1 x Mouse\n1 x Keyboard\n1 x Docking Station [optional]"}
          className="font-mono text-xs"
        />
        <p className="text-xs text-muted-foreground">
          Format: <code className="font-mono">quantity x category</code>. Add <code className="font-mono">[optional]</code> for items IT can
          leave out.
        </p>
      </div>

      <SubmitButton size="sm">{kit ? "Save changes" : "Create kit"}</SubmitButton>
    </form>
  );
}

export function ToggleKitForm({ id, isActive }: { id: string; isActive: boolean }) {
  const [state, formAction] = useActionState<KitState, FormData>(toggleKit, {});
  return (
    <form action={formAction} className="flex items-center gap-2">
      <input type="hidden" name="id" value={id} />
      <SubmitButton size="sm" variant="ghost">
        {isActive ? "Retire kit" : "Reactivate kit"}
      </SubmitButton>
      {state.error ? <span className="text-xs text-red-700">{state.error}</span> : null}
    </form>
  );
}
