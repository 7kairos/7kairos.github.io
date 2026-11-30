CREATE TABLE IF NOT EXISTS guestbook_posts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  submission_id TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL CHECK (length(name) <= 40),
  message TEXT NOT NULL CHECK (length(message) <= 600),
  board TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  CHECK (length(message) > 0 OR board IS NOT NULL)
);
