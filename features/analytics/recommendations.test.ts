import { describe, expect, it } from "vitest"

import { generateDemoDataset } from "../demo/generate-demo"
import { buildComparableBaseline } from "./baselines"
import { calculateShiftMetrics } from "./metrics"
import { generateRecommendations } from "./recommendations"

const dataset = generateDemoDataset("foodvision-v1")

function recommendationKeysFor(date: string) {
  const current = calculateShiftMetrics(dataset, date)
  const baseline = buildComparableBaseline(dataset, date)
  return generateRecommendations(current, baseline).map(
    (recommendation) => recommendation.ruleKey
  )
}

describe("generateRecommendations", () => {
  it("labels the abnormal Tuesday as likely understaffing", () => {
    const current = calculateShiftMetrics(dataset, "2026-08-18")
    const baseline = buildComparableBaseline(dataset, "2026-08-18")
    const recommendation = generateRecommendations(current, baseline).find(
      (item) => item.ruleKey === "understaffing"
    )

    expect(recommendation).toMatchObject({
      evidenceKind: "likely_cause",
      ruleKey: "understaffing",
      status: "not_applied",
    })
    expect(
      recommendation?.measurements.currentFirstContactSeconds
    ).toBeGreaterThan(
      recommendation?.measurements.baselineFirstContactSeconds ?? Infinity
    )
    expect(recommendation?.estimatedRevenueImpactCents).toBe(
      Math.max(
        current.estimatedLostRevenueCents,
        baseline.revenueCents - current.revenueCents
      )
    )
  })

  it.each([
    ["2026-08-17", "overstaffing"],
    ["2026-08-15", "kitchen_bottleneck"],
    ["2026-08-14", "bar_bottleneck"],
    ["2026-08-16", "slow_table_reset"],
    ["2026-08-18", "potential_walkouts"],
    ["2026-08-18", "revenue_decomposition"],
    ["2026-08-18", "review_service_correlation"],
  ])("finds %s scenario as %s", (date, ruleKey) => {
    expect(recommendationKeysFor(date)).toContain(ruleKey)
  })

  it("never labels review correlation as a proven cause", () => {
    const current = calculateShiftMetrics(dataset, "2026-08-18")
    const baseline = buildComparableBaseline(dataset, "2026-08-18")
    const recommendation = generateRecommendations(current, baseline).find(
      (item) => item.ruleKey === "review_service_correlation"
    )

    expect(recommendation?.evidenceKind).toBe("correlation")
    expect(recommendation?.likelyCause).not.toContain("proven")
  })
})
