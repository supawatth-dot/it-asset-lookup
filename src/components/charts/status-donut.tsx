"use client";

import { Cell, Pie, PieChart, Tooltip } from "recharts";
import { STATUS_CHART_COLOR, type StatusTone } from "@/lib/constants";
import { ChartCanvas, ChartTooltip, NoChartData } from "./chart-primitives";

type Datum = { name: string; value: number; key: string };

/** State breakdown. Colour carries the status role; the legend carries the meaning. */
export function StatusDonut({ data }: { data: Datum[] }) {
  if (data.length === 0) return <NoChartData />;
  const total = data.reduce((sum, entry) => sum + entry.value, 0);

  return (
    <div className="flex flex-col items-center gap-4 px-3 sm:flex-row">
      <div className="relative h-[190px] w-[190px] shrink-0">
        <ChartCanvas height={190}>
          {(width) => (
          <PieChart width={width} height={190}>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              innerRadius={58}
              outerRadius={88}
              paddingAngle={2}
              stroke="#ffffff"
              strokeWidth={2}
              isAnimationActive={false}
            >
              {data.map((entry) => (
                <Cell key={entry.key} fill={STATUS_CHART_COLOR[entry.key as StatusTone] ?? STATUS_CHART_COLOR.neutral} />
              ))}
            </Pie>
            <Tooltip
              content={
                <ChartTooltip
                  formatter={(value) => `${value.toLocaleString()} assets · ${total ? Math.round((value / total) * 100) : 0}%`}
                />
              }
            />
          </PieChart>
          )}
        </ChartCanvas>
        <div className="pointer-events-none absolute inset-0 grid place-items-center">
          <div className="text-center">
            <p className="text-xl font-semibold tabular-nums text-navy-900">{total.toLocaleString()}</p>
            <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Assets</p>
          </div>
        </div>
      </div>

      <ul className="w-full min-w-0 flex-1 space-y-1.5">
        {data.map((entry) => (
          <li key={entry.key} className="flex items-center gap-2.5 text-sm">
            <span
              className="h-2.5 w-2.5 shrink-0 rounded-sm"
              style={{ backgroundColor: STATUS_CHART_COLOR[entry.key as StatusTone] ?? STATUS_CHART_COLOR.neutral }}
            />
            <span className="min-w-0 flex-1 truncate text-navy-800">{entry.name}</span>
            <span className="tabular-nums font-medium text-navy-900">{entry.value.toLocaleString()}</span>
            <span className="w-10 shrink-0 text-right tabular-nums text-xs text-muted-foreground">
              {total ? Math.round((entry.value / total) * 100) : 0}%
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
