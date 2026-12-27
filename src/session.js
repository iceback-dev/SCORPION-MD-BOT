const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const cfg = require('./config');

fs.mkdirSync(cfg.sessionDir, { recursive: true, mode: 0o700 });
const idFile = path.join(cfg.sessionDir, 'scorpion-session-id.json');
let sessionId;
try {
  const saved = JSON.parse(fs.readFileSync(idFile, 'utf8'));
  if (typeof saved.id === 'string' && /^SCORPION-[A-F0-9-]{8,32}$/.test(saved.id)) sessionId = saved.id;
} catch {}
if (!sessionId) {
  const part = crypto.randomBytes(6).toString('hex').toUpperCase();
  sessionId = 'SCORPION-' + part.match(/.{1,4}/g).join('-');
  fs.writeFileSync(idFile, JSON.stringify({ id: sessionId, createdAt: new Date().toISOString() }, null, 2), { mode: 0o600 });
}
function getSessionId() { return sessionId; }
module.exports = { getSessionId };
