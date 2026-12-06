import { createFileRoute } from "@tanstack/react-router";
import { ShieldCheck } from "lucide-react";
import { SurveyForm } from "@/components/SurveyForm";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Голос Технопарка — Анонимный опрос участников" },
      {
        name: "description",
        content:
          "Что заставляет нас возвращаться? Анонимный опрос участников Национального детского технопарка в Минске.",
      },
      { property: "og:title", content: "Голос Технопарка — Анонимный опрос участников" },
      {
        property: "og:description",
        content:
          "Что заставляет нас возвращаться? Расскажи, что для тебя значит Национальный детский технопарк.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: IndexPage,
});

function IndexPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
      <section className="space-y-4">
        <p className="inline-flex items-center rounded-full border border-primary/20 bg-surface-tint px-3.5 py-1 text-xs font-semibold text-primary">
          Национальный детский технопарк · Минск
        </p>
        <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-5xl">
          Голос Технопарка
        </h1>
        <p className="max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
          Что заставляет нас возвращаться? Расскажи, что для тебя значит Технопарк.
        </p>

        <div className="flex items-start gap-3 rounded-2xl border border-border bg-card/85 p-4 text-xs leading-relaxed text-muted-foreground sm:text-sm">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
          <p>
            <strong className="font-semibold text-foreground">Опрос анонимный и добровольный.</strong>{" "}
            Мы не собираем имя, телефон, почту, возраст, школу, адрес и другие личные данные. Ответы
            используются только в обобщённом виде для подготовки популярно-научной лекции.
            Техническая инфраструктура сайта может обрабатывать стандартные сетевые метаданные, но
            сам опрос не сохраняет IP-адреса и не идентифицирует участников.
          </p>
        </div>
      </section>

      <div className="mt-8">
        <SurveyForm />
      </div>
    </div>
  );
}
