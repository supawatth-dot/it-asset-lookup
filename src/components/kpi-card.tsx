import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatNumber } from "@/lib/format";

export function KpiCard({
  label,
  value,
  icon: Icon,
  tone = "neutral",
  hint,
  href,
}: {
  label: string;
  value: number | string;
  icon: LucideIcon;
  tone?: "neutral" | "positive" | "info" | "warning" | "danger";
  hint?: string;
  href?: string;
}) {
  const tones = {
    neutral: "bg-navy-100 text-navy-700",
    positive: "bg-emerald-100 text-emerald-700",
    info: "bg-blue-100 text-blue-700",
    warning: "bg-amber-100 text-amber-700",
    danger: "bg-red-100 text-red-700",
  } as const;

  const body = (
    <div className="flex h-full items-start justify-between gap-3 rounded-lg border border-border bg-card p-4 shadow-sm transition-shadow hover:shadow-md">
      <div className="min-w-0 space-y-1">
        <p className="text-xs font-medium uppercase leading-tight tracking-wide text-muted-foreground">{label}</p>
        <p className="text-2xl font-semibold tabular-nums text-navy-900">
          {typeof value === "number" ? formatNumber(value) : value}
        </p>
        {hint ? <p className="truncate text-xs text-muted-foreground">{hint}</p> : null}
      </div>
      <span className={cn("grid h-9 w-9 shrink-0 place-items-center rounded-md", tones[tone])}>
        <Icon className="h-4.5 w-4.5" />
      </span>
    </div>
  );

  return href ? (
    <Link href={href} className="block h-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 rounded-lg">
      {body}
    </Link>
  ) : (
    body
  );
}
