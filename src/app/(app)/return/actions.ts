"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import type { ConditionGrade } from "@prisma/client";
import { requireUser } from "@/lib/auth/session";
import { assertCan } from "@/lib/auth/rbac";
import { LifecycleError, returnAsset } from "@/lib/services/lifecycle";

export type ReturnState = { error?: string };

export async function submitReturn(_state: ReturnState, formData: FormData): Promise<ReturnState> {
  const user = await requireUser();
  let assetTag = "";

  try {
    assertCan(user, "assignment:write");

    const assetId = String(formData.get("assetId") ?? "");
    if (!assetId) return { error: "Select the asset being returned." };

    const returnCondition = String(formData.get("returnCondition") ?? "good") as ConditionGrade;
    const accessoriesReturned = formData.getAll("accessoriesReturned").map(String).filter(Boolean);
    const notes = String(formData.get("notes") ?? "").trim() || undefined;
    const markLost = formData.get("markLost") === "on";
    const issueDescription = String(formData.get("issueDescription") ?? "").trim();
    const vendor = String(formData.get("vendor") ?? "").trim() || undefined;
    const ticketReference = String(formData.get("ticketReference") ?? "").trim() || undefined;

    if (returnCondition === "damaged" && !markLost && !issueDescription) {
      return { error: "Describe the damage so the repair record has something to work from." };
    }

    const result = await returnAsset(
      {
        assetId,
        returnCondition,
        accessoriesReturned,
        notes,
        markLost,
        repair: returnCondition === "damaged" ? { issueDescription, vendor, ticketReference } : undefined,
      },
      user,
    );
    assetTag = result.asset.assetTag;

    revalidatePath("/return");
    revalidatePath("/assets");
    revalidatePath("/dashboard");
    revalidatePath("/hr-workflow");
  } catch (error) {
    if (error instanceof LifecycleError) return { error: error.message };
    return { error: error instanceof Error ? error.message : "The return could not be recorded." };
  }

  redirect(`/return?done=${encodeURIComponent(assetTag)}`);
}
