import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import {
  SURVEY_QUESTIONS,
  surveySubmissionSchema,
  type QuestionKey,
  type SurveyStatistics,
  type SurveySubmissionInput,
} from "@/lib/survey";

interface RawStatsRpcResponse {
  total_responses?: number;
  last_submitted_at?: string | null;
  counts?: Partial<Record<QuestionKey, Record<string, number>>>;
}

export const submitSurveyResponse = createServerFn({ method: "POST" })
  .inputValidator((input: SurveySubmissionInput) => {
    const parsed = surveySubmissionSchema.safeParse(input);
    if (!parsed.success) {
      const firstMessage = parsed.error.issues[0]?.message ?? "Проверь заполнение всех вопросов.";
      throw new Error(firstMessage);
    }
    return parsed.data;
  })
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("survey_responses").insert({
      q1_reason: data.q1_reason,
      q1_other: data.q1_other,
      q2_memorable: data.q2_memorable,
      q2_other: data.q2_other,
      q3_meaning: data.q3_meaning,
      q3_other: data.q3_other,
      q4_return_intent: data.q4_return_intent,
      q5_return_attraction: data.q5_return_attraction,
      q6_miss_most: data.q6_miss_most,
    });

    if (error) {
      console.error("Failed to insert survey response:", error.message);
      throw new Error("Не удалось сохранить ответы. Попробуй ещё раз чуть позже.");
    }

    return { ok: true as const };
  });

export const getSurveyStats = createServerFn({ method: "GET" }).handler(
  async (): Promise<SurveyStatistics> => {
    const url = process.env["SUPABASE_URL"];
    const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
    if (!url || !key) {
      throw new Error("Сервис статистики временно недоступен.");
    }

    const supabasePublic = createClient<Database>(url, key, {
      auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
      global: {
        fetch: (input, init) => {
          const headers = new Headers(init?.headers);
          if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`) {
            headers.delete("Authorization");
          }
          headers.set("apikey", key);
          return fetch(input, { ...init, headers });
        },
      },
    });

    const { data, error } = await supabasePublic.rpc("get_survey_statistics");
    if (error) {
      console.error("Failed to fetch survey statistics:", error.message);
      throw new Error("Не удалось загрузить статистику опроса.");
    }

    const raw = (data ?? {}) as RawStatsRpcResponse;
    const totalResponses = typeof raw.total_responses === "number" ? raw.total_responses : 0;
    const rawCounts = raw.counts ?? {};

    const questions = SURVEY_QUESTIONS.map((q) => {
      const qCounts = rawCounts[q.key] ?? {};
      const items = q.options.map((label) => {
        const count = typeof qCounts[label] === "number" ? qCounts[label] : 0;
        const percentage = totalResponses > 0 ? Math.round((count / totalResponses) * 1000) / 10 : 0;
        return { label, count, percentage };
      });
      return {
        number: q.number,
        key: q.key,
        title: q.title,
        items,
      };
    });

    return {
      totalResponses,
      lastSubmittedAt: raw.last_submitted_at ?? null,
      questions,
    };
  },
);