-- D1 (SQLite) mirror of public.survey_responses. Option values are validated server-side by surveySubmissionSchema.
CREATE TABLE IF NOT EXISTS survey_responses (
  id TEXT PRIMARY KEY,
  q1_reason TEXT NOT NULL,
  q1_other TEXT CHECK (q1_other IS NULL OR length(q1_other) <= 120),
  q2_memorable TEXT NOT NULL,
  q2_other TEXT CHECK (q2_other IS NULL OR length(q2_other) <= 120),
  q3_meaning TEXT NOT NULL,
  q3_other TEXT CHECK (q3_other IS NULL OR length(q3_other) <= 120),
  q4_return_intent TEXT NOT NULL,
  q5_return_attraction TEXT NOT NULL,
  q6_miss_most TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX IF NOT EXISTS idx_survey_responses_created_at ON survey_responses (created_at);
