"use client"

import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { MotionConfig } from "motion/react"
import { ThemeProvider } from "next-themes"
import { useState } from "react"

import { AiFeaturesProvider } from "@/components/providers/ai-features"
import { LegacySessionMigration } from "@/components/providers/legacy-session-migration"
import { NewDayRefresh } from "@/components/providers/new-day-refresh"
import { UserCacheReset } from "@/components/providers/user-cache-reset"
import { Toaster } from "@/components/ui/sonner"

export function AppProviders({
  children,
  aiEnabled = false,
  nonce,
}: Readonly<{ children: React.ReactNode; aiEnabled?: boolean; nonce?: string }>) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 60_000,
            refetchOnWindowFocus: false,
          },
        },
      }),
  )

  return (
    <ThemeProvider attribute="class" defaultTheme="light" enableSystem nonce={nonce}>
      <QueryClientProvider client={queryClient}>
        <UserCacheReset />
        <LegacySessionMigration />
        <NewDayRefresh />
        {/* globals.css's prefers-reduced-motion rule only covers CSS; Motion's
            JS animations need this to skip transform/layout movement too. */}
        <MotionConfig reducedMotion="user">
          <AiFeaturesProvider enabled={aiEnabled}>{children}</AiFeaturesProvider>
          <Toaster richColors position="top-right" />
        </MotionConfig>
      </QueryClientProvider>
    </ThemeProvider>
  )
}
