"use client";

import { Bar, BarChart, CartesianGrid, Tooltip, XAxis, YAxis, LabelList } from "recharts";
import { CHART_COLORS, CHART_INK } from "@/lib/constants";
import { formatMoney, formatNumber } from "@/lib/format";
import { ChartCanvas, ChartTooltip, NoChartData } from "./chart-primitives";

type Datum = { name: string; value: number };

/**
 * Horizontal bars: one series, magnitude across named categories. A single hue —
 * the bar length carries the comparison, so per-bar colour would be decoration.
 * Values are labelled directly, so the chart reads without hovering.
 */
export function CategoryBar({
  data,
  format: formatKind = "count",
  currency = "THB",
  height,
}: {
  data: Datum[];
  /** Kept serialisable so the chart can be configured from a Server Component. */
  format?: "count" | "money";
  currency?: string;
  height?: number;
}) {
  if (data.length === 0) return <NoChartData />;
  const chartHeight = height ?? Math.max(data.length * 34 + 24, 200);
  const format = (value: number) =>
    formatKind === "money" ? formatMoney(value, currency, { compact: true }) : formatNumber(value);

  return (
    <ChartCanvas height={chartHeight}>
      {(width) => (
      <BarChart width={width} height={chartHeight} data={data} layout="vertical" margin={{ top: 4, right: 56, bottom: 4, left: 4 }} barCategoryGap={6}>
        <CartesianGrid horizontal={false} stroke={CHART_INK.grid} />
        <XAxis type="number" hide />
        <YAxis
          type="category"
          dataKey="name"
          width={132}
          tickLine={false}
          axisLine={false}
          tick={{ fill: CHART_INK.axis, fontSize: 12 }}
        />
        <Tooltip
          cursor={{ fill: "rgba(42,120,214,0.06)" }}
          content={<ChartTooltip formatter={(value) => format(value)} />}
        />
        <Bar dataKey="value" fill={CHART_COLORS[0]} radius={[0, 4, 4, 0]} maxBarSize={18} isAnimationActive={false}>
          <LabelList
            dataKey="value"
            position="right"
            offset={8}
            formatter={(value) => format(Number(value ?? 0))}
            style={{ fill: CHART_INK.axis, fontSize: 11, fontVariantNumeric: "tabular-nums" }}
          />
        </Bar>
      </BarChart>
      )}
    </ChartCanvas>
  );
}
