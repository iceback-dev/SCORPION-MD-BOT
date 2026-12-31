const cfg = require('./config');
const { getSessionId } = require('./session');
function getCommands() { return require('./commands/core').commands; }
const groups = {
  '🧠 AI & INFO': ['ai', 'ask', 'about', 'creator', 'aboutowner', 'botinfo', 'repo', 'pjax', 'projects', 'socialboost', 'marketplace'],
  '⚡ GENERAL': ['menu', 'allmenu', 'tagmenu', 'fullmenu', 'help', 'listcmd', 'ping', 'alive', 'runtime', 'time', 'date', 'owner', 'calc', 'qr', 'shortlink'],
  '🌐 SEARCH & TOOLS': ['wiki', 'define', 'weather', 'currency', 'translate'],
  '🧰 SILA TECH & PROVIDERS': ['providers', 'provider', 'github', 'githubrepo', 'npm', 'npmsearch', 'news', 'movie', 'getimage', 'ginfo', 'jid'],
  '🎉 FUN': ['joke', 'quote', 'fact'],
  '🎬 MEDIA': ['vv', 'audiosticker'],
  '👥 GROUP': ['groupinfo', 'admins', 'tagall', 'hidetag', 'poll', 'promote', 'demote', 'kick', 'open', 'close', 'setsubject', 'setdesc'],
  '🔐 OWNER': ['ownerstatus', 'pair', 'restart']
};
function menuText() {
  const registered = getCommands();
  const total = Object.values(groups).flat().filter(name => registered[name]).length;
  const out = [
    '╭━━〔 🦂 ' + cfg.name + ' 〕━━╮',
    '┃ 👑 OWNER: ' + cfg.owner,
    '┃ ⚙️ PREFIX: ' + cfg.prefix,
    '┃ 🆔 SESSION: ' + getSessionId(),
    '┃ 🧩 COMMANDS: ' + total,
    '╰━━━━━━━━━━━━━━━━━━╯',
    ''
  ];
  for (const [title, names] of Object.entries(groups)) {
    out.push('╭─〔 ' + title + ' 〕');
    for (const name of names) if (registered[name]) out.push('│ ' + cfg.prefix + name + ' — ' + registered[name].description);
    out.push('╰──────────────', '');
  }
  out.push('🦂 Powered by PJAX-TECHNOLOGY', '👨‍💻 Developed by ICEBACK MASTER TECH', 'Use ' + cfg.prefix + 'help <command> for details.');
  return out.join('\n');
}
async function sendMenu(sock, jid, quoted) {
  const caption = menuText();
  // Send the text menu first so a slow or unavailable media host cannot block .menu.
  await sock.sendMessage(jid, { text: caption }, { quoted });
  try {
    await sock.sendMessage(jid, {
      image: { url: cfg.image },
      caption: '🦂 SCORPION MD BOT • PJAX-TECHNOLOGY'
    });
  } catch (error) {
    console.error('[menu image unavailable]', error?.message || error);
  }
  try {
    await sock.sendMessage(jid, { audio: { url: cfg.song }, mimetype: 'audio/mpeg', ptt: false });
  } catch (error) {
    console.error('[menu audio unavailable]', error?.message || error);
  }
}
module.exports = { sendMenu, menuText };
