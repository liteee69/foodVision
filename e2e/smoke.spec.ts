import { expect, test } from "@playwright/test"

test("opens the Lithuanian operations overview", async ({ page }) => {
  await page.goto("/")

  await expect(
    page.getByRole("heading", { name: "Operacijų apžvalga" })
  ).toBeVisible()
})
