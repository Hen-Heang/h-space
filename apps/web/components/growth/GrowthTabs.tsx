"use client"

import { WorkspaceTabs } from "@/components/layout/WorkspaceTabs"

/**
 * The Insights workspace's local tabs (This week · Progress · Reflect ·
 * Habits · Recovery), from `workspaceTabs.grow` in `lib/navigation.ts`. The
 * workspace was called Growth until Hengo V2; its id and URLs are unchanged.
 */
export function GrowthTabs({ actions }: { actions?: React.ReactNode }) {
  return <WorkspaceTabs sectionId="grow" actions={actions} className="mb-4" />
}
