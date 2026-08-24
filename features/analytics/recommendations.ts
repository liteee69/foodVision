import type { MetricSnapshot, Recommendation } from "../operations/domain"

type RecommendationInput = Omit<
  Recommendation,
  "id" | "insightId" | "status" | "actualOutcome"
>

function isMeaningfullyAbove(current: number, baseline: number, ratio: number) {
  return baseline > 0 && current > baseline * ratio
}

function createRecommendation(
  current: MetricSnapshot,
  input: RecommendationInput
): Recommendation {
  const date = current.periodStart.slice(0, 10)
  return {
    id: `recommendation_${date}_${input.ruleKey}`,
    insightId: `insight_${date}_${input.ruleKey}`,
    ...input,
    status: "not_applied",
    actualOutcome: null,
  }
}

export function generateRecommendations(
  current: MetricSnapshot,
  baseline: MetricSnapshot
): Recommendation[] {
  const recommendations: Recommendation[] = []
  const revenueGapCents = Math.max(
    0,
    baseline.revenueCents - current.revenueCents
  )

  if (
    current.activeServerCount < baseline.activeServerCount &&
    current.guestCount >= baseline.guestCount * 0.8 &&
    isMeaningfullyAbove(
      current.averageFirstContactSeconds,
      baseline.averageFirstContactSeconds,
      1.3
    )
  ) {
    recommendations.push(
      createRecommendation(current, {
        ruleKey: "understaffing",
        evidenceKind: "likely_cause",
        problem: "First contact slowed while demand remained near normal.",
        evidence: [
          `${current.activeServerCount} active servers versus ${baseline.activeServerCount.toFixed(1)} baseline.`,
          `${Math.round(current.averageFirstContactSeconds)} seconds to first contact versus ${Math.round(baseline.averageFirstContactSeconds)} baseline.`,
        ],
        measurements: {
          currentActiveServers: current.activeServerCount,
          baselineActiveServers: baseline.activeServerCount,
          currentFirstContactSeconds: current.averageFirstContactSeconds,
          baselineFirstContactSeconds: baseline.averageFirstContactSeconds,
          currentGuestCount: current.guestCount,
          baselineGuestCount: baseline.guestCount,
        },
        likelyCause:
          "Lower front-of-house capacity is a likely contributor to slower service.",
        action: "Add one server during the two-hour demand peak.",
        expectedImpact:
          "Bring first contact closer to the comparable baseline.",
        estimatedRevenueImpactCents: Math.max(
          current.estimatedLostRevenueCents,
          revenueGapCents
        ),
        estimatedLaborCostCents: Math.round(
          Math.max(0, baseline.laborCostCents - current.laborCostCents) / 6
        ),
        confidence: 0.9,
      })
    )
  }

  if (
    current.activeServerCount > baseline.activeServerCount &&
    current.occupancyRate < baseline.occupancyRate * 0.8 &&
    current.averageFirstContactSeconds <=
      baseline.averageFirstContactSeconds * 1.15
  ) {
    recommendations.push(
      createRecommendation(current, {
        ruleKey: "overstaffing",
        evidenceKind: "likely_cause",
        problem: "Server capacity increased while occupancy fell.",
        evidence: [
          `${current.activeServerCount} active servers versus ${baseline.activeServerCount.toFixed(1)} baseline.`,
          `${(current.occupancyRate * 100).toFixed(1)}% occupancy versus ${(baseline.occupancyRate * 100).toFixed(1)}% baseline.`,
        ],
        measurements: {
          currentActiveServers: current.activeServerCount,
          baselineActiveServers: baseline.activeServerCount,
          currentOccupancyRate: current.occupancyRate,
          baselineOccupancyRate: baseline.occupancyRate,
        },
        likelyCause:
          "The measured demand does not require the extra server for the full shift.",
        action:
          "Schedule one fewer server during the low-demand three-hour window.",
        expectedImpact: "Reduce labor cost without slowing first contact.",
        estimatedRevenueImpactCents: null,
        estimatedLaborCostCents: -Math.round(
          Math.max(0, current.laborCostCents - baseline.laborCostCents) / 4
        ),
        confidence: 0.86,
      })
    )
  }

  if (
    isMeaningfullyAbove(
      current.kitchenPreparationSeconds,
      baseline.kitchenPreparationSeconds,
      1.3
    ) &&
    current.averageFirstContactSeconds <=
      baseline.averageFirstContactSeconds * 1.25
  ) {
    recommendations.push(
      createRecommendation(current, {
        ruleKey: "kitchen_bottleneck",
        evidenceKind: "likely_cause",
        problem:
          "Kitchen preparation slowed while dining-room contact stayed normal.",
        evidence: [
          `${Math.round(current.kitchenPreparationSeconds)} seconds kitchen preparation versus ${Math.round(baseline.kitchenPreparationSeconds)} baseline.`,
        ],
        measurements: {
          currentKitchenSeconds: current.kitchenPreparationSeconds,
          baselineKitchenSeconds: baseline.kitchenPreparationSeconds,
          currentFirstContactSeconds: current.averageFirstContactSeconds,
          baselineFirstContactSeconds: baseline.averageFirstContactSeconds,
        },
        likelyCause:
          "Kitchen capacity is the likely bottleneck for this period.",
        action: "Add kitchen capacity during the measured peak window.",
        expectedImpact:
          "Reduce order-to-ready time toward the weekday baseline.",
        estimatedRevenueImpactCents: revenueGapCents || null,
        estimatedLaborCostCents: Math.round(
          Math.max(0, baseline.laborCostCents - current.laborCostCents) / 4
        ),
        confidence: 0.88,
      })
    )
  }

  if (
    isMeaningfullyAbove(
      current.barPreparationSeconds,
      baseline.barPreparationSeconds,
      1.3
    ) &&
    current.averageFirstContactSeconds <=
      baseline.averageFirstContactSeconds * 1.25
  ) {
    recommendations.push(
      createRecommendation(current, {
        ruleKey: "bar_bottleneck",
        evidenceKind: "likely_cause",
        problem:
          "Drink preparation slowed while dining-room contact stayed normal.",
        evidence: [
          `${Math.round(current.barPreparationSeconds)} seconds bar preparation versus ${Math.round(baseline.barPreparationSeconds)} baseline.`,
        ],
        measurements: {
          currentBarSeconds: current.barPreparationSeconds,
          baselineBarSeconds: baseline.barPreparationSeconds,
          currentFirstContactSeconds: current.averageFirstContactSeconds,
          baselineFirstContactSeconds: baseline.averageFirstContactSeconds,
        },
        likelyCause: "Bar capacity is the likely bottleneck for this period.",
        action: "Add bar coverage during the measured peak window.",
        expectedImpact: "Reduce drink order-to-ready time toward baseline.",
        estimatedRevenueImpactCents: revenueGapCents || null,
        estimatedLaborCostCents: Math.round(
          Math.max(0, baseline.laborCostCents - current.laborCostCents) / 4
        ),
        confidence: 0.87,
      })
    )
  }

  if (
    isMeaningfullyAbove(
      current.averageResetSeconds,
      baseline.averageResetSeconds,
      1.5
    )
  ) {
    const excessResetSeconds =
      current.averageResetSeconds - baseline.averageResetSeconds
    recommendations.push(
      createRecommendation(current, {
        ruleKey: "slow_table_reset",
        evidenceKind: "likely_cause",
        problem: "Tables remained unavailable longer after guests departed.",
        evidence: [
          `${Math.round(current.averageResetSeconds)} seconds reset time versus ${Math.round(baseline.averageResetSeconds)} baseline.`,
        ],
        measurements: {
          currentResetSeconds: current.averageResetSeconds,
          baselineResetSeconds: baseline.averageResetSeconds,
        },
        likelyCause:
          "Slow reset is likely limiting seating capacity during occupied periods.",
        action: "Assign explicit table-reset ownership during the peak.",
        expectedImpact:
          "Return tables to service closer to the normal reset time.",
        estimatedRevenueImpactCents:
          current.averageTableDurationSeconds === 0
            ? null
            : Math.round(
                (current.revenueCents * excessResetSeconds) /
                  current.averageTableDurationSeconds
              ),
        estimatedLaborCostCents: null,
        confidence: 0.84,
      })
    )
  }

  if (
    current.potentialWalkoutCount > 0 &&
    current.potentialWalkoutCount > baseline.potentialWalkoutCount
  ) {
    recommendations.push(
      createRecommendation(current, {
        ruleKey: "potential_walkouts",
        evidenceKind: "estimate",
        problem:
          "Guests left without a linked POS order after delayed service.",
        evidence: [
          `${current.potentialWalkoutCount} potential walkouts versus ${baseline.potentialWalkoutCount.toFixed(1)} baseline.`,
        ],
        measurements: {
          currentWalkoutCount: current.potentialWalkoutCount,
          baselineWalkoutCount: baseline.potentialWalkoutCount,
          estimatedLostRevenueCents: current.estimatedLostRevenueCents,
        },
        likelyCause:
          "Delayed service may have contributed, but the camera and POS evidence cannot prove guest intent.",
        action: "Prioritize uncontacted seated tables during the peak.",
        expectedImpact: "Reduce unserved departures.",
        estimatedRevenueImpactCents: current.estimatedLostRevenueCents,
        estimatedLaborCostCents: null,
        confidence: 0.8,
      })
    )
  }

  if (
    baseline.revenueCents > 0 &&
    current.revenueCents < baseline.revenueCents * 0.95
  ) {
    recommendations.push(
      createRecommendation(current, {
        ruleKey: "revenue_decomposition",
        evidenceKind: "correlation",
        problem: "Revenue finished below comparable weekdays.",
        evidence: [
          `${current.revenueCents} cents revenue versus ${baseline.revenueCents} baseline.`,
          `${current.tableTurnover.toFixed(2)} table turns versus ${baseline.tableTurnover.toFixed(2)} baseline.`,
        ],
        measurements: {
          currentRevenueCents: current.revenueCents,
          baselineRevenueCents: baseline.revenueCents,
          currentTableTurnover: current.tableTurnover,
          baselineTableTurnover: baseline.tableTurnover,
          currentAverageCheckCents: current.averageCheckCents,
          baselineAverageCheckCents: baseline.averageCheckCents,
        },
        likelyCause:
          "Lower turnover and check performance correlate with the measured revenue gap.",
        action:
          "Track turnover and check value separately in the next comparable shift.",
        expectedImpact:
          "Identify which component closes the measured revenue gap.",
        estimatedRevenueImpactCents: revenueGapCents,
        estimatedLaborCostCents: null,
        confidence: 0.92,
      })
    )
  }

  if (
    current.slowServiceReviewCount > baseline.slowServiceReviewCount &&
    isMeaningfullyAbove(
      current.averageFirstContactSeconds,
      baseline.averageFirstContactSeconds,
      1.3
    )
  ) {
    recommendations.push(
      createRecommendation(current, {
        ruleKey: "review_service_correlation",
        evidenceKind: "correlation",
        problem: "Slow-service feedback increased in the same measured period.",
        evidence: [
          `${current.slowServiceReviewCount} slow-service reviews versus ${baseline.slowServiceReviewCount.toFixed(1)} baseline.`,
        ],
        measurements: {
          currentSlowServiceReviewCount: current.slowServiceReviewCount,
          baselineSlowServiceReviewCount: baseline.slowServiceReviewCount,
          currentFirstContactSeconds: current.averageFirstContactSeconds,
          baselineFirstContactSeconds: baseline.averageFirstContactSeconds,
        },
        likelyCause:
          "The review topic correlates with the measured service delay; it does not establish causality.",
        action:
          "Measure whether faster first contact reduces this review topic.",
        expectedImpact:
          "Validate the relationship over future comparable shifts.",
        estimatedRevenueImpactCents: null,
        estimatedLaborCostCents: null,
        confidence: 0.78,
      })
    )
  }

  return recommendations
}
