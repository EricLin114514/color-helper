# 衣色助手 Color Helper

一個以 HTML、CSS、JavaScript 製作的手機優先純前端網頁，示範透過手機相機取樣衣物顏色，並使用瀏覽器語音合成播報。

## 專案檔案

- `index.html`：網頁結構
- `style.css`：手機優先介面樣式
- `script.js`：相機、Canvas 顏色取樣、近似顏色分類及語音播報
- `.nojekyll`：告訴 GitHub Pages 不需使用 Jekyll 處理檔案

## 部署到 GitHub Pages

1. 在 GitHub 建立一個 Public Repository，例如 `color-helper`。
2. 將本資料夾內的所有檔案上傳到 Repository 根目錄。
3. 進入 Repository 的 **Settings → Pages**。
4. 在 **Build and deployment** 中選擇 **Deploy from a branch**。
5. Branch 選 `main`，資料夾選 `/(root)`，按下 **Save**。
6. 等待 GitHub Pages 部署完成，使用頁面顯示的網址開啟網站。

網址通常會是：

`[https://你的GitHub帳號.github.io/color-helper/](https://ericlin114514.github.io/color-helper/)`

## 手機演示

1. 使用 Android 手機的 Chrome 開啟 GitHub Pages HTTPS 網址。
2. 點擊「開啟後置鏡頭」並允許相機權限。
3. 將衣物放在畫面中央取樣框內。
4. 點擊「辨識目前顏色」或使用語音播報。

## 注意事項

- 相機 API 通常只在 HTTPS 或 localhost 等安全環境中可用；GitHub Pages 提供 HTTPS。
- 本專案不需要伺服器、資料庫或 API Key。
- 影像在瀏覽器本地透過 Canvas 處理，不會上傳。
- 顏色分類目前是以中央取樣區域的平均 RGB 與參考色比較，屬於簡易近似分類，並非 AI 衣物辨識。光線、陰影、白平衡、布料紋理與相機差異都可能影響結果。
- 語音播報依賴手機瀏覽器及系統語音服務；不同裝置支援程度可能不同。

## 本機測試

建議使用 VS Code 的 Live Server，或其他本機 HTTP 開發伺服器開啟。不要只用 `file://` 方式測試相機權限。
