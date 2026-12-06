import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { BarChart3, Lock, RefreshCw, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { QuestionResultCard } from "@/components/QuestionResultCard";
import { getSurveyStats } from "@/functions/survey.functions";

const surveyStatsQueryOptions = queryOptions({
  queryKey: ["survey-stats"],
  queryFn: () => getSurveyStats(),
  staleTime: 10_000,
});

export const Route = createFileRoute("/results")({
  loader: ({ context }) => context.queryClient.ensureQueryData(surveyStatsQueryOptions),
  head: () => ({
    meta: [
      { title: "Результаты опроса — Голос Технопарка" },
      {
        name: "description",
        content:
          "Обобщённая статистика ответов участников Национального детского технопарка в Минске.",
      },
      { property: "og:title", content: "Результаты опроса — Голос Технопарка" },
      {
        property: "og:description",
        content:
          "Диаграммы и проценты по всем шести вопросам анонимного опроса «Голос Технопарка».",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ResultsPage,
});

function formatDateTime(iso: string | null): string {
  if (!iso) return "пока нет ответов";
  try {
    return new Intl.DateTimeFormat("ru-RU", {
      day: "numeric",
      month: "long",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

function ResultsPage() {
  const { data, isFetching, refetch } = useSuspenseQuery(surveyStatsQueryOptions);

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
      <section className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Результаты опроса
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
            Обобщённое распределение ответов по всем шести вопросам для подготовки популярно-научной
            лекции.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            type="button"
            variant="outline"
            onClick={() => void refetch()}
            disabled={isFetching}
            className="gap-2"
          >
            <RefreshCw className={`h-4 w-4 ${isFetching ? "animate-spin" : ""}`} />
            Обновить
          </Button>
          <Button asChild>
            <Link to="/">Пройти опрос</Link>
          </Button>
        </div>
      </section>

      <section className="mt-6 grid gap-4 sm:grid-cols-2">
        <div className="flex items-center gap-4 rounded-2xl border border-border bg-card p-5 shadow-sm">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/12 text-primary">
            <Users className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-muted-foreground">Всего ответов в базе</p>
            <p className="font-display text-3xl font-bold tabular-nums text-foreground">
              {data.totalResponses}
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3.5 rounded-2xl border border-border bg-card p-5 shadow-sm">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground">
            <Lock className="h-5 w-5" />
          </div>
          <div className="space-y-1 text-xs leading-relaxed text-muted-foreground">
            <p className="font-semibold text-foreground">Только агрегированная статистика</p>
            <p>
              Сырые анкеты и тексты из поля «Другое» закрыты для публичного чтения. Последнее
              поступление: <span className="text-foreground">{formatDateTime(data.lastSubmittedAt)}</span>.
            </p>
          </div>
        </div>
      </section>

      {data.totalResponses === 0 ? (
        <section className="mt-8 rounded-2xl border border-dashed border-border bg-card p-8 text-center sm:p-12">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-secondary text-primary">
            <BarChart3 className="h-6 w-6" />
          </div>
          <h2 className="mt-4 text-lg font-bold text-foreground">Ответов пока нет</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
            Как только участники начнут заполнять анкету, здесь сразу появятся диаграммы, проценты и
            число голосов по каждому вопросу.
          </p>
          <Button asChild className="mt-5">
            <Link to="/">Стать первым участником</Link>
          </Button>
        </section>
      ) : (
        <section aria-label="Статистика по вопросам" className="mt-8 grid gap-5 lg:grid-cols-2">
          {data.questions.map((question) => (
            <QuestionResultCard
              key={question.key}
              question={question}
              totalResponses={data.totalResponses}
            />
          ))}
        </section>
      )}
    </div>
  );
}