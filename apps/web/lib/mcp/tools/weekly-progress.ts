// get_weekly_progress — what the user did over seven Seoul-local days: time
// practised, practice days, reviews graded and tasks completed. The window and
// every sum come from lib/insights.ts, the same code behind the Insights page,
// so the two always agree.
import { z } from "zod"
import type { McpServer } from "@modelcontextprotocol/server"
import type { McpContext } from "../context"
import {
  collectPages,
  CORRECTION_REVIEW_SOURCE,
  VOCAB_REVIEW_SOURCE,
  learningTimeEvidence,
  summarizeWeekActivity,
  weekWindow,
  type ActivityLogRow,
} from "@/lib/insights"
import { instrumentedTool } from "./instrument"

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]

/** Weekday of a civil date — the date already is the Seoul day, so no timezone is involved. */
function weekdayOf(dateKey: string): string {
  const [y, m, d] = dateKey.split("-").map(Number)
  return WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]
}

const dayPointSchema = z.object({
  date: z.string(),
  day: z.string(),
  minutes: z.number(),
  // Added in surface 0.3.0 — optional for older clients.
  learningMinutes: z.number().optional(),
  practiced: z.boolean().optional(),
})

const TIME_NOTES = {
  none: "No learning activity was recorded in this window.",
  untimed:
    "Practice was recorded on these days but none of it carried a duration, so 0 minutes means " +
    "untracked time, not no practice. Use practiceDays and the review counts instead.",
  timed:
    "Minutes are a lower bound: time is saved when a practice page is left, and visits under five " +
    "seconds or ended by closing the tab are not recorded.",
} as const

export function registerWeeklyProgressTool(server: McpServer, ctx: McpContext): void {
  server.registerTool(
    "get_weekly_progress",
    {
      title: "Get weekly progress",
      description:
        "The signed-in user's week: seven Seoul-local calendar days ending today (weeksAgo: 1 for the week " +
        "before, and so on), oldest first. Reports learning minutes, practice days, vocabulary and correction " +
        "reviews graded, and tasks completed. totalMinutes counts every timed feature; learningMinutes counts " +
        "learning only. Read timeTracking before reporting a zero: it says whether 0 minutes means no " +
        "practice or practice without recorded time.",
      inputSchema: z.object({ weeksAgo: z.number().int().min(0).max(52).default(0) }),
      outputSchema: z.object({
        totalMinutes: z.number(),
        days: z.array(dayPointSchema),
        // Added in surface 0.3.0 — optional for older clients.
        from: z.string().optional(),
        to: z.string().optional(),
        learningMinutes: z.number().optional(),
        practiceDays: z.number().optional(),
        vocabReviews: z.number().optional(),
        correctionReviews: z.number().optional(),
        tasksCompleted: z.number().optional(),
        timeTracking: z.enum(["none", "untimed", "timed"]).optional(),
        note: z.string().optional(),
      }),
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      },
    },
    instrumentedTool(ctx, "read", "get_weekly_progress", async ({ weeksAgo }) => {
      const window = weekWindow(new Date(), weeksAgo ?? 0)
      const reviewCount = (source: string) =>
        ctx.db
          .from("kori_skill_events")
          .select("id", { count: "exact", head: true })
          .eq("source_feature", source)
          .gte("created_at", window.fromIso)
          .lt("created_at", window.toIso)

      const [activityRes, vocabRes, correctionRes, tasksRes] = await Promise.all([
        // Paged: every practice action logs a row, and one response is capped.
        collectPages<ActivityLogRow>((from, to) =>
          ctx.db
            .from("kori_activity_log")
            .select("feature, duration_ms, created_at")
            .gte("created_at", window.fromIso)
            .lt("created_at", window.toIso)
            .order("created_at", { ascending: true })
            .range(from, to),
        ),
        reviewCount(VOCAB_REVIEW_SOURCE),
        reviewCount(CORRECTION_REVIEW_SOURCE),
        // No completion timestamp exists: a completed task is dated by its
        // last write. See lib/insights.ts (completedTasksByGoal).
        ctx.db
          .from("tasks")
          .select("id", { count: "exact", head: true })
          .eq("completed", true)
          .gte("updated_at", window.fromIso)
          .lt("updated_at", window.toIso),
      ])
      if (activityRes.error) throw new Error("Could not load activity history.")
      if (vocabRes.error || correctionRes.error) throw new Error("Could not load review history.")
      if (tasksRes.error) throw new Error("Could not load completed tasks.")

      const activity = summarizeWeekActivity(activityRes.rows, window)
      const timeTracking = learningTimeEvidence(activity)
      const result = {
        from: window.startYmd,
        to: window.endYmd,
        totalMinutes: activity.totalMinutes,
        learningMinutes: activity.learningMinutes,
        practiceDays: activity.practiceDays,
        vocabReviews: vocabRes.count ?? 0,
        correctionReviews: correctionRes.count ?? 0,
        tasksCompleted: tasksRes.count ?? 0,
        timeTracking,
        note: TIME_NOTES[timeTracking],
        days: activity.days.map((d) => ({
          date: d.date,
          day: weekdayOf(d.date),
          minutes: d.totalMinutes,
          learningMinutes: d.learningMinutes,
          practiced: d.practiced,
        })),
      }

      return {
        content: [
          {
            type: "text" as const,
            text:
              `${window.startYmd} to ${window.endYmd}: ${result.learningMinutes} learning minutes ` +
              `on ${result.practiceDays} of 7 days, ${result.vocabReviews} vocabulary and ` +
              `${result.correctionReviews} correction reviews, ${result.tasksCompleted} tasks completed. ` +
              result.note,
          },
        ],
        structuredContent: result,
      }
    }),
  )
}
