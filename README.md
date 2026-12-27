# 🦂 SCORPION MD BOT

**Bot:** SCORPION MD BOT  
**Owner:** ICEBACK MASTER TECH  
**Technology brand:** PJAX-TECHNOLOGY

A WhatsApp multi-device starter with a Sila-MD-inspired category menu, image/audio menu media, PJAX owner contact card, command router, and Heroku/Koyeb deployment manifests.

## Starter commands
.menu, .help, .ping, .alive, .runtime, .owner, .botinfo, .aboutowner, .ai, .ask, .groupinfo, .tagall, .hidetag, .pair, .restart

## Setup
Use Node.js 20+. Run npm install, copy .env.example to .env, set owner numbers, then run npm start and scan the QR using an account you own.

## Menu media
Image: https://files.catbox.moe/lgp3fz.png  
Audio: https://files.catbox.moe/sxnp0p.mp3  
.menu sends the image/menu followed by the audio.

## Hosting
Heroku: connect this repo, set variables from .env.example in Config Vars, and deploy the worker in Procfile.
Koyeb: connect this GitHub repository in the Koyeb dashboard, choose a Worker service, set the build command to npm install and the run command to npm start, then add the environment variables from .env.example. Koyeb supports GitHub-driven service deployments and Worker services; configure the service in the dashboard rather than relying on an unverified manifest.

## Session warning
This starter stores Baileys auth in SESSION_DIR. Heroku dyno filesystems are ephemeral, so a restart/redeploy can lose the session. Durable encrypted database or persistent-volume storage is still required for reliable production sessions. Run only one active worker per WhatsApp session.

## Security and attribution
Never commit .env, session files, pairing codes, or API keys. Pair only accounts you own or administer. The menu layout is a fresh implementation inspired by the supplied reference. If third-party source code is incorporated later, preserve its license and notices; this project does not hide another author's work.
