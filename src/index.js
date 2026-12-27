const pino = require('pino');
const qrcode = require('qrcode-terminal');
const { default: makeWASocket, useMultiFileAuthState, DisconnectReason } = require('@whiskeysockets/baileys');
const cfg = require('./config');
const { dispatch } = require('./commands/core');
const { createServer } = require('./server');
const { getSessionId } = require('./session');

let currentSocket = null;
let currentAuthState = null;
let httpServer = null;
let reconnectTimer = null;
let starting = false;

async function start() {
  if (starting) return;
  starting = true;
  try {
    const { state, saveCreds } = await useMultiFileAuthState(cfg.sessionDir);
    const sock = makeWASocket({
      auth: state,
      logger: pino({ level: process.env.LOG_LEVEL || 'warn' }),
      printQRInTerminal: false,
      markOnlineOnConnect: false,
      syncFullHistory: false
    });
    currentSocket = sock;
    currentAuthState = state;
    sock.ev.on('creds.update', saveCreds);

    if (!httpServer) {
      httpServer = createServer(() => currentSocket, () => currentAuthState);
      const port = Number(process.env.PORT || 3000);
      httpServer.listen(port, '0.0.0.0', () => {
        console.log(`🦂 SCORPION CONNECT listening on port ${port}`);
        console.log(`🦂 Session label: ${getSessionId()}`);
      });
    }

    sock.ev.on('connection.update', update => {
      if (update.qr) qrcode.generate(update.qr, { small: true });
      if (update.connection === 'open') {
        console.log(`🦂 ${cfg.name} connected. Session: ${getSessionId()}`);
      }
      if (update.connection === 'close') {
        const code = update.lastDisconnect?.error?.output?.statusCode;
        currentSocket = null;
        if (code === DisconnectReason.loggedOut) {
          console.error('WhatsApp session logged out. Remove the old auth state before pairing again.');
          return;
        }
        if (!reconnectTimer) {
          reconnectTimer = setTimeout(() => {
            reconnectTimer = null;
            start().catch(error => console.error('[reconnect]', error));
          }, 5000);
        }
      }
    });

    sock.ev.on('messages.upsert', async ({ messages, type }) => {
      if (type !== 'notify') return;
      for (const msg of messages) {
        if (!msg.message || msg.key.fromMe) continue;
        const jid = msg.key.remoteJid;
        if (!jid || jid === 'status@broadcast') continue;
        const sender = msg.key.participant || jid;
        const body = msg.message.conversation ||
          msg.message.extendedTextMessage?.text ||
          msg.message.imageMessage?.caption ||
          msg.message.videoMessage?.caption || '';
        if (!body.startsWith(cfg.prefix)) continue;
        const [command, ...args] = body.slice(cfg.prefix.length).trim().split(/\s+/);
        if (!command) continue;
        try {
          await dispatch({ sock, jid, msg, sender, args, command: command.toLowerCase(), start: Date.now() });
        } catch (error) {
          console.error(`[command:${command}]`, error);
          await sock.sendMessage(jid, { text: '⚠️ Command failed. Check deployment logs.' }, { quoted: msg });
        }
      }
    });
  } finally {
    starting = false;
  }
}

process.on('unhandledRejection', error => console.error('[unhandled rejection]', error));
process.on('uncaughtException', error => {
  console.error('[uncaught exception]', error);
  process.exit(1);
});
start().catch(error => {
  console.error('Startup failed:', error);
  process.exit(1);
});
