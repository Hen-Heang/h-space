import { FinanceEventsBridge } from "@/components/finance/finance-events-bridge"
import { FinanceNav } from "@/components/finance/finance-nav"
import { FinanceReadOnlyNotice } from "@/components/finance/finance-read-only-notice"
import { FinanceSessionBoundary } from "@/components/finance/finance-session-boundary"
import { QuickAddTransaction } from "@/components/finance/transactions/quick-add-transaction"
import { isFinanceReadOnly } from "@/lib/server/finance/read-only"
import "./luyra-theme.css"

// Finance, moved in from Luyra (docs/LUYRA_MIGRATION.md). The `luyra` class
// scopes Finance's money colours (income green, watch amber, chart palette);
// everything else is H-Space's own design system. Data comes from
// app/api/finance/*, which reads the finance database for the linked account
// only.
//
// The bottom padding (button 3rem + gap, plus the device safe-area inset)
// keeps the last row of every Finance page scrollable clear of the
// floating "Add transaction" button.
//
// While FINANCE_READ_ONLY is on, a notice points to Luyra (LUYRA_APP_URL, if
// set) and the floating add button is hidden; the API refuses writes anyway.
// Pages are prerendered, so a changed switch shows after a redeploy.
export default function FinanceLayout({ children }: { children: React.ReactNode }) {
  const readOnly = isFinanceReadOnly()
  return (
    <div className="luyra mx-auto flex w-full max-w-4xl flex-col gap-6 pb-[calc(6rem+env(safe-area-inset-bottom))] md:pb-20">
      <FinanceSessionBoundary>
        <FinanceNav />
        {readOnly && (
          <FinanceReadOnlyNotice luyraUrl={process.env.LUYRA_APP_URL?.trim() || undefined} />
        )}
        {children}
        {/* Floating "+ add transaction" on every Finance page (Luyra's quick add). */}
        {!readOnly && <QuickAddTransaction />}
        <FinanceEventsBridge />
      </FinanceSessionBoundary>
    </div>
  )
}
