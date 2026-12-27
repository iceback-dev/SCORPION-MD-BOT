# 🦂 SCORPION MD BOT — Stage 2

**Owner:** ICEBACK MASTER TECH  
**Brand:** PJAX-TECHNOLOGY

## Pairing portal
Open the deployed app's HTTPS root URL. Enter the private PAIR_API_TOKEN and one of the configured owner numbers. Generate the code, then enter it in WhatsApp > Linked Devices > Link a device > Link with phone number.

The API only accepts OWNER_NUMBERS, requires a bearer token of at least 32 characters, applies IP throttling, and never returns QR codes. Never publish the token or pairing code.

## Stage 2 routes
- GET / — SCORPION CONNECT portal
- GET /health — health check
- GET /api/status — connection state and SCORPION session label
- POST /api/pair — owner-only pairing code request

## Environment variables
Set these in your host dashboard:
- OWNER_NUMBERS=263717305132,263788848481
- PAIR_API_TOKEN=a unique random secret of at least 32 characters
- SESSION_DIR=/data/scorpion-session
- PORT=3000 (or the port assigned by the host)
- PUBLIC_BASE_URL=your deployed HTTPS URL

## Heroku
The Procfile starts a web process. Add Config Vars in Heroku. Heroku dyno filesystems are ephemeral, so the current local Baileys auth files and SCORPION session label can be lost on restart/redeploy. This release does not claim durable Heroku sessions. A separately implemented encrypted external auth-state adapter is required for reliable persistence. Run one process per WhatsApp session.

## Koyeb
Create a Web Service from this GitHub repository, build with npm install, run with npm start, and expose the PORT as an HTTP port. Attach a persistent volume mounted at /data and set SESSION_DIR=/data/scorpion-session. Use one instance for each WhatsApp session.

## Session identifier and security
A random SCORPION-XXXX-XXXX-XXXX session label is generated once and saved beside the Baileys auth state. It is an identifier, not the authentication secret. The Baileys auth files are not encrypted by this stage; restrict filesystem access and backups. Do not share session files, pairing codes, or API tokens.

## Commands
.menu, .tagmenu, .fullmenu, .help, .ping, .alive, .runtime, .owner, .botinfo, .aboutowner, .ai, .ask, .groupinfo, .tagall, .hidetag, .pair, .restart
