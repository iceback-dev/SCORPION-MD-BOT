const http = require('node:http');
const crypto = require('node:crypto');
const cfg = require('./config');
const { getSessionId } = require('./session');

const attempts = new Map();
const WINDOW_MS = 60_000;
const MAX_ATTEMPTS = 4;

function safeTokenMatch(provided, expected) {
  if (!provided || !expected) return false;
  const a = Buffer.from(String(provided));
  const b = Buffer.from(String(expected));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
function send(res, status, data) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff'
  });
  res.end(body);
}
function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', chunk => {
      raw += chunk;
      if (raw.length > 4096) reject(new Error('Request body too large'));
    });
    req.on('end', () => {
      try { resolve(JSON.parse(raw || '{}')); }
      catch { reject(new Error('Invalid JSON')); }
    });
    req.on('error', reject);
  });
}
function limited(ip) {
  const now = Date.now();
  const entry = attempts.get(ip);
  if (!entry || now - entry.start > WINDOW_MS) {
    attempts.set(ip, { start: now, count: 1 });
    return false;
  }
  entry.count += 1;
  return entry.count > MAX_ATTEMPTS;
}
function createServer(getSocket, getAuthState) {
  return http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost');
    if (req.method === 'GET' && url.pathname === '/health') {
      return send(res, 200, { ok: true, bot: cfg.name, sessionId: getSessionId(), pairingConfigured: Boolean(process.env.PAIR_API_TOKEN) });
    }
    if (req.method === 'GET' && url.pathname === '/api/status') {
      const sock = getSocket();
      return send(res, 200, { ok: true, bot: cfg.name, owner: cfg.owner, sessionId: getSessionId(), connected: Boolean(sock?.user), registered: Boolean(getAuthState()?.creds?.registered) });
    }
    if (req.method === 'GET' && url.pathname === '/') {
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' });
      return res.end(require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'public', 'pair.html')));
    }
    if (req.method === 'POST' && url.pathname === '/api/pair') {
      const ip = (req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'unknown').toString().split(',')[0].trim();
      if (limited(ip)) return send(res, 429, { ok: false, error: 'Too many requests. Wait one minute and try again.' });
      const expected = process.env.PAIR_API_TOKEN || '';
      if (expected.length < 32) return send(res, 503, { ok: false, error: 'Pairing is not configured. Set a private PAIR_API_TOKEN of at least 32 characters.' });
      const provided = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
      if (!safeTokenMatch(provided, expected)) return send(res, 401, { ok: false, error: 'Unauthorized.' });
      let body;
      try { body = await readBody(req); } catch (e) { return send(res, 400, { ok: false, error: e.message }); }
      const phone = String(body.phone || '').replace(/\D/g, '');
      if (!/^\d{8,15}$/.test(phone) || !cfg.ownerNumbers.includes(phone)) {
        return send(res, 403, { ok: false, error: 'Only the two configured owner numbers can request pairing.' });
      }
      const sock = getSocket();
      if (!sock) return send(res, 503, { ok: false, error: 'WhatsApp socket is starting. Try again shortly.' });
      if (getAuthState()?.creds?.registered) return send(res, 409, { ok: false, error: 'This session is already linked. Do not create a second pairing.' });
      try {
        const code = await sock.requestPairingCode(phone);
        return send(res, 200, { ok: true, code, sessionId: getSessionId(), message: 'Enter this code in WhatsApp Linked Devices on the account you control. Never share it.' });
      } catch (e) {
        console.error('[pairing] Pairing request failed:', e?.message || 'unknown error');
        return send(res, 502, { ok: false, error: 'WhatsApp could not issue a pairing code. Check the worker logs and retry.' });
      }
    }
    return send(res, 404, { ok: false, error: 'Not found.' });
  });
}
module.exports = { createServer };
