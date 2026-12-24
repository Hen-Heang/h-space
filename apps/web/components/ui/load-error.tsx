import { CircleAlert, RefreshCw } from "lucide-react"
import type { ReactNode } from "react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

/**
 * What a view shows when its data couldn't be loaded: what failed, one
 * sentence of help, and "Try again".
 *
 * A failed load must never fall through to an `EmptyState` or to zeros. "No
 * goals yet" on a bad connection tells people their goals were deleted.
 */
export function LoadError({
  title,
  description = "Check your connection and try again. Nothing was deleted.",
  onRetry,
  className,
}: {
  title: ReactNode
  description?: ReactNode
  onRetry: () => void
  className?: string
}) {
  return (
    <div
      role="alert"
      className={cn("app-surface flex flex-col items-center px-4 py-10 text-center", className)}
    >
      <CircleAlert size={24} aria-hidden="true" className="text-destructive" />
      <p className="mt-3 text-base font-medium text-foreground">{title}</p>
      <p className="mt-1 max-w-sm text-sm text-muted-foreground">{description}</p>
      <Button type="button" variant="outline" className="mt-4 min-h-11" onClick={onRetry}>
        <RefreshCw aria-hidden="true" />
        Try again
      </Button>
    </div>
  )
}
