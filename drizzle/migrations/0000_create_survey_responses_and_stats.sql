CREATE TABLE public.survey_responses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  q1_reason TEXT NOT NULL CHECK (q1_reason IN (
    'Интерес к выбранному профилю',
    'Желание создать собственный проект',
    'Возможность познакомиться и найти новых друзей',
    'Посоветовали родители или учителя',
    'Хотелось попробовать что-то новое',
    'Другое'
  )),
  q1_other TEXT CHECK (q1_other IS NULL OR char_length(q1_other) <= 120),
  q2_memorable TEXT NOT NULL CHECK (q2_memorable IN (
    'Занятия и лаборатории',
    'Работа над проектом',
    'Творческие мероприятия и конкурсы',
    'Спортивные мероприятия',
    'Люди и атмосфера',
    'Вечерние встречи и разговоры',
    'Другое'
  )),
  q2_other TEXT CHECK (q2_other IS NULL OR char_length(q2_other) <= 120),
  q3_meaning TEXT NOT NULL CHECK (q3_meaning IN (
    'Местом, где я получаю новые знания',
    'Возможностью заниматься любимым делом',
    'Сообществом единомышленников',
    'Местом, где я нахожу друзей',
    'Всем этим одновременно',
    'Другое'
  )),
  q3_other TEXT CHECK (q3_other IS NULL OR char_length(q3_other) <= 120),
  q4_return_intent TEXT NOT NULL CHECK (q4_return_intent IN (
    'Да, обязательно',
    'Скорее да',
    'Пока не уверен(а)',
    'Скорее нет',
    'Нет'
  )),
  q5_return_attraction TEXT NOT NULL CHECK (q5_return_attraction IN (
    'Встреча с ребятами, которых я уже знаю',
    'Новые знакомства',
    'Новые проекты и знания',
    'Атмосфера Технопарка',
    'Возможность попробовать себя в другом направлении',
    'Пока не планирую возвращаться'
  )),
  q6_miss_most TEXT NOT NULL CHECK (q6_miss_most IN (
    'По друзьям и знакомым',
    'По общей атмосфере',
    'По мероприятиям и совместным событиям',
    'По занятиям и проектам',
    'Ни по чему конкретному / смена ещё не закончилась',
    'По всему понемногу'
  )),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

REVOKE ALL ON public.survey_responses FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.survey_responses TO service_role;

ALTER TABLE public.survey_responses ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.get_survey_statistics()
RETURNS JSONB
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  WITH totals AS (
    SELECT
      count(*)::int AS total_responses,
      max(created_at) AS last_submitted_at
    FROM public.survey_responses
  ),
  q1 AS (
    SELECT COALESCE(jsonb_object_agg(q1_reason, cnt), '{}'::jsonb) AS counts
    FROM (SELECT q1_reason, count(*)::int AS cnt FROM public.survey_responses GROUP BY q1_reason) s
  ),
  q2 AS (
    SELECT COALESCE(jsonb_object_agg(q2_memorable, cnt), '{}'::jsonb) AS counts
    FROM (SELECT q2_memorable, count(*)::int AS cnt FROM public.survey_responses GROUP BY q2_memorable) s
  ),
  q3 AS (
    SELECT COALESCE(jsonb_object_agg(q3_meaning, cnt), '{}'::jsonb) AS counts
    FROM (SELECT q3_meaning, count(*)::int AS cnt FROM public.survey_responses GROUP BY q3_meaning) s
  ),
  q4 AS (
    SELECT COALESCE(jsonb_object_agg(q4_return_intent, cnt), '{}'::jsonb) AS counts
    FROM (SELECT q4_return_intent, count(*)::int AS cnt FROM public.survey_responses GROUP BY q4_return_intent) s
  ),
  q5 AS (
    SELECT COALESCE(jsonb_object_agg(q5_return_attraction, cnt), '{}'::jsonb) AS counts
    FROM (SELECT q5_return_attraction, count(*)::int AS cnt FROM public.survey_responses GROUP BY q5_return_attraction) s
  ),
  q6 AS (
    SELECT COALESCE(jsonb_object_agg(q6_miss_most, cnt), '{}'::jsonb) AS counts
    FROM (SELECT q6_miss_most, count(*)::int AS cnt FROM public.survey_responses GROUP BY q6_miss_most) s
  )
  SELECT jsonb_build_object(
    'total_responses', totals.total_responses,
    'last_submitted_at', totals.last_submitted_at,
    'counts', jsonb_build_object(
      'q1_reason', q1.counts,
      'q2_memorable', q2.counts,
      'q3_meaning', q3.counts,
      'q4_return_intent', q4.counts,
      'q5_return_attraction', q5.counts,
      'q6_miss_most', q6.counts
    )
  )
  FROM totals, q1, q2, q3, q4, q5, q6;
$$;

REVOKE ALL ON FUNCTION public.get_survey_statistics() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_survey_statistics() TO anon, authenticated, service_role;