import { afterEach, describe, expect, it } from "vitest"

import type { DemoDatasetStore } from "./demo-dataset-store"
import { generateDemoDataset, type DemoDataset } from "./generate-demo"
import { loadDemoDataset } from "./load-demo-dataset"
import { persistDemoDataset } from "./persist-demo-dataset"

const originalUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const originalPublishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY

afterEach(() => {
  if (originalUrl === undefined) {
    delete process.env.NEXT_PUBLIC_SUPABASE_URL
  } else {
    process.env.NEXT_PUBLIC_SUPABASE_URL = originalUrl
  }

  if (originalPublishableKey === undefined) {
    delete process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  } else {
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = originalPublishableKey
  }
})

class MemoryDatasetStore implements DemoDatasetStore {
  restaurant = new Map()
  orders = new Map()
  private dataset: DemoDataset | null = null

  async load() {
    return this.dataset
  }

  async upsert(dataset: DemoDataset) {
    this.restaurant.set(dataset.restaurant.id, dataset.restaurant)
    for (const order of dataset.orders) {
      this.orders.set(order.id, order)
    }
    this.dataset = dataset
  }
}

describe("demo dataset repository", () => {
  it("uses the exact seeded dataset without Supabase configuration", async () => {
    delete process.env.NEXT_PUBLIC_SUPABASE_URL
    delete process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY

    await expect(loadDemoDataset("foodvision-v1")).resolves.toEqual(
      generateDemoDataset("foodvision-v1")
    )
  })

  it("returns persisted data when a configured store has it", async () => {
    const dataset = generateDemoDataset("foodvision-v1")
    const store = new MemoryDatasetStore()
    await store.upsert(dataset)

    await expect(loadDemoDataset("foodvision-v1", store)).resolves.toBe(dataset)
  })

  it("persists a repeated seed idempotently", async () => {
    const dataset = generateDemoDataset("foodvision-v1")
    const store = new MemoryDatasetStore()

    await persistDemoDataset(dataset, store)
    await persistDemoDataset(dataset, store)

    expect(store.restaurant.size).toBe(1)
    expect(store.orders.size).toBe(dataset.orders.length)
  })
})
