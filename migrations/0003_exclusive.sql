DROP TABLE unlocked;

CREATE TABLE unlocked (
  buy_id INTEGER PRIMARY KEY,
  stripe_session_id TEXT NOT NULL UNIQUE,
  content TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  budget_min INTEGER NOT NULL,
  budget_max INTEGER NOT NULL,
  created_at TEXT NOT NULL,
  amount_total INTEGER NOT NULL,
  currency TEXT NOT NULL,
  paid_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
