CREATE TABLE buy (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  content TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE unlocked (
  stripe_session_id TEXT PRIMARY KEY,
  buy_id INTEGER NOT NULL REFERENCES buy(id),
  amount_total INTEGER NOT NULL,
  currency TEXT NOT NULL,
  paid_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX unlocked_buy_id ON unlocked(buy_id);
