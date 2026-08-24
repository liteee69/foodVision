import { describe, expect, it } from "vitest"

import { formatCurrency } from "./locale"

describe("formatCurrency", () => {
  it("formats Lithuanian euros", () => {
    const formatted = formatCurrency(1234.5)

    expect(formatted).toContain("1 234,50")
    expect(formatted).toContain("€")
  })
})
