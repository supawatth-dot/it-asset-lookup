"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { CHART_INK } from "@/lib/constants";

export function ChartTooltip({
  active,
  payload,
  formatter,
}: {
  active?: boolean;
  payload?: Array<{ name?: string; value?: number; payload?: Record<string, unknown> }>;
  formatter?: (value: number, row: Record<string, unknown>) => string;
}) {
  if (!active || !payload?.length) return null;
  const entry = payload[0];
  const row = (entry.payload ?? {}) as Record<string, unknown>;
  const label = String(row.name ?? entry.name ?? "");
  const value = Number(entry.value ?? 0);

  return (
    <div className="rounded-md border border-border bg-card px-3 py-2 text-xs shadow-md">
      <p className="font-medium text-navy-900">{label}</p>
      <p className="tabular-nums text-muted-foreground">{formatter ? formatter(value, row) : value.toLocaleString()}</p>
    </div>
  );
}

export function ChartFrame({
  title,
  description,
  children,
  footer,
}: {
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <section
      className="flex flex-col rounded-lg border border-border shadow-sm"
      style={{ backgroundColor: CHART_INK.surface }}
    >
      <header className="space-y-0.5 p-5 pb-2">
        <h3 className="text-sm font-semibold text-navy-900">{title}</h3>
        {description ? <p className="text-xs text-muted-foreground">{description}</p> : null}
      </header>
      <div className="flex-1 px-2 pb-3">{children}</div>
      {footer ? <div className="border-t border-border px-5 py-2.5 text-xs text-muted-foreground">{footer}</div> : null}
    </section>
  );
}

export function NoChartData({ message = "No data to plot yet." }: { message?: string }) {
  return (
    <div className="grid h-[240px] place-items-center px-5 text-center text-sm text-muted-foreground">{message}</div>
  );
}

/**
 * Measures its own width and hands it to the chart, which is then rendered at an
 * explicit size. Keeps chart sizing in one place and avoids the extra wrapper
 * element Recharts' ResponsiveContainer inserts.
 */
export function ChartCanvas({
  height,
  children,
}: {
  height: number;
  children: (width: number) => ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);

  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;

    const measure = () => setWidth(element.clientWidth);
    measure();

    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} className="w-full" style={{ height }}>
      {width > 0 ? children(width) : null}
    </div>
  );
}
