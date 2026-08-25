import {
  createClient as createSupabaseClient,
  type SupabaseClient,
} from "@supabase/supabase-js"

import { createAdminClient } from "@/lib/supabase/admin"

import type {
  Camera,
  Order,
  Restaurant,
  RestaurantTable,
  Review,
  ReviewTopic,
  StaffShift,
  Ticket,
  Visit,
} from "../operations/domain"
import type {
  EventPayload,
  EventSource,
  OperationalEvent,
  OperationalEventType,
} from "../operations/events"
import type { DemoDatasetStore } from "./demo-dataset-store"
import { generateDemoDataset, type DemoDataset } from "./generate-demo"

type Row = Record<string, unknown>

function value(row: Row, key: string) {
  return row[key]
}

function textValue(row: Row, key: string) {
  return String(value(row, key))
}

function nullableTextValue(row: Row, key: string) {
  const item = value(row, key)
  return item === null || item === undefined ? null : String(item)
}

async function fetchAll(
  client: SupabaseClient,
  table: string,
  restaurantId: string,
  orderColumn: string
) {
  const pageSize = 1_000
  const rows: Row[] = []

  for (let from = 0; ; from += pageSize) {
    const { data, error } = await client
      .from(table)
      .select("*")
      .eq("restaurant_id", restaurantId)
      .order(orderColumn, { ascending: true })
      .range(from, from + pageSize - 1)

    if (error) {
      throw new Error(`Failed to load ${table}: ${error.message}`)
    }

    rows.push(...((data ?? []) as Row[]))
    if (!data || data.length < pageSize) break
  }

  return rows
}

class SupabaseDemoDatasetStore implements DemoDatasetStore {
  constructor(private readonly client: SupabaseClient) {}

  async load(seed: string): Promise<DemoDataset | null> {
    const local = generateDemoDataset(seed)
    const restaurantId = local.restaurant.id
    const { data: restaurantRow, error: restaurantError } = await this.client
      .from("restaurants")
      .select("*")
      .eq("id", restaurantId)
      .maybeSingle()

    if (restaurantError) {
      throw new Error(`Failed to load restaurant: ${restaurantError.message}`)
    }
    if (!restaurantRow) return null

    const [
      cameraRows,
      tableRows,
      visitRows,
      orderRows,
      shiftRows,
      kitchenRows,
      barRows,
      reviewRows,
      eventRows,
    ] = await Promise.all([
      fetchAll(this.client, "cameras", restaurantId, "id"),
      fetchAll(this.client, "tables", restaurantId, "number"),
      fetchAll(this.client, "visits", restaurantId, "seated_at"),
      fetchAll(this.client, "orders", restaurantId, "opened_at"),
      fetchAll(this.client, "staff_shifts", restaurantId, "scheduled_start"),
      fetchAll(this.client, "kitchen_tickets", restaurantId, "sent_at"),
      fetchAll(this.client, "bar_tickets", restaurantId, "sent_at"),
      fetchAll(this.client, "reviews", restaurantId, "occurred_at"),
      fetchAll(this.client, "operational_events", restaurantId, "occurred_at"),
    ])
    const restaurantData = restaurantRow as Row
    const restaurant: Restaurant = {
      id: textValue(restaurantData, "id"),
      name: textValue(restaurantData, "name"),
      locale: "lt-LT",
      currency: "EUR",
      timezone: "Europe/Vilnius",
    }
    const cameras: Camera[] = cameraRows.map((row) => ({
      id: textValue(row, "id"),
      restaurantId: textValue(row, "restaurant_id"),
      name: textValue(row, "name"),
      source: textValue(row, "source") as Camera["source"],
    }))
    const tables: RestaurantTable[] = tableRows.map((row) => ({
      id: textValue(row, "id"),
      restaurantId: textValue(row, "restaurant_id"),
      number: Number(value(row, "number")),
      capacity: Number(value(row, "capacity")),
    }))
    const visits: Visit[] = visitRows.map((row) => ({
      id: textValue(row, "id"),
      restaurantId: textValue(row, "restaurant_id"),
      tableId: textValue(row, "table_id"),
      seatedAt: textValue(row, "seated_at"),
      departedAt: nullableTextValue(row, "departed_at"),
      guestCount: Number(value(row, "guest_count")),
    }))
    const orders: Order[] = orderRows.map((row) => ({
      id: textValue(row, "id"),
      restaurantId: textValue(row, "restaurant_id"),
      visitId: textValue(row, "visit_id"),
      openedAt: textValue(row, "opened_at"),
      closedAt: nullableTextValue(row, "closed_at"),
      status: textValue(row, "status") as Order["status"],
      subtotalCents: Number(value(row, "subtotal_cents")),
      discountCents: Number(value(row, "discount_cents")),
      taxCents: Number(value(row, "tax_cents")),
      totalCents: Number(value(row, "total_cents")),
      refundedCents: Number(value(row, "refunded_cents")),
    }))
    const staffShifts: StaffShift[] = shiftRows.map((row) => ({
      id: textValue(row, "id"),
      restaurantId: textValue(row, "restaurant_id"),
      role: textValue(row, "role") as StaffShift["role"],
      scheduledStart: textValue(row, "scheduled_start"),
      scheduledEnd: textValue(row, "scheduled_end"),
      actualStart: nullableTextValue(row, "actual_start"),
      actualEnd: nullableTextValue(row, "actual_end"),
      hourlyCostCents: Number(value(row, "hourly_cost_cents")),
    }))
    const tickets: Ticket[] = [
      ...kitchenRows.map((row) => ({
        id: textValue(row, "id"),
        orderId: textValue(row, "order_id"),
        station: "kitchen" as const,
        sentAt: textValue(row, "sent_at"),
        readyAt: textValue(row, "ready_at"),
      })),
      ...barRows.map((row) => ({
        id: textValue(row, "id"),
        orderId: textValue(row, "order_id"),
        station: "bar" as const,
        sentAt: textValue(row, "sent_at"),
        readyAt: textValue(row, "ready_at"),
      })),
    ]
    const reviews: Review[] = reviewRows.map((row) => ({
      id: textValue(row, "id"),
      restaurantId: textValue(row, "restaurant_id"),
      occurredAt: textValue(row, "occurred_at"),
      rating: Number(value(row, "rating")) as Review["rating"],
      textLt: textValue(row, "text_lt"),
      sentiment: textValue(row, "sentiment") as Review["sentiment"],
      topics: (value(row, "topics") ?? []) as ReviewTopic[],
    }))
    const events: OperationalEvent[] = eventRows.map((row) => ({
      id: textValue(row, "id"),
      dedupeKey: textValue(row, "dedupe_key"),
      restaurantId: textValue(row, "restaurant_id"),
      cameraId: nullableTextValue(row, "camera_id"),
      tableId: textValue(row, "table_id"),
      type: textValue(row, "type") as OperationalEventType,
      occurredAt: textValue(row, "occurred_at"),
      ingestedAt: textValue(row, "ingested_at"),
      source: textValue(row, "source") as EventSource,
      confidence: Number(value(row, "confidence")),
      payload: (value(row, "payload") ?? {}) as EventPayload,
    }))

    return {
      restaurant,
      cameras,
      tables,
      days: local.days,
      scenarios: local.scenarios,
      visits,
      orders,
      staffShifts,
      tickets,
      reviews,
      events,
    }
  }

  async upsert(dataset: DemoDataset) {
    const { error } = await this.client.rpc("persist_demo_dataset", {
      dataset: dataset as unknown as Record<string, unknown>,
    })

    if (error) {
      throw new Error(`Failed to persist demo dataset: ${error.message}`)
    }
  }
}

export function createReadDatasetStore(): DemoDatasetStore {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  if (!url || !publishableKey) {
    throw new Error("Supabase public configuration is missing")
  }

  return new SupabaseDemoDatasetStore(
    createSupabaseClient(url, publishableKey, {
      auth: { persistSession: false },
    })
  )
}

export function createWriteDatasetStore(): DemoDatasetStore {
  return new SupabaseDemoDatasetStore(createAdminClient())
}
