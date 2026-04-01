# 韋大期貨 Netlify 部署指南

## 一、Supabase 設定

1. 到 https://supabase.com 建立新專案
2. 在 SQL Editor 中先執行 `supabase-schema.sql` 建立資料表
3. 再執行 `migrate-data.sql` 匯入場次資料
4. 記下以下資訊：
   - Project URL（如 `https://xxx.supabase.co`）
   - anon key
   - service_role key

## 二、Netlify 部署

### 方法 A：GitHub 連接（推薦）
1. 把專案推到 GitHub repo
2. 到 Netlify → New site from Git → 選擇 repo
3. Build command: `npm run build`
4. Publish directory: `dist`

### 方法 B：手動上傳
1. 本地執行 `npm run build`
2. 把 `dist` 資料夾拖到 Netlify 的 deploy 區域

### 環境變數設定
在 Netlify → Site settings → Environment variables 加入：

```
VITE_SUPABASE_URL=https://你的專案.supabase.co
VITE_SUPABASE_ANON_KEY=你的anon-key
SUPABASE_SERVICE_ROLE_KEY=你的service-role-key
ADMIN_PASSWORD=Ben98701045
ECPAY_MERCHANT_ID=你的綠界商店代號
ECPAY_HASH_KEY=你的HashKey
ECPAY_HASH_IV=你的HashIV
ECPAY_IS_PRODUCTION=false
SITE_URL=https://你的網站.netlify.app
```

⚠️ 注意：`VITE_` 開頭的變數會被打包進前端，不要放機密資訊。

## 三、ECPay 綠界設定

1. 登入綠界後台 → 系統設定 → 付款結果通知
2. 信用卡回調：`https://你的網站.netlify.app/api/ecpay-callback`
3. ATM 回調：`https://你的網站.netlify.app/api/ecpay-atm-callback`

## 四、訂單資料遷移

1. 在舊網站後台 → 訂單管理 → 匯出 Excel
2. 把 Excel 資料轉成 SQL INSERT 語句
3. 在 Supabase SQL Editor 執行匯入

---

# 📱 手機端編輯上傳方案

## 推薦方案：GitHub + Netlify 自動部署

### 設定步驟：
1. 把專案推到 GitHub
2. Netlify 連接 GitHub repo（自動部署）
3. 手機上安裝 **GitHub 官方 App**

### 手機編輯流程：
1. 打開 GitHub App → 進入 repo → 找到要改的檔案
2. 點「Edit」修改 → Commit
3. Netlify 自動偵測到 commit → 自動重新部署（約 1-2 分鐘）

### 適用場景：
- 修改文案、價格、日期等靜態內容
- 修改 HTML/CSS 樣式
- 修改環境設定

---

## 備選方案比較

| 方案 | 優點 | 缺點 | 適用情境 |
|------|------|------|----------|
| **GitHub App + Netlify** | 免費、自動部署、版本控管 | 需要懂一點 Git | ⭐ 最推薦 |
| **Netlify CMS** | 有後台可視化編輯 | 需要額外設定 | 頻繁改內容 |
| **StackBlitz / CodeSandbox** | 手機瀏覽器就能開發 | 免費版有限制 | 臨時修 bug |
| **Termux + Git（Android）** | 完整命令行能力 | 學習曲線高 | 進階用戶 |

## 最佳實踐

> **韋大你的情況最適合用 GitHub App + Netlify：**
> 1. 手機上用 GitHub App 改檔案（像改 Notion 一樣簡單）
> 2. 存檔（Commit）後 Netlify 1-2 分鐘內自動上線
> 3. 後台管理（訂單、場次）直接用手機瀏覽器開 /admin 就好
> 4. 如果要改前端樣式或文案，用 GitHub App 改了自動部署
