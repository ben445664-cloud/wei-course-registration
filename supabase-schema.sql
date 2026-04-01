-- ========================================
-- 韋大期貨 Supabase Schema (PostgreSQL)
-- ========================================

-- 課程設定表（KV store）
CREATE TABLE IF NOT EXISTS course_settings (
  id SERIAL PRIMARY KEY,
  key VARCHAR(64) NOT NULL UNIQUE,
  value TEXT NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- 課程場次表
CREATE TABLE IF NOT EXISTS course_sessions (
  id SERIAL PRIMARY KEY,
  title VARCHAR(200) NOT NULL,
  date VARCHAR(20) NOT NULL,
  time VARCHAR(50) NOT NULL,
  location VARCHAR(200) NOT NULL,
  price INTEGER NOT NULL DEFAULT 2980,
  capacity INTEGER NOT NULL DEFAULT 20,
  remaining INTEGER NOT NULL DEFAULT 20,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  note VARCHAR(500),
  registration_deadline TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- 訂單表
CREATE TABLE IF NOT EXISTS orders (
  id SERIAL PRIMARY KEY,
  order_no VARCHAR(64) NOT NULL UNIQUE,
  buyer_name VARCHAR(100) NOT NULL,
  buyer_phone VARCHAR(20) NOT NULL,
  buyer_email VARCHAR(320) NOT NULL,
  course_name VARCHAR(200) NOT NULL,
  session_id INTEGER REFERENCES course_sessions(id) ON DELETE SET NULL,
  amount INTEGER NOT NULL,
  payment_method VARCHAR(20) NOT NULL CHECK (payment_method IN ('credit_card', 'bank_transfer', 'atm')),
  atm_bank_code VARCHAR(10),
  atm_account VARCHAR(30),
  atm_expire_date VARCHAR(30),
  status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'failed', 'cancelled')),
  ecpay_trade_no VARCHAR(64),
  ecpay_raw_data TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  paid_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ
);

-- 信用卡報名暫存表
CREATE TABLE IF NOT EXISTS pending_registrations (
  id SERIAL PRIMARY KEY,
  order_no VARCHAR(64) NOT NULL UNIQUE,
  buyer_name VARCHAR(100) NOT NULL,
  buyer_phone VARCHAR(20) NOT NULL,
  buyer_email VARCHAR(320) NOT NULL,
  course_name VARCHAR(200) NOT NULL,
  session_id INTEGER,
  amount INTEGER NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL
);

-- 索引
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_session_id ON orders(session_id);
CREATE INDEX IF NOT EXISTS idx_orders_order_no ON orders(order_no);
CREATE INDEX IF NOT EXISTS idx_pending_reg_order_no ON pending_registrations(order_no);
CREATE INDEX IF NOT EXISTS idx_pending_reg_expires ON pending_registrations(expires_at);

-- updated_at 自動更新 trigger
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_course_settings_updated_at BEFORE UPDATE ON course_settings
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_course_sessions_updated_at BEFORE UPDATE ON course_sessions
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_orders_updated_at BEFORE UPDATE ON orders
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- 初始化剩餘名額設定
INSERT INTO course_settings (key, value) VALUES ('remainingSeats', '34')
ON CONFLICT (key) DO NOTHING;
