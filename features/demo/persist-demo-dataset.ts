import type { DemoDatasetStore } from "./demo-dataset-store"
import type { DemoDataset } from "./generate-demo"

export async function persistDemoDataset(
  dataset: DemoDataset,
  store?: DemoDatasetStore
) {
  const resolvedStore =
    store ??
    (await import("./supabase-demo-dataset-store")).createWriteDatasetStore()
  await resolvedStore.upsert(dataset)
}
