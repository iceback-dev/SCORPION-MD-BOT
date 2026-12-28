# 🦂 SCORPION MD BOT

**Owner:** ICEBACK MASTER TECH  
**Technology brand:** PJAX-TECHNOLOGY

[![Deploy](https://www.herokucdn.com/deploy/button.svg)](https://www.heroku.com/deploy?template=https://github.com/iceback-dev/SCORPION-MD-BOT)

## Live SCORPION CONNECT portal

**Pair Now:** https://scorpionbot-64d060c884a5.herokuapp.com/

**Fork this repository:** https://github.com/iceback-dev/SCORPION-MD-BOT/fork

**Deploy your own Heroku app:** https://www.heroku.com/deploy?template=https://github.com/iceback-dev/SCORPION-MD-BOT

Each person should deploy a separate Heroku app and pair only their own/authorized WhatsApp account. The live portal link above is the current shared deployment, not a personal app URL.

## Heroku deployment
1. Open the Heroku deploy button above.
2. Sign in to Heroku and choose an app name.
3. Review the configured environment values and click Deploy.
4. When the build finishes, open the app URL to reach SCORPION CONNECT.
5. Open your own deployed app URL and tap **Pair Now**. Enter an authorized number and request a pairing code.
6. On the phone for that account, open WhatsApp > Linked Devices > Link a device > Link with phone number, then enter the code.
7. Keep the app's web dyno running. Open the app URL again whenever you need the portal.

No PAIR_API_TOKEN is required. Pairing is restricted to OWNER_NUMBERS and rate-limited by IP. A session reference is not an authentication credential. Never paste or share WhatsApp auth files, credential strings, QR codes, or pairing codes.

## Heroku configuration
- OWNER_NUMBERS=263717305132,263788848481
- OWNER_NAME=ICEBACK MASTER TECH
- BOT_NAME=SCORPION MD BOT
- PREFIX=.
- SESSION_DIR=.auth_info
- BOT_IMAGE_URL=https://files.catbox.moe/lgp3fz.png
- BOT_SONG_URL=https://files.catbox.moe/sxnp0p.mp3

Heroku's dyno filesystem is ephemeral. This repository currently stores Baileys authentication files locally, so a restart, dyno replacement, or redeploy can require pairing again. This deployment is suitable for an initial test, not a promise of durable WhatsApp sessions. A production-ready session store needs an encrypted external persistence adapter before relying on it.

## Web routes
- GET / — SCORPION CONNECT pairing page
- GET /health — health check
- GET /api/status — bot connection state and SCORPION session label
- POST /api/pair — owner-number-restricted pairing code request

## Sila-inspired commands and providers

This project includes an original compatible command pack inspired by common features in the public Sila MD project. It is not a wholesale copy of another bot. Added commands include `.providers`, `.provider`, `.github`, `.githubrepo`, `.npm`, `.npmsearch`, `.news`, `.movie`, `.getimage`, `.ginfo`, and `.jid`. The existing `.ai` and `.ask` commands now use an optional OpenAI-compatible provider.

Provider services include Open-Meteo, Wikipedia, DictionaryAPI, Frankfurter, MyMemory, Official Joke API, ZenQuotes, UselessFacts, GitHub REST, npm Registry, Wikimedia Commons, QRServer, and optional AI, NewsAPI, and TMDB integrations. Optional keys must be added privately as Heroku Config Vars: `AI_API_KEY`, `AI_BASE_URL`, `AI_MODEL`, `NEWS_API_KEY`, and `TMDB_API_KEY`. Never put credentials in chat or commit them to GitHub.

## Current command set
.menu, .tagmenu, .fullmenu, .help, .ping, .alive, .runtime, .owner, .botinfo, .aboutowner, .ai, .ask, .groupinfo, .tagall, .hidetag, .pair, .restart

## Safety and operation
Use only a WhatsApp account you own or are authorized to link. Keep pairing codes and Baileys auth files private. The bot uses the unofficial Baileys WhatsApp Web interface; WhatsApp may change compatibility or apply its platform rules.
