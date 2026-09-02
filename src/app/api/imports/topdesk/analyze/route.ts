import { NextResponse } from "next/server";
import { parseWorkbook } from "@/lib/import/parse";
import { readImportRequest } from "@/lib/import/request";

export const runtime = "nodejs";

/** Step 1 — report what the uploaded file actually contains. Nothing is written. */
export async function POST(request: Request) {
  const parsed = await readImportRequest(request);
  if (parsed instanceof NextResponse) return parsed;

  try {
    const preview = parseWorkbook(parsed.buffer, parsed.fileName, 15);
    return NextResponse.json(preview);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "The file could not be read." },
      { status: 400 },
    );
  }
}
