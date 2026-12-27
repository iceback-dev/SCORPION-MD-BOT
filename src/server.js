const http = require('node:http');
const cfg = require('./config');
const { getSessionId } = require('./session');

const attempts = new Map();
const WINDOW_MS = 60_000;
const MAX_ATTEMPTS = 4;
let pairingInProgress = false;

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
function createServer(getSocket, getAuthState, isPairingReady) {
  return http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost');
    if (req.method === 'GET' && url.pathname === '/health') {
      return send(res, 200, { ok: true, bot: cfg.name, pairingConfigured: true });
    }
    if (req.method === 'GET' && url.pathname === '/api/status') {
      const sock = getSocket();
      return send(res, 200, { ok: true, bot: cfg.name, owner: cfg.owner, prefix: cfg.prefix, connected: Boolean(sock?.user), registered: Boolean(getAuthState()?.creds?.account || getAuthState()?.creds?.registered) });
    }
    if (req.method === 'GET' && url.pathname === '/') {
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' });
      return res.end(require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'public', 'pair.html')));
    }
    if (req.method === 'POST' && url.pathname === '/api/pair') {
      const ip = (req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'unknown').toString().split(',')[0].trim();
      if (limited(ip)) return send(res, 429, { ok: false, error: 'Too many requests. Wait one minute and try again.' });
      let body;
      try { body = await readBody(req); } catch (e) { return send(res, 400, { ok: false, error: e.message }); }
      const phone = String(body.phone || '').replace(/\D/g, '');
      if (!/^\d{8,15}$/.test(phone) || !cfg.ownerNumbers.includes(phone)) {
        return send(res, 403, { ok: false, error: 'This number is not enabled for this deployment. Ask the deployment owner to configure OWNER_NUMBERS.' });
      }
      const sock = getSocket();
      if (!sock) return send(res, 503, { ok: false, error: 'WhatsApp connection is starting. Wait a few seconds and try again.' });
      if (getAuthState()?.creds?.account || getAuthState()?.creds?.registered) return send(res, 409, { ok: false, error: 'This WhatsApp session is already linked. The saved session should reconnect automatically.' });
      if (!isPairingReady?.()) return send(res, 503, { ok: false, error: 'WhatsApp is not ready to issue a pairing code yet. Wait a few seconds, refresh this page, and try again.' });
      if (pairingInProgress) return send(res, 409, { ok: false, error: 'A pairing request is already being processed. Wait for it to finish.' });
      pairingInProgress = true;
      try {
        const code = await sock.requestPairingCode(phone);
        return send(res, 200, { ok: true, code, message: 'On the WhatsApp account for this number, open Linked Devices, choose Link with phone number instead, and enter this code. Keep it private.' });
      } catch (e) {
        console.error('[pairing] Pairing request failed:', e?.output?.statusCode || e?.message || 'unknown error');
        return send(res, 502, { ok: false, error: 'WhatsApp could not issue a pairing code. Check the Heroku logs. If the error persists, the installed Baileys version may need updating.' });
      } finally {
        pairingInProgress = false;
      }
    }
    return send(res, 404, { ok: false, error: 'Not found.' });
  });
}
module.exports = { createServer };
