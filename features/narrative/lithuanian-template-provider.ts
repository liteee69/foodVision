import { formatCurrency } from "@/lib/locale"

import type { Recommendation } from "../operations/domain"
import type { NarrativeProvider, RecommendationNarrative } from "./provider"

const FALLBACK_SUMMARY = "Nepakanka duomenų patikimai rekomendacijai."
const decimalFormatter = new Intl.NumberFormat("lt-LT", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
})
const integerFormatter = new Intl.NumberFormat("lt-LT", {
  maximumFractionDigits: 0,
})

function fallbackNarrative(): RecommendationNarrative {
  return {
    title: "Duomenų nepakanka",
    summary: FALLBACK_SUMMARY,
    action: "Surinkite daugiau palyginamų duomenų.",
    expectedImpact: "Poveikio dar negalima patikimai įvertinti.",
  }
}

function readMeasurements(
  recommendation: Recommendation,
  keys: readonly string[]
) {
  const values = keys.map((key) => recommendation.measurements[key])
  return values.every(
    (value): value is number =>
      typeof value === "number" && Number.isFinite(value)
  )
    ? values
    : null
}

function minutes(seconds: number) {
  return `${decimalFormatter.format(seconds / 60)} min.`
}

function percent(rate: number) {
  return `${decimalFormatter.format(rate * 100)} %`
}

function euros(cents: number) {
  return formatCurrency(cents / 100)
}

type Template = (
  recommendation: Recommendation
) => RecommendationNarrative | null

const templates: Readonly<Record<string, Template>> = {
  understaffing: (recommendation) => {
    const values = readMeasurements(recommendation, [
      "currentActiveServers",
      "baselineActiveServers",
      "currentFirstContactSeconds",
      "baselineFirstContactSeconds",
    ])
    if (!values) return null

    const [currentServers, baselineServers, currentContact, baselineContact] =
      values
    const additionalServers = Math.max(
      1,
      Math.round(baselineServers - currentServers)
    )
    return {
      title: "Tikėtinas darbuotojų trūkumas",
      summary: `Pamatuotas aptarnavimo laukimo laikas buvo ${minutes(currentContact)}, palyginti su ${minutes(baselineContact)} įprastai. Dirbo ${integerFormatter.format(currentServers)} padavėjai, o palyginamu laikotarpiu – ${decimalFormatter.format(baselineServers)}.`,
      action: `Piko metu pridėkite ${integerFormatter.format(additionalServers)} ${additionalServers === 1 ? "padavėją" : "padavėjus"}.`,
      expectedImpact:
        "Tikslas – grąžinti pirmojo kontakto laiką prie įprasto lygio.",
    }
  },
  overstaffing: (recommendation) => {
    const values = readMeasurements(recommendation, [
      "currentActiveServers",
      "baselineActiveServers",
      "currentOccupancyRate",
      "baselineOccupancyRate",
    ])
    if (!values) return null

    const [
      currentServers,
      baselineServers,
      currentOccupancy,
      baselineOccupancy,
    ] = values
    return {
      title: "Tikėtinas darbuotojų perteklius",
      summary: `Dirbo ${integerFormatter.format(currentServers)} padavėjai, kai užimtumas siekė ${percent(currentOccupancy)}. Palyginamas lygis – ${decimalFormatter.format(baselineServers)} padavėjo ir ${percent(baselineOccupancy)} užimtumas.`,
      action: "Mažo srauto laikotarpiu planuokite vienu padavėju mažiau.",
      expectedImpact:
        "Mažesnės darbo sąnaudos, nebloginant aptarnavimo greičio.",
    }
  },
  kitchen_bottleneck: (recommendation) => {
    const values = readMeasurements(recommendation, [
      "currentKitchenSeconds",
      "baselineKitchenSeconds",
      "currentFirstContactSeconds",
      "baselineFirstContactSeconds",
    ])
    if (!values) return null

    const [currentKitchen, baselineKitchen, currentContact, baselineContact] =
      values
    return {
      title: "Tikėtina virtuvės perkrova",
      summary: `Virtuvės paruošimo laikas siekė ${minutes(currentKitchen)}, palyginti su ${minutes(baselineKitchen)} įprastai. Pirmasis kontaktas išliko artimas normai: ${minutes(currentContact)} ir ${minutes(baselineContact)}.`,
      action: "Pamatuotu piko laikotarpiu padidinkite virtuvės pajėgumą.",
      expectedImpact: "Trumpesnis laikas nuo užsakymo perdavimo iki paruošimo.",
    }
  },
  bar_bottleneck: (recommendation) => {
    const values = readMeasurements(recommendation, [
      "currentBarSeconds",
      "baselineBarSeconds",
      "currentFirstContactSeconds",
      "baselineFirstContactSeconds",
    ])
    if (!values) return null

    const [currentBar, baselineBar, currentContact, baselineContact] = values
    return {
      title: "Tikėtina baro perkrova",
      summary: `Gėrimų paruošimo laikas siekė ${minutes(currentBar)}, palyginti su ${minutes(baselineBar)} įprastai. Pirmasis kontaktas išliko artimas normai: ${minutes(currentContact)} ir ${minutes(baselineContact)}.`,
      action: "Pamatuotu piko laikotarpiu sustiprinkite baro komandą.",
      expectedImpact: "Trumpesnis gėrimų paruošimo ir pristatymo laikas.",
    }
  },
  slow_table_reset: (recommendation) => {
    const values = readMeasurements(recommendation, [
      "currentResetSeconds",
      "baselineResetSeconds",
    ])
    if (!values) return null

    const [currentReset, baselineReset] = values
    return {
      title: "Lėtas stalų paruošimas",
      summary: `Stalo paruošimas truko ${minutes(currentReset)}, palyginti su ${minutes(baselineReset)} įprastai.`,
      action: "Piko metu aiškiai paskirkite atsakomybę už stalų paruošimą.",
      expectedImpact: "Daugiau stalų greičiau grįš į laisvų stalų būseną.",
    }
  },
  potential_walkouts: (recommendation) => {
    const values = readMeasurements(recommendation, [
      "currentWalkoutCount",
      "baselineWalkoutCount",
      "estimatedLostRevenueCents",
    ])
    if (!values) return null

    const [currentWalkouts, baselineWalkouts, lostRevenue] = values
    return {
      title: "Galimai prarasti svečiai",
      summary: `Užfiksuoti ${integerFormatter.format(currentWalkouts)} galimi išėjimai be užsakymo, palyginti su ${decimalFormatter.format(baselineWalkouts)} įprastai. Galimos prarastos pajamos – apie ${euros(lostRevenue)}.`,
      action:
        "Pirmiausia aptarnaukite naujai atsisėdusius, dar nepakalbintus stalus.",
      expectedImpact:
        "Mažiau neaptarnautų išėjimų; svečių ketinimas nėra laikomas įrodytu.",
    }
  },
  revenue_decomposition: (recommendation) => {
    const values = readMeasurements(recommendation, [
      "currentRevenueCents",
      "baselineRevenueCents",
      "currentTableTurnover",
      "baselineTableTurnover",
      "currentAverageCheckCents",
      "baselineAverageCheckCents",
    ])
    if (!values) return null

    const [
      currentRevenue,
      baselineRevenue,
      currentTurnover,
      baselineTurnover,
      currentCheck,
      baselineCheck,
    ] = values
    return {
      title: "Mažesnės pajamos nei įprastai",
      summary: `Pajamos siekė ${euros(currentRevenue)}, palyginti su ${euros(baselineRevenue)}. Stalų apyvarta buvo ${decimalFormatter.format(currentTurnover)}, palyginti su ${decimalFormatter.format(baselineTurnover)}, o vidutinis čekis – ${euros(currentCheck)} ir ${euros(baselineCheck)}.`,
      action:
        "Kitą palyginamą pamainą atskirai stebėkite stalų apyvartą ir čekio dydį.",
      expectedImpact:
        "Bus aišku, kuri dalis labiausiai mažina pajamų skirtumą.",
    }
  },
  review_service_correlation: (recommendation) => {
    const values = readMeasurements(recommendation, [
      "currentSlowServiceReviewCount",
      "baselineSlowServiceReviewCount",
      "currentFirstContactSeconds",
      "baselineFirstContactSeconds",
    ])
    if (!values) return null

    const [currentReviews, baselineReviews, currentContact, baselineContact] =
      values
    return {
      title: "Atsiliepimų ir aptarnavimo sąsaja",
      summary: `Gautas ${integerFormatter.format(currentReviews)} lėto aptarnavimo atsiliepimas, palyginti su ${decimalFormatter.format(baselineReviews)} įprastai. Tuo pačiu metu pirmojo kontakto trukmė padidėjo nuo ${minutes(baselineContact)} iki ${minutes(currentContact)}. Tai koreliacija, o ne įrodyta priežastis.`,
      action:
        "Stebėkite, ar sutrumpinus pirmąjį kontaktą mažėja ši atsiliepimų tema.",
      expectedImpact: "Ryšys bus patikrintas per kitas palyginamas pamainas.",
    }
  },
}

export class LithuanianTemplateProvider implements NarrativeProvider {
  async render(
    recommendation: Recommendation
  ): Promise<RecommendationNarrative> {
    const template = templates[recommendation.ruleKey]
    return template?.(recommendation) ?? fallbackNarrative()
  }
}
