import Link from "next/link";
import { Boxes, Download } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/empty-state";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableEmpty, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { requireUser } from "@/lib/auth/session";
import { canSeeMoney } from "@/lib/auth/rbac";
import { getFilterOptions, listAssets, type AssetFilters as Filters } from "@/lib/services/queries";
import { ASSET_STATUS, WARRANTY_WARNING_DAYS } from "@/lib/constants";
import { formatDate, formatMoney, warrantyState } from "@/lib/format";
import { AssetFilters } from "./filters";

export const dynamic = "force-dynamic";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function single(value: string | string[] | undefined): string | undefined {
  const raw = Array.isArray(value) ? value[0] : value;
  return raw && raw.length ? raw : undefined;
}

export default async function AssetsPage({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireUser();
  const params = await searchParams;

  const filters: Filters = {
    q: single(params.q),
    category: single(params.category),
    status: single(params.status),
    department: single(params.department),
    costCenter: single(params.costCenter),
    warranty: single(params.warranty) as Filters["warranty"],
    page: Number(single(params.page) ?? 1),
  };

  const [{ items, total, page, pageCount }, options] = await Promise.all([
    listAssets(user, filters),
    getFilterOptions(user),
  ]);
  const showMoney = canSeeMoney(user);

  const exportQuery = new URLSearchParams(
    Object.entries(filters).filter(([, value]) => value !== undefined && value !== null && value !== "") as [string, string][],
  );
  exportQuery.delete("page");

  return (
    <>
      <PageHeader
        title="Asset register"
        description={`${total.toLocaleString()} asset${total === 1 ? "" : "s"} match the current filters.`}
        actions={
          <Button asChild variant="outline">
            <a href={`/api/assets/export?${exportQuery.toString()}`}>
              <Download className="h-4 w-4" /> Export Excel
            </a>
          </Button>
        }
      />

      <AssetFilters options={options} />

      <Card>
        <CardContent className="p-0">
          {items.length === 0 ? (
            <EmptyState
              icon={Boxes}
              title="No assets match these filters"
              description="Clear the filters, or import the TOPdesk export to populate the register."
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Asset Tag</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Brand / Model</TableHead>
                  <TableHead>Serial</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Holder</TableHead>
                  <TableHead>Cost Centre</TableHead>
                  <TableHead>Warranty</TableHead>
                  {showMoney ? <TableHead className="text-right">Value</TableHead> : null}
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.length === 0 ? (
                  <TableEmpty colSpan={showMoney ? 9 : 8}>No results</TableEmpty>
                ) : (
                  items.map((asset) => {
                    const warranty = warrantyState(asset.warrantyExpiryDate, WARRANTY_WARNING_DAYS);
                    return (
                      <TableRow key={asset.id}>
                        <TableCell>
                          <Link href={`/assets/${asset.id}`} className="font-medium text-navy-900 hover:underline">
                            {asset.assetTag}
                          </Link>
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-muted-foreground">{asset.category}</TableCell>
                        <TableCell className="min-w-[160px]">
                          <span className="block truncate text-navy-800">{[asset.brand, asset.model].filter(Boolean).join(" ") || "—"}</span>
                        </TableCell>
                        <TableCell className="font-mono text-xs text-muted-foreground">{asset.serialNumber ?? "—"}</TableCell>
                        <TableCell>
                          <StatusBadge label={ASSET_STATUS[asset.currentStatus].label} tone={ASSET_STATUS[asset.currentStatus].tone} />
                        </TableCell>
                        <TableCell className="whitespace-nowrap">
                          {asset.currentEmployee ? (
                            <Link href={`/employees/${asset.currentEmployee.id}`} className="text-navy-800 hover:underline">
                              {asset.currentEmployee.fullName}
                            </Link>
                          ) : (
                            <span className="text-muted-foreground">—</span>
                          )}
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-muted-foreground">{asset.currentCostCenter ?? "—"}</TableCell>
                        <TableCell className="whitespace-nowrap">
                          {warranty.key === "unknown" ? (
                            <span className="text-xs text-muted-foreground">No data</span>
                          ) : (
                            <span
                              className="text-xs"
                              title={formatDate(asset.warrantyExpiryDate)}
                              style={{ color: warranty.key === "expired" ? "#a52a2a" : warranty.key === "expiring" ? "#9a5b00" : "#61748c" }}
                            >
                              {warranty.key === "expired" ? "Expired" : warranty.label}
                            </span>
                          )}
                        </TableCell>
                        {showMoney ? (
                          <TableCell className="whitespace-nowrap text-right tabular-nums">
                            {asset.purchasePrice ? formatMoney(asset.purchasePrice, asset.currency) : "—"}
                          </TableCell>
                        ) : null}
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {pageCount > 1 ? (
        <div className="flex items-center justify-between text-sm">
          <p className="text-muted-foreground">
            Page {page} of {pageCount}
          </p>
          <div className="flex gap-2">
            <PageLink params={params} page={page - 1} disabled={page <= 1} label="Previous" />
            <PageLink params={params} page={page + 1} disabled={page >= pageCount} label="Next" />
          </div>
        </div>
      ) : null}
    </>
  );
}

function PageLink({
  params,
  page,
  disabled,
  label,
}: {
  params: Record<string, string | string[] | undefined>;
  page: number;
  disabled: boolean;
  label: string;
}) {
  if (disabled) {
    return (
      <Button variant="outline" size="sm" disabled>
        {label}
      </Button>
    );
  }
  const next = new URLSearchParams(
    Object.entries(params)
      .filter(([, value]) => typeof value === "string" && value)
      .map(([key, value]) => [key, value as string]),
  );
  next.set("page", String(page));
  return (
    <Button asChild variant="outline" size="sm">
      <Link href={`/assets?${next.toString()}`}>{label}</Link>
    </Button>
  );
}
