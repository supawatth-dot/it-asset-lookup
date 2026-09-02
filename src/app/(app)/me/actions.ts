"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth/session";
import { assertCan } from "@/lib/auth/rbac";

export type ConfirmState = { error?: string; success?: string };

/** The employee signs for equipment they are holding. */
export async function confirmReceipt(_state: ConfirmState, formData: FormData): Promise<ConfirmState> {
  const user = await requireUser();
  try {
    assertCan(user, "assignment:confirm");
    const assignmentId = String(formData.get("assignmentId") ?? "");

    const assignment = await prisma.assetAssignment.findFirst({
      where: { id: assignmentId, employeeId: user.employeeId ?? "__none__", returnedAt: null },
    });
    if (!assignment) return { error: "That assignment is not yours, or it has already been closed." };
    if (assignment.signedByEmployeeAt) return { success: "You have already signed for this item." };

    const now = new Date();
    await prisma.$transaction([
      prisma.assetAssignment.update({ where: { id: assignment.id }, data: { signedByEmployeeAt: now } }),
      prisma.assetEvent.create({
        data: {
          assetId: assignment.assetId,
          eventType: "edited",
          newValue: { signedByEmployeeAt: now.toISOString() },
          performedBy: `${user.fullName} <${user.email}>`,
          remarks: "Receipt confirmed by the employee",
        },
      }),
    ]);

    revalidatePath("/me");
    return { success: "Receipt confirmed." };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "The confirmation could not be saved." };
  }
}

/** The employee states that an item has been handed back; IT still records the formal return. */
export async function confirmHandBack(_state: ConfirmState, formData: FormData): Promise<ConfirmState> {
  const user = await requireUser();
  try {
    assertCan(user, "assignment:confirm");
    const assignmentId = String(formData.get("assignmentId") ?? "");
    const note = String(formData.get("note") ?? "").trim();

    const assignment = await prisma.assetAssignment.findFirst({
      where: { id: assignmentId, employeeId: user.employeeId ?? "__none__", returnedAt: null },
      include: { asset: true },
    });
    if (!assignment) return { error: "That assignment is not yours, or it has already been closed." };

    await prisma.assetEvent.create({
      data: {
        assetId: assignment.assetId,
        eventType: "edited",
        newValue: { employeeDeclaredReturn: true, assignmentId: assignment.id },
        performedBy: `${user.fullName} <${user.email}>`,
        remarks: note ? `Employee reports the item handed back: ${note}` : "Employee reports the item handed back",
      },
    });

    revalidatePath("/me");
    return { success: `IT has been notified about ${assignment.asset.assetTag}. They will confirm the return.` };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "The notification could not be saved." };
  }
}
