require('dotenv').config();
const ownerNumbers=(process.env.OWNER_NUMBERS||'263717305132,263788848481').split(',').map(x=>x.replace(/\\D/g,'')).filter(Boolean);
module.exports={name:process.env.BOT_NAME||'SCORPION MD BOT',owner:process.env.OWNER_NAME||'ICEBACK MASTER TECH',ownerNumbers,prefix:process.env.PREFIX||'.',timezone:process.env.TIMEZONE||'Africa/Harare',image:process.env.BOT_IMAGE_URL||'https://files.catbox.moe/lgp3fz.png',song:process.env.BOT_SONG_URL||'https://files.catbox.moe/sxnp0p.mp3',sessionDir:process.env.SESSION_DIR||'.auth_info'};
