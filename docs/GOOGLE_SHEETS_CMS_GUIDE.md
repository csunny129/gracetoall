# 傳恩浸信會網站 · Google Sheets 維護與免費部署指南
**Grace to All Church — Google Sheets CMS & Cloudflare Pages Guide**

這份指南專為非技術背景的教會幹事與同工設計。完成一次設定後，日後修改網站文字、發佈最新消息、或新增主日講道 MP3 錄音，**完全不需要修改程式碼**，只需像平時一樣操作 Google Drive 和 Google Sheet 即可。

---

## 一、架構簡介（完全免費 \$0/月）

- **網站主機**：Cloudflare Pages（免費方案，香港連線極快、自動 HTTPS、可綁定 `gracetoallchurch.org`）
- **內容管理（CMS）**：1 份教會 Google Sheet（包含 4 個分頁）
- **影音與海報檔案**：現有的 Google Drive 資料夾
- **講道錄音密碼保護**：由 Cloudflare Pages 伺服器端安全驗證共用會員密碼，未登入的訪客無法查看或取得錄音連結。

---

## 二、一次性設定步驟（約 15 分鐘）

### 步驟 1：建立教會 Google Sheet（匯入 4 個範本分頁）
1. 登入教會的 Google 帳號，前往 [Google Sheets](https://sheets.google.com) 建立一份新的空白試算表（例如命名為 `傳恩浸信會網站內容管理`）。
2. 本專案的 [`cms-templates/`](../cms-templates/) 資料夾已為您準備好 4 個完整 CSV 範本（已預填現有網站全部內容）：
   - `1-講道錄音-sermons.csv` → 建立並命名分頁為 **`講道錄音`**
   - `2-網站設定-settings.csv` → 建立並命名分頁為 **`網站設定`**
   - `3-最新消息與資源-news-resources.csv` → 建立並命名分頁為 **`最新消息與資源`**
   - `4-頁面內容-pages.csv` → 建立並命名分頁為 **`頁面內容`**
3. 在每個分頁中，點擊上方選單 **「檔案」→「匯入」→「上傳」**，選擇對應的 CSV 檔案，匯入位置選「取代目前的工作表」。
   > [!IMPORTANT]
   > 請保持這 4 個分頁名稱（`講道錄音`、`網站設定`、`最新消息與資源`、`頁面內容`）以及第 1 列的欄位標題不變。
4. 設定試算表讀取權限：
   - 點擊右上角綠色 **「共用」** 按鈕。
   - 在「一般存取權」改為 **「知道連結的任何人」→「檢視者」**。
   - 複製瀏覽器網址列 `/d/` 與 `/edit` 之間的那一串代碼，這就是您的 **`GOOGLE_SHEET_ID`**。
   *(注意：只要不把這份 Google Sheet 的連結公開出去，一般訪客仍無法猜到試算表；更重要的是，`講道錄音` 分頁只會由伺服器端驗證會員密碼後才讀取，絕不會暴露在前端網頁原始碼中。)*

### 步驟 2：免費部署到 Cloudflare Pages
1. 將本網站專案推送到 GitHub（私人或公開倉庫皆可）。
2. 登入 [Cloudflare Dashboard](https://dash.cloudflare.com) → 左側選單選擇 **Workers & Pages → Create → Pages → Connect to Git**，選擇您的倉庫。
3. 建置設定（Build settings）：
   - **Framework preset**: `Vite`
   - **Build command**: `npm run build`
   - **Build output directory**: `dist`
4. 點擊 **Save and Deploy**（Cloudflare 會自動同時部署 `functions/api/*` 伺服器驗證功能）。
5. 進入該專案的 **Settings → Environment variables**（Production），新增以下 3 個環境變數：
   | 變數名稱 | 填寫內容 | 說明 |
   | --- | --- | --- |
   | `GOOGLE_SHEET_ID` | 步驟 1 複製的試算表 ID | 連接 Google Sheets 即時內容 |
   | `CHURCH_MEMBER_PASSWORD` | 您設定的教會共用密碼（例如 `grace2026`） | 會員收聽講道錄音時輸入的密碼 |
   | `SESSION_SECRET` | 隨意輸入 32 字元以上的英數字串 | 用於加密保護登入 Cookie |
6. 到 **Deployments** 頁面點擊 **Retry deployment** 讓新環境變數生效。
7. （日後綁定正式網域）在 **Custom domains** 新增 `www.gracetoallchurch.org`，依照畫面提示修改網域 DNS 記錄即可。

---

## 三、日常維護操作指南（給同工／幹事）

### 1. 每週新增主日講道 MP3 錄音（約 30 秒）
1. **上傳檔案**：把主日講道 `.MP3` 檔案上傳到教會 Google Drive 的講道資料夾，確認該檔案（或資料夾）設為「知道連結的任何人均可檢視」，並複製分享連結。
2. **使用網站小幫手（推薦）**：
   - 進入網站頁尾的 **「內容管理」**（`/網站內容管理/登入`）並登入，即可看見 **「Google Sheets 網站維護與講道錄音工具」**。
   - 填入日期、講員、講題、經文，並直接貼上剛才複製的 Google Drive 分享連結（無論是 `/view`、`?id=` 任何格式都可自動辨識）。
   - 點擊 **「複製 Google Sheets 一行資料」**。
3. **貼入 Google Sheet**：打開試算表的 **`講道錄音`** 分頁，在第 2 列插入一列並貼上即可完成！網站會自動按日期由新到舊排列，並生成內嵌播放器。

> **小貼士**：如果您想省去複製連結的步驟，可以將 [`cms-templates/drive-to-sheets-sync.gs`](../cms-templates/drive-to-sheets-sync.gs) 貼入 Google Sheet 的「擴充功能 → Apps Script」，日後只需點擊 **「傳恩網站 → 掃描 Google Drive 新錄音」** 即可一鍵匯入資料夾裡的新 MP3。

### 2. 修改首頁文字、頂部公告、聚會時間或地址
1. 打開 Google Sheet 的 **`網站設定`** 分頁。
2. 找到對應項目（例如 `announcement_text` 為頂部珊瑚色公告欄、`about_lead` 為教會簡介、`contact_phone` 為聯絡電話），直接修改右邊 **`內容`** 欄位的文字即可。
3. 大約 1 分鐘內（邊緣快取自動更新後），全站訪客就會看見新內容。

### 3. 更新「最新消息」卡片與「資源下載」海報／報名表
1. 打開 Google Sheet 的 **`最新消息與資源`** 分頁。
2. `分類` 欄填入 `news` 會顯示在首頁深藍色「此刻，教會正在發生」區塊；填入 `resource` 會顯示在「資源下載」卡片區。
3. 修改 Google Drive 檔案連結或文字即可；若某項活動已結束，把最後一欄 `顯示` 改為 `FALSE` 即可暫時隱藏（不必刪除資料）。

### 4. 修改任何子頁內容（如團契小組、執事會、培訓部、最新消息）
1. 打開 Google Sheet 的 **`頁面內容`** 分頁。
2. 找到對應的 `頁面路徑`（例如 `/最新消息`、`/團契小組/婦女天地`、`/事工部門/執事會`）。
3. 直接修改 `內容段落`（每換一行代表一個獨立段落）或更新 `附帶文件名稱`、`附帶文件連結`。

### 5. 如何更改「講道錄音」的教會共用會員密碼
1. 登入 Cloudflare Dashboard → 選擇您的網站專案 → **Settings → Environment variables**。
2. 編輯 `CHURCH_MEMBER_PASSWORD` 為新密碼，儲存後到 **Deployments** 重新觸發一次部署（約 20 秒）即刻生效，舊登入 Cookie 可繼續使用或讓同工重新登入。
