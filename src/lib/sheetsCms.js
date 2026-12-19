export const SHEET_TABS = {
  sermons: '講道錄音',
  settings: '網站設定',
  newsResources: '最新消息與資源',
  pages: '頁面內容',
};

export function buildGoogleSheetCsvUrl(sheetId, tabName) {
  const cleanId = String(sheetId || '').trim();
  return `https://docs.google.com/spreadsheets/d/${encodeURIComponent(cleanId)}/gviz/tq?tqx=out:csv&sheet=${encodeURIComponent(tabName)}`;
}

/**
 * RFC-4180 compliant CSV parser supporting UTF-8 BOM, quoted fields,
 * escaped double-quotes (""), CRLF/LF, and multi-line cells.
 */
export function parseCsv(text = '') {
  const input = String(text).replace(/^\uFEFF/, '');
  if (!input.trim()) return [];

  const rows = [];
  let currentRow = [];
  let currentField = '';
  let inQuotes = false;

  for (let i = 0; i < input.length; i += 1) {
    const ch = input[i];

    if (inQuotes) {
      if (ch === '"') {
        if (input[i + 1] === '"') {
          currentField += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        currentField += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      currentRow.push(currentField);
      currentField = '';
    } else if (ch === '\r') {
      if (input[i + 1] === '\n') i += 1;
      currentRow.push(currentField);
      rows.push(currentRow);
      currentRow = [];
      currentField = '';
    } else if (ch === '\n') {
      currentRow.push(currentField);
      rows.push(currentRow);
      currentRow = [];
      currentField = '';
    } else {
      currentField += ch;
    }
  }

  if (currentField.length > 0 || currentRow.length > 0) {
    currentRow.push(currentField);
    rows.push(currentRow);
  }

  if (!rows.length) return [];

  const headers = rows[0].map((h) => String(h || '').trim());
  const records = [];

  for (let r = 1; r < rows.length; r += 1) {
    const row = rows[r];
    if (!row || row.every((cell) => String(cell || '').trim() === '')) {
      continue;
    }
    const obj = {};
    for (let c = 0; c < headers.length; c += 1) {
      const header = headers[c];
      if (!header) continue;
      obj[header] = row[c] !== undefined ? String(row[c]).trim() : '';
    }
    records.push(obj);
  }

  return records;
}

export function extractGoogleDriveId(input = '') {
  const rawUrl = String(input || '').trim();
  if (!rawUrl) {
    return { driveId: '', previewUrl: '', downloadUrl: '', rawUrl: '' };
  }

  let driveId = '';
  if (/^[a-zA-Z0-9_-]{20,}$/.test(rawUrl)) {
    driveId = rawUrl;
  } else {
    const pathMatch =
      rawUrl.match(/\/file\/d\/([a-zA-Z0-9_-]{10,})/) ||
      rawUrl.match(/\/d\/([a-zA-Z0-9_-]{10,})/);
    if (pathMatch) {
      driveId = pathMatch[1];
    } else {
      const queryMatch = rawUrl.match(/[?&]id=([a-zA-Z0-9_-]{10,})/);
      if (queryMatch) {
        driveId = queryMatch[1];
      }
    }
  }

  const previewUrl = driveId
    ? `https://drive.google.com/file/d/${driveId}/preview`
    : rawUrl;
  const downloadUrl = driveId
    ? `https://drive.google.com/uc?id=${driveId}&export=download`
    : rawUrl;

  return { driveId, previewUrl, downloadUrl, rawUrl };
}

export function normalizeDate(raw = '') {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return '';

  const isoMatch = trimmed.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
  if (isoMatch) {
    const [, y, m, d] = isoMatch;
    return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
  }

  const compactMatch = trimmed.match(/^(\d{4})(\d{2})(\d{2})$/);
  if (compactMatch) {
    const [, y, m, d] = compactMatch;
    return `${y}-${m}-${d}`;
  }

  return trimmed;
}

function pickField(row, candidates) {
  for (const key of candidates) {
    if (row[key] !== undefined && String(row[key]).trim() !== '') {
      return String(row[key]).trim();
    }
  }
  return '';
}

export function parseSermonsCsv(csvText = '') {
  const rows = parseCsv(csvText);
  const recordings = [];

  for (const row of rows) {
    const date = normalizeDate(pickField(row, ['日期', 'date', 'Date']));
    const title = pickField(row, ['講題', '標題', 'title', 'Title']);
    const speaker = pickField(row, ['講員', 'speaker', 'Speaker']);
    const scripture = pickField(row, ['經文', 'scripture', 'Scripture']);
    let file = pickField(row, ['檔案名稱', '檔名', 'file', 'File']);
    const driveInput = pickField(row, [
      'Google Drive 連結',
      '連結',
      'drive_url',
      'previewUrl',
      'url',
      'URL',
    ]);

    if (!title && !file) continue;

    if (!file) {
      const compactDate = date ? date.replace(/-/g, '') : '';
      file = `${compactDate ? `${compactDate} ` : ''}${title}.MP3`.trim();
    }

    const { driveId, previewUrl, downloadUrl } = extractGoogleDriveId(driveInput);

    recordings.push({
      date,
      title: title || file,
      speaker,
      scripture,
      file,
      driveId,
      previewUrl,
      downloadUrl,
    });
  }

  recordings.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  return recordings;
}

export function parseSettingsCsv(csvText = '') {
  const rows = parseCsv(csvText);
  const settings = {};

  for (const row of rows) {
    const key = pickField(row, ['項目', 'key', 'Key']);
    const value = pickField(row, ['內容', 'value', 'Value']);
    if (!key || !value) continue;
    settings[key] = value;
  }

  return settings;
}

export function parseNewsResourcesCsv(csvText = '') {
  const rows = parseCsv(csvText);
  const news = [];
  const resources = [];

  for (const row of rows) {
    const enabledRaw = pickField(row, ['顯示', 'enabled', 'Enabled']).toLowerCase();
    if (['false', 'no', '0', '否', '隱藏'].includes(enabledRaw)) {
      continue;
    }

    const sectionRaw = pickField(row, ['分類', 'section', 'Section']).toLowerCase();
    const tag = pickField(row, ['標籤', 'tag', 'Tag']);
    const kicker = pickField(row, ['副題', 'kicker', 'Kicker']);
    const title = pickField(row, ['標題', 'title', 'Title']);
    const summary = pickField(row, ['內容簡介', '簡介', 'summary', 'Summary']);
    const action = pickField(row, ['按鈕文字', 'action', 'Action']);
    const href = pickField(row, ['連結', 'url', 'href', 'URL']);

    if (!title) continue;

    const internal = href.startsWith('/') || href.startsWith('#');
    const isNews = sectionRaw === 'news' || sectionRaw === '最新消息';

    if (isNews) {
      news.push({
        tag,
        kicker,
        title,
        summary,
        action: action || '查看資料',
        href: href || '/最新消息',
        internal,
      });
    } else {
      resources.push({
        type: tag,
        title,
        en: summary || kicker,
        action: action || (internal ? '查看頁面' : '查看資料'),
        href: href || '#resources',
        internal,
      });
    }
  }

  return { news, resources };
}

export function parsePagesCsv(csvText = '') {
  const rows = parseCsv(csvText);
  const pages = [];

  for (const row of rows) {
    const path = pickField(row, ['頁面路徑', 'path', 'Path']);
    if (!path) continue;

    const title = pickField(row, ['頁面標題', 'title', 'Title']);
    const rawContent = pickField(row, ['內容段落', 'content', 'Content']);
    const rawDocLabels = pickField(row, ['附帶文件名稱', 'doc_label', 'doc_labels']);
    const rawDocUrls = pickField(row, ['附帶文件連結', 'doc_url', 'doc_urls']);

    const content = rawContent
      ? rawContent
          .split(/\r?\n/)
          .map((line) => line.trim())
          .filter(Boolean)
      : [];

    const docLabels = rawDocLabels
      ? rawDocLabels.split(/\r?\n/).map((line) => line.trim())
      : [];
    const docUrls = rawDocUrls
      ? rawDocUrls.split(/\r?\n/).map((line) => line.trim())
      : [];

    const documents = [];
    const docCount = Math.max(docLabels.length, docUrls.length);
    for (let i = 0; i < docCount; i += 1) {
      const href = docUrls[i] || '';
      const label = docLabels[i] || '';
      if (!href && !label) continue;
      documents.push({ label: label || '下載教會文件', href });
    }

    pages.push({
      path,
      title,
      content,
      documents,
    });
  }

  return pages;
}
