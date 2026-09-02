import "server-only";
import { Prisma, type ConditionGrade, type RepairStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { LifecycleError } from "./lifecycle";

type Actor = { id: string; fullName: string; email: string };

export type RepairUpdateInput = {
  repairId: string;
  repairStatus: RepairStatus;
  vendor?: string;
  repairCost?: number | null;
  repairNotes?: string;
  /** Condition the unit is in once the repair closes. */
  resultingCondition?: ConditionGrade;
  writeOff?: boolean;
};

/**
 * Moves a repair forward. Completing one returns the asset to stock (or writes it
 * off), and both the asset state and the audit event are written in the same
 * transaction as the repair row.
 */
export async function updateRepair(input: RepairUpdateInput, actor: Actor) {
  return prisma.$transaction(async (tx) => {
    const repair = await tx.repair.findUnique({ where: { id: input.repairId }, include: { asset: true } });
    if (!repair) throw new LifecycleError("Repair record not found.");

    const closing = input.repairStatus === "completed" || input.repairStatus === "cancelled";
    const now = new Date();

    await tx.repair.update({
      where: { id: repair.id },
      data: {
        repairStatus: input.repairStatus,
        vendor: input.vendor ?? repair.vendor,
        repairCost: input.repairCost === undefined || input.repairCost === null ? repair.repairCost : new Prisma.Decimal(input.repairCost),
        repairNotes: input.repairNotes ?? repair.repairNotes,
        sentDate: repair.sentDate ?? (input.repairStatus === "sent_to_vendor" ? now : null),
        returnedDate: closing ? now : repair.returnedDate,
      },
    });

    if (!closing) {
      await tx.assetEvent.create({
        data: {
          assetId: repair.assetId,
          eventType: "repair_started",
          previousValue: { repairStatus: repair.repairStatus },
          newValue: { repairStatus: input.repairStatus },
          performedBy: `${actor.fullName} <${actor.email}>`,
          remarks: input.repairNotes,
        },
      });
      return repair;
    }

    const nextStatus = input.writeOff ? "disposed" : "available";
    await tx.asset.update({
      where: { id: repair.assetId },
      data: {
        currentStatus: nextStatus,
        conditionGrade: input.writeOff ? "damaged" : (input.resultingCondition ?? "good"),
        currentEmployeeId: null,
      },
    });

    await tx.assetEvent.create({
      data: {
        assetId: repair.assetId,
        eventType: input.writeOff ? "disposed" : "repair_completed",
        previousValue: { currentStatus: repair.asset.currentStatus, repairStatus: repair.repairStatus },
        newValue: { currentStatus: nextStatus, repairStatus: input.repairStatus },
        performedBy: `${actor.fullName} <${actor.email}>`,
        remarks: input.repairNotes,
      },
    });

    return repair;
  });
}

export async function listRepairs(status?: RepairStatus) {
  return prisma.repair.findMany({
    where: status ? { repairStatus: status } : {},
    include: { asset: { include: { currentEmployee: { select: { id: true, fullName: true } } } } },
    orderBy: [{ repairStatus: "asc" }, { createdAt: "desc" }],
    take: 200,
  });
}

export async function createRepair(
  input: { assetId: string; issueDescription: string; vendor?: string; ticketReference?: string },
  actor: Actor,
) {
  return prisma.$transaction(async (tx) => {
    const asset = await tx.asset.findUnique({ where: { id: input.assetId } });
    if (!asset) throw new LifecycleError("Asset not found.");
    if (asset.currentStatus === "assigned") {
      throw new LifecycleError(`${asset.assetTag} is still assigned. Record the return first — a damaged return opens the repair for you.`);
    }

    const repair = await tx.repair.create({
      data: {
        assetId: asset.id,
        issueDescription: input.issueDescription,
        vendor: input.vendor,
        ticketReference: input.ticketReference,
        repairStatus: "reported",
        createdBy: `${actor.fullName} <${actor.email}>`,
      },
    });

    await tx.asset.update({ where: { id: asset.id }, data: { currentStatus: "repair", conditionGrade: "damaged" } });
    await tx.assetEvent.create({
      data: {
        assetId: asset.id,
        eventType: "repair_started",
        previousValue: { currentStatus: asset.currentStatus },
        newValue: { currentStatus: "repair", issueDescription: input.issueDescription },
        performedBy: `${actor.fullName} <${actor.email}>`,
      },
    });

    return repair;
  });
}
