const cfg = require('../config');
const { sendMenu, menuText } = require('../menu');
const commands = {};
function add(name, description, handler, ownerOnly = false) {
  commands[name] = { description, handler, ownerOnly };
}
add('menu', 'Show the SCORPION menu with image and audio', async c => sendMenu(c.sock, c.jid, c.msg));
add('tagmenu', 'Show the tagged SCORPION command menu', async c => sendMenu(c.sock, c.jid, c.msg));
add('fullmenu', 'Show all registered command categories', async c => sendMenu(c.sock, c.jid, c.msg));
add('help', 'Show command help', async c => {
  const key = (c.args[0] || '').toLowerCase();
  const item = commands[key];
  await c.sock.sendMessage(c.jid, { text: item ? `${cfg.prefix}${key} — ${item.description}` : menuText() }, { quoted: c.msg });
});
add('ping', 'Check bot response time', async c => c.sock.sendMessage(c.jid, { text: `🦂 Pong: ${Date.now() - c.start} ms` }, { quoted: c.msg }));
add('alive', 'Show bot status', async c => c.sock.sendMessage(c.jid, { text: `🦂 ${cfg.name} is active.\nOwner: ${cfg.owner}\nUptime: ${Math.floor(process.uptime())} seconds` }, { quoted: c.msg }));
add('runtime', 'Show process uptime', async c => c.sock.sendMessage(c.jid, { text: `⏱️ ${Math.floor(process.uptime())} seconds` }, { quoted: c.msg }));
add('owner', 'Send the PJAX owner contact card', async c => {
  const n = cfg.ownerNumbers[1] || cfg.ownerNumbers[0];
  const vcard = `BEGIN:VCARD\nVERSION:3.0\nFN:PJAX\nORG:ICEBACK MASTER TECH;PJAX-TECHNOLOGY\nTEL;type=CELL;type=VOICE;waid=${n}:+${n}\nEND:VCARD`;
  await c.sock.sendMessage(c.jid, { contacts: { displayName: 'PJAX', contacts: [{ displayName: 'PJAX', vcard }] } }, { quoted: c.msg });
});
add('botinfo', 'Show bot identity and session label', async c => {
  const { getSessionId } = require('../session');
  await c.sock.sendMessage(c.jid, { text: `🦂 ${cfg.name}\nDeveloper: ${cfg.owner}\nBrand: PJAX-TECHNOLOGY\nSession: ${getSessionId()}` }, { quoted: c.msg });
});
add('aboutowner', 'Share the public creator profile', async c => c.sock.sendMessage(c.jid, {
  text: `ICEBACK MASTER TECH is the creator identity behind PJAX-TECHNOLOGY and SCORPION MD BOT. Projects include PJAX SOCIAL BOOST, PJAY MARKETPLACE and ICEBACK PITCH ORACLE. Official owner contacts: ${cfg.ownerNumbers.map(x => '+' + x).join(' / ')}.`
}, { quoted: c.msg }));
add('ai', 'AI assistant placeholder until a provider is configured', async c => c.sock.sendMessage(c.jid, {
  text: '🤖 AI provider integration is not enabled yet. Configure a supported provider adapter before using .ai.'
}, { quoted: c.msg }));
add('ask', 'Alias for the AI assistant', async c => commands.ai.handler(c));
add('groupinfo', 'Show group details', async c => {
  if (!c.jid.endsWith('@g.us')) return c.sock.sendMessage(c.jid, { text: 'This command works in groups only.' }, { quoted: c.msg });
  const m = await c.sock.groupMetadata(c.jid);
  return c.sock.sendMessage(c.jid, { text: `👥 ${m.subject}\nMembers: ${m.participants.length}` }, { quoted: c.msg });
});
for (const name of ['tagall', 'hidetag']) add(name, 'Mention group participants', async c => {
  if (!c.jid.endsWith('@g.us')) return c.sock.sendMessage(c.jid, { text: 'This command works in groups only.' }, { quoted: c.msg });
  const m = await c.sock.groupMetadata(c.jid);
  const ids = m.participants.map(p => p.id);
  const text = name === 'tagall' ? ids.map(x => '@' + x.split('@')[0]).join(' ') : '📢 ' + (c.args.join(' ') || 'Attention everyone');
  return c.sock.sendMessage(c.jid, { text, mentions: ids }, { quoted: c.msg });
});
add('pair', 'Open the protected SCORPION pairing portal', async c => {
  const base = process.env.PUBLIC_BASE_URL || 'the deployed SCORPION web address';
  return c.sock.sendMessage(c.jid, { text: `🦂 SCORPION CONNECT\nOpen: ${base}\nOnly the configured owner numbers can pair. Keep your private pairing token and generated code secret.` }, { quoted: c.msg });
}, true);
add('restart', 'Restart the bot process', async c => {
  await c.sock.sendMessage(c.jid, { text: '♻️ Restarting SCORPION…' }, { quoted: c.msg });
  setTimeout(() => process.exit(0), 1000);
}, true);
async function dispatch(c) {
  const item = commands[c.command];
  if (!item) return;
  const num = (c.sender || '').split('@')[0].replace(/\D/g, '');
  c.isOwner = cfg.ownerNumbers.includes(num);
  if (item.ownerOnly && !c.isOwner) return c.sock.sendMessage(c.jid, { text: '🔒 Owner only.' }, { quoted: c.msg });
  return item.handler(c);
}
module.exports = { commands, dispatch };
