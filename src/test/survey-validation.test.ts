import { describe, expect, it } from "vitest";
import {
  detectPersonalData,
  MAX_OTHER_LENGTH,
  SURVEY_QUESTIONS,
  surveySubmissionSchema,
} from "@/lib/survey";

const VALID_PAYLOAD = {
  q1_reason: "Интерес к выбранному профилю" as const,
  q1_other: null,
  q2_memorable: "Люди и атмосфера" as const,
  q2_other: null,
  q3_meaning: "Сообществом единомышленников" as const,
  q3_other: null,
  q4_return_intent: "Да, обязательно" as const,
  q5_return_attraction: "Атмосфера Технопарка" as const,
  q6_miss_most: "По друзьям и знакомым" as const,
};

describe("surveySubmissionSchema", () => {
  it("accepts a complete valid submission across all 6 questions", () => {
    expect(SURVEY_QUESTIONS).toHaveLength(6);
    const res = surveySubmissionSchema.safeParse(VALID_PAYLOAD);
    expect(res.success).toBe(true);
  });

  it("rejects missing or unknown option values", () => {
    const res = surveySubmissionSchema.safeParse({
      ...VALID_PAYLOAD,
      q4_return_intent: "Неизвестный вариант",
    });
    expect(res.success).toBe(false);
  });

  it("keeps optional 'Другое' text when 'Другое' is selected and clears it otherwise", () => {
    const withOther = surveySubmissionSchema.safeParse({
      ...VALID_PAYLOAD,
      q1_reason: "Другое",
      q1_other: "  Узнать про робототехнику  ",
      q2_memorable: "Работа над проектом",
      q2_other: "Этот текст должен очиститься",
    });
    expect(withOther.success).toBe(true);
    if (withOther.success) {
      expect(withOther.data.q1_other).toBe("Узнать про робототехнику");
      expect(withOther.data.q2_other).toBeNull();
    }
  });

  it("rejects 'Другое' text longer than MAX_OTHER_LENGTH", () => {
    const res = surveySubmissionSchema.safeParse({
      ...VALID_PAYLOAD,
      q3_meaning: "Другое",
      q3_other: "а".repeat(MAX_OTHER_LENGTH + 1),
    });
    expect(res.success).toBe(false);
  });

  it("blocks personal data (email, phone, handle, URL, personal phrase) in 'Другое'", () => {
    expect(detectPersonalData("напиши на test@example.com")).not.toBeNull();
    expect(detectPersonalData("мой +375 29 123-45-67")).not.toBeNull();
    expect(detectPersonalData("ищи меня @student_minsk")).not.toBeNull();
    expect(detectPersonalData("https://t.me/mychannel")).not.toBeNull();
    expect(detectPersonalData("Меня зовут Аня, гимназия №1")).not.toBeNull();
    expect(detectPersonalData("Очень классные квесты вечером")).toBeNull();

    const res = surveySubmissionSchema.safeParse({
      ...VALID_PAYLOAD,
      q1_reason: "Другое",
      q1_other: "Пишите на ivan@mail.ru",
    });
    expect(res.success).toBe(false);
  });
});