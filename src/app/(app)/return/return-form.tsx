"use client";

import { useActionState, useState } from "react";
import { AlertCircle } from "lucide-react";
import { ACCESSORY_OPTIONS, CONDITION_GRADE } from "@/lib/constants";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { SubmitButton } from "@/components/submit-button";
import { submitReturn, type ReturnState } from "./actions";

export function ReturnForm({
  assetId,
  assetTag,
  accessoriesGiven,
}: {
  assetId: string;
  assetTag: string;
  accessoriesGiven: string[];
}) {
  const [state, formAction] = useActionState<ReturnState, FormData>(submitReturn, {});
  const [condition, setCondition] = useState("good");
  const [markLost, setMarkLost] = useState(false);
  const checklist = accessoriesGiven.length ? accessoriesGiven : [...ACCESSORY_OPTIONS].slice(0, 4);

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="assetId" value={assetId} />

      {state.error ? (
        <p className="flex items-start gap-2 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          {state.error}
        </p>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>Accessory check for {assetTag}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <p className="text-sm text-muted-foreground">
            {accessoriesGiven.length
              ? "Tick every item that came back. Anything left unticked is recorded as missing."
              : "No accessory list was captured at handover — tick whatever is being returned."}
          </p>
          <div className="grid gap-2 sm:grid-cols-2">
            {checklist.map((option) => (
              <label key={option} className="flex items-center gap-2.5 rounded-md border border-border px-3 py-2 text-sm">
                <Checkbox name="accessoriesReturned" value={option} defaultChecked />
                <span className="text-navy-800">{option}</span>
              </label>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Condition on return</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="returnCondition">Assessed condition</Label>
            <Select
              id="returnCondition"
              name="returnCondition"
              value={condition}
              onChange={(event) => setCondition(event.target.value)}
            >
              {Object.entries(CONDITION_GRADE).map(([value, display]) => (
                <option key={value} value={value}>
                  {display.label}
                </option>
              ))}
            </Select>
            <p className="text-xs text-muted-foreground">
              {condition === "damaged"
                ? "A damaged return moves the asset to Under Repair and opens a repair record."
                : "New, good or fair returns the asset to available stock."}
            </p>
          </div>

          {condition === "damaged" && !markLost ? (
            <div className="space-y-3 rounded-md border border-amber-200 bg-amber-50/60 p-3">
              <div className="space-y-1.5">
                <Label htmlFor="issueDescription">What is wrong with it?</Label>
                <Textarea id="issueDescription" name="issueDescription" placeholder="Cracked screen, battery not charging, missing keys…" />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="vendor">Repair vendor</Label>
                  <Input id="vendor" name="vendor" placeholder="Service centre" />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="ticketReference">Ticket reference</Label>
                  <Input id="ticketReference" name="ticketReference" placeholder="TD-2026-00001" />
                </div>
              </div>
            </div>
          ) : null}

          <label className="flex items-start gap-2.5 rounded-md border border-red-200 bg-red-50/60 px-3 py-2.5 text-sm">
            <Checkbox name="markLost" value="on" checked={markLost} onCheckedChange={(value) => setMarkLost(value === true)} />
            <span className="text-navy-800">
              The asset could not be produced — record it as lost
              <span className="block text-xs text-muted-foreground">
                Closes the assignment and moves the asset to <strong>Lost</strong> instead of returning it to stock.
              </span>
            </span>
          </label>

          <div className="space-y-1.5">
            <Label htmlFor="notes">Notes</Label>
            <Textarea id="notes" name="notes" placeholder="Anything worth keeping on the record." />
          </div>
        </CardContent>
      </Card>

      <SubmitButton>Record return</SubmitButton>
    </form>
  );
}
