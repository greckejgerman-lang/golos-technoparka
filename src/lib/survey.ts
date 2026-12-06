import { z } from "zod";

export const MAX_OTHER_LENGTH = 120;
export const OTHER_OPTION = "Другое" as const;
export const LOCAL_SUBMITTED_KEY = "golos_technoparka_submitted_at";

export const Q1_OPTIONS = [
  "Интерес к выбранному профилю",
  "Желание создать собственный проект",
  "Возможность познакомиться и найти новых друзей",
  "Посоветовали родители или учителя",
  "Хотелось попробовать что-то новое",
  "Другое",
] as const;

export const Q2_OPTIONS = [
  "Занятия и лаборатории",
  "Работа над проектом",
  "Творческие мероприятия и конкурсы",
  "Спортивные мероприятия",
  "Люди и атмосфера",
  "Вечерние встречи и разговоры",
  "Другое",
] as const;

export const Q3_OPTIONS = [
  "Местом, где я получаю новые знания",
  "Возможностью заниматься любимым делом",
  "Сообществом единомышленников",
  "Местом, где я нахожу друзей",
  "Всем этим одновременно",
  "Другое",
] as const;

export const Q4_OPTIONS = [
  "Да, обязательно",
  "Скорее да",
  "Пока не уверен(а)",
  "Скорее нет",
  "Нет",
] as const;

export const Q5_OPTIONS = [
  "Встреча с ребятами, которых я уже знаю",
  "Новые знакомства",
  "Новые проекты и знания",
  "Атмосфера Технопарка",
  "Возможность попробовать себя в другом направлении",
  "Пока не планирую возвращаться",
] as const;

export const Q6_OPTIONS = [
  "По друзьям и знакомым",
  "По общей атмосфере",
  "По мероприятиям и совместным событиям",
  "По занятиям и проектам",
  "Ни по чему конкретному / смена ещё не закончилась",
  "По всему понемногу",
] as const;

export type QuestionKey =
  | "q1_reason"
  | "q2_memorable"
  | "q3_meaning"
  | "q4_return_intent"
  | "q5_return_attraction"
  | "q6_miss_most";

export type OtherFieldKey = "q1_other" | "q2_other" | "q3_other";

export interface SurveyQuestionMeta {
  number: number;
  key: QuestionKey;
  otherKey?: OtherFieldKey;
  title: string;
  options: readonly string[];
}

export const SURVEY_QUESTIONS: readonly SurveyQuestionMeta[] = [
  {
    number: 1,
    key: "q1_reason",
    otherKey: "q1_other",
    title: "Почему ты приехал(а) в Технопарк?",
    options: Q1_OPTIONS,
  },
  {
    number: 2,
    key: "q2_memorable",
    otherKey: "q2_other",
    title: "Что запомнилось тебе больше всего?",
    options: Q2_OPTIONS,
  },
  {
    number: 3,
    key: "q3_meaning",
    otherKey: "q3_other",
    title: "Чем для тебя прежде всего является Технопарк?",
    options: Q3_OPTIONS,
  },
  {
    number: 4,
    key: "q4_return_intent",
    title: "Хотел(а) бы ты вернуться в Технопарк ещё раз?",
    options: Q4_OPTIONS,
  },
  {
    number: 5,
    key: "q5_return_attraction",
    title: "Если ты хочешь вернуться, что привлекает тебя больше всего?",
    options: Q5_OPTIONS,
  },
  {
    number: 6,
    key: "q6_miss_most",
    title: "По чему ты больше всего скучаешь после окончания смены?",
    options: Q6_OPTIONS,
  },
];

const EMAIL_RE = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/;
const PHONE_RE = /(?:\+?\d[\s().-]*){7,}/;
const URL_RE = /(?:https?:\/\/|www\.|t\.me\/|vk\.com\/|instagram\.com\/|tiktok\.com\/)/i;
const HANDLE_RE = /(?:^|\s)@[a-zA-Z0-9_]{3,}/;
const PERSONAL_PHRASE_RE =
  /(?:меня зовут|моя фамилия|мой телефон|мой номер|моя почта|инстаграм|телеграм|вконтакте|школа\s*№|гимназия\s*№|лицей\s*№)/i;

export function detectPersonalData(value: string): string | null {
  const text = value.trim();
  if (!text) return null;
  if (EMAIL_RE.test(text)) {
    return "Пожалуйста, не указывай адрес электронной почты.";
  }
  if (PHONE_RE.test(text)) {
    return "Пожалуйста, не указывай номер телефона или длинные последовательности цифр.";
  }
  if (URL_RE.test(text) || HANDLE_RE.test(text)) {
    return "Пожалуйста, не указывай ссылки или ники в соцсетях.";
  }
  if (PERSONAL_PHRASE_RE.test(text)) {
    return "Пожалуйста, не указывай имя, фамилию, контакты или номер школы.";
  }
  return null;
}

const optionalOtherSchema = z
  .string()
  .trim()
  .max(MAX_OTHER_LENGTH, {
    message: `Не более ${MAX_OTHER_LENGTH} символов.`,
  })
  .superRefine((val, ctx) => {
    const piiError = detectPersonalData(val);
    if (piiError) {
      ctx.addIssue({ code: "custom", message: piiError });
    }
  })
  .optional()
  .nullable()
  .transform((val) => {
    if (!val) return null;
    const trimmed = val.trim();
    return trimmed.length > 0 ? trimmed : null;
  });

export const surveySubmissionSchema = z
  .object({
    q1_reason: z.enum(Q1_OPTIONS, { message: "Выбери вариант ответа на вопрос 1." }),
    q1_other: optionalOtherSchema,
    q2_memorable: z.enum(Q2_OPTIONS, { message: "Выбери вариант ответа на вопрос 2." }),
    q2_other: optionalOtherSchema,
    q3_meaning: z.enum(Q3_OPTIONS, { message: "Выбери вариант ответа на вопрос 3." }),
    q3_other: optionalOtherSchema,
    q4_return_intent: z.enum(Q4_OPTIONS, { message: "Выбери вариант ответа на вопрос 4." }),
    q5_return_attraction: z.enum(Q5_OPTIONS, { message: "Выбери вариант ответа на вопрос 5." }),
    q6_miss_most: z.enum(Q6_OPTIONS, { message: "Выбери вариант ответа на вопрос 6." }),
  })
  .transform((data) => ({
    ...data,
    q1_other: data.q1_reason === OTHER_OPTION ? data.q1_other : null,
    q2_other: data.q2_memorable === OTHER_OPTION ? data.q2_other : null,
    q3_other: data.q3_meaning === OTHER_OPTION ? data.q3_other : null,
  }));

export type SurveySubmissionInput = z.input<typeof surveySubmissionSchema>;
export type SurveySubmission = z.output<typeof surveySubmissionSchema>;

export interface OptionStat {
  label: string;
  count: number;
  percentage: number;
}

export interface QuestionStat {
  number: number;
  key: QuestionKey;
  title: string;
  items: OptionStat[];
}

export interface SurveyStatistics {
  totalResponses: number;
  lastSubmittedAt: string | null;
  questions: QuestionStat[];
}