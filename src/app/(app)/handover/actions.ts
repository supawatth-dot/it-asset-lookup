"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import type { AssignmentReason, ConditionGrade } from "@prisma/client";
import { requireUser } from "@/lib/auth/session";
import { assertCan } from "@/lib/auth/rbac";
import { handoverAssets, LifecycleError } from "@/lib/services/lifecycle";

export type HandoverState = { error?: string };

export async function submitHandover(_state: HandoverState, formData: FormData): Promise<HandoverState> {
  const user = await requireUser();
  let receiptIds: string[] = [];

  try {
    assertCan(user, "assignment:write");

    const employeeId = String(formData.get("employeeId") ?? "");
    const assetIds = formData.getAll("assetIds").map(String).filter(Boolean);
    const accessories = formData.getAll("accessories").map(String).filter(Boolean);
    const assignmentReason = String(formData.get("assignmentReason") ?? "onboarding") as AssignmentReason;
    const handoverCondition = String(formData.get("handoverCondition") ?? "good") as ConditionGrade;
    const notes = String(formData.get("notes") ?? "").trim() || undefined;
    const signedByEmployee = formData.get("signedByEmployee") === "on";

    if (!employeeId) return { error: "Select the employee receiving the equipment." };
    if (assetIds.length === 0) return { error: "Select at least one asset." };

    const result = await handoverAssets(
      { assetIds, employeeId, assignmentReason, handoverCondition, accessories, notes, signedByEmployee },
      user,
    );
    receiptIds = result.assignmentIds;

    revalidatePath("/handover");
    revalidatePath("/assets");
    revalidatePath("/dashboard");
  } catch (error) {
    if (error instanceof LifecycleError) return { error: error.message };
    return { error: error instanceof Error ? error.message : "The handover could not be recorded." };
  }

  redirect(`/handover/receipt?ids=${receiptIds.join(",")}`);
}
