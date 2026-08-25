import { expect, test } from "@playwright/test"

test("owner opens the abnormal Tuesday recommendation", async ({ page }) => {
  await page.goto("/?date=2026-08-11")

  await page.getByLabel("Data").click()
  await page.getByRole("option", { name: /2026-08-18/ }).click()
  await expect(page).toHaveURL(/date=2026-08-18/)

  await page
    .getByRole("link", { name: /Atidaryti rekomendaciją/ })
    .first()
    .click()

  await expect(
    page.getByRole("heading", { name: "Rekomendacijos analizė" })
  ).toBeVisible()
  await expect(page.getByText("Įrodymai")).toBeVisible()
  await expect(page.getByText("Palyginimo bazė")).toBeVisible()
  await expect(page.getByText("Pasitikėjimas")).toBeVisible()
  await expect(page.getByText("Siūlomas veiksmas")).toBeVisible()
  await expect(page.getByText("Tikėtinas finansinis poveikis")).toBeVisible()
  await expect(page.getByText("Rekomendacija dar nepritaikyta")).toBeVisible()
})
