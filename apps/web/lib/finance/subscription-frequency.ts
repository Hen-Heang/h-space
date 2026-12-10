// Decides whether a merchant's payments look like a real subscription.
// Dates are newest-first "YYYY-MM-DD"; amounts are in any order.
export type SubscriptionFrequency = "weekly" | "monthly" | "yearly" | "irregular"

const DAY_MS = 24 * 60 * 60 * 1000
export const MIN_SUBSCRIPTION_PAYMENTS = 3
const AMOUNT_TOLERANCE = 0.15

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2
}

export function classifyFrequency(dates: string[], amounts: number[]): SubscriptionFrequency {
  if (dates.length < MIN_SUBSCRIPTION_PAYMENTS || amounts.length < MIN_SUBSCRIPTION_PAYMENTS) {
    return "irregular"
  }

  const medianAmount = median(amounts)
  if (medianAmount <= 0) return "irregular"
  if (amounts.some((a) => Math.abs(a - medianAmount) > medianAmount * AMOUNT_TOLERANCE)) {
    return "irregular"
  }

  const times = dates.map((d) => new Date(`${d}T00:00:00Z`).getTime())
  if (times.some((t) => Number.isNaN(t))) return "irregular"
  times.sort((a, b) => b - a)
  const gaps: number[] = []
  for (let i = 0; i < times.length - 1; i++) {
    gaps.push(Math.round((times[i] - times[i + 1]) / DAY_MS))
  }
  const medianGap = median(gaps)
  const within = (tolerance: number) => gaps.every((g) => Math.abs(g - medianGap) <= tolerance)

  if (medianGap >= 6 && medianGap <= 8 && gaps.every((g) => g >= 6 && g <= 8)) return "weekly"
  if (medianGap >= 25 && medianGap <= 35 && within(5)) return "monthly"
  if (medianGap >= 350 && medianGap <= 380 && within(15)) return "yearly"
  return "irregular"
}

/** Yearly cost for a classified group; irregular groups get no estimate. */
export function estimateYearlyCost(frequency: SubscriptionFrequency, avgAmount: number): number {
  switch (frequency) {
    case "weekly":
      return avgAmount * 52
    case "monthly":
      return avgAmount * 12
    case "yearly":
      return avgAmount
    default:
      return 0
  }
}
