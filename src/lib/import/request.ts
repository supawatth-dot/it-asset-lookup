import "server-only";
import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth/session";
import { can } from "@/lib/auth/rbac";
import { isSupportedFile, SUPPORTED_EXTENSIONS } from "./parse";
import type { ColumnMapping, TargetFieldKey } from "./fields";
import { TARGET_FIELD_KEYS } from "./fields";

export type ImportRequest = {
  user: NonNullable<Awaited<ReturnType<typeof getSessionUser>>>;
  buffer: Buffer;
  fileName: string;
  form: FormData;
};

function maxBytes(): number {
  return Number(process.env.MAX_IMPORT_FILE_MB ?? 10) * 1024 * 1024;
}

/** Shared guard: authentication, permission, file type and size. */
export async function readImportRequest(request: Request): Promise<ImportRequest | NextResponse> {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Not authenticated." }, { status: 401 });
  if (!can(user, "import:write")) return NextResponse.json({ error: "Your role cannot import data." }, { status: 403 });

  const form = await request.formData();
  const file = form.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "No file was uploaded." }, { status: 400 });

  if (!isSupportedFile(file.name)) {
    return NextResponse.json(
      { error: `Unsupported file type. Accepted formats: ${SUPPORTED_EXTENSIONS.join(", ")}.` },
      { status: 400 },
    );
  }
  if (file.size > maxBytes()) {
    return NextResponse.json(
      { error: `The file is larger than the ${process.env.MAX_IMPORT_FILE_MB ?? 10} MB limit.` },
      { status: 413 },
    );
  }

  return { user, buffer: Buffer.from(await file.arrayBuffer()), fileName: file.name, form };
}

/** Accepts only known target-field keys, so an unexpected key cannot reach the writer. */
export function parseMapping(raw: unknown): ColumnMapping {
  if (typeof raw !== "string" || !raw.trim()) return {};
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return {};
  }
  if (typeof parsed !== "object" || parsed === null) return {};

  const mapping: ColumnMapping = {};
  for (const key of TARGET_FIELD_KEYS) {
    const value = (parsed as Record<string, unknown>)[key];
    if (typeof value === "string" && value.length > 0) mapping[key as TargetFieldKey] = value;
  }
  return mapping;
}
