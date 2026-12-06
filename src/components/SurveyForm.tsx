import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BarChart3,
  Check,
  CheckCircle2,
  Info,
  Loader2,
  Send,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import {
  detectPersonalData,
  LOCAL_SUBMITTED_KEY,
  MAX_OTHER_LENGTH,
  OTHER_OPTION,
  SURVEY_QUESTIONS,
  surveySubmissionSchema,
  type OtherFieldKey,
  type QuestionKey,
  type SurveySubmissionInput,
} from "@/lib/survey";
import { submitSurveyResponse } from "@/functions/survey.functions";

type AnswersState = Partial<Record<QuestionKey, string>>;
type OtherState = Record<OtherFieldKey, string>;

const INITIAL_OTHER: OtherState = {
  q1_other: "",
  q2_other: "",
  q3_other: "",
};

export function SurveyForm() {
  const queryClient = useQueryClient();
  const submitFn = useServerFn(submitSurveyResponse);

  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<AnswersState>({});
  const [otherValues, setOtherValues] = useState<OtherState>(INITIAL_OTHER);
  const [stepError, setStepError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [alreadySubmittedNotice, setAlreadySubmittedNotice] = useState(false);

  useEffect(() => {
    try {
      if (window.localStorage.getItem(LOCAL_SUBMITTED_KEY)) {
        setAlreadySubmittedNotice(true);
      }
    } catch {
      // Ignore storage access errors in restricted environments
    }
  }, []);

  const currentQuestion = SURVEY_QUESTIONS[step]!;
  const currentValue = answers[currentQuestion.key] ?? "";
  const currentOtherKey = currentQuestion.otherKey;
  const showOtherInput = Boolean(currentOtherKey && currentValue === OTHER_OPTION);
  const currentOtherText = currentOtherKey ? otherValues[currentOtherKey] : "";

  const answeredCount = SURVEY_QUESTIONS.filter((q) => Boolean(answers[q.key])).length;
  const progressPercent = Math.round((answeredCount / SURVEY_QUESTIONS.length) * 100);

  function selectOption(key: QuestionKey, value: string) {
    setAnswers((prev) => ({ ...prev, [key]: value }));
    setStepError(null);
  }

  function updateOther(otherKey: OtherFieldKey, value: string) {
    const sliced = value.slice(0, MAX_OTHER_LENGTH);
    setOtherValues((prev) => ({ ...prev, [otherKey]: sliced }));
    const piiError = detectPersonalData(sliced);
    setStepError(piiError);
  }

  function validateCurrentStep(): boolean {
    if (!answers[currentQuestion.key]) {
      setStepError("Пожалуйста, выбери один из вариантов ответа.");
      return false;
    }
    if (currentOtherKey && answers[currentQuestion.key] === OTHER_OPTION) {
      const piiError = detectPersonalData(otherValues[currentOtherKey]);
      if (piiError) {
        setStepError(piiError);
        return false;
      }
    }
    setStepError(null);
    return true;
  }

  function handleNext() {
    if (!validateCurrentStep()) return;
    if (step < SURVEY_QUESTIONS.length - 1) {
      setStep((s) => s + 1);
    }
  }

  function handleBack() {
    setStepError(null);
    if (step > 0) setStep((s) => s - 1);
  }

  async function handleSubmit() {
    const payload: SurveySubmissionInput = {
      q1_reason: (answers.q1_reason ?? "") as SurveySubmissionInput["q1_reason"],
      q1_other: answers.q1_reason === OTHER_OPTION ? otherValues.q1_other : null,
      q2_memorable: (answers.q2_memorable ?? "") as SurveySubmissionInput["q2_memorable"],
      q2_other: answers.q2_memorable === OTHER_OPTION ? otherValues.q2_other : null,
      q3_meaning: (answers.q3_meaning ?? "") as SurveySubmissionInput["q3_meaning"],
      q3_other: answers.q3_meaning === OTHER_OPTION ? otherValues.q3_other : null,
      q4_return_intent: (answers.q4_return_intent ??
        "") as SurveySubmissionInput["q4_return_intent"],
      q5_return_attraction: (answers.q5_return_attraction ??
        "") as SurveySubmissionInput["q5_return_attraction"],
      q6_miss_most: (answers.q6_miss_most ?? "") as SurveySubmissionInput["q6_miss_most"],
    };

    const parsed = surveySubmissionSchema.safeParse(payload);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      const fieldName = String(firstIssue?.path[0] ?? "");
      const problemIdx = SURVEY_QUESTIONS.findIndex(
        (q) => q.key === fieldName || q.otherKey === fieldName,
      );
      if (problemIdx >= 0) {
        setStep(problemIdx);
      }
      const message = firstIssue?.message ?? "Проверь, что ответил(а) на все вопросы.";
      setStepError(message);
      toast.error(message);
      return;
    }

    setIsSubmitting(true);
    setStepError(null);
    try {
      await submitFn({ data: payload });
      try {
        window.localStorage.setItem(LOCAL_SUBMITTED_KEY, new Date().toISOString());
      } catch {
        // Ignore storage write errors
      }
      await queryClient.invalidateQueries({ queryKey: ["survey-stats"] });
      setIsSubmitted(true);
      setAlreadySubmittedNotice(false);
      toast.success("Ответы сохранены. Спасибо за участие!");
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Не удалось отправить ответы. Попробуй ещё раз.";
      setStepError(message);
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  }

  function resetForNewAttempt() {
    setAnswers({});
    setOtherValues(INITIAL_OTHER);
    setStep(0);
    setStepError(null);
    setIsSubmitted(false);
    setAlreadySubmittedNotice(false);
  }

  if (isSubmitted) {
    return (
      <section className="rounded-2xl border border-border bg-card p-6 text-center shadow-sm sm:p-10">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-success/15 text-success">
          <CheckCircle2 className="h-7 w-7" />
        </div>
        <h2 className="mt-5 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          Спасибо! Твой голос учтён
        </h2>
        <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-muted-foreground sm:text-base">
          Ответы уже добавлены в общую статистику. Они помогут сделать популярно-научную лекцию о
          Технопарке по-настоящему живой и точной.
        </p>
        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <Button asChild size="lg" className="gap-2">
            <Link to="/results">
              <BarChart3 className="h-4 w-4" />
              Посмотреть результаты
            </Link>
          </Button>
          <Button type="button" variant="outline" size="lg" onClick={resetForNewAttempt}>
            Заполнить анкету ещё раз
          </Button>
        </div>
      </section>
    );
  }

  return (
    <section aria-label="Анкета опроса" className="space-y-5">
      {alreadySubmittedNotice && (
        <div
          role="status"
          className="flex flex-col gap-3 rounded-2xl border border-primary/25 bg-surface-tint p-4 text-sm sm:flex-row sm:items-center sm:justify-between sm:p-5"
        >
          <div className="flex items-start gap-3">
            <Info className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
            <div className="space-y-1">
              <p className="font-medium text-foreground">
                Похоже, с этого браузера опрос уже проходили.
              </p>
              <p className="text-xs leading-relaxed text-muted-foreground">
                Эта отметка хранится только локально в браузере и не является строгой защитой от
                повторной отправки — мы не собираем IP-адреса и отпечатки устройств. Если устройством
                пользуется другой участник, можно спокойно пройти опрос снова.
              </p>
            </div>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            <Button asChild size="sm" variant="default">
              <Link to="/results">Результаты</Link>
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setAlreadySubmittedNotice(false)}
            >
              Пройти снова
            </Button>
          </div>
        </div>
      )}

      <div className="rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-8">
        {/* Progress & Step Pills */}
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2 text-xs font-medium text-muted-foreground sm:text-sm">
            <span>
              Вопрос {currentQuestion.number} из {SURVEY_QUESTIONS.length}
            </span>
            <span>
              Заполнено: {answeredCount} из {SURVEY_QUESTIONS.length} ({progressPercent}%)
            </span>
          </div>
          <Progress value={progressPercent} aria-label="Прогресс заполнения опроса" className="h-2" />
          <div className="flex flex-wrap gap-1.5 pt-1" role="tablist" aria-label="Навигация по вопросам">
            {SURVEY_QUESTIONS.map((q, idx) => {
              const isCurrent = idx === step;
              const isDone = Boolean(answers[q.key]);
              return (
                <button
                  key={q.key}
                  type="button"
                  role="tab"
                  aria-selected={isCurrent}
                  onClick={() => {
                    setStepError(null);
                    setStep(idx);
                  }}
                  className={`inline-flex h-8 min-w-8 items-center justify-center gap-1 rounded-lg border px-2.5 text-xs font-semibold transition-colors ${
                    isCurrent
                      ? "border-primary bg-primary text-primary-foreground"
                      : isDone
                        ? "border-success/40 bg-success/10 text-success hover:bg-success/15"
                        : "border-border bg-background text-muted-foreground hover:bg-secondary hover:text-foreground"
                  }`}
                >
                  {isDone && !isCurrent ? <Check className="h-3.5 w-3.5" /> : null}
                  <span>{q.number}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Active Question */}
        <div className="mt-7">
          <h2 className="text-lg font-bold leading-snug text-foreground sm:text-2xl">
            {currentQuestion.number}. {currentQuestion.title}
          </h2>

          <div
            role="radiogroup"
            aria-label={currentQuestion.title}
            className="mt-5 grid gap-2.5"
          >
            {currentQuestion.options.map((option) => {
              const isSelected = currentValue === option;
              return (
                <button
                  key={option}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => selectOption(currentQuestion.key, option)}
                  className={`flex w-full items-center gap-3.5 rounded-xl border px-4 py-3.5 text-left text-sm transition-colors sm:text-base ${
                    isSelected
                      ? "border-primary bg-primary/8 font-medium text-foreground ring-1 ring-primary/40"
                      : "border-border bg-background text-foreground hover:border-primary/40 hover:bg-secondary/60"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition-colors ${
                      isSelected
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-muted-foreground/40 bg-card"
                    }`}
                  >
                    {isSelected ? <span className="h-2 w-2 rounded-full bg-primary-foreground" /> : null}
                  </span>
                  <span className="leading-snug">{option}</span>
                </button>
              );
            })}
          </div>

          {showOtherInput && currentOtherKey && (
            <div className="mt-4 space-y-2 rounded-xl border border-border bg-muted/50 p-4">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor={currentOtherKey}
                  className="text-sm font-medium text-foreground"
                >
                  Свой вариант (необязательно)
                </label>
                <span className="text-xs tabular-nums text-muted-foreground">
                  {currentOtherText.length} / {MAX_OTHER_LENGTH}
                </span>
              </div>
              <Input
                id={currentOtherKey}
                value={currentOtherText}
                maxLength={MAX_OTHER_LENGTH}
                placeholder="Коротко напиши, что именно..."
                onChange={(e) => updateOther(currentOtherKey, e.target.value)}
                className="bg-card"
              />
              <p className="flex items-start gap-2 text-xs leading-relaxed text-muted-foreground">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-warning" />
                <span>
                  Не пиши имена, фамилии, номера телефонов, почту, ссылки, соцсети или другие
                  личные данные.
                </span>
              </p>
            </div>
          )}

          {stepError && (
            <p role="alert" className="mt-4 text-sm font-medium text-destructive">
              {stepError}
            </p>
          )}
        </div>

        {/* Navigation Footer */}
        <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
          <Button
            type="button"
            variant="outline"
            onClick={handleBack}
            disabled={step === 0 || isSubmitting}
            className="gap-1.5"
          >
            <ArrowLeft className="h-4 w-4" />
            Назад
          </Button>

          {step < SURVEY_QUESTIONS.length - 1 ? (
            <Button type="button" onClick={handleNext} className="gap-1.5">
              Далее
              <ArrowRight className="h-4 w-4" />
            </Button>
          ) : (
            <Button
              type="button"
              onClick={handleSubmit}
              disabled={isSubmitting}
              className="gap-2"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Отправляем...
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" />
                  Отправить ответы
                </>
              )}
            </Button>
          )}
        </div>
      </div>
    </section>
  );
}