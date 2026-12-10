"use client"

import { RecoveryPrivacyPanel } from "@/components/recovery/RecoveryPrivacyPanel"
import { ErrorBanner } from "@/components/ui/error-banner"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { Skeleton } from "@/components/ui/skeleton"
import { useRecoveryPrivacy } from "@/hooks/useRecovery"

/**
 * Recovery privacy settings as a sheet over the current Recovery screen
 * (2026-12-10). `/growth/recovery/settings` stays a page only for the lock
 * screen's "Set up this device" path, which can't show private records
 * behind it.
 */
export function RecoverySettingsSheet({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const { settings, loading, error, saveSettings, exportData, deleteAllData } = useRecoveryPrivacy()

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-lg">
        <SheetHeader>
          <SheetTitle>Privacy settings</SheetTitle>
          <SheetDescription>
            Lock, reminders, export and delete. Private by default.
          </SheetDescription>
        </SheetHeader>
        <div className="px-4 pb-6">
          {loading ? (
            <Skeleton className="h-64 w-full rounded-lg" />
          ) : error ? (
            <ErrorBanner>{error}</ErrorBanner>
          ) : (
            <RecoveryPrivacyPanel
              settings={settings}
              onSave={saveSettings}
              onExport={exportData}
              onDelete={deleteAllData}
            />
          )}
        </div>
      </SheetContent>
    </Sheet>
  )
}
