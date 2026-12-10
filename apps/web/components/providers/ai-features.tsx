"use client"

import { createContext, useContext } from "react"

// Whether API-powered AI is switched on (SEC-01A, owner decision MIN-04).
// The value comes from the server's own switch, `isAiEnabled()` in
// lib/server/ai-switch.ts, read once by the root layout and handed down
// here — so there's one switch (`AI_FEATURES_ENABLED`) and no second public
// flag that could disagree with it. Only the on/off answer reaches the
// browser; it is not a secret.
//
// This is UI only: it hides buttons that would just fail. The server still
// refuses every /api/ai/* call while AI is off (proxy.ts + each provider
// call site), whatever the browser shows.
//
// The default is `false`, so a tree rendered without the provider shows the
// AI-off state rather than buttons that error.
const AiFeaturesContext = createContext(false)

export function AiFeaturesProvider({
  enabled,
  children,
}: Readonly<{ enabled: boolean; children: React.ReactNode }>) {
  return <AiFeaturesContext.Provider value={enabled}>{children}</AiFeaturesContext.Provider>
}

/** True only when the server has API-powered AI switched on. */
export function useAiEnabled(): boolean {
  return useContext(AiFeaturesContext)
}
