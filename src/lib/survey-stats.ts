import { SURVEY_QUESTIONS, type QuestionKey, type SurveyStatistics } from "@/lib/survey";

/** Aggregate-only shape returned by public.get_survey_statistics() and rebuilt from D1. */
export interface RawSurveyStats {
  total_responses?: number;
  last_submitted_at?: string | null;
  counts?: Partial<Record<QuestionKey, Record<string, number>>>;
}

/** One row of the D1 GROUP BY query: question column, chosen option, count. */
export interface D1GroupRow {
  q: string;
  v: string;
  c: number;
}

export const QUESTION_COLUMNS: readonly QuestionKey[] = SURVEY_QUESTIONS.map((q) => q.key);

/** Builds the same JSON shape as the Postgres aggregate function from D1 rows. */
export function d1RowsToRawStats(
  totals: { total: number | null; last: string | null } | null,
  rows: readonly D1GroupRow[],
): RawSurveyStats {
  const counts: Partial<Record<QuestionKey, Record<string, number>>> = {};
  for (const key of QUESTION_COLUMNS) counts[key] = {};
  for (const row of rows) {
    if (!(QUESTION_COLUMNS as readonly string[]).includes(row.q)) continue;
    const bucket = counts[row.q as QuestionKey]!;
    bucket[row.v] = (bucket[row.v] ?? 0) + Number(row.c);
  }
  return {
    total_responses: Number(totals?.total ?? 0),
    last_submitted_at: totals?.last ?? null,
    counts,
  };
}

/** Maps raw aggregates to the public statistics DTO (known options only, percentages). */
export function buildSurveyStatistics(raw: RawSurveyStats): SurveyStatistics {
  const totalResponses = typeof raw.total_responses === "number" ? raw.total_responses : 0;
  const rawCounts = raw.counts ?? {};
  const questions = SURVEY_QUESTIONS.map((q) => {
    const qCounts = rawCounts[q.key] ?? {};
    const items = q.options.map((label) => {
      const count = typeof qCounts[label] === "number" ? qCounts[label] : 0;
      const percentage = totalResponses > 0 ? Math.round((count / totalResponses) * 1000) / 10 : 0;
      return { label, count, percentage };
    });
    return { number: q.number, key: q.key, title: q.title, items };
  });
  return { totalResponses, lastSubmittedAt: raw.last_submitted_at ?? null, questions };
}
