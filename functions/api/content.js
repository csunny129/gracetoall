import {
  parseNewsResourcesCsv,
  parsePagesCsv,
  parseSettingsCsv,
  SHEET_TABS,
} from '../../src/lib/sheetsCms.js';
import { fetchTabCsv, jsonResponse } from './_auth.js';

export async function onRequestGet({ env }) {
  const hasConfig = Boolean(
    env.GOOGLE_SHEET_ID ||
      env.CMS_SETTINGS_CSV_URL ||
      env.CMS_NEWS_RESOURCES_CSV_URL ||
      env.CMS_PAGES_CSV_URL,
  );

  if (!hasConfig) {
    return jsonResponse(
      {
        configured: false,
        source: 'defaults',
        updatedAt: new Date().toISOString(),
        settings: {},
        news: [],
        resources: [],
        pages: [],
      },
      200,
      { 'Cache-Control': 'public, max-age=60, stale-while-revalidate=300' },
    );
  }

  const [settingsCsv, newsResourcesCsv, pagesCsv] = await Promise.all([
    fetchTabCsv(env, SHEET_TABS.settings, 'CMS_SETTINGS_CSV_URL'),
    fetchTabCsv(env, SHEET_TABS.newsResources, 'CMS_NEWS_RESOURCES_CSV_URL'),
    fetchTabCsv(env, SHEET_TABS.pages, 'CMS_PAGES_CSV_URL'),
  ]);

  const settings = settingsCsv ? parseSettingsCsv(settingsCsv) : {};
  const { news, resources } = newsResourcesCsv
    ? parseNewsResourcesCsv(newsResourcesCsv)
    : { news: [], resources: [] };
  const pages = pagesCsv ? parsePagesCsv(pagesCsv) : [];

  const fetchedAny = Boolean(settingsCsv || newsResourcesCsv || pagesCsv);

  return jsonResponse(
    {
      configured: hasConfig,
      source: fetchedAny ? 'google-sheets' : 'defaults',
      updatedAt: new Date().toISOString(),
      settings,
      news,
      resources,
      pages,
    },
    200,
    { 'Cache-Control': 'public, max-age=60, stale-while-revalidate=300' },
  );
}
