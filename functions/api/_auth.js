import { buildGoogleSheetCsvUrl } from '../../src/lib/sheetsCms.js';

export const SESSION_COOKIE_NAME = 'graceall_member_session';
const encoder = new TextEncoder();
const decoder = new TextDecoder();

function toBase64Url(bytes) {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function fromBase64Url(str) {
  const padded = str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function importHmacKey(secret) {
  return crypto.subtle.importKey(
    'raw',
    encoder.encode(String(secret)),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify'],
  );
}

export function timingSafeEqual(a = '', b = '') {
  const bytesA = encoder.encode(String(a));
  const bytesB = encoder.encode(String(b));
  const maxLen = Math.max(bytesA.length, bytesB.length);
  let diff = bytesA.length ^ bytesB.length;
  for (let i = 0; i < maxLen; i += 1) {
    diff |= (bytesA[i] || 0) ^ (bytesB[i] || 0);
  }
  return diff === 0;
}

export async function signSession(secret, payload) {
  const body = toBase64Url(encoder.encode(JSON.stringify(payload)));
  const key = await importHmacKey(secret);
  const signature = await crypto.subtle.sign('HMAC', key, encoder.encode(body));
  return `${body}.${toBase64Url(new Uint8Array(signature))}`;
}

export async function verifySession(secret, token) {
  if (!token || typeof token !== 'string') return null;
  const dotIndex = token.indexOf('.');
  if (dotIndex <= 0) return null;

  const body = token.slice(0, dotIndex);
  const sigStr = token.slice(dotIndex + 1);
  if (!body || !sigStr) return null;

  try {
    const key = await importHmacKey(secret);
    const sigBytes = fromBase64Url(sigStr);
    const valid = await crypto.subtle.verify('HMAC', key, sigBytes, encoder.encode(body));
    if (!valid) return null;

    const payload = JSON.parse(decoder.decode(fromBase64Url(body)));
    if (!payload || typeof payload.exp !== 'number' || Date.now() > payload.exp) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

export function getCookie(request, name) {
  const header = request.headers.get('cookie') || '';
  if (!header) return '';
  const parts = header.split(';');
  for (const part of parts) {
    const eqIndex = part.indexOf('=');
    if (eqIndex <= 0) continue;
    const key = part.slice(0, eqIndex).trim();
    if (key === name) {
      try {
        return decodeURIComponent(part.slice(eqIndex + 1).trim());
      } catch {
        return part.slice(eqIndex + 1).trim();
      }
    }
  }
  return '';
}

export function buildSessionCookie(token, isHttps, maxAgeSeconds = 60 * 60 * 24 * 7) {
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAgeSeconds}`,
  ];
  if (isHttps) {
    parts.push('Secure');
  }
  return parts.join('; ');
}

export function getSessionSecret(env = {}) {
  return env.SESSION_SECRET || env.CHURCH_MEMBER_PASSWORD || 'graceall-dev-secret';
}

export async function isAuthenticated(request, env = {}) {
  const token = getCookie(request, SESSION_COOKIE_NAME);
  if (!token) return false;
  const payload = await verifySession(getSessionSecret(env), token);
  return Boolean(payload);
}

export async function fetchTabCsv(env = {}, tabName, explicitUrlKey) {
  const explicitUrl = explicitUrlKey && env[explicitUrlKey] ? String(env[explicitUrlKey]).trim() : '';
  const sheetId = env.GOOGLE_SHEET_ID ? String(env.GOOGLE_SHEET_ID).trim() : '';
  const url = explicitUrl || (sheetId ? buildGoogleSheetCsvUrl(sheetId, tabName) : '');
  if (!url) return null;

  try {
    const response = await fetch(url, { redirect: 'follow' });
    if (!response.ok) return null;
    const text = await response.text();
    // Guard against Google returning an HTML sign-in page if sheet isn't shared publicly
    if (text.trim().startsWith('<!doctype html') || text.trim().startsWith('<html')) {
      return null;
    }
    return text;
  } catch {
    return null;
  }
}

export function jsonResponse(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...headers,
    },
  });
}
