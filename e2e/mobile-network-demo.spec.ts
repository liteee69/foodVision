import { networkInterfaces } from "node:os"

import { expect, test } from "@playwright/test"

function getLocalIpv4Address() {
  return Object.values(networkInterfaces())
    .flat()
    .find(
      (network) =>
        network?.family === "IPv4" &&
        !network.internal &&
        network.address !== "0.0.0.0"
    )?.address
}

test("iPhone can hydrate the dashboard over the local network", async ({
  browserName,
  page,
}) => {
  test.skip(browserName !== "webkit", "Tikrinama iPhone Safari aplinka")
  const address = getLocalIpv4Address()
  test.skip(!address, "Nėra vietinio IPv4 adreso")

  await page.goto(`http://${address}:3100/?date=2026-08-18`)

  await page.getByLabel("Data").click()
  await page.getByRole("option", { name: /2026-08-17/ }).click()
  await expect(page).toHaveURL(/date=2026-08-17/)

  const chart = page.locator("[data-chart]")
  await chart.scrollIntoViewIfNeeded()
  await expect(
    chart.locator(".recharts-bar-rectangle path").first()
  ).toBeVisible()
})
