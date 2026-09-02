"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  CheckCircle2,
  FileSpreadsheet,
  Loader2,
  RefreshCw,
  Upload,
  XCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { StatusBadge } from "@/components/status-badge";
import {
  exactAutoMatch,
  FIELD_GROUP_LABELS,
  TARGET_FIELDS,
  type ColumnMapping,
  type TargetField,
} from "@/lib/import/fields";

const NOT_MAPPED = "";

type SheetPreview = { name: string; headers: string[]; rows: Record<string, string>[]; totalRows: number };
type WorkbookPreview = { fileName: string; sheets: SheetPreview[] };

type Issue = { level: "error" | "warning"; code: string; message: string; field?: string };
type ValidationResponse = {
  summary: { totalRows: number; createCount: number; updateCount: number; rejectCount: number; warningCount: number };
  rows: { rowNumber: number; action: string; assetTag: string; serialNumber: string; issues: Issue[] }[];
  sample: { rowNumber: number; action: string; values: Record<string, unknown> }[];
};
type CommitResponse = { batchId: string; created: number; updated: number; rejected: number; unchanged: number };

export function TopdeskImportClient() {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<WorkbookPreview | null>(null);
  const [sheetName, setSheetName] = useState("");
  const [mapping, setMapping] = useState<ColumnMapping>({});
  const [validation, setValidation] = useState<ValidationResponse | null>(null);
  const [commit, setCommit] = useState<CommitResponse | null>(null);
  const [busy, setBusy] = useState<"analyze" | "validate" | "commit" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const sheet = preview?.sheets.find((entry) => entry.name === sheetName) ?? null;

  const requiredMissing = useMemo(
    () => TARGET_FIELDS.filter((field) => field.required && !mapping[field.key]).map((field) => field.label),
    [mapping],
  );
  const mappedCount = Object.values(mapping).filter(Boolean).length;

  function reset() {
    setFile(null);
    setPreview(null);
    setSheetName("");
    setMapping({});
    setValidation(null);
    setCommit(null);
    setError(null);
    if (inputRef.current) inputRef.current.value = "";
  }

  async function analyze(selected: File) {
    setBusy("analyze");
    setError(null);
    setValidation(null);
    setCommit(null);
    try {
      const body = new FormData();
      body.append("file", selected);
      const response = await fetch("/api/imports/topdesk/analyze", { method: "POST", body });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "The file could not be read.");

      const workbook = data as WorkbookPreview;
      setPreview(workbook);
      setFile(selected);
      const firstWithRows = workbook.sheets.find((entry) => entry.totalRows > 0) ?? workbook.sheets[0];
      setSheetName(firstWithRows?.name ?? "");
      setMapping({});
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The file could not be read.");
    } finally {
      setBusy(null);
    }
  }

  async function callStep(step: "validate" | "commit") {
    if (!file || !sheetName) return;
    setBusy(step);
    setError(null);
    try {
      const body = new FormData();
      body.append("file", file);
      body.append("sheet", sheetName);
      body.append("mapping", JSON.stringify(mapping));
      const response = await fetch(`/api/imports/topdesk/${step}`, { method: "POST", body });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "The request failed.");

      if (step === "validate") setValidation(data as ValidationResponse);
      else {
        setCommit(data as CommitResponse);
        setValidation(null);
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The request failed.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-5">
      {/* Step 1 — file --------------------------------------------------- */}
      <Card>
        <CardHeader>
          <CardTitle>1 · Upload the TOPdesk export</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div
            onDragOver={(event) => {
              event.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(event) => {
              event.preventDefault();
              setDragging(false);
              const dropped = event.dataTransfer.files?.[0];
              if (dropped) void analyze(dropped);
            }}
            className={cn(
              "flex flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed px-6 py-10 text-center transition-colors",
              dragging ? "border-navy-600 bg-accent" : "border-border bg-muted/40",
            )}
          >
            <FileSpreadsheet className="h-7 w-7 text-navy-500" />
            <p className="text-sm font-medium text-navy-900">Drop the export here, or choose a file</p>
            <p className="text-xs text-muted-foreground">Excel .xlsx and .xls, or .csv</p>
            <input
              ref={inputRef}
              type="file"
              accept=".xlsx,.xls,.csv"
              className="hidden"
              onChange={(event) => {
                const selected = event.target.files?.[0];
                if (selected) void analyze(selected);
              }}
            />
            <Button type="button" variant="outline" size="sm" onClick={() => inputRef.current?.click()} disabled={busy !== null}>
              {busy === "analyze" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
              Choose file
            </Button>
          </div>

          {error ? (
            <p className="flex items-start gap-2 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800">
              <XCircle className="mt-0.5 h-4 w-4 shrink-0" />
              {error}
            </p>
          ) : null}

          {preview ? (
            <div className="space-y-3 rounded-md border border-border p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-navy-900">{preview.fileName}</p>
                  <p className="text-xs text-muted-foreground">
                    {preview.sheets.length} sheet{preview.sheets.length === 1 ? "" : "s"} ·{" "}
                    {preview.sheets.reduce((sum, entry) => sum + entry.totalRows, 0).toLocaleString()} data rows in total
                  </p>
                </div>
                <Button type="button" variant="ghost" size="sm" onClick={reset}>
                  <RefreshCw className="h-4 w-4" /> Start over
                </Button>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Sheet to import</label>
                <Select
                  value={sheetName}
                  onChange={(event) => {
                    setSheetName(event.target.value);
                    setMapping({});
                    setValidation(null);
                  }}
                >
                  {preview.sheets.map((entry) => (
                    <option key={entry.name} value={entry.name}>
                      {entry.name} — {entry.headers.length} columns, {entry.totalRows.toLocaleString()} rows
                    </option>
                  ))}
                </Select>
              </div>

              {sheet ? (
                <div>
                  <p className="mb-1.5 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    Columns found in &ldquo;{sheet.name}&rdquo;
                  </p>
                  {sheet.headers.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No header row could be identified on this sheet.</p>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {sheet.headers.map((header) => (
                        <span key={header} className="rounded-full border border-border bg-muted px-2.5 py-1 font-mono text-xs text-navy-800">
                          {header}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ) : null}
            </div>
          ) : null}
        </CardContent>
      </Card>

      {/* Step 2 — mapping ------------------------------------------------ */}
      {sheet && sheet.headers.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle className="flex flex-wrap items-center justify-between gap-3">
              <span>2 · Map columns to system fields</span>
              <span className="text-xs font-normal text-muted-foreground">
                {mappedCount} of {TARGET_FIELDS.length} fields mapped
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setMapping(exactAutoMatch(sheet.headers));
                  setValidation(null);
                }}
              >
                Auto-match identical column names
              </Button>
              <Button type="button" variant="ghost" size="sm" onClick={() => { setMapping({}); setValidation(null); }}>
                Clear all mappings
              </Button>
              <p className="text-xs text-muted-foreground">
                Auto-match compares names literally. Anything it cannot match stays <strong>Not mapped</strong> — nothing is guessed.
              </p>
            </div>

            {(Object.keys(FIELD_GROUP_LABELS) as TargetField["group"][]).map((group) => {
              const fields = TARGET_FIELDS.filter((field) => field.group === group);
              return (
                <div key={group} className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wide text-navy-500">{FIELD_GROUP_LABELS[group]}</p>
                  <div className="grid gap-2 lg:grid-cols-2">
                    {fields.map((field) => {
                      const value = mapping[field.key] ?? NOT_MAPPED;
                      return (
                        <div
                          key={field.key}
                          className={cn(
                            "grid grid-cols-1 items-center gap-2 rounded-md border p-3 sm:grid-cols-2",
                            field.required && !value ? "border-amber-300 bg-amber-50/50" : "border-border",
                          )}
                        >
                          <div className="min-w-0">
                            <p className="flex items-center gap-1.5 text-sm font-medium text-navy-900">
                              {field.label}
                              {field.required ? (
                                <span className="rounded bg-navy-800 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-white">
                                  Required
                                </span>
                              ) : null}
                            </p>
                            <p className="text-xs text-muted-foreground">{field.hint ?? field.labelTh}</p>
                          </div>
                          <Select
                            value={value}
                            aria-label={`Source column for ${field.label}`}
                            onChange={(event) => {
                              const next = event.target.value;
                              setMapping((current) => {
                                const updated = { ...current };
                                if (next) updated[field.key] = next;
                                else delete updated[field.key];
                                return updated;
                              });
                              setValidation(null);
                            }}
                          >
                            <option value={NOT_MAPPED}>Not mapped</option>
                            {sheet.headers.map((header) => (
                              <option key={header} value={header}>
                                {header}
                              </option>
                            ))}
                          </Select>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}

            {requiredMissing.length > 0 ? (
              <p className="flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                Still to map: {requiredMissing.join(", ")}.
              </p>
            ) : null}

            <div className="flex flex-wrap gap-2">
              <Button type="button" onClick={() => void callStep("validate")} disabled={requiredMissing.length > 0 || busy !== null}>
                {busy === "validate" ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                Check the data
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : null}

      {/* Step 3 — validation results ------------------------------------- */}
      {validation ? (
        <Card>
          <CardHeader>
            <CardTitle>3 · Review before importing</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Stat label="Rows read" value={validation.summary.totalRows} />
              <Stat label="Will be created" value={validation.summary.createCount} tone="positive" />
              <Stat label="Will be updated" value={validation.summary.updateCount} tone="info" />
              <Stat label="Will be rejected" value={validation.summary.rejectCount} tone={validation.summary.rejectCount ? "danger" : "neutral"} />
            </div>

            {validation.rows.length === 0 ? (
              <p className="flex items-center gap-2 rounded-md border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                No problems found. Every row is ready to import.
              </p>
            ) : (
              <div className="space-y-2">
                <p className="text-sm font-medium text-navy-900">
                  {validation.rows.length} row{validation.rows.length === 1 ? "" : "s"} need attention
                </p>
                <div className="max-h-[360px] overflow-y-auto rounded-md border border-border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Row</TableHead>
                        <TableHead>Asset Tag</TableHead>
                        <TableHead>Serial</TableHead>
                        <TableHead>Outcome</TableHead>
                        <TableHead>Problems</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {validation.rows.map((row) => (
                        <TableRow key={row.rowNumber}>
                          <TableCell className="tabular-nums text-muted-foreground">{row.rowNumber}</TableCell>
                          <TableCell className="font-mono text-xs">{row.assetTag || "—"}</TableCell>
                          <TableCell className="font-mono text-xs text-muted-foreground">{row.serialNumber || "—"}</TableCell>
                          <TableCell>
                            <StatusBadge
                              label={row.action === "reject" ? "Rejected" : row.action === "update" ? "Update" : "Create"}
                              tone={row.action === "reject" ? "lost" : row.action === "update" ? "assigned" : "available"}
                            />
                          </TableCell>
                          <TableCell>
                            <ul className="space-y-1">
                              {row.issues.map((issue, index) => (
                                <li
                                  key={`${row.rowNumber}-${index}`}
                                  className={cn("text-xs", issue.level === "error" ? "text-red-700" : "text-amber-700")}
                                >
                                  {issue.level === "error" ? "✕" : "!"} {issue.message}
                                </li>
                              ))}
                            </ul>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </div>
            )}

            {validation.sample.length > 0 ? (
              <details className="rounded-md border border-border p-3">
                <summary className="cursor-pointer text-sm font-medium text-navy-900">Preview the mapped values</summary>
                <pre className="mt-2 max-h-[240px] overflow-auto rounded bg-muted p-3 font-mono text-[11px] leading-relaxed text-navy-800">
                  {JSON.stringify(validation.sample, null, 2)}
                </pre>
              </details>
            ) : null}

            <p className="rounded-md border border-navy-200 bg-accent p-3 text-xs text-navy-800">
              Rejected rows are never written — they are stored on the import batch so they can be corrected and re-uploaded. Importing the
              same file twice matches on <strong>Asset Tag</strong> and updates in place, so no duplicate asset is created.
            </p>

            <Button type="button" onClick={() => void callStep("commit")} disabled={busy !== null || validation.summary.totalRows === 0}>
              {busy === "commit" ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Import {validation.summary.createCount + validation.summary.updateCount} row
              {validation.summary.createCount + validation.summary.updateCount === 1 ? "" : "s"}
            </Button>
          </CardContent>
        </Card>
      ) : null}

      {/* Result ----------------------------------------------------------- */}
      {commit ? (
        <Card className="border-emerald-300">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-emerald-800">
              <CheckCircle2 className="h-5 w-5" /> Import complete
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Stat label="Created" value={commit.created} tone="positive" />
              <Stat label="Updated" value={commit.updated} tone="info" />
              <Stat label="Unchanged" value={commit.unchanged} />
              <Stat label="Rejected" value={commit.rejected} tone={commit.rejected ? "danger" : "neutral"} />
            </div>
            <div className="flex flex-wrap gap-2">
              <Button asChild size="sm">
                <Link href="/assets">Open the asset register</Link>
              </Button>
              <Button type="button" variant="outline" size="sm" onClick={reset}>
                Import another file
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}

function Stat({
  label,
  value,
  tone = "neutral",
}: {
  label: string;
  value: number;
  tone?: "neutral" | "positive" | "info" | "danger";
}) {
  const tones = {
    neutral: "text-navy-900",
    positive: "text-emerald-700",
    info: "text-blue-700",
    danger: "text-red-700",
  } as const;
  return (
    <div className="rounded-md border border-border bg-card px-3 py-2.5">
      <p className="text-xs uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className={cn("text-xl font-semibold tabular-nums", tones[tone])}>{value.toLocaleString()}</p>
    </div>
  );
}
