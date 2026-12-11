import { expect, test, type Page } from "@playwright/test"

const authState = process.env.HENGO_E2E_STORAGE_STATE

test.use({
  storageState: authState || { cookies: [], origins: [] },
})

async function expectNoDocumentOverflow(page: Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )
  expect(overflow, "document-level horizontal overflow").toBeLessThanOrEqual(1)
}

test.describe("authenticated second-brain journey at 428 × 926", () => {
  test.skip(!authState, "Set HENGO_E2E_STORAGE_STATE to a safe test-account storage state.")

  test("inbox, journal, retrieve, and review", async ({ page }) => {
    const browserErrors: string[] = []
    page.on("pageerror", (error) => browserErrors.push(error.message))
    const unique = `Responsive audit ${Date.now()}`

    // Quick capture (and the capture → convert → remind steps that started
    // here) was removed on 2026-12-11; the Inbox is still checked for layout.
    await page.goto("/inbox")
    await expectNoDocumentOverflow(page)

    await page.goto("/growth/journal")
    await page.getByPlaceholder("Title (optional)").fill(unique)
    await page.getByPlaceholder(/Anything else/).fill(`${unique} journal entry`)
    await page.getByRole("button", { name: "Save entry" }).click()

    await page.goto("/ask-hengo")
    // /ask-hengo opens the assistant's Search my workspace mode.
    await expect(page.getByRole("heading", { name: "Search my workspace" })).toBeVisible()
    await expect(page.getByPlaceholder(/Ask about your/)).toBeVisible()
    await expectNoDocumentOverflow(page)

    await page.goto("/review/morning")
    await expect(page.getByRole("link", { name: "Morning" })).toHaveAttribute(
      "aria-current",
      "page",
    )
    await expectNoDocumentOverflow(page)
    expect(browserErrors).toEqual([])
  })
})
