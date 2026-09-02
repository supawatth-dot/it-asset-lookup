import "server-only";
import type { Prisma, ReturnProgress } from "@prisma/client";
import { prisma } from "@/lib/prisma";

type Actor = { id: string; fullName: string; email: string };

function actorLabel(actor: Actor) {
  return `${actor.fullName} <${actor.email}>`;
}

export class HrError extends Error {}

/** Recomputes the offboarding return status from its checklist lines. */
export async function refreshOffboardingProgress(requestId: string): Promise<ReturnProgress | null> {
  const request = await prisma.hrRequest.findUnique({
    where: { id: requestId },
    include: { items: true },
  });
  if (!request || request.requestType !== "offboarding") return null;

  const items = request.items;
  let progress: ReturnProgress;

  if (items.length === 0) {
    progress = "returned_complete";
  } else if (items.some((item) => item.status === "lost" || item.status === "damaged")) {
    progress = "exception";
  } else if (items.every((item) => item.status === "returned" || item.status === "waived")) {
    progress = "returned_complete";
  } else if (items.some((item) => item.status === "returned" || item.status === "waived")) {
    progress = "partially_returned";
  } else {
    progress = "pending_it_return";
  }

  await prisma.hrRequest.update({
    where: { id: requestId },
    data: {
      returnProgress: progress,
      status: progress === "returned_complete" ? "completed" : request.status === "submitted" ? "in_progress" : request.status,
    },
  });

  return progress;
}

export type OnboardingInput = {
  employeeId: string;
  assetKitId?: string;
  effectiveDate?: Date | null;
  notes?: string;
};

/** HR raises a request; the selected kit becomes the IT preparation checklist. */
export async function createOnboardingRequest(input: OnboardingInput, actor: Actor) {
  const employee = await prisma.employee.findUnique({ where: { id: input.employeeId } });
  if (!employee) throw new HrError("Employee not found.");

  const kit = input.assetKitId
    ? await prisma.assetKit.findUnique({ where: { id: input.assetKitId }, include: { items: true } })
    : null;

  const items: Prisma.HrChecklistItemCreateWithoutRequestInput[] = (kit?.items ?? []).map((item) => ({
    category: item.category,
    description: [item.subcategory, item.notes].filter(Boolean).join(" — ") || null,
    quantity: item.quantity,
    status: "pending",
  }));

  return prisma.hrRequest.create({
    data: {
      requestType: "onboarding",
      employeeId: employee.id,
      status: "submitted",
      effectiveDate: input.effectiveDate ?? employee.startDate,
      assetKitId: kit?.id,
      toDepartment: employee.department,
      toCostCenter: employee.costCenter,
      notes: input.notes,
      createdBy: actorLabel(actor),
      items: { create: items },
    },
    include: { items: true },
  });
}

export type TransferRequestInput = {
  employeeId: string;
  toDepartment: string;
  toCostCenter: string;
  effectiveDate?: Date | null;
  notes?: string;
};

/**
 * Department / cost-centre move. The employee record and the cost centre carried
 * by every asset they hold are updated together so Finance stays in step.
 */
export async function createTransferRequest(input: TransferRequestInput, actor: Actor) {
  return prisma.$transaction(async (tx) => {
    const employee = await tx.employee.findUnique({ where: { id: input.employeeId } });
    if (!employee) throw new HrError("Employee not found.");

    const heldAssets = await tx.asset.findMany({ where: { currentEmployeeId: employee.id } });

    const request = await tx.hrRequest.create({
      data: {
        requestType: "transfer",
        employeeId: employee.id,
        status: "in_progress",
        effectiveDate: input.effectiveDate,
        fromDepartment: employee.department,
        toDepartment: input.toDepartment,
        fromCostCenter: employee.costCenter,
        toCostCenter: input.toCostCenter,
        notes: input.notes,
        createdBy: actorLabel(actor),
        items: {
          create: heldAssets.map((asset) => ({
            assetId: asset.id,
            category: asset.category,
            description: `${asset.assetTag}${asset.model ? ` — ${asset.model}` : ""}`,
            status: "pending" as const,
          })),
        },
      },
      include: { items: true },
    });

    await tx.employee.update({
      where: { id: employee.id },
      data: {
        department: input.toDepartment,
        costCenter: input.toCostCenter,
        employmentStatus: "transferred",
      },
    });

    for (const asset of heldAssets) {
      await tx.asset.update({
        where: { id: asset.id },
        data: { currentDepartment: input.toDepartment, currentCostCenter: input.toCostCenter },
      });
      await tx.assetEvent.create({
        data: {
          assetId: asset.id,
          eventType: "edited",
          previousValue: { currentDepartment: asset.currentDepartment, currentCostCenter: asset.currentCostCenter },
          newValue: { currentDepartment: input.toDepartment, currentCostCenter: input.toCostCenter },
          performedBy: actorLabel(actor),
          remarks: `Employee transfer: ${employee.fullName}`,
        },
      });
    }

    return request;
  });
}

export type OffboardingInput = {
  employeeId: string;
  lastWorkingDate: Date;
  notes?: string;
};

/** Builds the return checklist from whatever the employee currently holds. */
export async function createOffboardingRequest(input: OffboardingInput, actor: Actor) {
  const request = await prisma.$transaction(async (tx) => {
    const employee = await tx.employee.findUnique({ where: { id: input.employeeId } });
    if (!employee) throw new HrError("Employee not found.");

    const existing = await tx.hrRequest.findFirst({
      where: { employeeId: employee.id, requestType: "offboarding", status: { notIn: ["completed", "cancelled"] } },
    });
    if (existing) throw new HrError(`${employee.fullName} already has an open offboarding case.`);

    const heldAssets = await tx.asset.findMany({
      where: { currentEmployeeId: employee.id, currentStatus: { notIn: ["disposed"] } },
    });

    const created = await tx.hrRequest.create({
      data: {
        requestType: "offboarding",
        employeeId: employee.id,
        status: "submitted",
        lastWorkingDate: input.lastWorkingDate,
        fromDepartment: employee.department,
        fromCostCenter: employee.costCenter,
        returnProgress: heldAssets.length ? "pending_it_return" : "returned_complete",
        notes: input.notes,
        createdBy: actorLabel(actor),
        items: {
          create: heldAssets.map((asset) => ({
            assetId: asset.id,
            category: asset.category,
            description: `${asset.assetTag}${asset.model ? ` — ${asset.model}` : ""}`,
            status: "pending" as const,
          })),
        },
      },
      include: { items: true },
    });

    await tx.employee.update({
      where: { id: employee.id },
      data: { lastWorkingDate: input.lastWorkingDate, employmentStatus: "resigned" },
    });

    return created;
  });

  await refreshOffboardingProgress(request.id);
  return request;
}

/** Marks a checklist line that will never come back (lost, damaged, or waived). */
export async function resolveChecklistItem(
  itemId: string,
  status: "lost" | "damaged" | "waived" | "pending",
  remarks: string | undefined,
  actor: Actor,
) {
  const item = await prisma.hrChecklistItem.update({
    where: { id: itemId },
    data: { status, resolvedAt: status === "pending" ? null : new Date(), remarks },
  });

  if (item.assetId && (status === "lost" || status === "damaged")) {
    await prisma.$transaction(async (tx) => {
      await tx.asset.update({
        where: { id: item.assetId! },
        data: {
          currentStatus: status === "lost" ? "lost" : "repair",
          conditionGrade: status === "lost" ? "damaged" : "damaged",
          currentEmployeeId: null,
        },
      });
      await tx.assetAssignment.updateMany({
        where: { assetId: item.assetId!, returnedAt: null },
        data: { returnedAt: new Date(), returnCondition: "damaged", notes: remarks },
      });
      await tx.assetEvent.create({
        data: {
          assetId: item.assetId!,
          eventType: status === "lost" ? "lost" : "repair_started",
          newValue: { source: "offboarding_checklist", status },
          performedBy: actorLabel(actor),
          remarks,
        },
      });
    });
  }

  await refreshOffboardingProgress(item.requestId);
  return item;
}
