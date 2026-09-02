"use client";

import { Bar, BarChart, CartesianGrid, Cell, LabelList, Tooltip, XAxis, YAxis } from "recharts";
import { CHART_INK, STATUS_CHART_COLOR } from "@/lib/constants";
import { ChartCanvas, ChartTooltip, NoChartData } from "./chart-primitives";

type Datum = { bucket: string; count: number };

/** Three fixed windows — closer to expiry reads more urgent. */
export function WarrantyBuckets({ data }: { data: Datum[] }) {
  if (data.every((entry) => entry.count === 0)) {
    return <NoChartData message="No warranties expire in the next 90 days." />;
  }
  const tones = [STATUS_CHART_COLOR.lost, STATUS_CHART_COLOR.repair, STATUS_CHART_COLOR.assigned];
  const rows = data.map((entry) => ({ name: entry.bucket, value: entry.count }));

  return (
    <ChartCanvas height={240}>
      {(width) => (
      <BarChart width={width} height={240} data={rows} margin={{ top: 20, right: 12, bottom: 4, left: 4 }}>
        <CartesianGrid vertical={false} stroke={CHART_INK.grid} />
        <XAxis dataKey="name" tickLine={false} axisLine={false} tick={{ fill: CHART_INK.axis, fontSize: 12 }} />
        <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fill: CHART_INK.axis, fontSize: 11 }} width={30} />
        <Tooltip cursor={{ fill: "rgba(42,120,214,0.06)" }} content={<ChartTooltip formatter={(value) => `${value} assets`} />} />
        <Bar dataKey="value" radius={[4, 4, 0, 0]} maxBarSize={56} isAnimationActive={false}>
          {rows.map((entry, index) => (
            <Cell key={entry.name} fill={tones[index] ?? tones[2]} />
          ))}
          <LabelList
            dataKey="value"
            position="top"
            offset={6}
            style={{ fill: CHART_INK.axis, fontSize: 11, fontVariantNumeric: "tabular-nums" }}
          />
        </Bar>
      </BarChart>
      )}
    </ChartCanvas>
  );
}
