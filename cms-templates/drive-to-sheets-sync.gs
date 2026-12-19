/**
 * 傳恩浸信會 · Google Drive 講道錄音自動掃描腳本（選用）
 * Grace to All Church — Optional Google Drive MP3 Scanner for Google Sheets
 *
 * 使用方法：
 * 1. 打開你的教會 Google Sheet → 上方選單點選「擴充功能」→「Apps Script」。
 * 2. 將本檔案全部程式碼貼入編輯器中，並修改下方的 DRIVE_FOLDER_ID。
 * 3. 儲存後重新整理 Google Sheet，畫面上方會出現「傳恩網站」選單。
 * 4. 點擊「傳恩網站 → 掃描 Google Drive 新錄音」，系統會自動檢查資料夾內的 MP3，
 *    並將尚未收錄的錄音自動加到「講道錄音」分頁中。
 */

const SERMON_TAB_NAME = '講道錄音';
// 請把下方的 FOLDER_ID 換成你存放講道 MP3 的 Google Drive 資料夾 ID
// （打開 Drive 資料夾時，網址列 /folders/ 後面的那一串文字）
const DRIVE_FOLDER_ID = '在此貼上你的_GOOGLE_DRIVE_資料夾_ID';

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('傳恩網站')
    .addItem('掃描 Google Drive 新錄音', 'syncNewSermonRecordings')
    .addToUi();
}

function syncNewSermonRecordings() {
  const ui = SpreadsheetApp.getUi();
  if (!DRIVE_FOLDER_ID || DRIVE_FOLDER_ID.indexOf('在此貼上') === 0) {
    ui.alert('請先在 Apps Script 內設定正確的 DRIVE_FOLDER_ID（Google Drive 資料夾 ID）。');
    return;
  }

  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(SERMON_TAB_NAME);
  if (!sheet) {
    ui.alert('找不到名為「' + SERMON_TAB_NAME + '」的工作表分頁。');
    return;
  }

  const values = sheet.getDataRange().getValues();
  const existingUrls = new Set();
  const existingFiles = new Set();

  for (let i = 1; i < values.length; i++) {
    const fileCell = String(values[i][4] || '').trim();
    const urlCell = String(values[i][5] || '').trim();
    if (fileCell) existingFiles.add(fileCell.toLowerCase());
    const idMatch = urlCell.match(/\/d\/([a-zA-Z0-9_-]{10,})/) || urlCell.match(/[?&]id=([a-zA-Z0-9_-]{10,})/);
    if (idMatch) existingUrls.add(idMatch[1]);
  }

  const folder = DriveApp.getFolderById(DRIVE_FOLDER_ID);
  const files = folder.getFiles();
  const rowsToAdd = [];

  while (files.hasNext()) {
    const file = files.next();
    const name = file.getName();
    if (!/\.(mp3|m4a|wav)$/i.test(name)) continue;

    const id = file.getId();
    if (existingUrls.has(id) || existingFiles.has(name.toLowerCase())) continue;

    // 嘗試從檔名（例如 "20261115 生命的轉化與更新.MP3"）自動拆解日期與講題
    const match = name.match(/^(\d{4})[-_]?(\d{2})[-_]?(\d{2})\s*(.+?)\.(mp3|m4a|wav)$/i);
    const dateStr = match
      ? match[1] + '-' + match[2] + '-' + match[3]
      : Utilities.formatDate(file.getDateCreated(), 'Asia/Hong_Kong', 'yyyy-MM-dd');
    const titleStr = match ? match[4].trim() : name.replace(/\.(mp3|m4a|wav)$/i, '');
    const previewUrl = 'https://drive.google.com/file/d/' + id + '/preview';

    rowsToAdd.push([dateStr, titleStr, '', '', name, previewUrl]);
  }

  if (rowsToAdd.length === 0) {
    ui.alert('檢查完成：目前沒有未收錄的新錄音檔案。');
    return;
  }

  // 按日期由新到舊排序後插入第 2 行（表頭下方）
  rowsToAdd.sort(function (a, b) {
    return b[0].localeCompare(a[0]);
  });

  sheet.insertRowsAfter(1, rowsToAdd.length);
  sheet.getRange(2, 1, rowsToAdd.length, 6).setValues(rowsToAdd);

  ui.alert('已成功新增 ' + rowsToAdd.length + ' 筆講道錄音！請記得補上「講員」及「經文」欄位。');
}
