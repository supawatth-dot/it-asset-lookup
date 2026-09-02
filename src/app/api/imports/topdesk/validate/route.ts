import { NextResponse } from "next/server";
import { readSheetRows } from "@/lib/import/parse";
import { parseMapping, readImportRequest } from "@/lib/import/request";
import { unmappedRequiredFields } from "@/lib/import/validate";
import { preflightImport } from "@/lib/services/import";

export const runtime = "nodejs";

const MAX_REPORTED_ROWS = 200;

/** Step 2 — dry run. Reports every problem before anything is written. */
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
    const result = await preflightImport(rows, mapping);

    return NextResponse.json({
      summary: result.summary,
      rows: result.rows
        .filter((row) => row.issues.length > 0)
        .slice(0, MAX_REPORTED_ROWS)
        .map((row) => ({
          rowNumber: row.rowNumber,
          action: row.action,
          assetTag: String(row.values.assetTag ?? ""),
          serialNumber: String(row.values.serialNumber ?? ""),
          issues: row.issues,
        })),
      sample: result.rows.slice(0, 10).map((row) => ({
        rowNumber: row.rowNumber,
        action: row.action,
        values: Object.fromEntries(
          Object.entries(row.values).map(([key, value]) => [key, value instanceof Date ? value.toISOString().slice(0, 10) : value]),
        ),
      })),
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "The file could not be validated." },
      { status: 400 },
    );
  }
}
