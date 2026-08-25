import type { Recommendation } from "../operations/domain"

export type RecommendationNarrative = {
  title: string
  summary: string
  action: string
  expectedImpact: string
}

export interface NarrativeProvider {
  render(recommendation: Recommendation): Promise<RecommendationNarrative>
}
