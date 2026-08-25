import { render, screen } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"

import { generateDemoDataset } from "../demo/generate-demo"
import { Overview } from "./overview"
import { buildOverviewModel, getSupportedDemoDates } from "./overview-model"

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
}))

describe("Overview", () => {
  it("renders the complete Lithuanian historical operations story", async () => {
    const dataset = generateDemoDataset("foodvision-v1")
    const model = await buildOverviewModel(dataset, "2026-08-18")

    render(<Overview model={model} />)

    expect(
      screen.getByRole("heading", { name: "Operacijų apžvalga" })
    ).toBeInTheDocument()
    expect(screen.getByText("Istoriniai duomenys")).toBeInTheDocument()
    expect(screen.getByText("Tiesioginė pamaina")).toBeInTheDocument()
    expect(screen.getByText("Pajamos")).toBeInTheDocument()
    expect(screen.getByText("Svečiai")).toBeInTheDocument()
    expect(screen.getByText("Užimtumas")).toBeInTheDocument()
    expect(screen.getByText("Vidutinis čekis")).toBeInTheDocument()
    expect(screen.getByText("Stalų apyvarta")).toBeInTheDocument()
    expect(screen.getByText("Pirmasis kontaktas")).toBeInTheDocument()
    expect(screen.getByText("Aktyvūs darbuotojai")).toBeInTheDocument()
    expect(screen.getByText("Virtuvė ir baras")).toBeInTheDocument()
    expect(screen.getByText("Galimi išėjimai")).toBeInTheDocument()
    expect(screen.getByText("Galimai prarastos pajamos")).toBeInTheDocument()
    expect(screen.getByText("Rekomenduojami veiksmai")).toBeInTheDocument()
    expect(screen.getByText("Svečių atsiliepimai")).toBeInTheDocument()
    expect(
      screen.getByRole("table", { name: "Pajamos pagal valandą" })
    ).toBeInTheDocument()
    expect(model.recommendations).toHaveLength(4)
    expect(model.recommendations.map((item) => item.confidence)).toEqual([
      "92 %",
      "90 %",
      "80 %",
      "78 %",
    ])
  })

  it("offers only dates with a meaningful comparison baseline", async () => {
    const dataset = generateDemoDataset("foodvision-v1")

    expect(getSupportedDemoDates(dataset)).not.toContain("2026-06-30")
    await expect(buildOverviewModel(dataset, "2026-06-30")).rejects.toThrow(
      "Unsupported comparison date"
    )
  })

  it("does not infer slow service from an unrelated negative review", async () => {
    const dataset = generateDemoDataset("foodvision-v1")
    const model = await buildOverviewModel(dataset, "2026-08-15")

    expect(model.reviewSummary.negative).toBe("1")
    expect(model.reviewSummary.message).not.toContain(
      "lėta aptarnavimo pradžia"
    )
  })

  it("does not describe a positive service-speed review as negative", async () => {
    const dataset = generateDemoDataset("foodvision-v1")
    const serviceReview = dataset.reviews.find(
      (review) =>
        review.occurredAt.startsWith("2026-08-18") &&
        review.sentiment === "negative" &&
        review.topics.includes("service_speed")
    )
    expect(serviceReview).toBeDefined()
    const positiveDataset = {
      ...dataset,
      reviews: dataset.reviews.map((review) =>
        review.id === serviceReview?.id
          ? { ...review, sentiment: "positive" as const }
          : review
      ),
    }
    const model = await buildOverviewModel(positiveDataset, "2026-08-18")

    expect(model.reviewSummary.negative).toBe("0")
    expect(model.reviewSummary.message).not.toContain(
      "Neigiamuose atsiliepimuose"
    )
  })
})
