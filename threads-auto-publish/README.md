# 韋大 Threads 自動發文系統

把「內容生產 → 審稿 → 排程 → 自動發布」整條 pipeline 自動化。
韋大一週只需要做兩件事：**給主軸、審稿**，其餘自動跑。

技術棧：**Cloudflare Workers（Cron Triggers）+ D1 + Threads Graph API**。
這是一個獨立子專案，跟 repo 其他 Netlify 網站完全分離，不共用建置流程。

---

## 目錄結構

```
threads-auto-publish/
├─ wrangler.toml          Worker 設定（D1 綁定 + 兩個 cron）
├─ schema.sql             D1 資料表（posts + config）
├─ package.json           npm scripts
├─ .dev.vars.example      本地機密範本（複製成 .dev.vars）
├─ src/
│  ├─ index.js            進入點：scheduled(cron) + fetch(/review)
│  ├─ threads.js          Threads 發文兩步驟 + 長效 token 管理
│  └─ review.js           審稿頁 /review（密碼保護、手機友善）
├─ scripts/
│  └─ import.mjs          讀 batch JSON → 匯入 D1（含內容規則檢查）
└─ content/
   └─ example-batch.json  匯入格式範例（已通過內容規則檢查）
```

---

## 角色分工

- **韋大**：給內容主軸 + 審稿（一週一次）。
- **Chat 端 Claude**：照 `content/example-batch.json` 的格式產出整週內容。
- **本系統**：匯入、排程、到點自動發布、token 自動續期。

---

## 一次性建置

> 需要先 `npm install`（裝 wrangler）並 `npx wrangler login`。

```bash
cd threads-auto-publish
npm install

# 1) 建 D1 資料庫，把回傳的 database_id 填進 wrangler.toml
npx wrangler d1 create threads-posts

# 2) 套用 schema（正式環境）
npm run db:init          # = wrangler d1 execute threads-posts --remote --file=./schema.sql

# 3) 設定機密（正式環境）
npx wrangler secret put THREADS_USER_ID
npx wrangler secret put THREADS_ACCESS_TOKEN   # 長效 token 初始值
npx wrangler secret put THREADS_APP_SECRET
npx wrangler secret put REVIEW_PASSWORD

# 4) 部署
npm run deploy
```

部署後 cron 會自動掛上：每 15 分鐘發文、每週日 00:00(UTC) refresh token。

---

## 每週流程

1. **韋大給主軸**（例如「波動很大」）。
2. **Chat 端 Claude 產內容**，輸出成一份 batch JSON（格式見 `content/example-batch.json`）。
3. **匯入**（status 一律 `draft`）：
   ```bash
   npm run import -- content/2026-06-W1.json          # 正式 (--remote)
   # 內容規則有疑慮想擋下時：
   node scripts/import.mjs content/2026-06-W1.json --remote --strict
   ```
4. **韋大用手機審稿**：打開 `https://<your-worker>.workers.dev/review`，
   輸入密碼 → 逐篇看 → 行內可改 → 按「儲存並核准」或「刪除」。
5. 之後全自動：到點的 `approved` 貼文由 cron 撈出發布。

---

## 本地開發 / 測試

```bash
cp .dev.vars.example .dev.vars      # 填入測試帳號的值（.dev.vars 已 gitignore）

npm run db:init:local               # 套 schema 到本地 D1
npm run import:local -- content/example-batch.json

npm run dev                         # 起本地 server
# 測試發文 cron：
curl "http://localhost:8788/cdn-cgi/handler/scheduled"
# 測試 token refresh cron：
curl "http://localhost:8788/cdn-cgi/handler/scheduled?cron=0+0+*+*+0"
# 審稿頁：開 http://localhost:8788/review
```

---

## 設計重點 / 與規格書的差異

- **排程時區正確性**：規格書範例用字串直接比較 `scheduled_at <= now`，
  在 `scheduled_at` 帶 `+08:00`、`now` 是 UTC 時會誤判（尤其跨午夜）。
  本系統改用 SQLite 的 `datetime(scheduled_at) <= datetime('now')`，
  讓兩邊都正規化成 UTC 再比，避免漏發或早發。
- **防重送**：發布前先 `UPDATE ... SET status='publishing' WHERE id=? AND status='approved'`，
  靠回傳的 `changes` 判斷有沒有搶到鎖；搶不到就跳過，兩個 cron 重疊也不會重送。
- **失敗不自動重試**：發失敗標 `failed` 並記 `error_msg`，由審稿頁人工處理（避免重複貼）。
- **Token 存 D1 而非 secret**：長效 token 存在 `config` 表，
  weekly cron refresh 後直接覆寫 D1，**不需要 Cloudflare API token** 就能自動續期。
  初次會用 `THREADS_ACCESS_TOKEN` secret 當種子寫進 D1，之後由 D1 接手。
- **匯入去重**：schema 對 `(batch_id, scheduled_at, slot)` 建 UNIQUE index，
  匯入用 `INSERT OR IGNORE`，同批重複匯入不會塞重複。
- **內容規則自動檢查**（`import.mjs`）：對應規格書第二節做 lint 警告——
  Markdown 符號、一行超過 18 字、缺結尾簽名（short/medium/long）、
  「笑死」、無數字標準（風險關鍵字旁出現數字）、旗艦課價格出現等。
  預設只警告不擋；`--strict` 時警告會中止匯入。

---

## 狀態機

```
draft  ──(審稿核准)──▶  approved  ──(cron 撈到並鎖)──▶  publishing
                                                          │
                                       ┌──────────────────┴───────────────┐
                                       ▼                                   ▼
                                  published                             failed
                                (記 threads_post_id)                  (記 error_msg，人工處理)
```

---

## 環境變數（Worker secrets）

| 名稱 | 用途 |
|------|------|
| `THREADS_USER_ID` | Threads 帳號 user id |
| `THREADS_ACCESS_TOKEN` | 長效 token 初始值（會被 refresh 流程接管） |
| `THREADS_APP_SECRET` | refresh 用 |
| `REVIEW_PASSWORD` | 審稿頁密碼 |

---

## Threads API / Meta App Review 注意事項

- 正式發文需要 `threads_content_publish` 權限，必須先過 **Meta App Review**（最花時間，請最先送審）。
  申請 `threads_basic` + `threads_content_publish`，準備隱私權政策 URL 與操作錄影。
- 審核期間可用 **Threads 測試帳號** 把發文流程跑通。
- 每帳號每 24 小時上限 250 篇（一天 6 篇遠遠夠用）。
- 發布後無法編輯 → 所以審稿一定在發布前完成。
- container 建立後 24 小時內要 publish；本系統 cron 撈到就立刻發，不會卡到。
- 長效 token 每 60 天到期 → weekly cron 自動 refresh。

---

## 內容規則（單一事實來源，產文與審稿都要守）

詳見規格書第二節。重點：

- 繁體中文、短句換行、一行不超過 18 字、純文字不要 Markdown 符號。
- 主力內容（short/medium/long）結尾固定：「我是韋大，我不偉大」+「建議先追蹤 ✨」。
- 早安／晚安文不放硬簽名。
- **無數字標準**：預寫內容不得出現需要對到真實的數字（損益、餘額、勝率、大盤點數…）。
  帳務開箱類含真實數字 → 走當天即時產 + 手動上傳，不進預寫批次。
- 長文結尾軟帶 2,980 實體課（三小時、小班制、中堂無條件退費，CTA 留言「實體課」）；
  旗艦課（56,980）預寫批次不提。
