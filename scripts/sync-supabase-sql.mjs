/**
 * Copies the Prisma migration DDL into supabase/migrations/ so the schema can
 * also be applied by pasting it into the Supabase SQL editor. Prisma stays the
 * single source of truth; this file is generated.
 */
import { readdirSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const migrationsDir = "prisma/migrations";
const outDir = "supabase/migrations";
mkdirSync(outDir, { recursive: true });

const folders = readdirSync(migrationsDir, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  .sort();

for (const folder of folders) {
  const sql = readFileSync(join(migrationsDir, folder, "migration.sql"), "utf8");
  const header = `-- Generated from prisma/migrations/${folder}/migration.sql — do not edit by hand.\n-- Regenerate with: npm run db:sql\n\n`;
  writeFileSync(join(outDir, `${folder}.sql`), header + sql, "utf8");
  console.log(`Wrote ${outDir}/${folder}.sql`);
}
