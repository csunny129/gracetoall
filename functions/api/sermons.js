import fallbackSermons from '../../src/data/sermon-recordings.json';
import { parseSermonsCsv, SHEET_TABS } from '../../src/lib/sheetsCms.js';
import { fetchTabCsv, isAuthenticated, jsonResponse } from './_auth.js';

export async function onRequestGet({ request, env }) {
  const authed = await isAuthenticated(request, env);
  if (!authed) {
    return jsonResponse(
      { error: '請先輸入會員密碼登入。' },
      401,
      { 'Cache-Control': 'private, no-store' },
    );
  }

  const csvText = await fetchTabCsv(env, SHEET_TABS.sermons, 'CMS_SERMONS_CSV_URL');
  if (csvText) {
    const recordings = parseSermonsCsv(csvText);
    if (recordings.length > 0) {
      return jsonResponse(
        { authenticated: true, source: 'google-sheets', recordings },
        200,
        { 'Cache-Control': 'private, no-store' },
      );
    }
  }

  return jsonResponse(
    { authenticated: true, source: 'fallback', recordings: fallbackSermons },
    200,
    { 'Cache-Control': 'private, no-store' },
  );
}
