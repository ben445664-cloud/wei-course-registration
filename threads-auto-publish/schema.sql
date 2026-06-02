-- 韋大 Threads 自動發文系統 — D1 schema
-- 套用方式：wrangler d1 execute threads-posts --file=./schema.sql
-- （本地測試可加 --local；正式環境用 --remote）

CREATE TABLE IF NOT EXISTS posts (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  batch_id        TEXT NOT NULL,                 -- 批次識別，例如 2026-06-W1
  theme           TEXT,                          -- 該批主軸，例如「波動很大」
  post_date       TEXT NOT NULL,                 -- 預計發文日期 YYYY-MM-DD
  slot            TEXT NOT NULL,                 -- morning/micro/short/medium/long/night
  type            TEXT NOT NULL,                 -- 中文類型標籤
  scheduled_at    TEXT NOT NULL,                 -- ISO 8601 含時區，例如 2026-06-03T07:30:00+08:00
  body            TEXT NOT NULL,                 -- 貼文純文字
  status          TEXT NOT NULL DEFAULT 'draft', -- draft/approved/publishing/published/failed
  threads_post_id TEXT,                          -- 發布成功回傳 ID
  error_msg       TEXT,                          -- 失敗原因
  created_at      TEXT DEFAULT CURRENT_TIMESTAMP,
  published_at    TEXT
);

CREATE INDEX IF NOT EXISTS idx_status_time ON posts(status, scheduled_at);

-- 防止同一批次重複匯入：同 batch_id + scheduled_at + slot 視為同一篇
CREATE UNIQUE INDEX IF NOT EXISTS idx_batch_unique ON posts(batch_id, scheduled_at, slot);

-- 設定表（key-value）。
-- 用來存放會被自動 refresh 覆寫的 Threads 長效 token，
-- 這樣 weekly cron 不需要 Cloudflare API token 也能更新 token。
CREATE TABLE IF NOT EXISTS config (
  key        TEXT PRIMARY KEY,
  value      TEXT NOT NULL,
  updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);
