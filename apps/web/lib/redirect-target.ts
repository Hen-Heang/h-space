// Old routes that merged into a newer page are kept as redirect stubs (same
// pattern as app/(main)/dashboard/page.tsx). These helpers build the new URL
// while carrying over the old query string where it still means something
// (e.g. /listening?topic=… keeps its topic).

export type PageSearchParams = Record<string, string | string[] | undefined>

/**
 * `target` plus every param from `searchParams` that `target` doesn't set
 * itself and that isn't in `drop`. Array values keep every entry.
 */
export function redirectTarget(
  target: string,
  searchParams: PageSearchParams = {},
  drop: string[] = [],
): string {
  const [path, query = ""] = target.split("?")
  const params = new URLSearchParams(query)
  const fixed = new Set([...params.keys(), ...drop])
  for (const [key, value] of Object.entries(searchParams)) {
    if (fixed.has(key) || value === undefined) continue
    for (const entry of Array.isArray(value) ? value : [value]) params.append(key, entry)
  }
  const search = params.toString()
  return search ? `${path}?${search}` : path
}

/** /phrasebook and its ?mode= variants → the Library chip that replaced each. */
export function phrasebookRedirectTarget(searchParams: PageSearchParams = {}): string {
  const mode = searchParams.mode
  const type = mode === "reading" ? "reading" : mode === "foundations" ? "grammar" : "phrases"
  return redirectTarget(`/vocab?type=${type}`, searchParams, ["mode"])
}
