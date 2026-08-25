import { notFound } from "next/navigation"

import { AppShell } from "@/components/app-shell"
import { InsightDetail } from "@/features/dashboard/insight-detail"
import { buildInsightDetailModel } from "@/features/dashboard/insight-model"
import { loadDemoDataset } from "@/features/demo/load-demo-dataset"

const DEFAULT_DATE = "2026-08-18"

export default async function InsightPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ date?: string }>
}) {
  const dataset = await loadDemoDataset("foodvision-v1")
  const [{ id }, query] = await Promise.all([params, searchParams])
  const selectedDate = dataset.days.some((day) => day.date === query.date)
    ? query.date!
    : DEFAULT_DATE
  const model = await buildInsightDetailModel(dataset, selectedDate, id)

  if (!model) notFound()

  return (
    <AppShell>
      <InsightDetail model={model} />
    </AppShell>
  )
}
