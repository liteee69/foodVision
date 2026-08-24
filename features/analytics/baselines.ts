import type { DemoDataset } from "../demo/generate-demo"
import type { MetricSnapshot } from "../operations/domain"
import { calculateShiftMetrics } from "./metrics"

function weekday(date: string) {
  return new Date(`${date}T12:00:00.000Z`).getUTCDay()
}

function average(
  snapshots: readonly MetricSnapshot[],
  select: (snapshot: MetricSnapshot) => number
) {
  return snapshots.length === 0
    ? 0
    : snapshots.reduce((sum, snapshot) => sum + select(snapshot), 0) /
        snapshots.length
}

export function buildComparableBaseline(
  dataset: DemoDataset,
  date: string
): MetricSnapshot {
  const comparisonDates = dataset.days
    .map((day) => day.date)
    .filter(
      (candidate) => candidate < date && weekday(candidate) === weekday(date)
    )
    .slice(-8)
  const snapshots = comparisonDates.map((comparisonDate) =>
    calculateShiftMetrics(dataset, comparisonDate)
  )
  const selectedPeriod = calculateShiftMetrics(dataset, date)

  return {
    restaurantId: dataset.restaurant.id,
    periodStart: selectedPeriod.periodStart,
    periodEnd: selectedPeriod.periodEnd,
    revenueCents: Math.round(average(snapshots, (item) => item.revenueCents)),
    guestCount: average(snapshots, (item) => item.guestCount),
    occupancyRate: average(snapshots, (item) => item.occupancyRate),
    averageCheckCents: Math.round(
      average(snapshots, (item) => item.averageCheckCents)
    ),
    tableTurnover: average(snapshots, (item) => item.tableTurnover),
    averageFirstContactSeconds: average(
      snapshots,
      (item) => item.averageFirstContactSeconds
    ),
    averageTableDurationSeconds: average(
      snapshots,
      (item) => item.averageTableDurationSeconds
    ),
    kitchenPreparationSeconds: average(
      snapshots,
      (item) => item.kitchenPreparationSeconds
    ),
    barPreparationSeconds: average(
      snapshots,
      (item) => item.barPreparationSeconds
    ),
    averageResetSeconds: average(snapshots, (item) => item.averageResetSeconds),
    scheduledStaffCount: average(snapshots, (item) => item.scheduledStaffCount),
    activeStaffCount: average(snapshots, (item) => item.activeStaffCount),
    scheduledServerCount: average(
      snapshots,
      (item) => item.scheduledServerCount
    ),
    activeServerCount: average(snapshots, (item) => item.activeServerCount),
    laborCostCents: Math.round(
      average(snapshots, (item) => item.laborCostCents)
    ),
    potentialWalkoutCount: average(
      snapshots,
      (item) => item.potentialWalkoutCount
    ),
    estimatedLostRevenueCents: Math.round(
      average(snapshots, (item) => item.estimatedLostRevenueCents)
    ),
    negativeReviewCount: average(snapshots, (item) => item.negativeReviewCount),
    slowServiceReviewCount: average(
      snapshots,
      (item) => item.slowServiceReviewCount
    ),
  }
}
