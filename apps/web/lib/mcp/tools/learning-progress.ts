// get_learning_progress — a bounded snapshot of Korean-learning activity:
// daily-practice streak, saved words, and what's due for review. Blueprint:
// progressApi.getDashboard / achievementsApi.getCounts in lib/api/progress.ts
// (browser-bound, not importable server-side — re-implemented against the
// per-request client). Deliberately excludes the recovery/mood/journal
// domain entirely, per lib/mcp/server.ts's header note.
import { z } from "zod"
import type { McpServer } from "@modelcontextprotocol/server"
import type { McpContext } from "../context"
import { APP_TIMEZONE, todayInAppTimezone } from "@/lib/task-status"
import { TZDate } from "@date-fns/tz"
import { planPracticeSession } from "@/lib/insights"
import { computeLearningStreak } from "@/lib/learning/streak"
import { instrumentedTool } from "./instrument"

// Bounded fetch of recent activity dates, same cap as the blueprint — cheap
// at this app's personal-scale per-user data volume.
const ACTIVITY_LOOKBACK_ROWS = 2000

function seoulYmd(iso: string): string {
  return todayInAppTimezone(new Date(iso), APP_TIMEZONE)
}

export function registerLearningProgressTool(server: McpServer, ctx: McpContext): void {
  server.registerTool(
    "get_learning_progress",
    {
      title: "Get learning progress",
      description:
        "Snapshot of the signed-in user's Korean-learning activity: current daily-practice streak, total " +
        "words saved, and how many vocabulary cards and corrections are due for review right now. " +
        "todaySession is the size of one manageable sitting (the due counts, capped); the due counts are " +
        "the whole backlog. Suggest todaySession, not the backlog, when asked what to review today.",
      inputSchema: z.object({}),
      outputSchema: z.object({
        streakDays: z.number(),
        activityToday: z.boolean(),
        wordsSaved: z.number(),
        dueVocabCount: z.number(),
        dueCorrectionsCount: z.number(),
        // Added in surface 0.3.0 — optional for older clients.
        todaySession: z.object({ vocab: z.number(), corrections: z.number() }).optional(),
      }),
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      },
    },
    instrumentedTool(ctx, "read", "get_learning_progress", async () => {
      const nowIso = new Date().toISOString()
      const [activityRes, vocabCountRes, dueVocabRes, dueCorrectionsRes] = await Promise.all([
        ctx.db
          .from("kori_activity_log")
          .select("created_at")
          .order("created_at", { ascending: false })
          .limit(ACTIVITY_LOOKBACK_ROWS),
        ctx.db.from("kori_vocab_cards").select("id", { count: "exact", head: true }),
        ctx.db
          .from("kori_vocab_cards")
          .select("id", { count: "exact", head: true })
          .lte("next_review", nowIso),
        ctx.db
          .from("kori_corrections")
          .select("id", { count: "exact", head: true })
          .lte("next_review_date", nowIso),
      ])
      if (activityRes.error) throw new Error("Could not load activity history.")
      if (vocabCountRes.error || dueVocabRes.error)
        throw new Error("Could not load vocabulary counts.")
      if (dueCorrectionsRes.error) throw new Error("Could not load correction counts.")

      const activityDates = new Set(
        (activityRes.data ?? []).map((row) => seoulYmd(row.created_at as string)),
      )
      // The same streak rule the app shows (one missed day a week is
      // forgiven), read on the Seoul calendar.
      const { streakDays, activityToday } = computeLearningStreak(
        activityDates,
        new TZDate(new Date(), APP_TIMEZONE),
      )

      const dueVocabCount = dueVocabRes.count ?? 0
      const dueCorrectionsCount = dueCorrectionsRes.count ?? 0
      const session = planPracticeSession(dueVocabCount, dueCorrectionsCount)
      const result = {
        streakDays,
        activityToday,
        wordsSaved: vocabCountRes.count ?? 0,
        dueVocabCount,
        dueCorrectionsCount,
        todaySession: { vocab: session.vocab, corrections: session.corrections },
      }
      return {
        content: [
          {
            type: "text" as const,
            text:
              `${result.streakDays}-day streak, ${result.wordsSaved} words saved. Today's practice: ` +
              `${session.vocab} words and ${session.corrections} corrections ` +
              `(${dueVocabCount} words and ${dueCorrectionsCount} corrections due in total).`,
          },
        ],
        structuredContent: result,
      }
    }),
  )
}
