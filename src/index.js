const pino = require('pino');
const qrcode = require('qrcode-terminal');
const cfg = require('./config');
const { dispatch } = require('./commands/core');
const { createServer } = require('./server');
const { getSessionId } = require('./session');

let currentSocket = null;
let currentAuthState = null;
let httpServer = null;
let reconnectTimer = null;
let starting = false;
let pairingReady = false;
let sessionNoticeSent = false;

function unwrapMessage(message) {
  let content = message || {};
  for (let i = 0; i < 8; i++) {
    const wrapped = content.ephemeralMessage?.message ||
      content.viewOnceMessage?.message ||
      content.viewOnceMessageV2?.message ||
      content.viewOnceMessageV2Extension?.message ||
      content.documentWithCaptionMessage?.message ||
      content.editedMessage?.message;
    if (!wrapped) break;
    content = wrapped;
  }
  return content;
}

function extractText(message) {
  const content = unwrapMessage(message);
  return content.conversation ||
    content.extendedTextMessage?.text ||
    content.imageMessage?.caption ||
    content.videoMessage?.caption ||
    content.documentMessage?.caption ||
    content.buttonsResponseMessage?.selectedButtonId ||
    content.templateButtonReplyMessage?.selectedId ||
    content.listResponseMessage?.singleSelectReply?.selectedRowId ||
    content.interactiveResponseMessage?.nativeFlowResponseMessage?.paramsJson ||
    content.pollCreationMessage?.name ||
    '';
}

async function start() {
  if (starting) return;
  starting = true;
  try {
    const baileys = await import('@whiskeysockets/baileys');
    const makeWASocket = baileys.default;
    const { useMultiFileAuthState, DisconnectReason } = baileys;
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
    pairingReady = !state.creds?.registered;
    console.log('🦂 WhatsApp socket created; registered:', Boolean(state.creds?.registered));
    sock.ev.on('creds.update', saveCreds);

    if (!httpServer) {
      httpServer = createServer(() => currentSocket, () => currentAuthState, () => pairingReady);
      const port = Number(process.env.PORT || 3000);
      httpServer.listen(port, '0.0.0.0', () => {
        console.log(`🦂 SCORPION CONNECT listening on port ${port}`);
        console.log(`🦂 Session label: ${getSessionId()}`);
      });
    }

    sock.ev.on('connection.update', async update => {
      if (update.qr) {
        pairingReady = !state.creds?.registered;
        console.log('🦂 WhatsApp QR/pairing handshake is available.');
        qrcode.generate(update.qr, { small: true });
      }
      if (update.connection === 'open') {
        pairingReady = false;
        console.log(`🦂 ${cfg.name} connected. Session: ${getSessionId()}`);
        if (!sessionNoticeSent && sock.user?.id) {
          try {
            const userId = String(sock.user.id);
            const ownJid = userId.includes('@')
              ? userId.split(':')[0] + '@' + userId.split('@').pop()
              : userId.split(':')[0] + '@s.whatsapp.net';
            await sock.sendMessage(ownJid, { text: `🦂 SCORPION MD BOT

✅ WhatsApp linked successfully.
🆔 Session reference: ${getSessionId()}

👑 Owner: ${cfg.owner}
⚙️ Powered by PJAX-TECHNOLOGY

This is a reference label only, not your WhatsApp login credentials. Never share your private authentication files or pairing codes.` });
            sessionNoticeSent = true;
          } catch (error) {
            console.error('[session notice] Could not send session ID:', error?.message || 'unknown error');
          }
        }
      }
      if (update.connection === 'close') {
        pairingReady = false;
        const code = update.lastDisconnect?.error?.output?.statusCode;
        console.error('[connection] WhatsApp socket closed; status:', code || 'unknown');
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
      for (const msg of messages || []) {
        if (!msg.message) continue;
        const jid = msg.key.remoteJid;
        if (!jid || jid === 'status@broadcast' || jid.endsWith('@broadcast')) continue;
        // Allow commands sent by the linked WhatsApp account itself.
        // Baileys marks those messages as fromMe; resolve the real sender as the linked account.
        const linkedUserId = String(sock.user?.id || '');
        const linkedSender = linkedUserId
          ? (linkedUserId.includes('@')
              ? linkedUserId.split(':')[0] + '@' + linkedUserId.split('@').pop()
              : linkedUserId.split(':')[0] + '@s.whatsapp.net')
          : jid;
        const sender = msg.key.fromMe ? linkedSender : (msg.key.participant || jid);
        const body = String(extractText(msg.message) || '').trim();
        if (!body) continue;
        if (!body.startsWith(cfg.prefix)) continue;
        const commandLine = body.slice(cfg.prefix.length).trim();
        if (!commandLine) continue;
        const [command, ...args] = commandLine.split(/\s+/);
        if (!command) continue;
        console.log('[command received]', command.toLowerCase(), 'chat:', jid, 'sender:', sender);
        try {
          await dispatch({ sock, jid, msg, sender, args, command: command.toLowerCase(), start: Date.now() });
        } catch (error) {
          console.error(`[command:${command}]`, error?.stack || error);
          try {
            await sock.sendMessage(jid, { text: '⚠️ Command failed while processing. Please try again shortly.' }, { quoted: msg });
          } catch (sendError) {
            console.error('[command reply failed]', sendError?.message || sendError);
          }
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
