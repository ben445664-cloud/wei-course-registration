-- ========================================
-- 資料遷移：從 Manus 網站搬到 Supabase
-- 執行順序：先執行 supabase-schema.sql，再執行這個檔案
-- ========================================

-- 1. 場次資料（從後台截取的實際資料）
INSERT INTO course_sessions (title, date, time, location, price, capacity, remaining, is_active, note) VALUES
('韋大期貨｜高勝率操盤濃縮實體班（上午場）', '2026-04-19', '09:00-12:00', '台北（捷運南京復興站旁）', 2980, 70, 0, true, NULL),
('韋大期貨｜高勝率操盤濃縮實體班（下午場）', '2026-04-19', '13:30-16:30', '台北（捷運南京復興站旁）', 2980, 55, 31, true, NULL),
('韋大期貨｜高勝率操盤濃縮實體班', '2026-05-17', '09:00-12:00', '台中高鐵站旁', 2980, 60, 48, true, NULL);

-- 2. 設定名額
UPDATE course_settings SET value = '34' WHERE key = 'remainingSeats';

-- ========================================
-- 訂單資料需要從原網站匯出 Excel/CSV 後
-- 再用腳本匯入。以下是匯入範例格式：
-- ========================================
-- INSERT INTO orders (order_no, buyer_name, buyer_phone, buyer_email, course_name, session_id, amount, payment_method, status, created_at, paid_at)
-- VALUES ('WF...', '姓名', '電話', 'email', '課程名', 1, 2980, 'credit_card', 'paid', '2026-03-31T10:00:00Z', '2026-03-31T10:03:00Z');

-- 提示：你可以在後台用「匯出 Excel」功能把所有訂單下載，
-- 然後我可以幫你轉換成 SQL INSERT 語句匯入 Supabase。
