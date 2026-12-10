import { describe, expect, it, vi } from "vitest"

import type { PageSearchParams } from "@/lib/redirect-target"

// Every page that was merged into another keeps its old URL as a redirect
// stub. This table checks each one lands on its new home, with the query
// string carried over where it still means something. Add a row whenever a
// merge turns another page into a stub.

class Redirected extends Error {
  constructor(readonly url: string) {
    super(url)
  }
}

vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Redirected(url)
  },
}))

type StubPage = (props: { searchParams: Promise<PageSearchParams> }) => unknown

async function landing(load: () => Promise<{ default: unknown }>, search: PageSearchParams = {}) {
  const page = (await load()).default as StubPage
  try {
    await page({ searchParams: Promise.resolve(search) })
  } catch (error) {
    if (error instanceof Redirected) return error.url
    throw error
  }
  throw new Error("page rendered instead of redirecting")
}

const cases: Array<[string, () => Promise<{ default: unknown }>, PageSearchParams, string]> = [
  // Learning (2026-12-10): Today · Library · Speak
  ["/practice", () => import("./practice/page"), {}, "/learn"],
  ["/practice/today", () => import("./practice/today/page"), {}, "/learn?view=plan"],
  ["/learn/today", () => import("./learn/today/page"), {}, "/learn?view=plan"],
  ["/phrasebook", () => import("./phrasebook/page"), {}, "/vocab?type=phrases"],
  [
    "/phrasebook?mode=foundations",
    () => import("./phrasebook/page"),
    { mode: "foundations" },
    "/vocab?type=grammar",
  ],
  [
    "/phrasebook?mode=reading",
    () => import("./phrasebook/page"),
    { mode: "reading" },
    "/vocab?type=reading",
  ],
  ["/reading", () => import("./reading/page"), {}, "/vocab?type=reading"],
  ["/learn/foundations", () => import("./learn/foundations/page"), {}, "/vocab?type=grammar"],
  [
    "/korean-coach/mistakes",
    () => import("./korean-coach/mistakes/page"),
    {},
    "/vocab?type=mistakes",
  ],
  [
    "/listening?topic=Code Review",
    () => import("./listening/page"),
    { topic: "Code Review" },
    "/korean-coach?section=listening&topic=Code+Review",
  ],
  [
    "/korean-coach/listening",
    () => import("./korean-coach/listening/page"),
    {},
    "/korean-coach?section=listening&part=drill",
  ],
  ["/scenarios", () => import("./scenarios/page"), {}, "/korean-coach?section=scenarios"],
  [
    "/korean-coach/scenarios",
    () => import("./korean-coach/scenarios/page"),
    {},
    "/korean-coach?section=scenarios",
  ],
  ["/interview", () => import("./interview/page"), {}, "/korean-coach?section=exam"],
]

describe("old URLs redirect to their new home", () => {
  it.each(cases)("%s", async (_path, load, search, expected) => {
    expect(await landing(load, search)).toBe(expected)
  })
})
