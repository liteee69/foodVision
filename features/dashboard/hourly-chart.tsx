"use client"

import { useId } from "react"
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
  const captionId = useId()

  return (
    <figure aria-labelledby={captionId}>
      <figcaption id={captionId} className="sr-only">
        Pajamos pagal valandą
      </figcaption>
      <ChartContainer
        aria-hidden="true"
        config={chartConfig}
        className="aspect-auto h-72 w-full"
      >
        <BarChart data={data} margin={{ left: 0, right: 8 }}>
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
      <table className="sr-only">
        <caption>Pajamos pagal valandą</caption>
        <thead>
          <tr>
            <th scope="col">Valanda</th>
            <th scope="col">Pasirinkta diena</th>
            <th scope="col">Įprastai</th>
          </tr>
        </thead>
        <tbody>
          {data.map((item) => (
            <tr key={item.hour}>
              <th scope="row">{item.hour}</th>
              <td>{item.actual} €</td>
              <td>{item.baseline} €</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  )
}
