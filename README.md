# HOWTEH CRM V1 · Oracle Redwood 風格

好德 HOWTEH 雲端 CRM（手機 + PC 響應式 PWA）：https://jasonchu327.github.io/howteh-crm/

- 總覽儀表板、客戶管理 × 組織架構 × 拜訪報告、End User × 品番產銷追蹤（OCR 確認交期單）、成本賣價、客戶 Request & Check、訂單 → 毛利分析
- 雲端同步：GitHub 私人資料倉 `JasonChu327/business-card-data` 的 `crm-data.json`（與名片簿共用 GitHub Token）
- 從名片簿同步客戶：讀取 `cards.json`（或同網域本機名片簿資料）依公司歸戶
- 名片簿 ⇄ CRM 雙向同步（`parts/app_cards.js`）：姓名／職稱／電話／手機／Email／公司／地址逐欄取較新；CRM 新聯絡人自動建立名片；刪除不互相傳遞；範例資料、名片照片、備註、分類不由 CRM 寫入
- OCR：Gemini Vision API（`x-goog-api-key` 標頭，與名片簿共用 Key）
- 名片簿：https://jasonchu327.github.io/business-card-book/

單檔 `index.html`（純 Vanilla JS、無外部 CDN）。原始碼分段於 `parts/`，以 `python3 parts/build.py` 組建。
