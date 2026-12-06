import { describe, expect, it } from "vitest";
import { buildSurveyStatistics, d1RowsToRawStats } from "@/lib/survey-stats";

describe("D1 stats mapping", () => {
  it("rebuilds the Postgres aggregate shape from D1 group rows", () => {
    const raw = d1RowsToRawStats({ total: 2, last: "2026-12-06T10:00:00.000Z" }, [
      { q: "q4_return_intent", v: "Да, обязательно", c: 2 },
      { q: "q1_reason", v: "Другое", c: 1 },
      { q: "q1_reason", v: "Интерес к выбранному профилю", c: 1 },
    ]);
    expect(raw.total_responses).toBe(2);
    expect(raw.last_submitted_at).toBe("2026-12-06T10:00:00.000Z");
    expect(raw.counts?.q4_return_intent).toEqual({ "Да, обязательно": 2 });
    expect(raw.counts?.q6_miss_most).toEqual({});
  });

  it("ignores rows for unknown columns", () => {
    const raw = d1RowsToRawStats({ total: 1, last: null }, [{ q: "q1_other", v: "секрет", c: 1 }]);
    expect(JSON.stringify(raw)).not.toContain("секрет");
  });

  it("empty database gives zero totals and zero counts", () => {
    const stats = buildSurveyStatistics(d1RowsToRawStats(null, []));
    expect(stats.totalResponses).toBe(0);
    expect(stats.lastSubmittedAt).toBeNull();
    expect(stats.questions.every((q) => q.items.every((i) => i.count === 0 && i.percentage === 0))).toBe(true);
  });

  it("computes percentages of total responses and drops unknown labels", () => {
    const stats = buildSurveyStatistics(
      d1RowsToRawStats({ total: 4, last: null }, [
        { q: "q4_return_intent", v: "Скорее да", c: 3 },
        { q: "q4_return_intent", v: "free text answer", c: 1 },
      ]),
    );
    const q4 = stats.questions.find((q) => q.key === "q4_return_intent")!;
    expect(q4.items.find((i) => i.label === "Скорее да")).toEqual({ label: "Скорее да", count: 3, percentage: 75 });
    expect(q4.items.some((i) => i.label === "free text answer")).toBe(false);
  });
});
