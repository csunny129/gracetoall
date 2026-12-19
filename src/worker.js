import {
  onRequestDelete as authDelete,
  onRequestGet as authGet,
  onRequestPost as authPost,
} from '../functions/api/auth.js';
import { onRequestGet as contentGet } from '../functions/api/content.js';
import { onRequestGet as sermonsGet } from '../functions/api/sermons.js';

function jsonError(status, message, extraHeaders = {}) {
  return new Response(JSON.stringify({ error: message }), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...extraHeaders,
    },
  });
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, '') || '/';
    const context = { request, env, ctx };

    if (path === '/api/auth') {
      if (request.method === 'GET') return authGet(context);
      if (request.method === 'POST') return authPost(context);
      if (request.method === 'DELETE') return authDelete(context);
      return jsonError(405, 'Method Not Allowed', { Allow: 'GET, POST, DELETE' });
    }

    if (path === '/api/sermons') {
      if (request.method === 'GET') return sermonsGet(context);
      return jsonError(405, 'Method Not Allowed', { Allow: 'GET' });
    }

    if (path === '/api/content') {
      if (request.method === 'GET') return contentGet(context);
      return jsonError(405, 'Method Not Allowed', { Allow: 'GET' });
    }

    if (path.startsWith('/api/')) {
      return jsonError(404, 'Not Found');
    }

    if (env.ASSETS) {
      return env.ASSETS.fetch(request);
    }

    return new Response('Not Found', { status: 404 });
  },
};
