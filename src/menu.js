const cfg = require('./config');
const { getSessionId } = require('./session');
function getCommands() { return require('./commands/core').commands; }
const groups = {
  '🦂 SCORPION AI': ['ai', 'ask', 'aboutowner'],
  '⚡ SYSTEM': ['menu', 'tagmenu', 'fullmenu', 'help', 'ping', 'alive', 'runtime', 'owner', 'botinfo'],
  '👥 GROUP TOOLS': ['tagall', 'hidetag', 'groupinfo'],
  '🛠️ OWNER': ['pair', 'restart']
};
function menuText() {
  const registered = getCommands();
  const total = Object.values(groups).flat().filter(name => registered[name]).length;
  const out = [
    `╭━━〔 🦂 ${cfg.name} 〕━━╮`,
    `┃ 👑 OWNER: ${cfg.owner}`,
    `┃ ⚙️ PREFIX: ${cfg.prefix}`,
    `┃ 🆔 SESSION: ${getSessionId()}`,
    `┃ 🧩 COMMANDS: ${total}`,
    '╰━━━━━━━━━━━━━━━━━━╯',
    ''
  ];
  for (const [title, names] of Object.entries(groups)) {
    out.push(`╭─〔 ${title} 〕`);
    for (const name of names) if (registered[name]) out.push(`│ ${cfg.prefix}${name} — ${registered[name].description}`);
    out.push('╰──────────────', '');
  }
  out.push('🦂 Powered by PJAX-TECHNOLOGY', '👨‍💻 Developed by ICEBACK MASTER TECH', 'Use .help <command> for details.');
  return out.join('\n');
}
async function sendMenu(sock, jid, quoted) {
  const caption = menuText();
  try {
    await sock.sendMessage(jid, { image: { url: cfg.image }, caption }, { quoted });
  } catch {
    await sock.sendMessage(jid, { text: caption }, { quoted });
  }
  try {
    await sock.sendMessage(jid, { audio: { url: cfg.song }, mimetype: 'audio/mpeg', ptt: false });
  } catch (error) {
    console.error('[menu audio]', error.message);
  }
}
module.exports = { sendMenu, menuText };
