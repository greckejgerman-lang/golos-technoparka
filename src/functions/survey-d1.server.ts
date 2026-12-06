// Cloudflare D1 storage, used only when DATA_BACKEND=d1. Server-only.
import { getRequest } from "@tanstack/react-start/server";
import type { SurveySubmission } from "@/lib/survey";
import { d1RowsToRawStats, QUESTION_COLUMNS, type D1GroupRow, type RawSurveyStats } from "@/lib/survey-stats";

interface D1Statement {
  bind(...values: unknown[]): D1Statement;
  run(): Promise<unknown>;
  first<T>(): Promise<T | null>;
  all<T>(): Promise<{ results: T[] }>;
}
interface D1Database {
  prepare(sql: string): D1Statement;
}

// Nitro's cloudflare-module handler puts bindings on request.runtime.cloudflare.env
// (nitro 3.0.260603-beta, presets/cloudflare/runtime/_module-handler.mjs augmentReq).
// Fallback: the Workers built-in module, imported by a non-literal name so dev/Vite never resolves it.
async function getDb(): Promise<D1Database> {
  const req = getRequest() as (Request & { runtime?: { cloudflare?: { env?: Record<string, unknown> } } }) | undefined;
  let db = req?.runtime?.cloudflare?.env?.["DB"] as D1Database | undefined;
  if (!db) {
    try {
      const modName = "cloudflare:" + "workers";
      const mod = (await import(/* @vite-ignore */ modName)) as { env?: Record<string, unknown> };
      db = mod.env?.["DB"] as D1Database | undefined;
    } catch {
      // not running on Workers
    }
  }
  if (!db) throw new Error("D1 binding DB is not configured");
  return db;
}

export async function insertResponseD1(data: SurveySubmission): Promise<void> {
  const db = await getDb();
  await db
    .prepare(
      `INSERT INTO survey_responses (id, q1_reason, q1_other, q2_memorable, q2_other, q3_meaning, q3_other,
        q4_return_intent, q5_return_attraction, q6_miss_most, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(
      crypto.randomUUID(),
      data.q1_reason, data.q1_other ?? null,
      data.q2_memorable, data.q2_other ?? null,
      data.q3_meaning, data.q3_other ?? null,
      data.q4_return_intent, data.q5_return_attraction, data.q6_miss_most,
      new Date().toISOString(),
    )
    .run();
}

// Aggregates only: never selects *_other columns or individual rows.
export async function fetchStatsD1(): Promise<RawSurveyStats> {
  const db = await getDb();
  const groupSql = QUESTION_COLUMNS.map(
    (col) => `SELECT '${col}' AS q, ${col} AS v, count(*) AS c FROM survey_responses GROUP BY ${col}`,
  ).join(" UNION ALL ");
  const [totals, groups] = await Promise.all([
    db.prepare("SELECT count(*) AS total, max(created_at) AS last FROM survey_responses").first<{ total: number; last: string | null }>(),
    db.prepare(groupSql).all<D1GroupRow>(),
  ]);
  return d1RowsToRawStats(totals, groups.results);
}
