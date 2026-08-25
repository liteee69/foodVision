import { formatCurrency } from "@/lib/locale"

import { buildComparableBaseline } from "../analytics/baselines"
import { calculateShiftMetrics } from "../analytics/metrics"
import { generateRecommendations } from "../analytics/recommendations"
import type { DemoDataset } from "../demo/generate-demo"
import { LithuanianTemplateProvider } from "../narrative/lithuanian-template-provider"
import { buildOverviewModel, type HourlyRevenueModel } from "./overview-model"

const percentFormatter = new Intl.NumberFormat("lt-LT", {
  style: "percent",
  maximumFractionDigits: 0,
})

const causeByRule: Readonly<Record<string, string>> = {
  understaffing:
    "Mažesnis aktyvių padavėjų skaičius tikėtina prisidėjo prie lėtesnio pirmojo kontakto.",
  overstaffing:
    "Pamatuotam svečių srautui visos suplanuotos aptarnavimo komandos tikėtina nereikėjo.",
  kitchen_bottleneck:
    "Virtuvės pajėgumas tikėtina buvo pagrindinis aptarnavimo proceso ribojimas.",
  bar_bottleneck:
    "Baro pajėgumas tikėtina buvo pagrindinis gėrimų paruošimo ribojimas.",
  slow_table_reset:
    "Neaiški atsakomybė už stalų paruošimą galėjo ilginti jų grąžinimą į apyvartą.",
  potential_walkouts:
    "Uždelstas pirmasis kontaktas galėjo prisidėti prie išėjimų, tačiau svečių ketinimo kamera ir POS duomenys neįrodo.",
  revenue_decomposition:
    "Mažesnė stalų apyvarta ir čekio dydis sutapo su pajamų skirtumu; tai nėra priežastinio ryšio įrodymas.",
  review_service_correlation:
    "Lėtesnis pirmasis kontaktas sutapo su neigiamų aptarnavimo atsiliepimų tema; tai koreliacija, o ne įrodyta priežastis.",
}

export type InsightDetailModel = {
  id: string
  date: string
  title: string
  problem: string
  confidence: string
  evidenceKind: string
  evidence: readonly string[]
  baseline: string
  likelyCause: string
  action: string
  cost: string
  expectedImpact: string
  financialImpact: string
  status: string
  hourlyRevenue: readonly HourlyRevenueModel[]
}

function evidenceKindLabel(kind: string) {
  const labels: Readonly<Record<string, string>> = {
    fact: "Faktas",
    correlation: "Koreliacija",
    likely_cause: "Tikėtina priežastis",
    estimate: "Įvertis",
  }
  return labels[kind] ?? "Įvertis"
}

export async function buildInsightDetailModel(
  dataset: DemoDataset,
  selectedDate: string,
  recommendationId: string
): Promise<InsightDetailModel | null> {
  const current = calculateShiftMetrics(dataset, selectedDate)
  const baseline = buildComparableBaseline(dataset, selectedDate)
  const recommendation = generateRecommendations(current, baseline).find(
    (item) => item.id === recommendationId
  )

  if (!recommendation) return null

  const narrative = await new LithuanianTemplateProvider().render(
    recommendation
  )
  const overview = await buildOverviewModel(dataset, selectedDate)

  return {
    id: recommendation.id,
    date: selectedDate,
    title: narrative.title,
    problem: narrative.summary,
    confidence: percentFormatter.format(recommendation.confidence),
    evidenceKind: evidenceKindLabel(recommendation.evidenceKind),
    evidence: [narrative.summary, `Analizuojama diena: ${selectedDate}.`],
    baseline:
      "Palyginta su iki aštuonių ankstesnių tos pačios savaitės dienų vidurkiu.",
    likelyCause:
      causeByRule[recommendation.ruleKey] ??
      "Turimų duomenų nepakanka patikimai priežasčiai nustatyti.",
    action: narrative.action,
    cost:
      recommendation.estimatedLaborCostCents === null
        ? "Papildomos sąnaudos dar neįvertintos."
        : recommendation.estimatedLaborCostCents < 0
          ? `Galimas darbo sąnaudų sutaupymas: ${formatCurrency(Math.abs(recommendation.estimatedLaborCostCents) / 100)}.`
          : `Numatoma darbo sąnauda: ${formatCurrency(recommendation.estimatedLaborCostCents / 100)}.`,
    expectedImpact: narrative.expectedImpact,
    financialImpact:
      recommendation.estimatedRevenueImpactCents === null
        ? "Finansinis poveikis dar neįvertintas."
        : `Galimas pajamų poveikis: ${formatCurrency(recommendation.estimatedRevenueImpactCents / 100)}.`,
    status: "Rekomendacija dar nepritaikyta",
    hourlyRevenue: overview.hourlyRevenue,
  }
}
