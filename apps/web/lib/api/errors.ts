// Shared error formatter for the API layer. Errors come from supabase-js
// (PostgrestError / AuthError, both Error subclasses) or from fetch-based
// routes (plain Error thrown by aiPost / streamMessage).
export function getApiErrorMessage(error: unknown, fallback: string) {
  if (error instanceof Error && error.message.trim()) {
    return error.message
  }
  if (
    typeof error === "object" &&
    error !== null &&
    "message" in error &&
    typeof (error as { message: unknown }).message === "string" &&
    (error as { message: string }).message.trim()
  ) {
    return (error as { message: string }).message
  }
  return fallback
}

/**
 * True when a read failed because the row isn't there for this user: deleted,
 * never existed, or not shared with them. PostgREST answers `.single()` with
 * no row as PGRST116, and an id that isn't a uuid (a broken link) as 22P02.
 *
 * Any other error means the read itself failed. The row may well exist, so
 * the screen should say "couldn't load", not "deleted".
 */
export function isNotFoundError(error: unknown): boolean {
  if (typeof error !== "object" || error === null || !("code" in error)) return false
  return error.code === "PGRST116" || error.code === "22P02"
}
