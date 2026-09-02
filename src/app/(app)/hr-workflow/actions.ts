"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth/session";
import { assertCan } from "@/lib/auth/rbac";
import {
  createOffboardingRequest,
  createOnboardingRequest,
  createTransferRequest,
  HrError,
  resolveChecklistItem,
} from "@/lib/services/hr";

export type HrState = { error?: string; success?: string };

function parseDate(value: FormDataEntryValue | null): Date | null {
  const text = String(value ?? "").trim();
  if (!text) return null;
  const date = new Date(`${text}T00:00:00.000Z`);
  return Number.isNaN(date.getTime()) ? null : date;
}

function toState(error: unknown): HrState {
  if (error instanceof HrError) return { error: error.message };
  return { error: error instanceof Error ? error.message : "The request could not be saved." };
}

export async function startOnboarding(_state: HrState, formData: FormData): Promise<HrState> {
  const user = await requireUser();
  try {
    assertCan(user, "hr:write");
    const employeeId = String(formData.get("employeeId") ?? "");
    if (!employeeId) return { error: "Choose the employee who is starting." };

    await createOnboardingRequest(
      {
        employeeId,
        assetKitId: String(formData.get("assetKitId") ?? "") || undefined,
        effectiveDate: parseDate(formData.get("effectiveDate")),
        notes: String(formData.get("notes") ?? "").trim() || undefined,
      },
      user,
    );
    revalidatePath("/hr-workflow");
    return { success: "Onboarding request raised. IT can see the preparation list." };
  } catch (error) {
    return toState(error);
  }
}

export async function startTransfer(_state: HrState, formData: FormData): Promise<HrState> {
  const user = await requireUser();
  try {
    assertCan(user, "hr:write");
    const employeeId = String(formData.get("employeeId") ?? "");
    const toDepartment = String(formData.get("toDepartment") ?? "").trim();
    const toCostCenter = String(formData.get("toCostCenter") ?? "").trim();
    if (!employeeId) return { error: "Choose the employee who is moving." };
    if (!toDepartment || !toCostCenter) return { error: "Enter both the new department and the new cost centre." };

    await createTransferRequest(
      {
        employeeId,
        toDepartment,
        toCostCenter,
        effectiveDate: parseDate(formData.get("effectiveDate")),
        notes: String(formData.get("notes") ?? "").trim() || undefined,
      },
      user,
    );
    revalidatePath("/hr-workflow");
    revalidatePath("/assets");
    return { success: "Transfer recorded. Every asset the employee holds now carries the new cost centre." };
  } catch (error) {
    return toState(error);
  }
}

export async function startOffboarding(_state: HrState, formData: FormData): Promise<HrState> {
  const user = await requireUser();
  try {
    assertCan(user, "hr:write");
    const employeeId = String(formData.get("employeeId") ?? "");
    const lastWorkingDate = parseDate(formData.get("lastWorkingDate"));
    if (!employeeId) return { error: "Choose the employee who is leaving." };
    if (!lastWorkingDate) return { error: "Enter the last working date." };

    await createOffboardingRequest(
      { employeeId, lastWorkingDate, notes: String(formData.get("notes") ?? "").trim() || undefined },
      user,
    );
    revalidatePath("/hr-workflow");
    revalidatePath("/dashboard");
    return { success: "Offboarding case created with a return checklist built from what the employee holds." };
  } catch (error) {
    return toState(error);
  }
}

export async function updateChecklistItem(_state: HrState, formData: FormData): Promise<HrState> {
  const user = await requireUser();
  try {
    assertCan(user, "asset:write");
    const itemId = String(formData.get("itemId") ?? "");
    const status = String(formData.get("status") ?? "") as "lost" | "damaged" | "waived" | "pending";
    if (!itemId || !["lost", "damaged", "waived", "pending"].includes(status)) {
      return { error: "Choose a valid outcome for this item." };
    }

    await resolveChecklistItem(itemId, status, String(formData.get("remarks") ?? "").trim() || undefined, user);
    revalidatePath("/hr-workflow");
    revalidatePath("/dashboard");
    return { success: "Checklist item updated." };
  } catch (error) {
    return toState(error);
  }
}
