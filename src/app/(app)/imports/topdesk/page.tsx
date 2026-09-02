import { redirect } from "next/navigation";
import { FileSpreadsheet } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/empty-state";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { requireUser } from "@/lib/auth/session";
import { can } from "@/lib/auth/rbac";
import { prisma } from "@/lib/prisma";
import { formatDateTime } from "@/lib/format";
import { TopdeskImportClient } from "./import-client";

export const dynamic = "force-dynamic";

export default async function TopdeskImportPage() {
  const user = await requireUser();
  if (!can(user, "import:write")) redirect("/dashboard");

  const batches = await prisma.importBatch.findMany({ orderBy: { importedAt: "desc" }, take: 20 });

  return (
    <>
      <PageHeader
        title="TOPdesk import"
        description="Upload the export, tell the system which column means what, review the problems, then import. Re-importing the same file updates the register instead of duplicating it."
      />

      <TopdeskImportClient />

      <Card>
        <CardHeader>
          <CardTitle>Import history</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {batches.length === 0 ? (
            <EmptyState
              icon={FileSpreadsheet}
              title="Nothing imported yet"
              description="Once a file is imported, every batch is listed here with its column mapping and rejected rows."
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>File</TableHead>
                  <TableHead>Sheet</TableHead>
                  <TableHead>Imported</TableHead>
                  <TableHead>By</TableHead>
                  <TableHead className="text-right">Rows</TableHead>
                  <TableHead className="text-right">Created</TableHead>
                  <TableHead className="text-right">Updated</TableHead>
                  <TableHead className="text-right">Rejected</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {batches.map((batch) => (
                  <TableRow key={batch.id}>
                    <TableCell className="max-w-[220px] truncate font-medium text-navy-900">{batch.sourceFileName}</TableCell>
                    <TableCell className="text-muted-foreground">{batch.sourceSheet ?? "—"}</TableCell>
                    <TableCell className="whitespace-nowrap text-muted-foreground">{formatDateTime(batch.importedAt)}</TableCell>
                    <TableCell className="max-w-[180px] truncate text-muted-foreground">{batch.importedBy ?? "—"}</TableCell>
                    <TableCell className="text-right tabular-nums">{batch.totalRows}</TableCell>
                    <TableCell className="text-right tabular-nums text-emerald-700">{batch.createdRows}</TableCell>
                    <TableCell className="text-right tabular-nums text-blue-700">{batch.updatedRows}</TableCell>
                    <TableCell className="text-right tabular-nums text-red-700">{batch.failedRows}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </>
  );
}
