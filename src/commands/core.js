const cfg = require('../config');
const { sendMenu, menuText } = require('../menu');

const commands = {};
function add(name, description, handler, ownerOnly = false) {
  commands[name] = { description, handler, ownerOnly };
}
async function reply(c, text) {
  return c.sock.sendMessage(c.jid, { text: String(text) }, { quoted: c.msg });
}
function digits(jid) { return String(jid || '').split('@')[0].replace(/\D/g, ''); }
function isGroup(c) { return String(c.jid).endsWith('@g.us'); }
async function group(c) {
  if (!isGroup(c)) { await reply(c, 'This command works in groups only.'); return null; }
  return c.sock.groupMetadata(c.jid);
}
function isAdmin(meta, jid) {
  const p = meta.participants.find(x => x.id === jid || x.phoneNumber === jid);
  return Boolean(p && (p.admin === 'admin' || p.admin === 'superadmin'));
}
async function requireGroupAdmin(c, meta) {
  if (!isAdmin(meta, c.sender)) { await reply(c, '🔒 This action requires group admin permission.'); return false; }
  return true;
}
async function getJson(url) {
  const r = await fetch(url, { headers: { 'user-agent': 'SCORPION-MD-BOT/1.2' }, signal: AbortSignal.timeout(12000) });
  if (!r.ok) throw new Error('Service returned HTTP ' + r.status);
  return r.json();
}
function safeCalc(input) {
  const s = input.replace(/\s+/g, '');
  if (!s || s.length > 100 || !/^[0-9+\-*/().%^]+$/.test(s)) throw new Error('Use numbers and + - * / % ^ ( ).');
  const tokens = s.match(/(?:\d+(?:\.\d*)?|\.\d+|[()+\-*/%^])/g) || [];
  if (tokens.join('') !== s) throw new Error('Invalid calculation.');
  let i = 0;
  function primary() {
    const t = tokens[i++];
    if (t === '+') return primary();
    if (t === '-') return -primary();
    if (t === '(') {
      const v = expression(0);
      if (tokens[i++] !== ')') throw new Error('Missing closing bracket.');
      return v;
    }
    if (!t || !/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(t)) throw new Error('Invalid number.');
    return Number(t);
  }
  function expression(min) {
    let left = primary();
    const prec = { '+': 1, '-': 1, '*': 2, '/': 2, '%': 2, '^': 3 };
    while (i < tokens.length) {
      const op = tokens[i], p = prec[op];
      if (p === undefined || p < min) break;
      i++;
      const right = expression(p + (op === '^' ? 0 : 1));
      if (op === '+') left += right;
      if (op === '-') left -= right;
      if (op === '*') left *= right;
      if (op === '/') left /= right;
      if (op === '%') left %= right;
      if (op === '^') left **= right;
    }
    return left;
  }
  const result = expression(0);
  if (i !== tokens.length || !Number.isFinite(result)) throw new Error('Invalid calculation or result.');
  return result;
}

add('menu', 'Show the full SCORPION command menu', async c => sendMenu(c.sock, c.jid, c.msg));
add('allmenu', 'Show every available command', async c => reply(c, menuText()));
add('tagmenu', 'Show the command menu', async c => sendMenu(c.sock, c.jid, c.msg));
add('fullmenu', 'Show the full command menu', async c => reply(c, menuText()));
add('help', 'Show help for a command: .help ping', async c => {
  const key = (c.args[0] || '').toLowerCase();
  const item = commands[key];
  await reply(c, item ? cfg.prefix + key + ' — ' + item.description : menuText());
});
add('listcmd', 'List all registered command names', async c => reply(c, Object.keys(commands).sort().map(x => cfg.prefix + x).join('  ')));
add('ping', 'Check bot response', async c => reply(c, '🦂 Pong! ' + (Date.now() - c.start) + ' ms'));
add('alive', 'Show bot status', async c => reply(c, '🦂 ' + cfg.name + ' is online.\nOwner: ' + cfg.owner + '\nUptime: ' + Math.floor(process.uptime()) + ' seconds'));
add('runtime', 'Show process uptime', async c => reply(c, '⏱️ Uptime: ' + Math.floor(process.uptime()) + ' seconds'));
add('time', 'Show current Zimbabwe time', async c => reply(c, new Intl.DateTimeFormat('en-ZW', { dateStyle: 'full', timeStyle: 'medium', timeZone: cfg.timezone }).format(new Date()) + ' (' + cfg.timezone + ')'));
add('date', 'Show today’s date in Zimbabwe', async c => reply(c, new Intl.DateTimeFormat('en-ZW', { dateStyle: 'full', timeZone: cfg.timezone }).format(new Date())));
add('owner', 'Send the PJAX owner contact card', async c => {
  const n = cfg.ownerNumbers[0];
  const vcard = 'BEGIN:VCARD\nVERSION:3.0\nFN:PJAX\nORG:ICEBACK MASTER TECH;PJAX-TECHNOLOGY\nTEL;type=CELL;type=VOICE;waid=' + n + ':+' + n + '\nEND:VCARD';
  await c.sock.sendMessage(c.jid, { contacts: { displayName: 'PJAX', contacts: [{ displayName: 'PJAX', vcard }] } }, { quoted: c.msg });
});
add('botinfo', 'Show bot identity', async c => {
  const { getSessionId } = require('../session');
  await reply(c, '🦂 ' + cfg.name + '\nDeveloper: ' + cfg.owner + '\nBrand: PJAX-TECHNOLOGY\nSession label: ' + getSessionId());
});
add('about', 'Show project information', async c => reply(c, '🦂 SCORPION MD BOT\nDeveloped by ICEBACK MASTER TECH\nPowered by PJAX-TECHNOLOGY.\nOriginal multi-purpose WhatsApp automation project.'));
add('creator', 'Show creator information', async c => reply(c, '👨‍💻 ICEBACK MASTER TECH\nTechnology brand: PJAX-TECHNOLOGY'));
add('aboutowner', 'Share the public creator profile', async c => commands.creator.handler(c));
add('repo', 'Open the public source repository', async c => reply(c, 'GitHub: https://github.com/iceback-dev/SCORPION-MD-BOT'));
add('pjax', 'Show PJAX technology projects', async c => reply(c, '🌐 PJAX-TECHNOLOGY\n• PJAX SOCIAL BOOST\n• PJAY MARKETPLACE\n• ICEBACK PITCH ORACLE'));
add('projects', 'List PJAX projects', async c => commands.pjax.handler(c));
add('socialboost', 'Show PJAX Social Boost project link', async c => reply(c, 'PJAX SOCIAL BOOST\nhttps://pjax-social-boost-iwpx-gsqecq0rr.vercel.app/dashboard'));
add('marketplace', 'Show PJAY Marketplace project name', async c => reply(c, '🛍️ PJAY MARKETPLACE — ONLINE BUSINESS\nPowered by PJAX-TECHNOLOGY.'));
add('ai', 'Explain AI provider setup status', async c => reply(c, '🤖 AI chat is not connected yet. Configure an AI provider API on your own deployment before using this command.'));
add('ask', 'Alias for AI assistant status', async c => commands.ai.handler(c));
add('calc', 'Calculate arithmetic: .calc (12+8)*3', async c => {
  try { await reply(c, '🧮 ' + c.args.join(' ') + ' = ' + safeCalc(c.args.join(' '))); }
  catch (e) { await reply(c, 'Calculation: ' + e.message); }
});
add('qr', 'Create a QR code from text or a URL', async c => {
  const value = c.args.join(' ').trim();
  if (!value || value.length > 700) return reply(c, 'Usage: ' + cfg.prefix + 'qr your text or URL (max 700 characters).');
  const url = 'https://api.qrserver.com/v1/create-qr-code/?size=400x400&data=' + encodeURIComponent(value);
  await c.sock.sendMessage(c.jid, { image: { url }, caption: '📱 QR code generated by SCORPION.' }, { quoted: c.msg });
});
add('vv', 'Reply to ordinary photo or video media to resend it; view-once media is not retrievable', async c => {
  const info = c.msg.message?.extendedTextMessage?.contextInfo ||
    c.msg.message?.imageMessage?.contextInfo ||
    c.msg.message?.videoMessage?.contextInfo;
  const quotedContent = info?.quotedMessage;
  if (!quotedContent || !info?.stanzaId) {
    return reply(c, '🦂 Reply to a normal photo or video with .vv. View-once media cannot be retrieved or resent.');
  }

  let media = quotedContent;
  for (let i = 0; i < 8; i++) {
    if (media.viewOnceMessage || media.viewOnceMessageV2 || media.viewOnceMessageV2Extension) {
      return reply(c, '🔒 This is view-once media. .vv cannot retrieve or resend it. Please ask the sender to share it again as a normal photo or video.');
    }
    const wrapped = media.ephemeralMessage?.message ||
      media.documentWithCaptionMessage?.message ||
      media.editedMessage?.message;
    if (!wrapped) break;
    media = wrapped;
  }

  if (media.viewOnceMessage || media.viewOnceMessageV2 || media.viewOnceMessageV2Extension) {
    return reply(c, '🔒 This is view-once media. .vv cannot retrieve or resend it. Please ask the sender to share it again as a normal photo or video.');
  }
  if (!media.imageMessage && !media.videoMessage) {
    return reply(c, '⚠️ Reply to an ordinary photo or video with .vv.');
  }

  try {
    const baileys = await import('@whiskeysockets/baileys');
    const pino = require('pino');
    const quoted = {
      key: {
        remoteJid: c.jid,
        id: info.stanzaId,
        participant: info.participant,
        fromMe: false
      },
      message: quotedContent
    };
    const buffer = await baileys.downloadMediaMessage(
      quoted, 'buffer', {},
      { logger: pino({ level: 'silent' }), reuploadRequest: c.sock.updateMediaMessage?.bind(c.sock) }
    );
    if (!buffer?.length) throw new Error('Downloaded media was empty.');

    if (media.imageMessage) {
      await c.sock.sendMessage(c.jid, {
        image: buffer,
        mimetype: media.imageMessage.mimetype || 'image/jpeg',
        caption: media.imageMessage.caption || ''
      }, { quoted: c.msg });
    } else {
      await c.sock.sendMessage(c.jid, {
        video: buffer,
        mimetype: media.videoMessage.mimetype || 'video/mp4',
        caption: media.videoMessage.caption || ''
      }, { quoted: c.msg });
    }
  } catch (error) {
    console.error('[vv]', error?.stack || error);
    await reply(c, '❌ I could not resend that media. It may be unavailable or no longer downloadable.');
  }
});
add('audiosticker', 'Reply to a picture or video: send a sticker-style image, then the original playable video when available', async c => {
  const info = c.msg.message?.extendedTextMessage?.contextInfo ||
    c.msg.message?.imageMessage?.contextInfo ||
    c.msg.message?.videoMessage?.contextInfo;
  const quotedContent = info?.quotedMessage;
  if (!quotedContent || !info?.stanzaId) {
    return reply(c, '🦂 Reply to a normal picture or video with .audiosticker. A picture has no audio track; a video can be sent again with its original sound.');
  }

  let media = quotedContent;
  for (let i = 0; i < 8; i++) {
    const wrapped = media.ephemeralMessage?.message ||
      media.documentWithCaptionMessage?.message ||
      media.editedMessage?.message;
    if (!wrapped) break;
    media = wrapped;
  }

  if (media.viewOnceMessage || media.viewOnceMessageV2 || media.viewOnceMessageV2Extension) {
    return reply(c, '🔒 View-once media cannot be processed by this command.');
  }

  const image = media.imageMessage;
  const video = media.videoMessage;
  if (!image && !video) {
    return reply(c, '⚠️ Reply to a normal picture or video. Audio-only messages are not supported by this command.');
  }

  try {
    const baileys = await import('@whiskeysockets/baileys');
    const pino = require('pino');
    const sharp = require('sharp');
    const quoted = {
      key: {
        remoteJid: c.jid,
        id: info.stanzaId,
        participant: info.participant,
        fromMe: false
      },
      message: quotedContent
    };

    let stickerSource;
    if (image) {
      stickerSource = await baileys.downloadMediaMessage(
        quoted, 'buffer', {},
        { logger: pino({ level: 'silent' }), reuploadRequest: c.sock.updateMediaMessage?.bind(c.sock) }
      );
    } else if (video.jpegThumbnail?.length) {
      stickerSource = Buffer.from(video.jpegThumbnail);
    }

    if (stickerSource?.length) {
      const sticker = await sharp(stickerSource, { failOn: 'none' })
        .rotate()
        .resize(512, 512, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
        .webp({ quality: 82, effort: 4 })
        .toBuffer();
      await c.sock.sendMessage(c.jid, { sticker }, { quoted: c.msg });
    }

    if (video) {
      const videoBuffer = await baileys.downloadMediaMessage(
        quoted, 'buffer', {},
        { logger: pino({ level: 'silent' }), reuploadRequest: c.sock.updateMediaMessage?.bind(c.sock) }
      );
      if (!videoBuffer?.length) throw new Error('Downloaded video was empty.');
      await c.sock.sendMessage(c.jid, {
        video: videoBuffer,
        mimetype: video.mimetype || 'video/mp4',
        caption: '🔊 Original video audio • Tap play to hear it\n🦂 SCORPION MD BOT'
      }, { quoted: c.msg });
      if (!stickerSource?.length) {
        await reply(c, 'ℹ️ WhatsApp did not provide a video thumbnail, so I sent the playable video with sound only.');
      }
    } else {
      await reply(c, '🔊 Picture sticker sent. WhatsApp pictures do not contain audio; send the sound as a separate audio message if you want it paired with this sticker.');
    }
  } catch (error) {
    console.error('[audiosticker]', error?.stack || error);
    await reply(c, '❌ I could not process that media. Try a normal downloadable picture or video.');
  }
});
add('shortlink', 'Shorten a public URL', async c => {
  const value = c.args[0] || '';
  let u;
  try { u = new URL(value); } catch { return reply(c, 'Usage: ' + cfg.prefix + 'shortlink https://example.com'); }
  if (!['http:', 'https:'].includes(u.protocol)) return reply(c, 'Only HTTP and HTTPS links are supported.');
  const r = await fetch('https://tinyurl.com/api-create.php?url=' + encodeURIComponent(u.toString()), { signal: AbortSignal.timeout(12000) });
  const short = (await r.text()).trim();
  if (!r.ok || !short.startsWith('https://')) return reply(c, 'Short-link service is temporarily unavailable.');
  await reply(c, '🔗 ' + short);
});
add('wiki', 'Search Wikipedia: .wiki topic', async c => {
  const q = c.args.join(' ').trim();
  if (!q) return reply(c, 'Usage: ' + cfg.prefix + 'wiki topic');
  const data = await getJson('https://en.wikipedia.org/api/rest_v1/page/summary/' + encodeURIComponent(q.replace(/ /g, '_')));
  await reply(c, '📚 ' + data.title + '\n' + (data.extract || 'No summary available.') .slice(0, 3000) + (data.content_urls?.desktop?.page ? '\n\n' + data.content_urls.desktop.page : ''));
});
add('define', 'Look up an English word definition', async c => {
  const word = c.args[0];
  if (!word) return reply(c, 'Usage: ' + cfg.prefix + 'define word');
  const data = await getJson('https://api.dictionaryapi.dev/api/v2/entries/en/' + encodeURIComponent(word));
  const meanings = (data[0]?.meanings || []).slice(0, 3).map(m => m.partOfSpeech + ': ' + (m.definitions?.[0]?.definition || '')).join('\n');
  await reply(c, '📖 ' + data[0].word + '\n' + meanings);
});
add('joke', 'Get a clean joke', async c => {
  const d = await getJson('https://official-joke-api.appspot.com/jokes/random');
  await reply(c, '😄 ' + d.setup + '\n' + d.punchline);
});
add('quote', 'Get an inspirational quote', async c => {
  const d = await getJson('https://zenquotes.io/api/random');
  await reply(c, '💡 ' + d[0].q + '\n— ' + d[0].a);
});
add('fact', 'Get a random fact', async c => {
  const d = await getJson('https://uselessfacts.jsph.pl/api/v2/facts/random?language=en');
  await reply(c, '🧠 ' + d.text);
});
add('weather', 'Get current weather: .weather Harare', async c => {
  const place = c.args.join(' ').trim();
  if (!place) return reply(c, 'Usage: ' + cfg.prefix + 'weather Harare');
  const geo = await getJson('https://geocoding-api.open-meteo.com/v1/search?count=1&language=en&name=' + encodeURIComponent(place));
  const loc = geo.results?.[0];
  if (!loc) return reply(c, 'Location not found. Try a nearby city name.');
  const w = await getJson('https://api.open-meteo.com/v1/forecast?current=temperature_2m,relative_humidity_2m,apparent_temperature,wind_speed_10m&timezone=auto&latitude=' + loc.latitude + '&longitude=' + loc.longitude);
  const x = w.current;
  await reply(c, '🌦️ ' + loc.name + ', ' + (loc.country || '') + '\nTemperature: ' + x.temperature_2m + '°C\nFeels like: ' + x.apparent_temperature + '°C\nHumidity: ' + x.relative_humidity_2m + '%\nWind: ' + x.wind_speed_10m + ' km/h');
});
add('currency', 'Convert currencies: .currency 10 USD ZAR', async c => {
  const amount = Number(c.args[0]), from = (c.args[1] || '').toUpperCase(), to = (c.args[2] || '').toUpperCase();
  if (!Number.isFinite(amount) || amount <= 0 || !/^[A-Z]{3}$/.test(from) || !/^[A-Z]{3}$/.test(to)) return reply(c, 'Usage: ' + cfg.prefix + 'currency 10 USD ZAR');
  const d = await getJson('https://api.frankfurter.app/latest?amount=' + amount + '&from=' + from + '&to=' + to);
  await reply(c, '💱 ' + amount + ' ' + from + ' = ' + d.rates[to] + ' ' + to + '\nRate date: ' + d.date);
});
add('translate', 'Translate text: .translate en|sn|Hello', async c => {
  const raw = c.args.join(' ');
  const parts = raw.split('|');
  if (parts.length < 3) return reply(c, 'Usage: ' + cfg.prefix + 'translate en|sn|Hello there');
  const pair = parts[0].trim() + '|' + parts[1].trim();
  const d = await getJson('https://api.mymemory.translated.net/get?q=' + encodeURIComponent(parts.slice(2).join('|')) + '&langpair=' + encodeURIComponent(pair));
  await reply(c, '🌍 ' + d.responseData.translatedText + '\nTranslation service: MyMemory');
});
add('groupinfo', 'Show group details', async c => {
  const m = await group(c); if (!m) return;
  const admins = m.participants.filter(p => p.admin).length;
  await reply(c, '👥 ' + m.subject + '\nMembers: ' + m.participants.length + '\nAdmins: ' + admins + '\nDescription: ' + (m.desc || 'Not set'));
});
add('admins', 'Tag group admins', async c => {
  const m = await group(c); if (!m) return;
  const a = m.participants.filter(p => p.admin);
  await c.sock.sendMessage(c.jid, { text: '👑 Group admins:\n' + a.map(p => '@' + p.id.split('@')[0]).join('\n'), mentions: a.map(p => p.id) }, { quoted: c.msg });
});
add('tagall', 'Mention all group participants', async c => {
  const m = await group(c); if (!m) return;
  const ids = m.participants.map(p => p.id);
  await c.sock.sendMessage(c.jid, { text: '📢 ' + (c.args.join(' ') || 'Attention everyone') + '\n' + ids.map(x => '@' + x.split('@')[0]).join(' '), mentions: ids }, { quoted: c.msg });
});
add('hidetag', 'Send a message mentioning all group members', async c => {
  const m = await group(c); if (!m) return;
  const ids = m.participants.map(p => p.id);
  await c.sock.sendMessage(c.jid, { text: c.args.join(' ') || '📢 Attention group', mentions: ids }, { quoted: c.msg });
});
add('poll', 'Create a group poll: .poll question | option 1 | option 2', async c => {
  if (!isGroup(c)) return reply(c, 'Polls can be created in groups.');
  const p = c.args.join(' ').split('|').map(x => x.trim()).filter(Boolean);
  if (p.length < 3 || p.length > 13) return reply(c, 'Usage: .poll Question | Option 1 | Option 2 (up to 12 options)');
  await c.sock.sendMessage(c.jid, { poll: { name: p[0], values: p.slice(1), selectableCount: 1 } }, { quoted: c.msg });
});
add('promote', 'Promote a replied or tagged member (admin only)', async c => {
  const m = await group(c); if (!m || !(await requireGroupAdmin(c, m))) return;
  const target = c.msg.message?.extendedTextMessage?.contextInfo?.mentionedJid?.[0] || c.msg.message?.extendedTextMessage?.contextInfo?.participant;
  if (!target) return reply(c, 'Tag a member or reply to their message.');
  await c.sock.groupParticipantsUpdate(c.jid, [target], 'promote'); await reply(c, '✅ Admin role updated.');
});
add('demote', 'Remove admin role from a member (admin only)', async c => {
  const m = await group(c); if (!m || !(await requireGroupAdmin(c, m))) return;
  const target = c.msg.message?.extendedTextMessage?.contextInfo?.mentionedJid?.[0] || c.msg.message?.extendedTextMessage?.contextInfo?.participant;
  if (!target) return reply(c, 'Tag a member or reply to their message.');
  await c.sock.groupParticipantsUpdate(c.jid, [target], 'demote'); await reply(c, '✅ Admin role updated.');
});
add('kick', 'Remove a tagged or replied member (admin only)', async c => {
  const m = await group(c); if (!m || !(await requireGroupAdmin(c, m))) return;
  const target = c.msg.message?.extendedTextMessage?.contextInfo?.mentionedJid?.[0] || c.msg.message?.extendedTextMessage?.contextInfo?.participant;
  if (!target) return reply(c, 'Tag a member or reply to their message.');
  await c.sock.groupParticipantsUpdate(c.jid, [target], 'remove'); await reply(c, '✅ Group membership updated.');
});
add('open', 'Allow all members to send messages (admin only)', async c => {
  const m = await group(c); if (!m || !(await requireGroupAdmin(c, m))) return;
  await c.sock.groupSettingUpdate(c.jid, 'not_announcement'); await reply(c, '🔓 Group is open.');
});
add('close', 'Set group to admins-only messaging (admin only)', async c => {
  const m = await group(c); if (!m || !(await requireGroupAdmin(c, m))) return;
  await c.sock.groupSettingUpdate(c.jid, 'announcement'); await reply(c, '🔒 Group is now admins-only.');
});
add('setsubject', 'Change group subject (admin only)', async c => {
  const m = await group(c); if (!m || !(await requireGroupAdmin(c, m))) return;
  const value = c.args.join(' ').trim(); if (!value) return reply(c, 'Usage: .setsubject New group name');
  await c.sock.groupUpdateSubject(c.jid, value); await reply(c, '✅ Group name updated.');
});
add('setdesc', 'Change group description (admin only)', async c => {
  const m = await group(c); if (!m || !(await requireGroupAdmin(c, m))) return;
  const value = c.args.join(' ').trim(); if (!value) return reply(c, 'Usage: .setdesc New description');
  await c.sock.groupUpdateDescription(c.jid, value); await reply(c, '✅ Group description updated.');
});
add('ownerstatus', 'Show configured deployment owners', async c => reply(c, '🔐 Configured owner numbers: ' + cfg.ownerNumbers.map(n => '+' + n).join(', ')), true);
add('pair', 'Open the protected SCORPION pairing portal', async c => reply(c, '🦂 SCORPION CONNECT\n' + (process.env.PUBLIC_BASE_URL || 'Open your Heroku app URL') + '\nOnly configured owner numbers can pair. Keep pairing codes private.'), true);
add('restart', 'Restart the bot process', async c => {
  await reply(c, '♻️ Restarting SCORPION…');
  setTimeout(() => process.exit(0), 1000);
}, true);

// Register the compatible Sila-inspired command pack without replacing core pairing logic.
Object.assign(commands, require('./sila'));

async function dispatch(c) {
  const item = commands[c.command];
  if (!item) return;
  const senderNumber = digits(c.sender);
  c.isOwner = cfg.ownerNumbers.includes(senderNumber);
  if (item.ownerOnly && !c.isOwner) return reply(c, '🔒 Owner only.');
  return item.handler(c);
}
module.exports = { commands, dispatch };
