import { formatCurrency } from "@/lib/locale"

import { buildComparableBaseline } from "../analytics/baselines"
import { calculateShiftMetrics } from "../analytics/metrics"
import { generateRecommendations } from "../analytics/recommendations"
import type { DemoDataset } from "../demo/generate-demo"
import { LithuanianTemplateProvider } from "../narrative/lithuanian-template-provider"

const numberFormatter = new Intl.NumberFormat("lt-LT", {
  maximumFractionDigits: 1,
})
const percentFormatter = new Intl.NumberFormat("lt-LT", {
  style: "percent",
  maximumFractionDigits: 0,
})
const dateFormatter = new Intl.DateTimeFormat("lt-LT", {
  month: "long",
  day: "numeric",
  timeZone: "Europe/Vilnius",
})
const dateKeyFormatter = new Intl.DateTimeFormat("en-CA", {
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  timeZone: "Europe/Vilnius",
})
const hourFormatter = new Intl.DateTimeFormat("en-GB", {
  hour: "2-digit",
  hourCycle: "h23",
  timeZone: "Europe/Vilnius",
})

export type MetricCardModel = {
  label: string
  value: string
  comparison: string
}

export type HourlyRevenueModel = {
  hour: string
  actual: number
  baseline: number
}

export type RecommendationListItemModel = {
  id: string
  title: string
  summary: string
  confidence: string
  impact: string | null
  href: string
}

export type OverviewModel = {
  restaurantName: string
  selectedDate: string
  dateOptions: readonly { value: string; label: string }[]
  metricCards: readonly MetricCardModel[]
  hourlyRevenue: readonly HourlyRevenueModel[]
  kitchen: { value: string; status: string; isDelayed: boolean }
  bar: { value: string; status: string; isDelayed: boolean }
  walkouts: string
  lostRevenue: string
  recommendations: readonly RecommendationListItemModel[]
  reviewSummary: {
    total: string
    negative: string
    message: string
  }
}

function getDateKey(timestamp: string) {
  const parts = Object.fromEntries(
    dateKeyFormatter
      .formatToParts(new Date(timestamp))
      .map((part) => [part.type, part.value])
  )
  return `${parts.year}-${parts.month}-${parts.day}`
}

function getWeekday(date: string) {
  return new Date(`${date}T12:00:00.000Z`).getUTCDay()
}

function getComparableDates(dataset: DemoDataset, date: string) {
  return dataset.days
    .map((day) => day.date)
    .filter(
      (candidate) =>
        candidate < date && getWeekday(candidate) === getWeekday(date)
    )
    .slice(-8)
}

export function getSupportedDemoDates(dataset: DemoDataset) {
  return dataset.days
    .map((day) => day.date)
    .filter((date) => getComparableDates(dataset, date).length >= 3)
}

function getHourlyRevenue(dataset: DemoDataset, date: string) {
  const visitIds = new Set(
    dataset.visits
      .filter((visit) => getDateKey(visit.seatedAt) === date)
      .map((visit) => visit.id)
  )
  const revenueByHour = new Map<number, number>()

  for (const order of dataset.orders.filter((item) =>
    visitIds.has(item.visitId)
  )) {
    const hour = Number(hourFormatter.format(new Date(order.openedAt)))
    const netRevenue = order.totalCents - order.refundedCents
    revenueByHour.set(hour, (revenueByHour.get(hour) ?? 0) + netRevenue)
  }

  return revenueByHour
}

function buildHourlyRevenue(dataset: DemoDataset, date: string) {
  const actual = getHourlyRevenue(dataset, date)
  const comparisonDates = getComparableDates(dataset, date)
  const comparisons = comparisonDates.map((item) =>
    getHourlyRevenue(dataset, item)
  )

  return Array.from({ length: 11 }, (_, index) => {
    const hour = index + 12
    const baselineCents =
      comparisons.length === 0
        ? 0
        : comparisons.reduce(
            (sum, comparison) => sum + (comparison.get(hour) ?? 0),
            0
          ) / comparisons.length
    return {
      hour: `${String(hour).padStart(2, "0")}:00`,
      actual: Math.round((actual.get(hour) ?? 0) / 100),
      baseline: Math.round(baselineCents / 100),
    }
  })
}

function comparison(
  current: number,
  baseline: number,
  format: (value: number) => string
) {
  return `Įprastai: ${format(baseline)} · dabar: ${format(current)}`
}

function minutes(seconds: number) {
  return `${numberFormatter.format(seconds / 60)} min.`
}

export async function buildOverviewModel(
  dataset: DemoDataset,
  selectedDate: string
): Promise<OverviewModel> {
  const supportedDates = getSupportedDemoDates(dataset)
  if (!supportedDates.includes(selectedDate)) {
    throw new Error(`Unsupported comparison date: ${selectedDate}`)
  }

  const current = calculateShiftMetrics(dataset, selectedDate)
  const baseline = buildComparableBaseline(dataset, selectedDate)
  const recommendations = generateRecommendations(current, baseline).toSorted(
    (left, right) =>
      right.confidence - left.confidence ||
      (right.estimatedRevenueImpactCents ?? 0) -
        (left.estimatedRevenueImpactCents ?? 0) ||
      left.ruleKey.localeCompare(right.ruleKey)
  )
  const narrativeProvider = new LithuanianTemplateProvider()
  const recommendationItems = await Promise.all(
    recommendations.slice(0, 5).map(async (recommendation) => {
      const narrative = await narrativeProvider.render(recommendation)
      return {
        id: recommendation.id,
        title: narrative.title,
        summary: narrative.summary,
        confidence: percentFormatter.format(recommendation.confidence),
        impact:
          recommendation.estimatedRevenueImpactCents === null
            ? null
            : formatCurrency(recommendation.estimatedRevenueImpactCents / 100),
        href: `/insights/${recommendation.id}?date=${selectedDate}`,
      }
    })
  )
  const selectedReviews = dataset.reviews.filter(
    (review) => getDateKey(review.occurredAt) === selectedDate
  )
  const negativeReviews = selectedReviews.filter(
    (review) => review.sentiment === "negative"
  )
  const slowServiceReviews = negativeReviews.filter((review) =>
    review.topics.includes("service_speed")
  )
  const firstContactSlowed =
    baseline.averageFirstContactSeconds > 0 &&
    current.averageFirstContactSeconds >
      baseline.averageFirstContactSeconds * 1.3
  const kitchenDelayed =
    baseline.kitchenPreparationSeconds > 0 &&
    current.kitchenPreparationSeconds > baseline.kitchenPreparationSeconds * 1.2
  const barDelayed =
    baseline.barPreparationSeconds > 0 &&
    current.barPreparationSeconds > baseline.barPreparationSeconds * 1.2

  return {
    restaurantName: dataset.restaurant.name,
    selectedDate,
    dateOptions: supportedDates
      .map((date) => ({
        value: date,
        label: `${date} · ${dateFormatter.format(
          new Date(`${date}T12:00:00.000Z`)
        )}`,
      }))
      .reverse(),
    metricCards: [
      {
        label: "Pajamos",
        value: formatCurrency(current.revenueCents / 100),
        comparison: comparison(
          current.revenueCents,
          baseline.revenueCents,
          (value) => formatCurrency(value / 100)
        ),
      },
      {
        label: "Svečiai",
        value: numberFormatter.format(current.guestCount),
        comparison: comparison(
          current.guestCount,
          baseline.guestCount,
          (value) => numberFormatter.format(value)
        ),
      },
      {
        label: "Užimtumas",
        value: percentFormatter.format(current.occupancyRate),
        comparison: comparison(
          current.occupancyRate,
          baseline.occupancyRate,
          (value) => percentFormatter.format(value)
        ),
      },
      {
        label: "Vidutinis čekis",
        value: formatCurrency(current.averageCheckCents / 100),
        comparison: comparison(
          current.averageCheckCents,
          baseline.averageCheckCents,
          (value) => formatCurrency(value / 100)
        ),
      },
      {
        label: "Stalų apyvarta",
        value: `${numberFormatter.format(current.tableTurnover)} k.`,
        comparison: comparison(
          current.tableTurnover,
          baseline.tableTurnover,
          (value) => `${numberFormatter.format(value)} k.`
        ),
      },
      {
        label: "Pirmasis kontaktas",
        value: minutes(current.averageFirstContactSeconds),
        comparison: comparison(
          current.averageFirstContactSeconds,
          baseline.averageFirstContactSeconds,
          minutes
        ),
      },
      {
        label: "Aktyvūs darbuotojai",
        value: `${numberFormatter.format(current.activeStaffCount)} / ${numberFormatter.format(current.scheduledStaffCount)}`,
        comparison: `Padavėjai: ${numberFormatter.format(current.activeServerCount)} / ${numberFormatter.format(current.scheduledServerCount)}`,
      },
    ],
    hourlyRevenue: buildHourlyRevenue(dataset, selectedDate),
    kitchen: {
      value: minutes(current.kitchenPreparationSeconds),
      status: kitchenDelayed ? "Lėčiau nei įprastai" : "Įprastas tempas",
      isDelayed: kitchenDelayed,
    },
    bar: {
      value: minutes(current.barPreparationSeconds),
      status: barDelayed ? "Lėčiau nei įprastai" : "Įprastas tempas",
      isDelayed: barDelayed,
    },
    walkouts: numberFormatter.format(current.potentialWalkoutCount),
    lostRevenue: formatCurrency(current.estimatedLostRevenueCents / 100),
    recommendations: recommendationItems,
    reviewSummary: {
      total: numberFormatter.format(selectedReviews.length),
      negative: numberFormatter.format(negativeReviews.length),
      message:
        slowServiceReviews.length > 0 && firstContactSlowed
          ? "Neigiamuose atsiliepimuose minima lėta aptarnavimo pradžia. Šis ryšys sutampa su pamatuotu laukimo laiku, tačiau nėra laikomas įrodyta priežastimi."
          : negativeReviews.length > 0
            ? "Yra neigiamų atsiliepimų, tačiau jų temos nesutampa su pamatuotu pirmojo kontakto sulėtėjimu."
            : "Šios dienos atsiliepimuose pasikartojančių neigiamų aptarnavimo temų nenustatyta.",
    },
  }
}
