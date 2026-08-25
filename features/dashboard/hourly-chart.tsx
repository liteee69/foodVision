"use client"

import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts"

import {
  ChartConfig,
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart"

import type { HourlyRevenueModel } from "./overview-model"

const chartConfig = {
  actual: {
    label: "Pasirinkta diena",
    color: "var(--chart-2)",
  },
  baseline: {
    label: "Įprastai",
    color: "var(--chart-1)",
  },
} satisfies ChartConfig

export function HourlyChart({ data }: { data: readonly HourlyRevenueModel[] }) {
  return (
    <ChartContainer config={chartConfig} className="aspect-auto h-72 w-full">
      <BarChart accessibilityLayer data={data} margin={{ left: 0, right: 8 }}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="hour" tickLine={false} axisLine={false} />
        <YAxis
          width={42}
          tickLine={false}
          axisLine={false}
          tickFormatter={(value) => `${value} €`}
        />
        <ChartTooltip
          content={
            <ChartTooltipContent
              formatter={(value, name) => (
                <div className="flex w-full items-center justify-between gap-4">
                  <span className="text-muted-foreground">
                    {chartConfig[name as keyof typeof chartConfig]?.label}
                  </span>
                  <span className="font-mono font-medium tabular-nums">
                    {Number(value).toLocaleString("lt-LT")} €
                  </span>
                </div>
              )}
            />
          }
        />
        <ChartLegend content={<ChartLegendContent />} />
        <Bar dataKey="baseline" fill="var(--color-baseline)" radius={3} />
        <Bar dataKey="actual" fill="var(--color-actual)" radius={3} />
      </BarChart>
    </ChartContainer>
  )
}
