# 🦂 SCORPION MD BOT — Stage 2

**Owner:** ICEBACK MASTER TECH  
**Brand:** PJAX-TECHNOLOGY

## Pairing portal
Deploy the app and open its HTTPS root URL. Enter one of the configured owner numbers and generate the code. Then enter it in WhatsApp > Linked Devices > Link a device > Link with phone number.

No PAIR_API_TOKEN or other deployment secret is required. Pairing requests are restricted to OWNER_NUMBERS and rate-limited by IP. Keep generated pairing codes private.

## Stage 2 routes
- GET / — SCORPION CONNECT portal
- GET /health — health check
- GET /api/status — connection state and SCORPION session label
- POST /api/pair — owner-number-restricted pairing code request

## Environment variables
- OWNER_NUMBERS=263717305132,263788848481
- SESSION_DIR=/data/scorpion-session
- PORT=3000 (or the port assigned by the host)
- PUBLIC_BASE_URL=your deployed HTTPS URL

## Heroku
The Procfile starts the web process. Connect this repository and deploy; no pairing token is required. Heroku dyno filesystems are ephemeral, so local Baileys auth files can be lost on restart/redeploy. Reliable persistence requires an external persistent auth-state store. Run only one process for one WhatsApp session.

## Koyeb
Create a Web Service from this GitHub repository, build with npm install, run with npm start, and expose the PORT as an HTTP port. Attach a persistent volume mounted at /data and set SESSION_DIR=/data/scorpion-session. Use one instance per WhatsApp session.

## Session identifier and security
A random SCORPION-prefixed session label is generated and saved beside the Baileys auth state. It is an identifier, not an authentication secret. Baileys auth files are not encrypted by this stage; restrict filesystem access and backups. The pairing endpoint does not require a token, but it only accepts configured owner numbers and has basic IP rate limiting.

## Commands
.menu, .tagmenu, .fullmenu, .help, .ping, .alive, .runtime, .owner, .botinfo, .aboutowner, .ai, .ask, .groupinfo, .tagall, .hidetag, .pair, .restart
