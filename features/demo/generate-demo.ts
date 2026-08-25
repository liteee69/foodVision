import type {
  Camera,
  Order,
  Restaurant,
  RestaurantTable,
  Review,
  StaffRole,
  StaffShift,
  Ticket,
  Visit,
} from "../operations/domain"
import {
  createOperationalEvent,
  type OperationalEvent,
  type OperationalEventType,
} from "../operations/events"
import { createSeededRandom } from "./random"
import {
  DEMO_SCENARIOS,
  type DemoScenario,
  type DemoScenarioKey,
} from "./scenarios"
import { createDemoId } from "./ids"

const DEMO_DAY_COUNT = 56
const DEMO_START_DATE_UTC = Date.UTC(2026, 5, 29)

export type DemoDay = {
  date: string
  scenarioKeys: readonly DemoScenarioKey[]
}

export type DemoDataset = {
  restaurant: Restaurant
  cameras: readonly Camera[]
  tables: readonly RestaurantTable[]
  days: readonly DemoDay[]
  scenarios: readonly DemoScenario[]
  visits: readonly Visit[]
  orders: readonly Order[]
  staffShifts: readonly StaffShift[]
  tickets: readonly Ticket[]
  reviews: readonly Review[]
  events: readonly OperationalEvent[]
}

function addMinutes(timestamp: string, minutes: number) {
  return new Date(Date.parse(timestamp) + minutes * 60_000).toISOString()
}

function getLocalDate(dayIndex: number) {
  return new Date(DEMO_START_DATE_UTC + dayIndex * 86_400_000)
    .toISOString()
    .slice(0, 10)
}

function localTimestamp(date: string, hour: number, minute = 0) {
  return `${date}T${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}:00.000+03:00`
}

function createTables(seed: string, restaurantId: string): RestaurantTable[] {
  return Array.from({ length: 20 }, (_, index) => ({
    id: createDemoId(`${seed}:table:${index + 1}`),
    restaurantId,
    number: index + 1,
    capacity: index < 8 ? 2 : index < 16 ? 4 : 6,
  }))
}

function getScenarioKeys(date: string) {
  return DEMO_SCENARIOS.filter((scenario) => scenario.date === date).map(
    (scenario) => scenario.key
  )
}

function createStaffShifts(
  seed: string,
  restaurantId: string,
  date: string,
  scenarioKeys: readonly DemoScenarioKey[]
) {
  const shifts: StaffShift[] = []
  const isUnderstaffed = scenarioKeys.includes("understaffed_tuesday")
  const isOverstaffed = scenarioKeys.includes("overstaffed_shift")
  const hasKitchenBottleneck = scenarioKeys.includes("kitchen_bottleneck")
  const hasBarBottleneck = scenarioKeys.includes("bar_bottleneck")
  const roleCounts: ReadonlyArray<{
    role: StaffRole
    scheduled: number
    active: number
    hourlyCostCents: number
  }> = [
    {
      role: "server",
      scheduled: isOverstaffed ? 5 : 4,
      active: isUnderstaffed ? 3 : isOverstaffed ? 5 : 4,
      hourlyCostCents: 900,
    },
    {
      role: "kitchen",
      scheduled: 3,
      active: hasKitchenBottleneck ? 2 : 3,
      hourlyCostCents: 1_100,
    },
    {
      role: "bar",
      scheduled: 2,
      active: hasBarBottleneck ? 1 : 2,
      hourlyCostCents: 1_000,
    },
    {
      role: "manager",
      scheduled: 1,
      active: 1,
      hourlyCostCents: 1_400,
    },
  ]

  for (const roleCount of roleCounts) {
    for (let index = 0; index < roleCount.scheduled; index += 1) {
      const isActive = index < roleCount.active
      shifts.push({
        id: createDemoId(
          `${seed}:shift:${date}:${roleCount.role}:${index + 1}`
        ),
        restaurantId,
        role: roleCount.role,
        scheduledStart: localTimestamp(date, 11),
        scheduledEnd: localTimestamp(date, 23),
        actualStart: isActive ? localTimestamp(date, 11) : null,
        actualEnd: isActive ? localTimestamp(date, 23) : null,
        hourlyCostCents: roleCount.hourlyCostCents,
      })
    }
  }

  return shifts
}

function createReview(
  seed: string,
  restaurantId: string,
  date: string,
  dayIndex: number,
  scenarioKeys: readonly DemoScenarioKey[]
): Review | null {
  if (dayIndex % 2 !== 0 && scenarioKeys.length === 0) {
    return null
  }

  if (scenarioKeys.includes("understaffed_tuesday")) {
    return {
      id: createDemoId(`${seed}:review:${date}`),
      restaurantId,
      occurredAt: localTimestamp(date, 23, 15),
      rating: 2,
      textLt: "Aptarnavimas buvo lėtas, ilgai laukėme padavėjo.",
      sentiment: "negative",
      topics: ["service_speed"],
    }
  }

  if (scenarioKeys.includes("kitchen_bottleneck")) {
    return {
      id: createDemoId(`${seed}:review:${date}`),
      restaurantId,
      occurredAt: localTimestamp(date, 23, 10),
      rating: 3,
      textLt: "Maisto laukėme per ilgai, nors padavėjas buvo dėmesingas.",
      sentiment: "negative",
      topics: ["food_quality", "service_speed"],
    }
  }

  if (scenarioKeys.includes("bar_bottleneck")) {
    return {
      id: createDemoId(`${seed}:review:${date}`),
      restaurantId,
      occurredAt: localTimestamp(date, 23, 5),
      rating: 3,
      textLt: "Gėrimų laukėme ilgokai, tačiau maistas buvo puikus.",
      sentiment: "neutral",
      topics: ["drinks"],
    }
  }

  if (scenarioKeys.includes("slow_table_reset")) {
    return {
      id: createDemoId(`${seed}:review:${date}`),
      restaurantId,
      occurredAt: localTimestamp(date, 23),
      rating: 3,
      textLt: "Prie stalo radome nešvarių indų, vėliau aptarnavo gerai.",
      sentiment: "neutral",
      topics: ["cleanliness"],
    }
  }

  return {
    id: createDemoId(`${seed}:review:${date}`),
    restaurantId,
    occurredAt: localTimestamp(date, 22, 45),
    rating: dayIndex % 6 === 0 ? 4 : 5,
    textLt: "Puikus maistas ir dėmesingas aptarnavimas, sugrįšime dar kartą.",
    sentiment: "positive",
    topics: ["food_quality", "service_speed"],
  }
}

export function generateDemoDataset(seed: string): DemoDataset {
  const random = createSeededRandom(seed)
  const restaurantId = createDemoId(`${seed}:restaurant:demo`)
  const cameraId = createDemoId(`${seed}:camera:demo`)
  const restaurant: Restaurant = {
    id: restaurantId,
    name: "Demo restoranas",
    locale: "lt-LT",
    currency: "EUR",
    timezone: "Europe/Vilnius",
  }
  const cameras: Camera[] = [
    {
      id: cameraId,
      restaurantId,
      name: "Demo salė",
      source: "browser",
    },
  ]
  const tables = createTables(seed, restaurantId)
  const days: DemoDay[] = []
  const visits: Visit[] = []
  const orders: Order[] = []
  const staffShifts: StaffShift[] = []
  const tickets: Ticket[] = []
  const reviews: Review[] = []
  const events: OperationalEvent[] = []
  let eventSequence = 0

  const addEvent = (
    type: OperationalEventType,
    tableId: string,
    visitId: string,
    occurredAt: string,
    extraPayload: Readonly<Record<string, string | number>> = {}
  ) => {
    eventSequence += 1
    const event = createOperationalEvent({
      id: createDemoId(`${seed}:event:${eventSequence}`),
      restaurantId,
      cameraId,
      tableId,
      type,
      occurredAt,
      source: "synthetic",
      confidence: 1,
      payload: { visitId, ...extraPayload },
    })
    events.push({ ...event, ingestedAt: occurredAt })
  }

  for (let dayIndex = 0; dayIndex < DEMO_DAY_COUNT; dayIndex += 1) {
    const date = getLocalDate(dayIndex)
    const scenarioKeys = getScenarioKeys(date)
    const hasUnderstaffing = scenarioKeys.includes("understaffed_tuesday")
    const hasOverstaffing = scenarioKeys.includes("overstaffed_shift")
    const hasKitchenBottleneck = scenarioKeys.includes("kitchen_bottleneck")
    const hasBarBottleneck = scenarioKeys.includes("bar_bottleneck")
    const hasSlowReset = scenarioKeys.includes("slow_table_reset")

    days.push({ date, scenarioKeys })
    staffShifts.push(
      ...createStaffShifts(seed, restaurantId, date, scenarioKeys)
    )

    const review = createReview(
      seed,
      restaurantId,
      date,
      dayIndex,
      scenarioKeys
    )
    if (review) {
      reviews.push(review)
    }

    const visitCount = hasOverstaffing ? 18 : hasUnderstaffing ? 28 : 30

    for (let visitIndex = 0; visitIndex < visitCount; visitIndex += 1) {
      const visitNumber = dayIndex * 30 + visitIndex + 1
      const visitId = createDemoId(`${seed}:visit:${visitNumber}`)
      const table = tables[(dayIndex * 3 + visitIndex) % tables.length]
      const isDinner = visitIndex >= 10
      const isWalkout = hasUnderstaffing && visitIndex >= visitCount - 4
      const startHour = isDinner ? 18 : 12
      const minuteOffset = isDinner
        ? random.integer(0, 210)
        : random.integer(0, 150)
      const seatedAt = addMinutes(localTimestamp(date, startHour), minuteOffset)
      const firstContactMinutes =
        hasUnderstaffing && isDinner
          ? random.integer(6, 10)
          : random.integer(2, 4)
      const firstContactAt = addMinutes(seatedAt, firstContactMinutes)
      const resetMinutes =
        hasSlowReset && isDinner ? random.integer(14, 20) : random.integer(4, 7)
      const guestCount = hasUnderstaffing
        ? Math.min(table.capacity, 3)
        : random.integer(1, Math.min(table.capacity, 5))

      addEvent("guest_seated", table.id, visitId, seatedAt, {
        guestCount,
      })

      if (isWalkout) {
        const departedAt = addMinutes(seatedAt, random.integer(9, 12))
        const readyAt = addMinutes(departedAt, resetMinutes)

        visits.push({
          id: visitId,
          restaurantId,
          tableId: table.id,
          seatedAt,
          departedAt,
          guestCount,
        })
        addEvent("guest_left", table.id, visitId, departedAt)
        addEvent("potential_walkout", table.id, visitId, departedAt, {
          waitSeconds: (Date.parse(departedAt) - Date.parse(seatedAt)) / 1_000,
        })
        addEvent("table_needs_cleaning", table.id, visitId, departedAt)
        addEvent("table_ready", table.id, visitId, readyAt)
        continue
      }

      const orderNumber = orders.length + 1
      const orderId = createDemoId(`${seed}:order:${orderNumber}`)
      const orderOpenedAt = addMinutes(firstContactAt, random.integer(2, 5))
      const kitchenSentAt = addMinutes(orderOpenedAt, 1)
      const kitchenReadyAt = addMinutes(
        kitchenSentAt,
        hasKitchenBottleneck && isDinner
          ? random.integer(32, 42)
          : random.integer(15, 24)
      )
      const hasBarTicket = random.chance(0.72)
      const barSentAt = addMinutes(orderOpenedAt, 1)
      const barReadyAt = addMinutes(
        barSentAt,
        hasBarBottleneck && isDinner
          ? random.integer(14, 18)
          : random.integer(5, 9)
      )
      const latestReadyAt =
        hasBarTicket && Date.parse(barReadyAt) > Date.parse(kitchenReadyAt)
          ? barReadyAt
          : kitchenReadyAt
      const deliveredAt = addMinutes(latestReadyAt, random.integer(1, 3))
      const minimumDepartureAt = addMinutes(deliveredAt, random.integer(30, 45))
      const typicalDepartureAt = addMinutes(
        seatedAt,
        random.integer(
          hasUnderstaffing && isDinner ? 90 : 65,
          hasUnderstaffing && isDinner ? 115 : 95
        )
      )
      const departedAt =
        Date.parse(minimumDepartureAt) > Date.parse(typicalDepartureAt)
          ? minimumDepartureAt
          : typicalDepartureAt
      const readyAt = addMinutes(departedAt, resetMinutes)
      const subtotalCents =
        guestCount *
        (hasUnderstaffing
          ? random.integer(1_700, 2_400)
          : random.integer(1_500, 3_000))
      const discountCents = random.chance(0.08)
        ? Math.round(subtotalCents * 0.1)
        : 0
      const taxCents = Math.round((subtotalCents - discountCents) * 0.21)
      const totalCents = subtotalCents - discountCents + taxCents
      const isRefunded = orderNumber % 47 === 0
      const orderClosedAt = addMinutes(departedAt, -5)

      visits.push({
        id: visitId,
        restaurantId,
        tableId: table.id,
        seatedAt,
        departedAt,
        guestCount,
      })
      orders.push({
        id: orderId,
        restaurantId,
        visitId,
        openedAt: orderOpenedAt,
        closedAt: orderClosedAt,
        status: isRefunded ? "refunded" : "paid",
        subtotalCents,
        discountCents,
        taxCents,
        totalCents,
        refundedCents: isRefunded ? Math.round(totalCents * 0.5) : 0,
      })
      tickets.push({
        id: createDemoId(`${seed}:ticket:${orderNumber}:kitchen`),
        orderId,
        station: "kitchen",
        sentAt: kitchenSentAt,
        readyAt: kitchenReadyAt,
      })
      if (hasBarTicket) {
        tickets.push({
          id: createDemoId(`${seed}:ticket:${orderNumber}:bar`),
          orderId,
          station: "bar",
          sentAt: barSentAt,
          readyAt: barReadyAt,
        })
      }

      addEvent("staff_first_contact", table.id, visitId, firstContactAt)
      addEvent("staff_interaction", table.id, visitId, orderOpenedAt, {
        orderId,
      })
      addEvent("food_or_drink_delivered", table.id, visitId, deliveredAt, {
        orderId,
      })
      addEvent("guest_left", table.id, visitId, departedAt)
      addEvent("table_needs_cleaning", table.id, visitId, departedAt)
      addEvent("table_ready", table.id, visitId, readyAt)
    }
  }

  return {
    restaurant,
    cameras,
    tables,
    days,
    scenarios: DEMO_SCENARIOS,
    visits,
    orders,
    staffShifts,
    tickets,
    reviews,
    events,
  }
}
