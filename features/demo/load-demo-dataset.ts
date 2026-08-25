import type { DemoDatasetStore } from "./demo-dataset-store"
import { generateDemoDataset, type DemoDataset } from "./generate-demo"

function hasPublicSupabaseConfig() {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  )
}

export async function loadDemoDataset(
  seed: string,
  store?: DemoDatasetStore
): Promise<DemoDataset> {
  if (!store && !hasPublicSupabaseConfig()) {
    return generateDemoDataset(seed)
  }

  const resolvedStore =
    store ??
    (await import("./supabase-demo-dataset-store")).createReadDatasetStore()
  return (await resolvedStore.load(seed)) ?? generateDemoDataset(seed)
}
