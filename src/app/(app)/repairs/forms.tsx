"use client";

import { useActionState, useState } from "react";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { CONDITION_GRADE, REPAIR_STATUS } from "@/lib/constants";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { SubmitButton } from "@/components/submit-button";
import { createRepairAction, updateRepairAction, type RepairState } from "./actions";

function Feedback({ state }: { state: RepairState }) {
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

export function OpenRepairForm({ assets }: { assets: { id: string; label: string }[] }) {
  const [state, formAction] = useActionState<RepairState, FormData>(createRepairAction, {});
  return (
    <form action={formAction} className="space-y-3">
      <Feedback state={state} />
      <div className="space-y-1.5">
        <Label htmlFor="assetId">Asset</Label>
        <Select id="assetId" name="assetId" defaultValue="">
          <option value="" disabled>
            Select an asset in stock…
          </option>
          {assets.map((asset) => (
            <option key={asset.id} value={asset.id}>
              {asset.label}
            </option>
          ))}
        </Select>
        <p className="text-xs text-muted-foreground">Assigned assets must be returned first — a damaged return opens the repair automatically.</p>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="issueDescription">Fault</Label>
        <Textarea id="issueDescription" name="issueDescription" placeholder="What is wrong with it?" />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="vendor">Vendor</Label>
          <Input id="vendor" name="vendor" placeholder="Service centre" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="ticketReference">Ticket reference</Label>
          <Input id="ticketReference" name="ticketReference" placeholder="TD-2026-00001" />
        </div>
      </div>
      <SubmitButton>Open repair</SubmitButton>
    </form>
  );
}

export function UpdateRepairForm({
  repairId,
  currentStatus,
  vendor,
  cost,
  showMoney,
}: {
  repairId: string;
  currentStatus: string;
  vendor: string | null;
  cost: string | null;
  showMoney: boolean;
}) {
  const [state, formAction] = useActionState<RepairState, FormData>(updateRepairAction, {});
  const [status, setStatus] = useState(currentStatus);
  const closing = status === "completed" || status === "cancelled";

  return (
    <form action={formAction} className="space-y-3 border-t border-border pt-3">
      <input type="hidden" name="repairId" value={repairId} />
      <Feedback state={state} />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-1.5">
          <Label htmlFor={`status-${repairId}`}>Status</Label>
          <Select id={`status-${repairId}`} name="repairStatus" value={status} onChange={(event) => setStatus(event.target.value)}>
            {Object.entries(REPAIR_STATUS).map(([value, display]) => (
              <option key={value} value={value}>
                {display.label}
              </option>
            ))}
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={`vendor-${repairId}`}>Vendor</Label>
          <Input id={`vendor-${repairId}`} name="vendor" defaultValue={vendor ?? ""} />
        </div>
        {showMoney ? (
          <div className="space-y-1.5">
            <Label htmlFor={`cost-${repairId}`}>Repair cost</Label>
            <Input id={`cost-${repairId}`} name="repairCost" type="number" min="0" step="0.01" defaultValue={cost ?? ""} />
          </div>
        ) : null}
        {closing ? (
          <div className="space-y-1.5">
            <Label htmlFor={`condition-${repairId}`}>Condition after repair</Label>
            <Select id={`condition-${repairId}`} name="resultingCondition" defaultValue="good">
              {Object.entries(CONDITION_GRADE).map(([value, display]) => (
                <option key={value} value={value}>
                  {display.label}
                </option>
              ))}
            </Select>
          </div>
        ) : null}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor={`notes-${repairId}`}>Notes</Label>
        <Input id={`notes-${repairId}`} name="repairNotes" placeholder="Parts replaced, warranty claim reference…" />
      </div>

      {closing ? (
        <label className="flex items-start gap-2.5 rounded-md border border-red-200 bg-red-50/60 px-3 py-2 text-sm">
          <Checkbox name="writeOff" value="on" />
          <span className="text-navy-800">
            Beyond economical repair — dispose of the asset
            <span className="block text-xs text-muted-foreground">
              Moves the asset to <strong>Disposed</strong> instead of returning it to stock. The record is kept.
            </span>
          </span>
        </label>
      ) : null}

      <SubmitButton size="sm" variant="secondary">
        Save repair
      </SubmitButton>
    </form>
  );
}
