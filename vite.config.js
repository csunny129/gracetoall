import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, loadEnv } from 'vite';
import {
  buildSessionCookie,
  fetchTabCsv,
  getSessionSecret,
  isAuthenticated,
  signSession,
  timingSafeEqual,
} from './functions/api/_auth.js';
import {
  parseNewsResourcesCsv,
  parsePagesCsv,
  parseSermonsCsv,
  parseSettingsCsv,
  SHEET_TABS,
} from './src/lib/sheetsCms.js';

function readJsonBody(req) {
  return new Promise((resolve) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 64 * 1024) req.destroy();
    });
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        resolve({});
      }
    });
    req.on('error', () => resolve({}));
  });
}

function toWebRequestLike(req) {
  const host = req.headers.host || 'localhost:3000';
  const proto = req.socket?.encrypted ? 'https' : 'http';
  return {
    url: `${proto}://${host}${req.url}`,
    headers: {
      get(name) {
        const val = req.headers[String(name).toLowerCase()];
        return Array.isArray(val) ? val.join('; ') : val || null;
      },
    },
  };
}

function sendJson(res, status, data, extraHeaders = {}) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  for (const [key, value] of Object.entries(extraHeaders)) {
    res.setHeader(key, value);
  }
  res.end(JSON.stringify(data));
}

function loadFallbackSermons() {
  try {
    const filePath = path.resolve(process.cwd(), 'src/data/sermon-recordings.json');
    return JSON.parse(fs.readFileSync(filePath, 'utf-8'));
  } catch {
    return [];
  }
}

function createApiMiddleware(env) {
  const effectiveEnv = {
    ...env,
    CHURCH_MEMBER_PASSWORD: env.CHURCH_MEMBER_PASSWORD || 'grace2026',
  };

  return async (req, res, next) => {
    const urlPath = (req.url || '').split('?')[0];
    if (!urlPath.startsWith('/api/')) {
      next();
      return;
    }

    const request = toWebRequestLike(req);
    const isHttps = new URL(request.url).protocol === 'https:';

    if (urlPath === '/api/auth') {
      if (req.method === 'GET') {
        const authenticated = await isAuthenticated(request, effectiveEnv);
        sendJson(
          res,
          200,
          {
            authenticated,
            configured: Boolean(effectiveEnv.CHURCH_MEMBER_PASSWORD),
          },
          { 'Cache-Control': 'no-store' },
        );
        return;
      }

      if (req.method === 'POST') {
        const body = await readJsonBody(req);
        const submitted = typeof body?.password === 'string' ? body.password.trim() : '';
        if (!submitted || !timingSafeEqual(submitted, effectiveEnv.CHURCH_MEMBER_PASSWORD)) {
          sendJson(
            res,
            401,
            {
              authenticated: false,
              error: '密碼不正確，請向幹事查詢最新會員密碼。',
            },
            { 'Cache-Control': 'no-store' },
          );
          return;
        }

        const maxAgeSeconds = 60 * 60 * 24 * 7;
        const token = await signSession(getSessionSecret(effectiveEnv), {
          role: 'member',
          iat: Date.now(),
          exp: Date.now() + maxAgeSeconds * 1000,
        });
        sendJson(
          res,
          200,
          { authenticated: true },
          {
            'Cache-Control': 'no-store',
            'Set-Cookie': buildSessionCookie(token, isHttps, maxAgeSeconds),
          },
        );
        return;
      }

      if (req.method === 'DELETE') {
        sendJson(
          res,
          200,
          { authenticated: false },
          {
            'Cache-Control': 'no-store',
            'Set-Cookie': buildSessionCookie('', isHttps, 0),
          },
        );
        return;
      }
    }

    if (urlPath === '/api/sermons' && req.method === 'GET') {
      const authed = await isAuthenticated(request, effectiveEnv);
      if (!authed) {
        sendJson(
          res,
          401,
          { error: '請先輸入會員密碼登入。' },
          { 'Cache-Control': 'private, no-store' },
        );
        return;
      }

      const csvText = await fetchTabCsv(effectiveEnv, SHEET_TABS.sermons, 'CMS_SERMONS_CSV_URL');
      if (csvText) {
        const recordings = parseSermonsCsv(csvText);
        if (recordings.length > 0) {
          sendJson(
            res,
            200,
            { authenticated: true, source: 'google-sheets', recordings },
            { 'Cache-Control': 'private, no-store' },
          );
          return;
        }
      }

      sendJson(
        res,
        200,
        { authenticated: true, source: 'fallback', recordings: loadFallbackSermons() },
        { 'Cache-Control': 'private, no-store' },
      );
      return;
    }

    if (urlPath === '/api/content' && req.method === 'GET') {
      const hasConfig = Boolean(
        effectiveEnv.GOOGLE_SHEET_ID ||
          effectiveEnv.CMS_SETTINGS_CSV_URL ||
          effectiveEnv.CMS_NEWS_RESOURCES_CSV_URL ||
          effectiveEnv.CMS_PAGES_CSV_URL,
      );

      if (!hasConfig) {
        sendJson(
          res,
          200,
          {
            configured: false,
            source: 'defaults',
            updatedAt: new Date().toISOString(),
            settings: {},
            news: [],
            resources: [],
            pages: [],
          },
          { 'Cache-Control': 'no-store' },
        );
        return;
      }

      const [settingsCsv, newsResourcesCsv, pagesCsv] = await Promise.all([
        fetchTabCsv(effectiveEnv, SHEET_TABS.settings, 'CMS_SETTINGS_CSV_URL'),
        fetchTabCsv(effectiveEnv, SHEET_TABS.newsResources, 'CMS_NEWS_RESOURCES_CSV_URL'),
        fetchTabCsv(effectiveEnv, SHEET_TABS.pages, 'CMS_PAGES_CSV_URL'),
      ]);

      const settings = settingsCsv ? parseSettingsCsv(settingsCsv) : {};
      const { news, resources } = newsResourcesCsv
        ? parseNewsResourcesCsv(newsResourcesCsv)
        : { news: [], resources: [] };
      const pages = pagesCsv ? parsePagesCsv(pagesCsv) : [];
      const fetchedAny = Boolean(settingsCsv || newsResourcesCsv || pagesCsv);

      sendJson(
        res,
        200,
        {
          configured: hasConfig,
          source: fetchedAny ? 'google-sheets' : 'defaults',
          updatedAt: new Date().toISOString(),
          settings,
          news,
          resources,
          pages,
        },
        { 'Cache-Control': 'no-store' },
      );
      return;
    }

    next();
  };
}

function graceallApiPlugin(mode) {
  const env = loadEnv(mode, process.cwd(), '');
  const middleware = createApiMiddleware(env);
  return {
    name: 'graceall-local-api',
    configureServer(server) {
      server.middlewares.use(middleware);
    },
    configurePreviewServer(server) {
      server.middlewares.use(middleware);
    },
  };
}

export default defineConfig(({ mode }) => ({
  plugins: [graceallApiPlugin(mode)],
  server: {
    host: true,
    port: 3000,
    allowedHosts: true,
  },
  preview: {
    host: true,
    port: 3000,
  },
}));
