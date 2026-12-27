const cfg=require('./config');
function getCommands(){return require('./commands/core').commands;}
const groups={'🦂 SCORPION AI':['ai','ask','aboutowner'],'⚡ SYSTEM':['menu','help','ping','alive','runtime','owner','botinfo'],'👥 GROUP TOOLS':['tagall','hidetag','groupinfo'],'🛠️ OWNER':['pair','restart']};
function menuText(){
 const out=[`╭━━〔 🦂 ${cfg.name} 〕━━╮`,`┃ 👑 OWNER: ${cfg.owner}`,`┃ ⚙️ PREFIX: ${cfg.prefix}`,`┃ ⏱️ UPTIME: ${Math.floor(process.uptime())}s`,`┃ 🧩 COMMANDS: ${Object.values(groups).flat().filter(x=>getCommands()[x]).length}`,'╰━━━━━━━━━━━━━━━━━━╯',''];
 for(const [title,names] of Object.entries(groups)){out.push(`╭─〔 ${title} 〕`);for(const n of names)if(getCommands()[n])out.push(`│ ${cfg.prefix}${n} — ${getCommands()[n].description}`);out.push('╰──────────────','');}
 out.push('🦂 Powered by PJAX-TECHNOLOGY','👨‍💻 Developed by ICEBACK MASTER TECH','Reply with a command or use .help <command>.');return out.join('\\n');
}
async function sendMenu(sock,jid,quoted){const caption=menuText();try{await sock.sendMessage(jid,{image:{url:cfg.image},caption},{quoted});}catch{await sock.sendMessage(jid,{text:caption},{quoted});}try{await sock.sendMessage(jid,{audio:{url:cfg.song},mimetype:'audio/mpeg',ptt:false});}catch(e){console.error('[menu audio]',e.message);}}
module.exports={sendMenu,menuText};
