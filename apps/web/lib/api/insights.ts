import { supabase } from "@/lib/supabase"
import {
  collectPages,
  CORRECTION_REVIEW_SOURCE,
  VOCAB_REVIEW_SOURCE,
  type ActivityLogRow,
  type CompletedTaskRow,
  type WeekWindow,
} from "@/lib/insights"

// Reads behind Insights and Home's "This week" (Hengo V2). Read-only, over
// tables that already exist: kori_activity_log, kori_skill_events, tasks and
// kori_corrections. Every query is bounded by the week's exact start and end
// (lib/insights.ts's weekWindow) and scoped to the signed-in user by RLS.

export interface WeekInsightsData {
  activity: ActivityLogRow[]
  vocabReviews: number
  correctionReviews: number
  /** Tasks marked done in the window, dated by their last write. */
  completedTasks: CompletedTaskRow[]
}

async function countReviews(source: string, window: WeekWindow): Promise<number> {
  const { count, error } = await supabase
    .from("kori_skill_events")
    .select("id", { count: "exact", head: true })
    .eq("source_feature", source)
    .gte("created_at", window.fromIso)
    .lt("created_at", window.toIso)
  if (error) throw error
  return count ?? 0
}

export const insightsApi = {
  getWeek: async (window: WeekWindow): Promise<WeekInsightsData> => {
    const [activityRes, vocabReviews, correctionReviews, tasksRes] = await Promise.all([
      // Paged: every practice action logs a row, and one response is capped.
      collectPages<ActivityLogRow>((from, to) =>
        supabase
          .from("kori_activity_log")
          .select("feature, duration_ms, created_at")
          .gte("created_at", window.fromIso)
          .lt("created_at", window.toIso)
          .order("created_at", { ascending: true })
          .range(from, to),
      ),
      countReviews(VOCAB_REVIEW_SOURCE, window),
      countReviews(CORRECTION_REVIEW_SOURCE, window),
      // `tasks` has no completion timestamp; a finished task is dated by its
      // last write (tasksApi.update sets updated_at).
      supabase
        .from("tasks")
        .select("id, goal_id, updated_at")
        .eq("completed", true)
        .gte("updated_at", window.fromIso)
        .lt("updated_at", window.toIso),
    ])
    if (activityRes.error) throw activityRes.error
    if (tasksRes.error) throw tasksRes.error
    return {
      activity: activityRes.rows,
      vocabReviews,
      correctionReviews,
      completedTasks: (tasksRes.data ?? []) as CompletedTaskRow[],
    }
  },

  /** How many saved corrections are due for review — a count, not the cards. */
  getCorrectionsDueCount: async (): Promise<number> => {
    const { count, error } = await supabase
      .from("kori_corrections")
      .select("id", { count: "exact", head: true })
      .lte("next_review_date", new Date().toISOString())
    if (error) throw error
    return count ?? 0
  },
}
