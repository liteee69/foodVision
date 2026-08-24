import type { EntityId, IsoTimestamp } from "./domain"

const ISO_TIMESTAMP_PATTERN =
  /^(\d{4})-(\d{2})-(\d{2})T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/

function isValidIsoTimestamp(value: string) {
  const match = ISO_TIMESTAMP_PATTERN.exec(value)

  if (!match || Number.isNaN(Date.parse(value))) {
    return false
  }

  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const isLeapYear = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0)
  const daysInMonth = [
    31,
    isLeapYear ? 29 : 28,
    31,
    30,
    31,
    30,
    31,
    31,
    30,
    31,
    30,
    31,
  ]

  return month >= 1 && month <= 12 && day >= 1 && day <= daysInMonth[month - 1]
}

export type OperationalEventType =
  | "guest_seated"
  | "guest_temporarily_absent"
  | "guest_returned"
  | "guest_left"
  | "staff_first_contact"
  | "staff_interaction"
  | "food_or_drink_delivered"
  | "table_needs_cleaning"
  | "table_ready"
  | "potential_walkout"

export type EventSource =
  | "camera"
  | "camera_metadata"
  | "synthetic"
  | "manual_fixture"

export type EventPayloadValue = string | number | boolean | null
export type EventPayload = Readonly<Record<string, EventPayloadValue>>

export type OperationalEvent = {
  id: EntityId
  dedupeKey: string
  restaurantId: EntityId
  cameraId: EntityId | null
  tableId: EntityId
  type: OperationalEventType
  occurredAt: IsoTimestamp
  ingestedAt: IsoTimestamp
  source: EventSource
  confidence: number
  payload: EventPayload
}

export type OperationalEventInput = Omit<
  OperationalEvent,
  "id" | "dedupeKey" | "ingestedAt" | "tableId"
> & {
  id?: EntityId
  tableId: EntityId | null
}

function getPayloadIdentity(payload: EventPayload) {
  const identity = payload.trackId ?? payload.visitId ?? payload.orderId
  return typeof identity === "string" || typeof identity === "number"
    ? String(identity)
    : "none"
}

export function createOperationalEvent(
  input: OperationalEventInput
): OperationalEvent {
  if (
    !Number.isFinite(input.confidence) ||
    input.confidence < 0 ||
    input.confidence > 1
  ) {
    throw new Error("confidence must be between 0 and 1")
  }

  if (!isValidIsoTimestamp(input.occurredAt)) {
    throw new Error("occurredAt must be a valid ISO timestamp")
  }

  if (!input.tableId) {
    throw new Error(`tableId is required for ${input.type}`)
  }

  const dedupeKey = [
    input.source,
    input.cameraId ?? "none",
    input.tableId,
    input.type,
    input.occurredAt,
    getPayloadIdentity(input.payload),
  ].join(":")

  return {
    ...input,
    id: input.id ?? crypto.randomUUID(),
    tableId: input.tableId,
    dedupeKey,
    ingestedAt: new Date().toISOString(),
  }
}
