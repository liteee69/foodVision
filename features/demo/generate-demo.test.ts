import { describe, expect, it } from "vitest"

import { generateDemoDataset } from "./generate-demo"
import { DEMO_SCENARIOS } from "./scenarios"

describe("generateDemoDataset", () => {
  it("reproduces the same eight-week restaurant", () => {
    expect(generateDemoDataset("foodvision-v1")).toEqual(
      generateDemoDataset("foodvision-v1")
    )
  })

  it("changes generated activity when the seed changes", () => {
    const first = generateDemoDataset("foodvision-v1")
    const second = generateDemoDataset("foodvision-v2")

    expect(first).not.toEqual(second)
    expect(first.restaurant.id).not.toBe(second.restaurant.id)
    expect(first.visits[0]?.id).not.toBe(second.visits[0]?.id)
  })

  it("uses database-compatible UUIDs for every persisted entity", () => {
    const data = generateDemoDataset("foodvision-v1")
    const uuidPattern =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
    const ids = [
      data.restaurant.id,
      ...data.cameras.map((item) => item.id),
      ...data.tables.map((item) => item.id),
      ...data.visits.map((item) => item.id),
      ...data.orders.map((item) => item.id),
      ...data.staffShifts.map((item) => item.id),
      ...data.tickets.map((item) => item.id),
      ...data.reviews.map((item) => item.id),
      ...data.events.map((item) => item.id),
    ]

    expect(ids.every((id) => uuidPattern.test(id))).toBe(true)
  })

  it("contains 20 tables, 56 days, and every planned scenario", () => {
    const data = generateDemoDataset("foodvision-v1")
    const scenarioOccurrences = new Set(
      data.days.flatMap((day) => day.scenarioKeys)
    )

    expect(data.tables).toHaveLength(20)
    expect(data.days).toHaveLength(56)
    expect(data.days[0]?.date).toBe("2026-06-29")
    expect(data.days.at(-1)?.date).toBe("2026-08-23")
    expect(data.scenarios).toEqual(DEMO_SCENARIOS)
    expect(scenarioOccurrences).toEqual(
      new Set(DEMO_SCENARIOS.map((scenario) => scenario.key))
    )
    expect(data.scenarios).toContainEqual(
      expect.objectContaining({ key: "understaffed_tuesday" })
    )
  })

  it("keeps visits, orders, tickets, and events referentially valid", () => {
    const data = generateDemoDataset("foodvision-v1")
    const tablesById = new Map(data.tables.map((table) => [table.id, table]))
    const visitsById = new Map(data.visits.map((visit) => [visit.id, visit]))
    const ordersById = new Map(data.orders.map((order) => [order.id, order]))

    for (const visit of data.visits) {
      expect(tablesById.has(visit.tableId)).toBe(true)
      expect(Date.parse(visit.seatedAt)).toBeLessThan(
        Date.parse(visit.departedAt ?? "")
      )
    }

    for (const order of data.orders) {
      const visit = visitsById.get(order.visitId)

      expect(visit).toBeDefined()
      expect(Date.parse(order.openedAt)).toBeGreaterThanOrEqual(
        Date.parse(visit?.seatedAt ?? "")
      )
      expect(Date.parse(order.closedAt ?? "")).toBeGreaterThan(
        Date.parse(order.openedAt)
      )
      expect(Date.parse(order.closedAt ?? "")).toBeLessThanOrEqual(
        Date.parse(visit?.departedAt ?? "")
      )
      expect(order.subtotalCents - order.discountCents + order.taxCents).toBe(
        order.totalCents
      )
      expect(order.refundedCents).toBeGreaterThanOrEqual(0)
      expect(order.refundedCents).toBeLessThanOrEqual(order.totalCents)
    }

    for (const ticket of data.tickets) {
      expect(ordersById.has(ticket.orderId)).toBe(true)
      expect(Date.parse(ticket.sentAt)).toBeLessThan(Date.parse(ticket.readyAt))
    }

    for (const event of data.events) {
      const visitId = event.payload.visitId
      const visit = typeof visitId === "string" ? visitsById.get(visitId) : null

      expect(visit).toBeDefined()
      expect(event.tableId).toBe(visit?.tableId)
    }
  })

  it("generates unique events and Lithuanian review text", () => {
    const data = generateDemoDataset("foodvision-v1")

    expect(new Set(data.events.map((event) => event.dedupeKey)).size).toBe(
      data.events.length
    )
    expect(data.reviews.length).toBeGreaterThan(0)
    expect(
      data.reviews.every((review) => /[ąčęėįšųūž]/i.test(review.textLt))
    ).toBe(true)
    expect(data.orders.some((order) => order.status === "refunded")).toBe(true)
  })

  it("encodes each anomaly as measurable operational data", () => {
    const data = generateDemoDataset("foodvision-v1")
    const visitsOn = (date: string) =>
      data.visits.filter((visit) => visit.seatedAt.startsWith(date))
    const activeServersOn = (date: string) =>
      data.staffShifts.filter(
        (shift) =>
          shift.role === "server" &&
          shift.scheduledStart.startsWith(date) &&
          shift.actualStart !== null
      ).length
    const ticketMinutesOn = (date: string, station: "kitchen" | "bar") => {
      const visitIds = new Set(visitsOn(date).map((visit) => visit.id))
      const orderIds = new Set(
        data.orders
          .filter((order) => visitIds.has(order.visitId))
          .map((order) => order.id)
      )
      return data.tickets
        .filter(
          (ticket) => ticket.station === station && orderIds.has(ticket.orderId)
        )
        .map(
          (ticket) =>
            (Date.parse(ticket.readyAt) - Date.parse(ticket.sentAt)) / 60_000
        )
    }
    const average = (values: readonly number[]) =>
      values.reduce((sum, value) => sum + value, 0) / values.length
    const eventDelayMinutesOn = (
      date: string,
      startType: "guest_seated" | "guest_left",
      endType: "staff_first_contact" | "table_ready"
    ) => {
      const starts = new Map(
        data.events
          .filter(
            (event) =>
              event.type === startType && event.occurredAt.startsWith(date)
          )
          .map((event) => [event.payload.visitId, event.occurredAt])
      )
      return data.events
        .filter(
          (event) => event.type === endType && event.occurredAt.startsWith(date)
        )
        .map((event) => {
          const startedAt = starts.get(event.payload.visitId)
          return (
            (Date.parse(event.occurredAt) - Date.parse(String(startedAt))) /
            60_000
          )
        })
    }

    expect(activeServersOn("2026-08-18")).toBe(3)
    expect(visitsOn("2026-08-18").length).toBeLessThan(
      visitsOn("2026-08-11").length
    )
    expect(visitsOn("2026-08-18").length).toBeGreaterThanOrEqual(
      visitsOn("2026-08-11").length * 0.9
    )
    expect(
      visitsOn("2026-08-18").reduce((sum, visit) => sum + visit.guestCount, 0)
    ).toBeGreaterThanOrEqual(
      visitsOn("2026-08-11").reduce((sum, visit) => sum + visit.guestCount, 0) *
        0.9
    )
    expect(
      average(
        eventDelayMinutesOn("2026-08-18", "guest_seated", "staff_first_contact")
      )
    ).toBeGreaterThan(
      average(
        eventDelayMinutesOn("2026-08-11", "guest_seated", "staff_first_contact")
      )
    )
    expect(
      data.events.filter(
        (event) =>
          event.type === "potential_walkout" &&
          event.occurredAt.startsWith("2026-08-18")
      )
    ).toHaveLength(4)
    expect(activeServersOn("2026-08-17")).toBe(5)
    expect(visitsOn("2026-08-17").length).toBeLessThan(
      visitsOn("2026-08-10").length
    )
    expect(average(ticketMinutesOn("2026-08-15", "kitchen"))).toBeGreaterThan(
      average(ticketMinutesOn("2026-08-08", "kitchen"))
    )
    expect(average(ticketMinutesOn("2026-08-14", "bar"))).toBeGreaterThan(
      average(ticketMinutesOn("2026-08-07", "bar"))
    )
    expect(
      average(eventDelayMinutesOn("2026-08-16", "guest_left", "table_ready"))
    ).toBeGreaterThan(
      average(eventDelayMinutesOn("2026-08-09", "guest_left", "table_ready"))
    )
    expect(
      data.reviews.some(
        (review) =>
          review.occurredAt.startsWith("2026-08-18") &&
          review.sentiment === "negative" &&
          review.topics.includes("service_speed")
      )
    ).toBe(true)
  })
})
