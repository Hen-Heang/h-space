// Hand a task to another app (Hengo V2 §12): the system share sheet where the
// browser has one (iPhone, iPad, recent macOS Safari), the clipboard
// everywhere else. This is a one-way hand-off the user starts — it does not
// sync with Reminders, Notes or any other app, and nothing is sent anywhere
// until the user picks a target in the sheet.

export interface ShareContent {
  title: string
  /** Path or absolute URL of the task in Hengo; made absolute before sharing. */
  url?: string
}

export type ShareOutcome = "shared" | "copied" | "cancelled" | "unavailable"

type ShareNavigator = {
  share?: (data: { title?: string; text?: string; url?: string }) => Promise<void>
  clipboard?: { writeText: (text: string) => Promise<void> }
}

/** The plain text put on the clipboard: the title, then the link on its own line. */
export function shareText({ title, url }: ShareContent, origin = ""): string {
  const link = absoluteUrl(url, origin)
  return link ? `${title.trim()}\n${link}` : title.trim()
}

export function absoluteUrl(url: string | undefined, origin: string): string | undefined {
  if (!url) return undefined
  if (/^https?:\/\//.test(url)) return url
  return origin ? `${origin.replace(/\/$/, "")}/${url.replace(/^\//, "")}` : url
}

/**
 * Share with the system sheet, falling back to copying. Dismissing the sheet
 * is "cancelled" — not an error, and not a reason to copy behind the user's
 * back.
 */
export async function shareOrCopy(
  content: ShareContent,
  nav: ShareNavigator | undefined = typeof navigator === "undefined" ? undefined : navigator,
  origin: string = typeof window === "undefined" ? "" : window.location.origin,
): Promise<ShareOutcome> {
  const title = content.title.trim()
  if (!title || !nav) return "unavailable"

  if (typeof nav.share === "function") {
    try {
      await nav.share({ title, url: absoluteUrl(content.url, origin) })
      return "shared"
    } catch (error) {
      if ((error as { name?: string } | null)?.name === "AbortError") return "cancelled"
      // Any other failure (permission, unsupported payload): try the clipboard.
    }
  }

  try {
    if (!nav.clipboard) return "unavailable"
    await nav.clipboard.writeText(shareText(content, origin))
    return "copied"
  } catch {
    return "unavailable"
  }
}
