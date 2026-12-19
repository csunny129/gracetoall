# 傳恩浸信會 · Grace to All Church

這是傳恩浸信會官方網站的完整原始碼與 Cloudflare Pages 部署套件，整合了 **Google Sheets + Google Drive 內容管理（CMS）** 以及 **伺服器端共用會員密碼保護**。

---

## 目錄結構 · Project Structure

- `src/` — 前端應用程式（`main.js`、`style.css`）、Cloudflare Worker 入口（`worker.js`）、Google Sheets CSV 解析模組（`lib/sheetsCms.js`）與預設頁面／講道資料（`data/`）
- `public/` — 公開靜態資源與圖片（`images/`、`group-images/`、`site-pages.json`）
- `functions/api/` — API 處理程式（`/api/auth`、`/api/sermons`、`/api/content`；支援 Cloudflare Pages Functions 及由 `src/worker.js` 轉發的 Cloudflare Workers）
- `wrangler.jsonc` — Cloudflare Workers with Static Assets 部署設定（將 `/api/*` 交給 `src/worker.js` 並保留 Dashboard 變數）
- `cms-templates/` — 4 份預先填好現有內容的 Google Sheets CSV 範本，以及選用的 `drive-to-sheets-sync.gs` 自動掃描腳本
- `docs/GOOGLE_SHEETS_CMS_GUIDE.md` — 給教會同工／幹事的詳細圖文設定與日常維護指南
- `.env.example` — 環境變數範例

---

## 一、快速部署到免費 Cloudflare Pages（推薦）

> **重要提醒**：請使用 **GitHub → Cloudflare Pages 連線部署**（或 `npx wrangler pages deploy dist`）。
> 不要使用瀏覽器手動拖曳 `dist/` 資料夾的 Direct Upload，因為手動拖曳不會部署 `functions/api/` 內的密碼驗證功能。

1. **建立 Google Sheet（內容管理表）**
   - 前往 [Google Sheets](https://sheets.google.com) 建立試算表，依序匯入 `cms-templates/` 內的 4 個 CSV 檔案（分頁分別命名為 `講道錄音`、`網站設定`、`最新消息與資源`、`頁面內容`）。
   - 將試算表共用權限設為「知道連結的任何人均可檢視」，並複製網址 `/d/` 與 `/edit` 之間的 `GOOGLE_SHEET_ID`。
2. **推送專案到 GitHub**
   - 將本資料夾（已包含 `.gitignore`）上傳至您的 GitHub 倉庫（私人或公開皆可）。
3. **連接 Cloudflare Pages**
   - 登入 [Cloudflare Dashboard](https://dash.cloudflare.com) → **Workers & Pages → Create → Pages → Connect to Git**，選擇您的倉庫。
   - **Framework preset**: `Vite`
   - **Build command**: `npm run build`
   - **Build output directory**: `dist`
4. **設定 3 個環境變數（Settings → Environment variables → Production）**
   - `GOOGLE_SHEET_ID`：步驟 1 複製的試算表 ID
   - `CHURCH_MEMBER_PASSWORD`：講道錄音共用會員密碼（例如 `grace2026`）
   - `SESSION_SECRET`：任意 32 字元以上的隨機英數字串（用於登入 Cookie 簽章）
5. **重新部署並綁定網域**
   - 到 **Deployments** 點擊 **Retry deployment** 讓環境變數生效，即可透過 `*.pages.dev` 訪問。
   - 日後可在 **Custom domains** 綁定 `www.gracetoallchurch.org`。

詳細每週更新教學（新增 MP3 講道、更改網站文字與密碼）請參閱 [`docs/GOOGLE_SHEETS_CMS_GUIDE.md`](./docs/GOOGLE_SHEETS_CMS_GUIDE.md)。

---

## 二、本機開發與預覽 · Local Development

```bash
npm install
cp .env.example .env.local   # 可在裡面填入 GOOGLE_SHEET_ID 與密碼
npm run dev                  # 開啟 http://localhost:3000（預設會員密碼為 grace2026）
```

建置正式版本或使用 Wrangler 本機模擬 Cloudflare Pages：

```bash
npm run build
npx wrangler pages dev dist
```
