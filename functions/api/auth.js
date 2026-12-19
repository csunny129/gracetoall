import {
  buildSessionCookie,
  getSessionSecret,
  isAuthenticated,
  jsonResponse,
  signSession,
  timingSafeEqual,
} from './_auth.js';

export async function onRequestGet({ request, env }) {
  const authenticated = await isAuthenticated(request, env);
  return jsonResponse(
    {
      authenticated,
      configured: Boolean(env.CHURCH_MEMBER_PASSWORD),
    },
    200,
    { 'Cache-Control': 'no-store' },
  );
}

export async function onRequestPost({ request, env }) {
  const expectedPassword = env.CHURCH_MEMBER_PASSWORD ? String(env.CHURCH_MEMBER_PASSWORD) : '';
  if (!expectedPassword) {
    return jsonResponse(
      {
        authenticated: false,
        error: '網站尚未設定共用會員密碼（CHURCH_MEMBER_PASSWORD），請聯絡管理員於部署環境設定。',
      },
      503,
      { 'Cache-Control': 'no-store' },
    );
  }

  let body;
  try {
    body = await request.json();
  } catch {
    body = {};
  }

  const submitted = typeof body?.password === 'string' ? body.password.trim() : '';
  if (!submitted || !timingSafeEqual(submitted, expectedPassword)) {
    return jsonResponse(
      {
        authenticated: false,
        error: '密碼不正確，請向幹事查詢最新會員密碼。',
      },
      401,
      { 'Cache-Control': 'no-store' },
    );
  }

  const maxAgeSeconds = 60 * 60 * 24 * 7;
  const token = await signSession(getSessionSecret(env), {
    role: 'member',
    iat: Date.now(),
    exp: Date.now() + maxAgeSeconds * 1000,
  });
  const isHttps = new URL(request.url).protocol === 'https:';

  return jsonResponse(
    { authenticated: true },
    200,
    {
      'Cache-Control': 'no-store',
      'Set-Cookie': buildSessionCookie(token, isHttps, maxAgeSeconds),
    },
  );
}

export async function onRequestDelete({ request }) {
  const isHttps = new URL(request.url).protocol === 'https:';
  return jsonResponse(
    { authenticated: false },
    200,
    {
      'Cache-Control': 'no-store',
      'Set-Cookie': buildSessionCookie('', isHttps, 0),
    },
  );
}
