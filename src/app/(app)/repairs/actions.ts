"use server";

import { revalidatePath } from "next/cache";
import type { ConditionGrade, RepairStatus } from "@prisma/client";
import { requireUser } from "@/lib/auth/session";
import { assertCan } from "@/lib/auth/rbac";
import { LifecycleError } from "@/lib/services/lifecycle";
import { createRepair, updateRepair } from "@/lib/services/repairs";

export type RepairState = { error?: string; success?: string };

function toState(error: unknown): RepairState {
  if (error instanceof LifecycleError) return { error: error.message };
  return { error: error instanceof Error ? error.message : "The repair could not be saved." };
}

export async function updateRepairAction(_state: RepairState, formData: FormData): Promise<RepairState> {
  const user = await requireUser();
  try {
    assertCan(user, "repair:write");
    const costRaw = String(formData.get("repairCost") ?? "").trim();
    await updateRepair(
      {
        repairId: String(formData.get("repairId") ?? ""),
        repairStatus: String(formData.get("repairStatus") ?? "in_progress") as RepairStatus,
        vendor: String(formData.get("vendor") ?? "").trim() || undefined,
        repairCost: costRaw ? Number(costRaw) : null,
        repairNotes: String(formData.get("repairNotes") ?? "").trim() || undefined,
        resultingCondition: (String(formData.get("resultingCondition") ?? "good") as ConditionGrade) || undefined,
        writeOff: formData.get("writeOff") === "on",
      },
      user,
    );
    revalidatePath("/repairs");
    revalidatePath("/dashboard");
    return { success: "Repair updated." };
  } catch (error) {
    return toState(error);
  }
}

export async function createRepairAction(_state: RepairState, formData: FormData): Promise<RepairState> {
  const user = await requireUser();
  try {
    assertCan(user, "repair:write");
    const assetId = String(formData.get("assetId") ?? "");
    const issueDescription = String(formData.get("issueDescription") ?? "").trim();
    if (!assetId) return { error: "Choose the asset that needs repair." };
    if (!issueDescription) return { error: "Describe the fault." };

    await createRepair(
      {
        assetId,
        issueDescription,
        vendor: String(formData.get("vendor") ?? "").trim() || undefined,
        ticketReference: String(formData.get("ticketReference") ?? "").trim() || undefined,
      },
      user,
    );
    revalidatePath("/repairs");
    revalidatePath("/dashboard");
    return { success: "Repair opened and the asset moved to Under Repair." };
  } catch (error) {
    return toState(error);
  }
}
