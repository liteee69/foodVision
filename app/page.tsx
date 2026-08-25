import { AppShell } from "@/components/app-shell"
import { Overview } from "@/features/dashboard/overview"
import {
  buildOverviewModel,
  getSupportedDemoDates,
} from "@/features/dashboard/overview-model"
import { loadDemoDataset } from "@/features/demo/load-demo-dataset"

const DEFAULT_DATE = "2026-08-18"

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ date?: string }>
}) {
  const dataset = await loadDemoDataset("foodvision-v1")
  const requestedDate = (await searchParams).date
  const selectedDate = getSupportedDemoDates(dataset).includes(
    requestedDate ?? ""
  )
    ? requestedDate!
    : DEFAULT_DATE
  const model = await buildOverviewModel(dataset, selectedDate)

  return (
    <AppShell>
      <Overview model={model} />
    </AppShell>
  )
}
