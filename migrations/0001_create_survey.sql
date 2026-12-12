-- Anonymous Citizen Satisfaction & Priority Survey Schema for BetterSantaMaria.org
CREATE TABLE IF NOT EXISTS survey_responses (
  id TEXT PRIMARY KEY,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  barangay_slug TEXT,
  service_frequency TEXT NOT NULL,
  overall_rating INTEGER NOT NULL CHECK (overall_rating BETWEEN 1 AND 5),
  sector_health INTEGER NOT NULL CHECK (sector_health BETWEEN 1 AND 5),
  sector_permits INTEGER NOT NULL CHECK (sector_permits BETWEEN 1 AND 5),
  sector_infrastructure INTEGER NOT NULL CHECK (sector_infrastructure BETWEEN 1 AND 5),
  sector_sanitation INTEGER NOT NULL CHECK (sector_sanitation BETWEEN 1 AND 5),
  sector_safety INTEGER NOT NULL CHECK (sector_safety BETWEEN 1 AND 5),
  sector_transparency INTEGER NOT NULL CHECK (sector_transparency BETWEEN 1 AND 5),
  priorities_json TEXT NOT NULL,
  top_frustration TEXT NOT NULL,
  comment TEXT,
  comment_status TEXT NOT NULL DEFAULT 'none' CHECK (comment_status IN ('none', 'pending', 'approved', 'rejected')),
  language TEXT NOT NULL DEFAULT 'en' CHECK (language IN ('en', 'fil'))
);

-- Daily rotating salted hash for 1 submission per 24h per network fingerprint (zero raw IP stored)
CREATE TABLE IF NOT EXISTS survey_rate_limits (
  day_key TEXT NOT NULL,
  fingerprint_hash TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (day_key, fingerprint_hash)
);

CREATE INDEX IF NOT EXISTS idx_survey_responses_created_at
  ON survey_responses (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_survey_responses_barangay
  ON survey_responses (barangay_slug);

CREATE INDEX IF NOT EXISTS idx_survey_responses_comment_status
  ON survey_responses (comment_status, created_at DESC);
