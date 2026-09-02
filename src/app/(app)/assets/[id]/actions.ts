"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth/session";
import { assertCan } from "@/lib/auth/rbac";
import { changeAssetStatus, LifecycleError } from "@/lib/services/lifecycle";

export type ActionState = { error?: string; success?: string };

export async function changeStatusAction(_state: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  try {
    assertCan(user, "asset:write");
    const assetId = String(formData.get("assetId") ?? "");
    const status = String(formData.get("status") ?? "") as "available" | "reserved" | "lost" | "disposed";
    const remarks = String(formData.get("remarks") ?? "").trim() || undefined;

    if (!["available", "reserved", "lost", "disposed"].includes(status)) {
      return { error: "Choose a valid status." };
    }

    await changeAssetStatus({ assetId, status, remarks }, user);
    revalidatePath(`/assets/${assetId}`);
    revalidatePath("/assets");
    return { success: `Status changed to ${status}.` };
  } catch (error) {
    if (error instanceof LifecycleError) return { error: error.message };
    return { error: error instanceof Error ? error.message : "Could not change the status." };
  }
}
