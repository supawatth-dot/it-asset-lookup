"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth/session";
import { assertCan } from "@/lib/auth/rbac";

export type KitState = { error?: string; success?: string };

type ParsedItem = { category: string; quantity: number; isMandatory: boolean; subcategory?: string; notes?: string };

/**
 * Kit lines are entered one per row as: `quantity x category [optional]`.
 * Example: `2 x Monitor`, `1 x Docking Station [optional]`.
 */
function parseItems(raw: string): { items: ParsedItem[]; error?: string } {
  const items: ParsedItem[] = [];
  for (const line of raw.split("\n").map((value) => value.trim()).filter(Boolean)) {
    const optional = /\[optional\]/i.test(line);
    const cleaned = line.replace(/\[optional\]/i, "").trim();
    const match = cleaned.match(/^(?:(\d+)\s*[x×]\s*)?(.+)$/i);
    if (!match) return { items: [], error: `Could not read the line "${line}".` };

    const quantity = Number(match[1] ?? 1);
    const category = match[2].trim();
    if (!category) return { items: [], error: `Line "${line}" has no category.` };
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 50) {
      return { items: [], error: `Line "${line}" has an invalid quantity.` };
    }
    items.push({ category, quantity, isMandatory: !optional });
  }
  return { items };
}

export async function saveKit(_state: KitState, formData: FormData): Promise<KitState> {
  const user = await requireUser();
  try {
    assertCan(user, "kit:write");
    const id = String(formData.get("id") ?? "");
    const name = String(formData.get("name") ?? "").trim();
    const description = String(formData.get("description") ?? "").trim() || null;
    const jobTitle = String(formData.get("jobTitle") ?? "").trim() || null;
    if (!name) return { error: "Give the kit a name." };

    const { items, error } = parseItems(String(formData.get("items") ?? ""));
    if (error) return { error };
    if (items.length === 0) return { error: "Add at least one line, for example “1 x Laptop”." };

    if (id) {
      await prisma.$transaction([
        prisma.assetKitItem.deleteMany({ where: { kitId: id } }),
        prisma.assetKit.update({ where: { id }, data: { name, description, jobTitle, items: { create: items } } }),
      ]);
    } else {
      const existing = await prisma.assetKit.findUnique({ where: { name } });
      if (existing) return { error: `A kit named “${name}” already exists.` };
      await prisma.assetKit.create({ data: { name, description, jobTitle, items: { create: items } } });
    }

    revalidatePath("/settings/asset-kits");
    revalidatePath("/hr-workflow");
    return { success: id ? "Kit updated." : "Kit created." };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "The kit could not be saved." };
  }
}

export async function toggleKit(_state: KitState, formData: FormData): Promise<KitState> {
  const user = await requireUser();
  try {
    assertCan(user, "kit:write");
    const id = String(formData.get("id") ?? "");
    const kit = await prisma.assetKit.findUnique({ where: { id } });
    if (!kit) return { error: "Kit not found." };

    await prisma.assetKit.update({ where: { id }, data: { isActive: !kit.isActive } });
    revalidatePath("/settings/asset-kits");
    return { success: kit.isActive ? "Kit retired." : "Kit reactivated." };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "The kit could not be updated." };
  }
}
