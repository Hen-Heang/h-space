// Shown on every Finance page while FINANCE_READ_ONLY is on (see
// lib/server/finance/read-only.ts). A plain status note, not an error: the
// data still loads, only adding and editing happen in Luyra now.
export function FinanceReadOnlyNotice({ luyraUrl }: { luyraUrl?: string }) {
  return (
    <div
      role="status"
      className="rounded-xl border border-border bg-muted/60 px-4 py-3 text-sm leading-6 text-foreground"
    >
      <span className="font-semibold">Finance has moved to Luyra.</span>{" "}
      This view is read-only. Add and edit entries in{" "}
      {luyraUrl ? (
        <a href={luyraUrl} className="font-semibold underline underline-offset-4">
          Luyra
        </a>
      ) : (
        "Luyra"
      )}
      .
    </div>
  )
}
