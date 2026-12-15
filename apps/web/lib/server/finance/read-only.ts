// Finance write freeze — step 2 of moving finance to Luyra (Supabase becomes
// the only finance store; see docs/LUYRA_MIGRATION.md).
//
// With FINANCE_READ_ONLY exactly "true", H-Space Finance keeps showing data
// but refuses every change: write requests get 503 FINANCE_READ_ONLY, the
// scheduled jobs skip their run, and the Finance pages say where to add
// entries instead. Unset (or anything else) = normal behaviour, which is also
// the rollback: remove the variable and redeploy.
//
// Pure: no Next.js or database imports, so it is unit-testable as-is.

const READ_METHODS = new Set(["GET", "HEAD", "OPTIONS"])

export const FINANCE_READ_ONLY_MESSAGE =
  "Finance has moved to Luyra. Add and edit entries in Luyra; H-Space Finance is read-only."

export function isFinanceReadOnly(env: Record<string, string | undefined> = process.env): boolean {
  return env.FINANCE_READ_ONLY?.trim() === "true"
}

/** True when this request would change data and finance is frozen. */
export function isBlockedFinanceWrite(
  method: string,
  env: Record<string, string | undefined> = process.env,
): boolean {
  return isFinanceReadOnly(env) && !READ_METHODS.has(method.toUpperCase())
}
