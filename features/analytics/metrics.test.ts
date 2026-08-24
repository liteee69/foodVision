import { describe, expect, it } from "vitest"

import type { DemoDataset } from "../demo/generate-demo"
import { createOperationalEvent } from "../operations/events"
import { generateDemoDataset } from "../demo/generate-demo"
import { buildComparableBaseline } from "./baselines"
import { calculateShiftMetrics } from "./metrics"

const event = (
  id: string,
  type: Parameters<typeof createOperationalEvent>[0]["type"],
  occurredAt: string
) =>
  createOperationalEvent({
    id,
    restaurantId: "restaurant_fixture",
    cameraId: "camera_fixture",
    tableId: "table_fixture",
    type,
    occurredAt,
    source: "manual_fixture",
    confidence: 1,
    payload: { visitId: "visit_fixture" },
  })

const fixtureDataset: DemoDataset = {
  restaurant: {
    id: "restaurant_fixture",
    name: "Test restaurant",
    locale: "lt-LT",
    currency: "EUR",
    timezone: "Europe/Vilnius",
  },
  cameras: [
    {
      id: "camera_fixture",
      restaurantId: "restaurant_fixture",
      name: "Test camera",
      source: "browser",
    },
  ],
  tables: [
    {
      id: "table_fixture",
      restaurantId: "restaurant_fixture",
      number: 1,
      capacity: 4,
    },
  ],
  days: [{ date: "2026-08-18", scenarioKeys: [] }],
  scenarios: [],
  visits: [
    {
      id: "visit_fixture",
      restaurantId: "restaurant_fixture",
      tableId: "table_fixture",
      seatedAt: "2026-08-18T18:00:00.000+03:00",
      departedAt: "2026-08-18T19:00:00.000+03:00",
      guestCount: 2,
    },
  ],
  orders: [
    {
      id: "order_fixture",
      restaurantId: "restaurant_fixture",
      visitId: "visit_fixture",
      openedAt: "2026-08-18T18:05:00.000+03:00",
      closedAt: "2026-08-18T18:55:00.000+03:00",
      status: "paid",
      subtotalCents: 5_000,
      discountCents: 0,
      taxCents: 1_000,
      totalCents: 6_000,
      refundedCents: 0,
    },
  ],
  staffShifts: [
    {
      id: "shift_fixture",
      restaurantId: "restaurant_fixture",
      role: "server",
      scheduledStart: "2026-08-18T11:00:00.000+03:00",
      scheduledEnd: "2026-08-18T23:00:00.000+03:00",
      actualStart: "2026-08-18T11:00:00.000+03:00",
      actualEnd: "2026-08-18T23:00:00.000+03:00",
      hourlyCostCents: 900,
    },
  ],
  tickets: [
    {
      id: "ticket_kitchen",
      orderId: "order_fixture",
      station: "kitchen",
      sentAt: "2026-08-18T18:10:00.000+03:00",
      readyAt: "2026-08-18T18:20:00.000+03:00",
    },
    {
      id: "ticket_bar",
      orderId: "order_fixture",
      station: "bar",
      sentAt: "2026-08-18T18:10:00.000+03:00",
      readyAt: "2026-08-18T18:15:00.000+03:00",
    },
  ],
  reviews: [
    {
      id: "review_fixture",
      restaurantId: "restaurant_fixture",
      occurredAt: "2026-08-18T21:00:00.000+03:00",
      rating: 5,
      textLt: "Greitas ir dėmesingas aptarnavimas.",
      sentiment: "positive",
      topics: ["service_speed"],
    },
  ],
  events: [
    event("event_seated", "guest_seated", "2026-08-18T18:00:00.000+03:00"),
    event(
      "event_contact",
      "staff_first_contact",
      "2026-08-18T18:04:00.000+03:00"
    ),
    event("event_left", "guest_left", "2026-08-18T19:00:00.000+03:00"),
    event("event_ready", "table_ready", "2026-08-18T19:06:00.000+03:00"),
  ],
}

describe("calculateShiftMetrics", () => {
  it("calculates exact metrics from canonical facts", () => {
    const metrics = calculateShiftMetrics(fixtureDataset, "2026-08-18")

    expect(metrics).toMatchObject({
      revenueCents: 6_000,
      guestCount: 2,
      averageCheckCents: 6_000,
      tableTurnover: 1,
      averageFirstContactSeconds: 240,
      averageTableDurationSeconds: 3_600,
      kitchenPreparationSeconds: 600,
      barPreparationSeconds: 300,
      averageResetSeconds: 360,
      activeStaffCount: 1,
      laborCostCents: 10_800,
      potentialWalkoutCount: 0,
      estimatedLostRevenueCents: 0,
      negativeReviewCount: 0,
      slowServiceReviewCount: 0,
    })
    expect(metrics.occupancyRate).toBeCloseTo(1 / 12)
  })

  it("uses only earlier matching weekdays for the baseline", () => {
    const dataset = generateDemoDataset("foodvision-v1")
    const date = "2026-08-11"
    const baseline = buildComparableBaseline(dataset, date)
    const futureVisitIds = new Set(
      dataset.visits
        .filter((visit) => visit.seatedAt.startsWith("2026-08-18"))
        .map((visit) => visit.id)
    )
    const datasetWithImpossibleFutureRevenue: DemoDataset = {
      ...dataset,
      orders: dataset.orders.map((order) =>
        futureVisitIds.has(order.visitId)
          ? {
              ...order,
              subtotalCents: 100_000_000,
              discountCents: 0,
              taxCents: 0,
              totalCents: 100_000_000,
              refundedCents: 0,
            }
          : order
      ),
    }

    expect(
      buildComparableBaseline(datasetWithImpossibleFutureRevenue, date)
    ).toEqual(baseline)
  })
})
