import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import {
  surveySubmissionSchema,
  type SurveyStatistics,
  type SurveySubmissionInput,
} from "@/lib/survey";
import { buildSurveyStatistics, type RawSurveyStats } from "@/lib/survey-stats";

// DATA_BACKEND=d1 switches storage to Cloudflare D1; anything else keeps Lovable Cloud (default).
const useD1 = () => process.env["DATA_BACKEND"] === "d1";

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
    if (useD1()) {
      const { insertResponseD1 } = await import("./survey-d1.server");
      try {
        await insertResponseD1(data);
      } catch (e) {
        console.error("Failed to insert survey response (D1):", e instanceof Error ? e.message : e);
        throw new Error("Не удалось сохранить ответы. Попробуй ещё раз чуть позже.");
      }
      return { ok: true as const };
    }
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
    if (useD1()) {
      const { fetchStatsD1 } = await import("./survey-d1.server");
      try {
        return buildSurveyStatistics(await fetchStatsD1());
      } catch (e) {
        console.error("Failed to fetch survey statistics (D1):", e instanceof Error ? e.message : e);
        throw new Error("Не удалось загрузить статистику опроса.");
      }
    }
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

    return buildSurveyStatistics((data ?? {}) as RawSurveyStats);
  },
);