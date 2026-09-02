import "server-only";
import type { AssignmentReason, ConditionGrade, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { refreshOffboardingProgress } from "./hr";

export class LifecycleError extends Error {}

type Actor = { id: string; fullName: string; email: string };

function actorLabel(actor: Actor) {
  return `${actor.fullName} <${actor.email}>`;
}

export type HandoverInput = {
  assetIds: string[];
  employeeId: string;
  assignmentReason: AssignmentReason;
  handoverCondition: ConditionGrade;
  accessories: string[];
  notes?: string;
  signedByEmployee: boolean;
};

/**
 * Hands one or more available assets to an employee.
 * Assignment row, asset state and audit event are written in a single transaction.
 */
export async function handoverAssets(input: HandoverInput, actor: Actor) {
  if (input.assetIds.length === 0) throw new LifecycleError("Select at least one asset to hand over.");

  return prisma.$transaction(async (tx) => {
    const employee = await tx.employee.findUnique({ where: { id: input.employeeId } });
    if (!employee) throw new LifecycleError("Employee not found.");
    if (employee.employmentStatus === "resigned") {
      throw new LifecycleError(`${employee.fullName} has resigned and cannot receive assets.`);
    }

    const assignmentIds: string[] = [];

    for (const assetId of input.assetIds) {
      const asset = await tx.asset.findUnique({ where: { id: assetId } });
      if (!asset) throw new LifecycleError(`Asset ${assetId} not found.`);

      if (asset.currentStatus === "assigned") {
        throw new LifecycleError(`${asset.assetTag} is already assigned and must be returned before it can be handed over again.`);
      }
      if (asset.currentStatus === "disposed" || asset.currentStatus === "lost") {
        throw new LifecycleError(`${asset.assetTag} is ${asset.currentStatus} and cannot be handed over.`);
      }

      const openAssignment = await tx.assetAssignment.findFirst({ where: { assetId, returnedAt: null } });
      if (openAssignment) {
        throw new LifecycleError(`${asset.assetTag} still has an open assignment. Record the return first.`);
      }

      const assignment = await tx.assetAssignment.create({
        data: {
          assetId,
          employeeId: employee.id,
          assignmentReason: input.assignmentReason,
          handoverCondition: input.handoverCondition,
          accessoriesGiven: input.accessories as Prisma.InputJsonValue,
          signedByItAt: new Date(),
          signedByEmployeeAt: input.signedByEmployee ? new Date() : null,
          notes: input.notes,
          createdBy: actorLabel(actor),
        },
      });
      assignmentIds.push(assignment.id);

      await tx.asset.update({
        where: { id: assetId },
        data: {
          currentStatus: "assigned",
          conditionGrade: input.handoverCondition,
          currentEmployeeId: employee.id,
          currentDepartment: employee.department,
          currentCostCenter: employee.costCenter,
        },
      });

      await tx.assetEvent.create({
        data: {
          assetId,
          eventType: "assigned",
          previousValue: { currentStatus: asset.currentStatus, currentEmployeeId: asset.currentEmployeeId },
          newValue: {
            currentStatus: "assigned",
            currentEmployeeId: employee.id,
            employeeName: employee.fullName,
            accessories: input.accessories,
            assignmentReason: input.assignmentReason,
          },
          performedBy: actorLabel(actor),
          remarks: input.notes,
        },
      });
    }

    return { assignmentIds, employee };
  });
}

export type ReturnInput = {
  assetId: string;
  returnCondition: ConditionGrade;
  accessoriesReturned: string[];
  notes?: string;
  /** Provided when the returned unit is damaged and needs a repair record. */
  repair?: { vendor?: string; issueDescription: string; ticketReference?: string };
  markLost?: boolean;
};

/**
 * Closes the open assignment and moves the asset to its next state.
 * Damaged returns open a repair record in the same transaction.
 */
export async function returnAsset(input: ReturnInput, actor: Actor) {
  const result = await prisma.$transaction(async (tx) => {
    const asset = await tx.asset.findUnique({ where: { id: input.assetId } });
    if (!asset) throw new LifecycleError("Asset not found.");

    const openAssignment = await tx.assetAssignment.findFirst({
      where: { assetId: input.assetId, returnedAt: null },
      orderBy: { assignedAt: "desc" },
    });
    if (!openAssignment) {
      throw new LifecycleError(`${asset.assetTag} has no open assignment to close.`);
    }

    const now = new Date();
    await tx.assetAssignment.update({
      where: { id: openAssignment.id },
      data: {
        returnedAt: now,
        receivedByItAt: now,
        returnCondition: input.returnCondition,
        accessoriesReturned: input.accessoriesReturned as Prisma.InputJsonValue,
        notes: input.notes ? [openAssignment.notes, input.notes].filter(Boolean).join("\n") : openAssignment.notes,
      },
    });

    const nextStatus = input.markLost ? "lost" : input.returnCondition === "damaged" ? "repair" : "available";

    await tx.asset.update({
      where: { id: input.assetId },
      data: {
        currentStatus: nextStatus,
        conditionGrade: input.returnCondition,
        currentEmployeeId: null,
        currentDepartment: nextStatus === "lost" ? asset.currentDepartment : null,
      },
    });

    await tx.assetEvent.create({
      data: {
        assetId: input.assetId,
        eventType: input.markLost ? "lost" : "returned",
        previousValue: { currentStatus: asset.currentStatus, currentEmployeeId: asset.currentEmployeeId },
        newValue: {
          currentStatus: nextStatus,
          returnCondition: input.returnCondition,
          accessoriesReturned: input.accessoriesReturned,
        },
        performedBy: actorLabel(actor),
        remarks: input.notes,
      },
    });

    if (nextStatus === "repair") {
      await tx.repair.create({
        data: {
          assetId: input.assetId,
          vendor: input.repair?.vendor,
          ticketReference: input.repair?.ticketReference,
          issueDescription: input.repair?.issueDescription ?? "Damage reported at return",
          repairStatus: "reported",
          sentDate: now,
          createdBy: actorLabel(actor),
        },
      });
      await tx.assetEvent.create({
        data: {
          assetId: input.assetId,
          eventType: "repair_started",
          newValue: { issueDescription: input.repair?.issueDescription ?? "Damage reported at return" },
          performedBy: actorLabel(actor),
        },
      });
    }

    // Close the matching offboarding checklist line, if any.
    const checklistItems = await tx.hrChecklistItem.findMany({
      where: { assetId: input.assetId, status: "pending", request: { requestType: "offboarding" } },
      select: { id: true, requestId: true },
    });
    for (const item of checklistItems) {
      await tx.hrChecklistItem.update({
        where: { id: item.id },
        data: {
          status: input.markLost ? "lost" : input.returnCondition === "damaged" ? "damaged" : "returned",
          resolvedAt: now,
          remarks: input.notes,
        },
      });
    }

    return {
      asset,
      nextStatus,
      requestIds: [...new Set(checklistItems.map((item) => item.requestId))],
    };
  });

  for (const requestId of result.requestIds) {
    await refreshOffboardingProgress(requestId);
  }

  return result;
}

export type TransferInput = {
  assetId: string;
  toEmployeeId: string;
  notes?: string;
};

/** Moves a held asset from one employee to another without a stock round-trip. */
export async function transferAsset(input: TransferInput, actor: Actor) {
  return prisma.$transaction(async (tx) => {
    const asset = await tx.asset.findUnique({ where: { id: input.assetId } });
    if (!asset) throw new LifecycleError("Asset not found.");
    if (asset.currentStatus !== "assigned") {
      throw new LifecycleError(`${asset.assetTag} is not currently assigned, so there is nothing to transfer.`);
    }

    const target = await tx.employee.findUnique({ where: { id: input.toEmployeeId } });
    if (!target) throw new LifecycleError("Target employee not found.");
    if (target.id === asset.currentEmployeeId) throw new LifecycleError("The asset is already held by that employee.");

    const now = new Date();
    const openAssignment = await tx.assetAssignment.findFirst({
      where: { assetId: input.assetId, returnedAt: null },
      orderBy: { assignedAt: "desc" },
    });
    if (openAssignment) {
      await tx.assetAssignment.update({
        where: { id: openAssignment.id },
        data: { returnedAt: now, receivedByItAt: now, returnCondition: asset.conditionGrade, notes: input.notes },
      });
    }

    await tx.assetAssignment.create({
      data: {
        assetId: input.assetId,
        employeeId: target.id,
        assignmentReason: "transfer",
        handoverCondition: asset.conditionGrade,
        signedByItAt: now,
        notes: input.notes,
        createdBy: actorLabel(actor),
      },
    });

    await tx.asset.update({
      where: { id: input.assetId },
      data: {
        currentEmployeeId: target.id,
        currentDepartment: target.department,
        currentCostCenter: target.costCenter,
        currentStatus: "assigned",
      },
    });

    await tx.assetEvent.create({
      data: {
        assetId: input.assetId,
        eventType: "transferred",
        previousValue: { currentEmployeeId: asset.currentEmployeeId, currentDepartment: asset.currentDepartment },
        newValue: { currentEmployeeId: target.id, employeeName: target.fullName, currentDepartment: target.department },
        performedBy: actorLabel(actor),
        remarks: input.notes,
      },
    });

    return { asset, target };
  });
}

export type StatusChangeInput = {
  assetId: string;
  status: "available" | "reserved" | "lost" | "disposed";
  remarks?: string;
};

/** Manual status change from the asset detail page. Disposal is the delete path. */
export async function changeAssetStatus(input: StatusChangeInput, actor: Actor) {
  return prisma.$transaction(async (tx) => {
    const asset = await tx.asset.findUnique({ where: { id: input.assetId } });
    if (!asset) throw new LifecycleError("Asset not found.");
    if (asset.currentStatus === "assigned" && input.status !== "lost") {
      throw new LifecycleError(`${asset.assetTag} is assigned. Record the return before changing its status.`);
    }

    await tx.asset.update({
      where: { id: input.assetId },
      data: {
        currentStatus: input.status,
        currentEmployeeId: input.status === "lost" ? asset.currentEmployeeId : null,
      },
    });

    if (input.status === "lost") {
      await tx.assetAssignment.updateMany({
        where: { assetId: input.assetId, returnedAt: null },
        data: { returnedAt: new Date(), notes: input.remarks },
      });
    }

    await tx.assetEvent.create({
      data: {
        assetId: input.assetId,
        eventType: input.status === "lost" ? "lost" : input.status === "disposed" ? "disposed" : "edited",
        previousValue: { currentStatus: asset.currentStatus },
        newValue: { currentStatus: input.status },
        performedBy: actorLabel(actor),
        remarks: input.remarks,
      },
    });

    return asset;
  });
}
