import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  ENGINE_TYPES,
  SYMPTOMS,
  CONTEXTS,
  LIGHTS,
  SAFETY_LEVELS,
} from '../engine/vocab.js';
import { analyze, DiagnosticError, DISCLAIMER, MAX_FOLLOWUPS } from '../engine/analyze.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.resolve(__dirname, '..', 'public');
const MAX_BODY_BYTES = 64 * 1024;
const YEAR_MAX = new Date().getFullYear() + 1;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
};

const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'X-Frame-Options': 'DENY',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Content-Security-Policy':
    "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
};

function sendJson(res, status, payload, extraHeaders = {}) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    ...SECURITY_HEADERS,
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store',
    ...extraHeaders,
  });
  res.end(body);
}

function sendText(res, status, text, extraHeaders = {}) {
  const body = Buffer.from(text, 'utf8');
  res.writeHead(status, {
    ...SECURITY_HEADERS,
    'Content-Type': 'text/plain; charset=utf-8',
    'Content-Length': body.length,
    'Cache-Control': 'no-store',
    ...extraHeaders,
  });
  res.end(body);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    let done = false;

    const fail = (status, message) => {
      if (done) return;
      done = true;
      const error = new Error(message);
      error.statusCode = status;
      reject(error);
    };

    req.on('data', (chunk) => {
      if (done) return;
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        fail(413, 'Request body is too large.');
        req.resume();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (done) return;
      done = true;
      const raw = Buffer.concat(chunks).toString('utf8').trim();
      if (!raw) {
        const error = new Error('A JSON request body is required.');
        error.statusCode = 400;
        reject(error);
        return;
      }
      try {
        resolve(JSON.parse(raw));
      } catch {
        const error = new Error('The request body is not valid JSON.');
        error.statusCode = 400;
        reject(error);
      }
    });
    req.on('error', (err) => {
      if (done) return;
      done = true;
      reject(err);
    });
    req.on('aborted', () => {
      if (done) return;
      done = true;
      reject(new Error('Request aborted.'));
    });
  });
}

function metaPayload() {
  return {
    appName: 'Yasser Boulmeltout',
    engineTypes: ENGINE_TYPES,
    symptoms: SYMPTOMS,
    contexts: CONTEXTS,
    lights: LIGHTS,
    safetyLevels: SAFETY_LEVELS,
    limits: { yearMin: 1950, yearMax: YEAR_MAX, descriptionMax: 2000, maxFollowUps: MAX_FOLLOWUPS },
    disclaimer: DISCLAIMER,
  };
}

async function handleDiagnose(req, res) {
  const contentType = String(req.headers['content-type'] || '').toLowerCase();
  if (!contentType.startsWith('application/json')) {
    sendJson(res, 415, { error: 'Content-Type must be application/json.' });
    return;
  }
  let payload;
  try {
    payload = await readJsonBody(req);
  } catch (err) {
    sendJson(res, err.statusCode || 400, { error: err.message || 'Could not read the request body.' });
    return;
  }
  try {
    const result = analyze(payload);
    sendJson(res, 200, result);
  } catch (err) {
    if (err instanceof DiagnosticError) {
      sendJson(res, 400, { error: err.message, fields: err.fields || [] });
      return;
    }
    throw err;
  }
}

async function serveStatic(req, res, pathname, isHead) {
  let decoded;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    sendText(res, 400, 'Bad request');
    return;
  }
  if (decoded.includes('\0') || decoded.includes('\\')) {
    sendText(res, 400, 'Bad request');
    return;
  }
  const relative = decoded === '/' ? 'index.html' : decoded.replace(/^\/+/, '');
  const filePath = path.resolve(PUBLIC_DIR, relative);
  if (filePath !== PUBLIC_DIR && !filePath.startsWith(PUBLIC_DIR + path.sep)) {
    sendText(res, 404, 'Not found');
    return;
  }
  let fileStat;
  try {
    fileStat = await stat(filePath);
  } catch {
    sendText(res, 404, 'Not found');
    return;
  }
  if (!fileStat.isFile()) {
    sendText(res, 404, 'Not found');
    return;
  }
  const ext = path.extname(filePath).toLowerCase();
  const mime = MIME_TYPES[ext];
  if (!mime) {
    sendText(res, 404, 'Not found');
    return;
  }
  const body = await readFile(filePath);
  const isHtml = ext === '.html';
  res.writeHead(200, {
    ...SECURITY_HEADERS,
    'Content-Type': mime,
    'Content-Length': body.length,
    'Cache-Control': isHtml ? 'no-cache' : 'public, max-age=300',
  });
  if (isHead) res.end();
  else res.end(body);
}

function createRequestHandler() {
  return async function handler(req, res) {
    const method = req.method || 'GET';
    let pathname = '/';
    try {
      const url = new URL(req.url || '/', 'http://localhost');
      pathname = url.pathname;
    } catch {
      sendText(res, 400, 'Bad request');
      return;
    }

    if (pathname === '/api/health') {
      if (method !== 'GET' && method !== 'HEAD') {
        sendJson(res, 405, { error: 'Method not allowed.' }, { Allow: 'GET, HEAD' });
        return;
      }
      sendJson(res, 200, { status: 'ok', app: 'Yasser Boulmeltout' });
      return;
    }
    if (pathname === '/api/meta') {
      if (method !== 'GET' && method !== 'HEAD') {
        sendJson(res, 405, { error: 'Method not allowed.' }, { Allow: 'GET, HEAD' });
        return;
      }
      sendJson(res, 200, metaPayload(), { 'Cache-Control': 'public, max-age=300' });
      return;
    }
    if (pathname === '/api/diagnose') {
      if (method !== 'POST') {
        sendJson(res, 405, { error: 'Method not allowed.' }, { Allow: 'POST' });
        return;
      }
      await handleDiagnose(req, res);
      return;
    }
    if (pathname.startsWith('/api/')) {
      sendJson(res, 404, { error: 'Not found.' });
      return;
    }

    if (method !== 'GET' && method !== 'HEAD') {
      sendText(res, 405, 'Method not allowed', { Allow: 'GET, HEAD' });
      return;
    }
    await serveStatic(req, res, pathname, method === 'HEAD');
  };
}

export function createAppServer() {
  const handler = createRequestHandler();
  return http.createServer((req, res) => {
    handler(req, res).catch((err) => {
      console.error('Unhandled request error:', err && err.message ? err.message : err);
      if (!res.headersSent) {
        sendJson(res, 500, { error: 'Unexpected server error.' });
      } else {
        res.end();
      }
    });
  });
}

const isMain =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isMain) {
  const port = Number.parseInt(process.env.PORT || '3000', 10);
  const host = process.env.HOST || '0.0.0.0';
  const server = createAppServer();
  server.listen(port, host, () => {
    console.log(`Yasser Boulmeltout diagnostics listening on http://${host}:${port}`);
  });
  const shutdown = () => {
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 3000).unref();
  };
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}
