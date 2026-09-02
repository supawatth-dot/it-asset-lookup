"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { ASSET_STATUS } from "@/lib/constants";

export function AssetFilters({
  options,
}: {
  options: { categories: string[]; departments: string[]; costCenters: string[] };
}) {
  const router = useRouter();
  const params = useSearchParams();
  const current = (key: string) => params.get(key) ?? "";

  function apply(key: string, value: string) {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    next.delete("page");
    router.push(`/assets?${next.toString()}`);
  }

  const hasFilters = ["q", "category", "status", "department", "costCenter", "warranty"].some((key) => current(key));

  return (
    <div className="space-y-3">
      <form
        className="flex gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          const value = new FormData(event.currentTarget).get("q");
          apply("q", String(value ?? ""));
        }}
      >
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            name="q"
            defaultValue={current("q")}
            placeholder="Search asset tag, serial number, model, brand or employee…"
            className="pl-9"
          />
        </div>
        <Button type="submit" variant="secondary">
          Search
        </Button>
      </form>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
        <Select aria-label="Category" value={current("category")} onChange={(e) => apply("category", e.target.value)}>
          <option value="">All categories</option>
          {options.categories.map((value) => (
            <option key={value} value={value}>
              {value}
            </option>
          ))}
        </Select>

        <Select aria-label="Status" value={current("status")} onChange={(e) => apply("status", e.target.value)}>
          <option value="">All statuses</option>
          {Object.entries(ASSET_STATUS).map(([value, display]) => (
            <option key={value} value={value}>
              {display.label}
            </option>
          ))}
        </Select>

        <Select aria-label="Department" value={current("department")} onChange={(e) => apply("department", e.target.value)}>
          <option value="">All departments</option>
          {options.departments.map((value) => (
            <option key={value} value={value}>
              {value}
            </option>
          ))}
        </Select>

        <Select aria-label="Cost centre" value={current("costCenter")} onChange={(e) => apply("costCenter", e.target.value)}>
          <option value="">All cost centres</option>
          {options.costCenters.map((value) => (
            <option key={value} value={value}>
              {value}
            </option>
          ))}
        </Select>

        <Select aria-label="Warranty" value={current("warranty")} onChange={(e) => apply("warranty", e.target.value)}>
          <option value="">Any warranty state</option>
          <option value="expiring">Expiring within 90 days</option>
          <option value="expired">Already expired</option>
          <option value="active">Covered beyond 90 days</option>
          <option value="none">No warranty date</option>
        </Select>
      </div>

      {hasFilters ? (
        <Button variant="ghost" size="sm" onClick={() => router.push("/assets")}>
          <X className="h-4 w-4" /> Clear filters
        </Button>
      ) : null}
    </div>
  );
}
