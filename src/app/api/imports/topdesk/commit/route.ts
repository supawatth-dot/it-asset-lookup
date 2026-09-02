import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { readSheetRows } from "@/lib/import/parse";
import { parseMapping, readImportRequest } from "@/lib/import/request";
import { unmappedRequiredFields } from "@/lib/import/validate";
import { commitImport } from "@/lib/services/import";

export const runtime = "nodejs";
export const maxDuration = 120;

/** Step 3 — write the accepted rows. Re-running the same file updates rather than duplicates. */
export async function POST(request: Request) {
  const parsed = await readImportRequest(request);
  if (parsed instanceof NextResponse) return parsed;

  const sheetName = String(parsed.form.get("sheet") ?? "");
  const mapping = parseMapping(parsed.form.get("mapping"));

  const missing = unmappedRequiredFields(mapping);
  if (missing.length > 0) {
    return NextResponse.json({ error: `Map the required fields first: ${missing.join(", ")}.` }, { status: 400 });
  }

  try {
    const { rows } = readSheetRows(parsed.buffer, sheetName);
    const result = await commitImport(
      { fileName: parsed.fileName, sheetName, mapping, rows },
      { id: parsed.user.id, fullName: parsed.user.fullName, email: parsed.user.email },
    );

    revalidatePath("/assets");
    revalidatePath("/dashboard");
    revalidatePath("/imports/topdesk");

    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "The import could not be committed." },
      { status: 400 },
    );
  }
}
