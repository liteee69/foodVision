import { describe, expect, it } from "vitest"

import type { Recommendation } from "../operations/domain"
import { generateDemoDataset } from "../demo/generate-demo"
import { buildComparableBaseline } from "../analytics/baselines"
import { calculateShiftMetrics } from "../analytics/metrics"
import { generateRecommendations } from "../analytics/recommendations"
import { LithuanianTemplateProvider } from "./lithuanian-template-provider"

const recommendation: Recommendation = {
  id: "recommendation_fixture",
  insightId: "insight_fixture",
  ruleKey: "understaffing",
  evidenceKind: "likely_cause",
  problem: "fixture",
  evidence: ["fixture"],
  measurements: {
    currentActiveServers: 3,
    baselineActiveServers: 4,
    currentFirstContactSeconds: 240,
    baselineFirstContactSeconds: 120,
    currentGuestCount: 70,
    baselineGuestCount: 72,
  },
  likelyCause: "fixture",
  action: "fixture",
  expectedImpact: "fixture",
  estimatedRevenueImpactCents: 12_300,
  estimatedLaborCostCents: 1_800,
  confidence: 0.9,
  status: "not_applied",
  actualOutcome: null,
}

describe("LithuanianTemplateProvider", () => {
  it("renders measured evidence and action without inventing causality", async () => {
    const result = await new LithuanianTemplateProvider().render(recommendation)

    expect(result.summary).toContain("aptarnavimo laukimo laikas")
    expect(result.summary).toContain("4,0 min.")
    expect(result.action).toContain("1 padavėją")
    expect(result.summary).not.toContain("tikrai sukėlė")
  })

  it("covers every recommendation produced by the demo scenarios", async () => {
    const dataset = generateDemoDataset("foodvision-v1")
    const dates = [
      "2026-08-14",
      "2026-08-15",
      "2026-08-16",
      "2026-08-17",
      "2026-08-18",
    ]
    const recommendations = dates.flatMap((date) =>
      generateRecommendations(
        calculateShiftMetrics(dataset, date),
        buildComparableBaseline(dataset, date)
      )
    )
    const provider = new LithuanianTemplateProvider()

    for (const item of recommendations) {
      const result = await provider.render(item)
      expect(result.summary).not.toBe(
        "Nepakanka duomenų patikimai rekomendacijai."
      )
    }
  })

  it("uses the explicit fallback for unknown or incomplete rules", async () => {
    const provider = new LithuanianTemplateProvider()
    const unknown = await provider.render({
      ...recommendation,
      ruleKey: "unknown_rule",
    })
    const incomplete = await provider.render({
      ...recommendation,
      measurements: {},
    })

    expect(unknown.summary).toBe("Nepakanka duomenų patikimai rekomendacijai.")
    expect(incomplete.summary).toBe(
      "Nepakanka duomenų patikimai rekomendacijai."
    )
  })
})
