import "server-only"
import { findCategoriesByUser } from "@/lib/server/finance/repositories/finance-lookup-repository"
import {
  findSubscriptionStatuses,
  upsertSubscriptionStatus,
} from "@/lib/server/finance/repositories/finance-subscription-repository"
import { createMerchantResolver, groupRecurringExpenses } from "@/lib/finance/merchant-names"
import {
  findExpensesSince,
  findMerchantAliases,
} from "@/lib/server/finance/repositories/finance-merchant-alias-repository"
import { lookbackStart } from "@/lib/server/finance/services/finance-merchant-alias-service"
import { classifyFrequency, estimateYearlyCost } from "@/lib/finance/subscription-frequency"
import type { SetSubscriptionStatusInput } from "@/lib/validation/finance"
import type { DetectedSubscription } from "@/types/finance"

function average(values: number[]): number {
  return values.reduce((sum, v) => sum + v, 0) / values.length
}


// Detects recurring payments from transaction history, grouped by merchant:
// cosmetic spelling variants ("NETFLIX" / "Netflix.com") group automatically,
// and merges the user confirmed (lib/finance/merchant-names.ts) group the rest.
export async function listDetectedSubscriptions(userId: string): Promise<DetectedSubscription[]> {
  const [expenses, aliases, categories, statuses] = await Promise.all([
    findExpensesSince(userId, lookbackStart()),
    findMerchantAliases(userId),
    findCategoriesByUser(userId),
    findSubscriptionStatuses(userId),
  ])
  const groups = groupRecurringExpenses(expenses, createMerchantResolver(aliases))

  const categoryById = new Map(categories.map((c) => [c.id, c]))

  return groups.map((group) => {
    const frequency = classifyFrequency(group.dates, group.amounts)
    const avgAmount = average(group.amounts)
    const estimatedYearlyCostKrw = estimateYearlyCost(frequency, avgAmount)
    const category = group.categoryId ? categoryById.get(group.categoryId) : undefined

    return {
      key: group.key,
      name: group.displayName,
      categoryName: category?.name ?? null,
      categoryIcon: category?.icon ?? null,
      categoryColor: category?.color ?? null,
      latestAmountKrw: group.amounts[0],
      averageAmountKrw: Math.round(avgAmount),
      occurrenceCount: group.occurrenceCount,
      lastPaymentDate: group.dates[0],
      frequency,
      estimatedYearlyCostKrw: Math.round(estimatedYearlyCostKrw),
      status: statuses.get(group.key) ?? "review",
    }
  })
}

export async function setSubscriptionStatus(
  userId: string,
  key: string,
  input: SetSubscriptionStatusInput,
): Promise<void> {
  await upsertSubscriptionStatus(userId, key, input.displayName, input.status)
}
