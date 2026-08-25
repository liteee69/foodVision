import type { DemoDataset } from "./generate-demo"

export interface DemoDatasetStore {
  load(seed: string): Promise<DemoDataset | null>
  upsert(dataset: DemoDataset): Promise<void>
}
