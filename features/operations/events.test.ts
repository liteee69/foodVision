import { describe, expect, it } from "vitest"

import {
  createOperationalEvent,
  type OperationalEventInput,
} from "./events"

const validInput: OperationalEventInput = {
  restaurantId: "restaurant_demo",
  cameraId: "camera_demo",
  tableId: "table_1",
  type: "guest_seated" as const,
  occurredAt: "2026-08-24T16:00:00.000Z",
  source: "synthetic" as const,
  confidence: 1,
  payload: { trackId: "track_1" },
}

describe("createOperationalEvent", () => {
  it("creates repeatable event identity from source and occurrence", () => {
    const first = createOperationalEvent(validInput)
    const second = createOperationalEvent(validInput)

    expect(first.dedupeKey).toBe(
      "synthetic:camera_demo:table_1:guest_seated:2026-08-24T16:00:00.000Z:track_1"
    )
    expect(second.dedupeKey).toBe(first.dedupeKey)
  })

  it.each([-0.01, 1.01])("rejects confidence %s outside zero to one", (confidence) => {
    expect(() => createOperationalEvent({ ...validInput, confidence })).toThrow(
      "confidence must be between 0 and 1"
    )
  })

  it("rejects a non-finite confidence", () => {
    expect(() =>
      createOperationalEvent({ ...validInput, confidence: Number.NaN })
    ).toThrow("confidence must be between 0 and 1")
  })

  it("rejects an invalid occurrence timestamp", () => {
    expect(() =>
      createOperationalEvent({ ...validInput, occurredAt: "not-a-date" })
    ).toThrow("occurredAt must be a valid ISO timestamp")
  })

  it("rejects a parseable timestamp that is not ISO formatted", () => {
    expect(() =>
      createOperationalEvent({
        ...validInput,
        occurredAt: "August 24, 2026 16:00:00 UTC",
      })
    ).toThrow("occurredAt must be a valid ISO timestamp")
  })

  it("rejects an impossible calendar date", () => {
    expect(() =>
      createOperationalEvent({
        ...validInput,
        occurredAt: "2026-02-30T16:00:00.000Z",
      })
    ).toThrow("occurredAt must be a valid ISO timestamp")
  })

  it("requires a table for a table event", () => {
    expect(() =>
      createOperationalEvent({ ...validInput, tableId: null })
    ).toThrow("tableId is required for guest_seated")
  })
})
