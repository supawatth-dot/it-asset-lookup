import Link from "next/link";
import { Search, Users } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/empty-state";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { requireUser } from "@/lib/auth/session";
import { listEmployees } from "@/lib/services/queries";
import { EMPLOYMENT_STATUS } from "@/lib/constants";
import { formatDate } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function EmployeesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const user = await requireUser();
  const { q } = await searchParams;
  const employees = await listEmployees(user, q);

  return (
    <>
      <PageHeader
        title="Employees"
        description="Search by employee ID, name, email or department to open the 360° view of everything they hold."
      />

      <form className="flex gap-2" action="/employees">
        <div className="relative flex-1 sm:max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input name="q" defaultValue={q ?? ""} placeholder="Employee ID, name, email or department…" className="pl-9" />
        </div>
        <Button type="submit" variant="secondary">
          Search
        </Button>
      </form>

      <Card>
        <CardContent className="p-0">
          {employees.length === 0 ? (
            <EmptyState icon={Users} title="No employees found" description="Adjust the search, or seed the demo data." />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Employee</TableHead>
                  <TableHead>Department</TableHead>
                  <TableHead>Cost Centre</TableHead>
                  <TableHead>Manager</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Last working date</TableHead>
                  <TableHead className="text-right">Assets held</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {employees.map((employee) => (
                  <TableRow key={employee.id}>
                    <TableCell>
                      <Link href={`/employees/${employee.id}`} className="font-medium text-navy-900 hover:underline">
                        {employee.fullName}
                      </Link>
                      <p className="text-xs text-muted-foreground">
                        {employee.employeeCode}
                        {employee.jobTitle ? ` · ${employee.jobTitle}` : ""}
                      </p>
                    </TableCell>
                    <TableCell className="text-muted-foreground">{employee.department ?? "—"}</TableCell>
                    <TableCell className="text-muted-foreground">{employee.costCenter ?? "—"}</TableCell>
                    <TableCell className="text-muted-foreground">{employee.managerName ?? "—"}</TableCell>
                    <TableCell>
                      <StatusBadge
                        label={EMPLOYMENT_STATUS[employee.employmentStatus].label}
                        tone={EMPLOYMENT_STATUS[employee.employmentStatus].tone}
                      />
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-muted-foreground">{formatDate(employee.lastWorkingDate)}</TableCell>
                    <TableCell className="text-right tabular-nums font-medium">{employee._count.assetsHeld}</TableCell>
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
