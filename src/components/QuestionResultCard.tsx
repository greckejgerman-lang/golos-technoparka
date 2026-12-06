import { useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { QuestionStat } from "@/lib/survey";

const CHART_COLORS = [
  "var(--color-chart-1)",
  "var(--color-chart-2)",
  "var(--color-chart-3)",
  "var(--color-chart-4)",
  "var(--color-chart-5)",
  "var(--color-chart-6)",
  "var(--color-chart-7)",
];

function formatPercent(value: number): string {
  return `${value.toLocaleString("ru-RU", { maximumFractionDigits: 1 })}%`;
}

interface QuestionResultCardProps {
  question: QuestionStat;
  totalResponses: number;
}

export function QuestionResultCard({ question, totalResponses }: QuestionResultCardProps) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);

  const isReturnIntent = question.key === "q4_return_intent";
  const maxCount = Math.max(...question.items.map((item) => item.count), 0);

  const chartData = question.items.map((item, idx) => ({
    indexLabel: `${idx + 1}`,
    label: item.label,
    count: item.count,
    percentage: item.percentage,
    fill: CHART_COLORS[idx % CHART_COLORS.length]!,
  }));

  return (
    <article className="flex min-w-0 flex-col rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
      <div className="flex items-start gap-3">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary/12 font-display text-xs font-bold text-primary">
          {question.number}
        </span>
        <h2 className="text-base font-bold leading-snug text-foreground sm:text-lg">
          {question.title}
        </h2>
      </div>

      {mounted && totalResponses > 0 && (
        <div className="mt-4 h-44 w-full min-w-0">
          <ResponsiveContainer width="100%" height="100%">
            {isReturnIntent ? (
              <PieChart>
                <Pie
                  data={chartData.filter((d) => d.count > 0)}
                  dataKey="count"
                  nameKey="label"
                  cx="50%"
                  cy="50%"
                  innerRadius={42}
                  outerRadius={70}
                  paddingAngle={2}
                  isAnimationActive={false}
                >
                  {chartData
                    .filter((d) => d.count > 0)
                    .map((entry) => (
                      <Cell key={entry.label} fill={entry.fill} />
                    ))}
                </Pie>
                <Tooltip
                  formatter={(value: number, name: string) => {
                    const pct =
                      totalResponses > 0 ? Math.round((value / totalResponses) * 1000) / 10 : 0;
                    return [`${value} (${formatPercent(pct)})`, name];
                  }}
                />
              </PieChart>
            ) : (
              <BarChart data={chartData} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                <XAxis
                  dataKey="indexLabel"
                  tickLine={false}
                  axisLine={false}
                  tick={{ fontSize: 12, fill: "var(--color-muted-foreground)" }}
                />
                <YAxis
                  allowDecimals={false}
                  tickLine={false}
                  axisLine={false}
                  tick={{ fontSize: 12, fill: "var(--color-muted-foreground)" }}
                />
                <Tooltip
                  cursor={{ fill: "var(--color-muted)", opacity: 0.5 }}
                  labelFormatter={(_, payload) => String(payload?.[0]?.payload?.label ?? "")}
                  formatter={(value: number) => {
                    const pct =
                      totalResponses > 0 ? Math.round((value / totalResponses) * 1000) / 10 : 0;
                    return [`${value} (${formatPercent(pct)})`, "Ответов"];
                  }}
                />
                <Bar dataKey="count" radius={[6, 6, 0, 0]} maxBarSize={40} isAnimationActive={false}>
                  {chartData.map((entry) => (
                    <Cell key={entry.label} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            )}
          </ResponsiveContainer>
        </div>
      )}

      <ul className="mt-4 space-y-3">
        {question.items.map((item, idx) => {
          const color = CHART_COLORS[idx % CHART_COLORS.length]!;
          const isTop = maxCount > 0 && item.count === maxCount;
          return (
            <li key={item.label} className="space-y-1">
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <span className="flex min-w-0 items-baseline gap-2">
                  <span
                    aria-hidden="true"
                    className="inline-block h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: color }}
                  />
                  <span
                    className={`break-words leading-snug ${
                      isTop ? "font-semibold text-foreground" : "text-foreground/90"
                    }`}
                  >
                    {!isReturnIntent ? `${idx + 1}. ` : ""}
                    {item.label}
                  </span>
                </span>
                <span className="shrink-0 tabular-nums text-xs font-semibold text-foreground sm:text-sm">
                  {item.count}{" "}
                  <span className="font-normal text-muted-foreground">
                    ({formatPercent(item.percentage)})
                  </span>
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full transition-[width] duration-300"
                  style={{
                    width: `${item.percentage}%`,
                    backgroundColor: color,
                  }}
                />
              </div>
            </li>
          );
        })}
      </ul>
    </article>
  );
}