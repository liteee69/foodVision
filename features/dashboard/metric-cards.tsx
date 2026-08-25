import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

import type { MetricCardModel } from "./overview-model"

export function MetricCards({
  metrics,
}: {
  metrics: readonly MetricCardModel[]
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {metrics.map((metric) => (
        <Card key={metric.label}>
          <CardHeader className="gap-2">
            <CardDescription>{metric.label}</CardDescription>
            <CardTitle className="text-2xl tabular-nums">
              {metric.value}
            </CardTitle>
            <p className="text-xs text-muted-foreground">{metric.comparison}</p>
          </CardHeader>
        </Card>
      ))}
    </div>
  )
}
