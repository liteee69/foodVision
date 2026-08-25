import { render, screen } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"

import { generateDemoDataset } from "../demo/generate-demo"
import { Overview } from "./overview"
import { buildOverviewModel } from "./overview-model"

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
  })
})
