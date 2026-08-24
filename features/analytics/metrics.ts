import type { DemoDataset } from "../demo/generate-demo"
import type { MetricSnapshot } from "../operations/domain"
import type { OperationalEventType } from "../operations/events"

const OPERATING_SECONDS_PER_DAY = 12 * 60 * 60
const vilniusDateFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Europe/Vilnius",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
})

function getDateKey(timestamp: string) {
  const parts = Object.fromEntries(
    vilniusDateFormatter
      .formatToParts(new Date(timestamp))
      .map((part) => [part.type, part.value])
  )
  return `${parts.year}-${parts.month}-${parts.day}`
}

function getNextDate(date: string) {
  const [year, month, day] = date.split("-").map(Number)
  return new Date(Date.UTC(year, month - 1, day + 1)).toISOString().slice(0, 10)
}

function average(values: readonly number[]) {
  return values.length === 0
    ? 0
    : values.reduce((sum, value) => sum + value, 0) / values.length
}

function durationSeconds(start: string, end: string) {
  return (Date.parse(end) - Date.parse(start)) / 1_000
}

function eventDurations(
  dataset: DemoDataset,
  date: string,
  startType: OperationalEventType,
  endType: OperationalEventType
) {
  const starts = new Map(
    dataset.events
      .filter(
        (event) =>
          event.type === startType && getDateKey(event.occurredAt) === date
      )
      .map((event) => [event.payload.visitId, event.occurredAt])
  )

  return dataset.events
    .filter(
      (event) => event.type === endType && getDateKey(event.occurredAt) === date
    )
    .flatMap((event) => {
      const startedAt = starts.get(event.payload.visitId)
      return typeof startedAt === "string"
        ? [durationSeconds(startedAt, event.occurredAt)]
        : []
    })
}

export function calculateShiftMetrics(
  dataset: DemoDataset,
  date: string
): MetricSnapshot {
  const visits = dataset.visits.filter(
    (visit) => getDateKey(visit.seatedAt) === date
  )
  const visitIds = new Set(visits.map((visit) => visit.id))
  const orders = dataset.orders.filter((order) => visitIds.has(order.visitId))
  const orderIds = new Set(orders.map((order) => order.id))
  const tickets = dataset.tickets.filter((ticket) =>
    orderIds.has(ticket.orderId)
  )
  const shifts = dataset.staffShifts.filter(
    (shift) => getDateKey(shift.scheduledStart) === date
  )
  const reviews = dataset.reviews.filter(
    (review) => getDateKey(review.occurredAt) === date
  )
  const revenueCents = orders
    .filter((order) => order.status !== "cancelled")
    .reduce((sum, order) => sum + order.totalCents - order.refundedCents, 0)
  const paidOrderCount = orders.filter(
    (order) => order.status !== "cancelled"
  ).length
  const occupiedSeconds = visits.reduce(
    (sum, visit) =>
      sum +
      (visit.departedAt
        ? durationSeconds(visit.seatedAt, visit.departedAt)
        : 0),
    0
  )
  const potentialWalkoutCount = dataset.events.filter(
    (event) =>
      event.type === "potential_walkout" &&
      getDateKey(event.occurredAt) === date
  ).length
  const averageCheckCents =
    paidOrderCount === 0 ? 0 : Math.round(revenueCents / paidOrderCount)
  const activeShifts = shifts.filter(
    (shift) => shift.actualStart !== null && shift.actualEnd !== null
  )
  const laborCostCents = activeShifts.reduce(
    (sum, shift) =>
      sum +
      Math.round(
        (durationSeconds(shift.actualStart ?? "", shift.actualEnd ?? "") /
          3_600) *
          shift.hourlyCostCents
      ),
    0
  )

  return {
    restaurantId: dataset.restaurant.id,
    periodStart: `${date}T00:00:00.000+03:00`,
    periodEnd: `${getNextDate(date)}T00:00:00.000+03:00`,
    revenueCents,
    guestCount: visits.reduce((sum, visit) => sum + visit.guestCount, 0),
    occupancyRate:
      dataset.tables.length === 0
        ? 0
        : Math.min(
            1,
            occupiedSeconds /
              (dataset.tables.length * OPERATING_SECONDS_PER_DAY)
          ),
    averageCheckCents,
    tableTurnover:
      dataset.tables.length === 0 ? 0 : visits.length / dataset.tables.length,
    averageFirstContactSeconds: average(
      eventDurations(dataset, date, "guest_seated", "staff_first_contact")
    ),
    averageTableDurationSeconds: average(
      visits.flatMap((visit) =>
        visit.departedAt
          ? [durationSeconds(visit.seatedAt, visit.departedAt)]
          : []
      )
    ),
    kitchenPreparationSeconds: average(
      tickets
        .filter((ticket) => ticket.station === "kitchen")
        .map((ticket) => durationSeconds(ticket.sentAt, ticket.readyAt))
    ),
    barPreparationSeconds: average(
      tickets
        .filter((ticket) => ticket.station === "bar")
        .map((ticket) => durationSeconds(ticket.sentAt, ticket.readyAt))
    ),
    averageResetSeconds: average(
      eventDurations(dataset, date, "guest_left", "table_ready")
    ),
    scheduledStaffCount: shifts.length,
    activeStaffCount: activeShifts.length,
    scheduledServerCount: shifts.filter((shift) => shift.role === "server")
      .length,
    activeServerCount: activeShifts.filter((shift) => shift.role === "server")
      .length,
    laborCostCents,
    potentialWalkoutCount,
    estimatedLostRevenueCents: potentialWalkoutCount * averageCheckCents,
    negativeReviewCount: reviews.filter(
      (review) => review.sentiment === "negative"
    ).length,
    slowServiceReviewCount: reviews.filter(
      (review) =>
        review.sentiment !== "positive" &&
        review.topics.includes("service_speed")
    ).length,
  }
}
