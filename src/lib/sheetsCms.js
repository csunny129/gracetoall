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

export function normalizeSafeUrl(rawUrl = '') {
  const raw = String(rawUrl || '').trim();
  if (!raw) return '';
  if (raw.startsWith('/') || raw.startsWith('#') || /^https?:\/\//i.test(raw)) {
    return raw;
  }
  return '';
}

export function normalizeImageUrl(rawUrl = '') {
  const raw = String(rawUrl || '').trim();
  if (!raw) {
    return { src: '', fallbackSrc: '', openUrl: '', driveId: '' };
  }
  const isRawDriveId = /^[a-zA-Z0-9_-]{20,}$/.test(raw);
  const safeUrl = isRawDriveId ? raw : normalizeSafeUrl(raw);
  if (!safeUrl) {
    return { src: '', fallbackSrc: '', openUrl: '', driveId: '' };
  }

  const { driveId } = extractGoogleDriveId(safeUrl);
  if (driveId) {
    return {
      src: `https://lh3.googleusercontent.com/d/${driveId}=w1600`,
      fallbackSrc: `https://drive.google.com/thumbnail?id=${driveId}&sz=w1600`,
      openUrl: `https://drive.google.com/file/d/${driveId}/view`,
      driveId,
    };
  }

  return {
    src: safeUrl,
    fallbackSrc: '',
    openUrl: safeUrl,
    driveId: '',
  };
}

export function normalizePageLayout(rawLayout = '') {
  const val = String(rawLayout || '').trim().toLowerCase();
  if (!val) return '';
  if (['活動海報', '海報', '活動', 'poster', 'event'].includes(val)) return 'poster';
  if (['卡片列表', '卡片', 'cards', 'card'].includes(val)) return 'cards';
  if (['時間表', '行程表', 'schedule', 'table'].includes(val)) return 'schedule';
  if (['相片集', '相簿', '圖片集', 'gallery', 'photos'].includes(val)) return 'gallery';
  if (['標準文章', '文章', 'article', 'prose'].includes(val)) return '';
  return '';
}

export function normalizeNavSlot(rawSlot = '') {
  const val = String(rawSlot || '').trim().toLowerCase();
  if (!val) return 'none';
  if (['主選單與頁尾', '選單與頁尾', 'both', 'header+footer'].includes(val)) return 'both';
  if (['主選單', '頂部選單', '選單', 'header', 'nav', 'menu'].includes(val)) return 'header';
  if (['頁尾', '底部', 'footer'].includes(val)) return 'footer';
  if (['側欄', '繼續探索', 'sidebar'].includes(val)) return 'sidebar';
  return 'none';
}

export function parsePagesCsv(csvText = '') {
  const rows = parseCsv(csvText);
  const pages = [];

  for (const row of rows) {
    const enabledRaw = pickField(row, ['顯示', 'enabled', 'Enabled']).toLowerCase();
    if (['false', 'no', '0', '否', '隱藏'].includes(enabledRaw)) {
      continue;
    }

    let path = pickField(row, ['頁面路徑', 'path', 'Path']);
    if (!path) continue;
    if (!path.startsWith('/')) path = `/${path}`;
    path = path.replace(/\/+$/, '') || '/';

    const title = pickField(row, ['頁面標題', 'title', 'Title']);
    const category = pickField(row, ['分類', 'category', 'Category']);
    const layout = normalizePageLayout(pickField(row, ['版面樣式', '版面', 'layout', 'Layout']));
    const rawContent = pickField(row, ['內容段落', 'content', 'Content']);
    const rawImages = pickField(row, ['圖片連結', '圖片', 'images', 'image_url', 'Images']);
    const ctaLabel = pickField(row, ['行動按鈕文字', '按鈕文字', 'cta_label', 'CTA Label']);
    const ctaUrl = normalizeSafeUrl(pickField(row, ['行動按鈕連結', '按鈕連結', 'cta_url', 'CTA URL']));
    const navSlot = normalizeNavSlot(pickField(row, ['顯示位置', '選單位置', 'nav_slot', 'show_in']));
    const rawDocLabels = pickField(row, ['附帶文件名稱', 'doc_label', 'doc_labels']);
    const rawDocUrls = pickField(row, ['附帶文件連結', 'doc_url', 'doc_urls']);

    const content = rawContent
      ? rawContent
          .split(/\r?\n/)
          .map((line) => line.trim())
          .filter(Boolean)
      : [];

    const images = rawImages
      ? rawImages
          .split(/\r?\n/)
          .map((line) => line.trim())
          .filter(Boolean)
          .map((line) => {
            let caption = '';
            let target = line;
            const sepMatch = line.match(/[|｜]/);
            if (sepMatch) {
              const idx = sepMatch.index;
              const left = line.slice(0, idx).trim();
              const right = line.slice(idx + 1).trim();
              if (right && (/^(https?:\/\/|\/)/i.test(right) || /^[a-zA-Z0-9_-]{20,}$/.test(right))) {
                caption = left;
                target = right;
              }
            }
            const img = normalizeImageUrl(target);
            if (!img.src) return null;
            return { caption, ...img };
          })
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
      const href = normalizeSafeUrl(docUrls[i] || '');
      const label = docLabels[i] || '';
      if (!href && !label) continue;
      documents.push({ label: label || '下載教會文件', href });
    }

    pages.push({
      path,
      title,
      category,
      layout,
      content,
      images,
      ctaLabel,
      ctaUrl,
      navSlot,
      documents,
    });
  }

  return pages;
}
