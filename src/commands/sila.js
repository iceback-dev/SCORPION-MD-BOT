const cfg = require('../config');

async function reply(c, value) {
  return c.sock.sendMessage(c.jid, { text: String(value) }, { quoted: c.msg });
}
async function json(url, headers = {}) {
  const response = await fetch(url, {
    headers: { 'user-agent': 'SCORPION-MD-BOT/1.3', accept: 'application/json', ...headers },
    signal: AbortSignal.timeout(15000)
  });
  if (!response.ok) throw new Error('Provider returned HTTP ' + response.status);
  return response.json();
}
function argText(c) { return c.args.join(' ').trim(); }
function envStatus(name) { return process.env[name] ? 'configured' : 'needs API key'; }

const commands = {};
function add(name, description, handler) {
  commands[name] = { description, handler, ownerOnly: false };
}

add('providers', 'List Sila-inspired service providers and their setup status', async c => {
  const lines = [
    '🦂 SCORPION • SERVICE PROVIDERS',
    '',
    'READY WITHOUT API KEY',
    '• Open-Meteo — weather and geocoding',
    '• Wikipedia — knowledge summaries',
    '• DictionaryAPI — word definitions',
    '• Frankfurter — currency rates',
    '• MyMemory — text translation',
    '• Official Joke API — clean jokes',
    '• ZenQuotes — inspirational quotes',
    '• UselessFacts — general facts',
    '• GitHub REST — public profiles and repositories',
    '• npm Registry — package information',
    '• Wikimedia Commons — public image search',
    '• QRServer — QR generation',
    '',
    'OPTIONAL API-KEY PROVIDERS',
    '• OpenAI-compatible AI: ' + envStatus('AI_API_KEY'),
    '• NewsAPI: ' + envStatus('NEWS_API_KEY'),
    '• TMDB movies: ' + envStatus('TMDB_API_KEY'),
    '',
    'Keys are configured privately in Heroku Config Vars. Never send keys in chat.',
    'Use .provider <name> for setup details.'
  ];
  await reply(c, lines.join('\n'));
});

add('provider', 'Show details for an available provider: .provider ai', async c => {
  const name = (c.args[0] || '').toLowerCase();
  const info = {
    ai: 'AI_API_KEY, optional AI_BASE_URL and AI_MODEL. Uses an OpenAI-compatible chat-completions endpoint.',
    news: 'NEWS_API_KEY. Uses NewsAPI top-headlines/search endpoint.',
    movie: 'TMDB_API_KEY. Uses The Movie Database search API.',
    weather: 'Open-Meteo geocoding and forecast. No key required.',
    github: 'GitHub public REST API. No key required for basic profile/repository lookups.',
    npm: 'npm public registry. No key required.',
    translate: 'MyMemory translation API. No key required; public-service limits apply.',
    currency: 'Frankfurter exchange-rate API. No key required.'
  };
  await reply(c, info[name] || 'Available: ai, news, movie, weather, github, npm, translate, currency. Use .providers for the full list.');
});

add('github', 'Look up a public GitHub user: .github username', async c => {
  const user = c.args[0];
  if (!user || !/^[A-Za-z0-9-]{1,39}$/.test(user)) return reply(c, 'Usage: ' + cfg.prefix + 'github username');
  const d = await json('https://api.github.com/users/' + encodeURIComponent(user));
  await reply(c, '🐙 GITHUB PROFILE\n' + d.name + ' (@' + d.login + ')\nBio: ' + (d.bio || 'Not provided') + '\nPublic repos: ' + d.public_repos + '\nFollowers: ' + d.followers + '\nLocation: ' + (d.location || 'Not provided') + '\n' + d.html_url);
});

add('githubrepo', 'Look up a public GitHub repository: .githubrepo owner/repo', async c => {
  const name = c.args[0] || '';
  if (!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(name)) return reply(c, 'Usage: ' + cfg.prefix + 'githubrepo owner/repo');
  const d = await json('https://api.github.com/repos/' + name.split('/').map(encodeURIComponent).join('/'));
  await reply(c, '📦 ' + d.full_name + '\n' + (d.description || 'No description') + '\nLanguage: ' + (d.language || 'Not listed') + '\nStars: ' + d.stargazers_count + '\nForks: ' + d.forks_count + '\n' + d.html_url);
});

add('npm', 'Get npm package information: .npm package-name', async c => {
  const name = c.args[0];
  if (!name || name.length > 180) return reply(c, 'Usage: ' + cfg.prefix + 'npm package-name');
  const d = await json('https://registry.npmjs.org/' + encodeURIComponent(name));
  const version = d['dist-tags']?.latest || 'unknown';
  const current = d.versions?.[version] || {};
  await reply(c, '📦 NPM PACKAGE\n' + d.name + '\nLatest: ' + version + '\nDescription: ' + (current.description || d.description || 'Not provided') + '\nLicense: ' + (current.license || 'Not listed') + '\n' + (d.homepage || 'https://www.npmjs.com/package/' + encodeURIComponent(name)));
});

add('npmsearch', 'Search npm packages: .npmsearch query', async c => {
  const q = argText(c);
  if (!q) return reply(c, 'Usage: ' + cfg.prefix + 'npmsearch query');
  const d = await json('https://registry.npmjs.org/-/v1/search?size=5&text=' + encodeURIComponent(q));
  const lines = (d.objects || []).map((x, i) => (i + 1) + '. ' + x.package.name + ' — ' + (x.package.description || 'No description') + '\n' + x.package.links?.npm);
  await reply(c, '🔎 NPM SEARCH\n' + (lines.join('\n\n') || 'No packages found.'));
});

add('news', 'Search current headlines: .news topic (requires NEWS_API_KEY)', async c => {
  const q = argText(c);
  if (!q) return reply(c, 'Usage: ' + cfg.prefix + 'news topic');
  const key = process.env.NEWS_API_KEY;
  if (!key) return reply(c, '📰 News provider is not configured. Add NEWS_API_KEY privately in Heroku Config Vars.');
  const d = await json('https://newsapi.org/v2/everything?q=' + encodeURIComponent(q) + '&pageSize=5&sortBy=publishedAt&language=en&apiKey=' + encodeURIComponent(key));
  const lines = (d.articles || []).map((x, i) => (i + 1) + '. ' + x.title + '\n' + (x.source?.name || 'News source') + ' • ' + (x.url || ''));
  await reply(c, '📰 NEWS RESULTS\n' + (lines.join('\n\n') || 'No articles found.'));
});

add('movie', 'Search movie information: .movie title (requires TMDB_API_KEY)', async c => {
  const q = argText(c);
  if (!q) return reply(c, 'Usage: ' + cfg.prefix + 'movie title');
  const key = process.env.TMDB_API_KEY;
  if (!key) return reply(c, '🎬 Movie provider is not configured. Add TMDB_API_KEY privately in Heroku Config Vars.');
  const d = await json('https://api.themoviedb.org/3/search/movie?query=' + encodeURIComponent(q) + '&include_adult=false&language=en-US&page=1', { Authorization: 'Bearer ' + key });
  const lines = (d.results || []).slice(0, 5).map((x, i) => (i + 1) + '. ' + x.title + ' (' + (x.release_date || 'date unknown') + ')\n' + (x.overview || 'No summary available.'));
  await reply(c, '🎬 MOVIE SEARCH\n' + (lines.join('\n\n') || 'No results found.'));
});

add('ai', 'Ask the configured AI provider: .ai your question', async c => {
  const prompt = argText(c);
  if (!prompt) return reply(c, 'Usage: ' + cfg.prefix + 'ai your question');
  const key = process.env.AI_API_KEY;
  if (!key) return reply(c, '🤖 AI provider is not configured. Add AI_API_KEY privately in Heroku Config Vars.');
  const base = (process.env.AI_BASE_URL || 'https://api.openai.com/v1').replace(/\/+$/, '');
  const model = process.env.AI_MODEL || 'gpt-4o-mini';
  const d = await json(base + '/chat/completions', {
    'content-type': 'application/json',
    Authorization: 'Bearer ' + key,
    // The request body is supplied below by the provider-specific fetch call.
  }).catch(() => null);
  // Use a direct POST so provider errors can be handled without exposing credentials.
  const response = await fetch(base + '/chat/completions', {
    method: 'POST',
    headers: { 'content-type': 'application/json', Authorization: 'Bearer ' + key },
    body: JSON.stringify({
      model,
      messages: [
        { role: 'system', content: 'You are the helpful assistant inside SCORPION MD BOT. Keep replies safe, respectful, and concise.' },
        { role: 'user', content: prompt }
      ],
      temperature: 0.7,
      max_tokens: 700
    }),
    signal: AbortSignal.timeout(30000)
  });
  if (!response.ok) throw new Error('AI provider returned HTTP ' + response.status);
  const result = await response.json();
  const answer = result.choices?.[0]?.message?.content;
  await reply(c, answer || 'The AI provider returned an empty response.');
});

add('getimage', 'Search public Wikimedia Commons images: .getimage topic', async c => {
  const q = argText(c);
  if (!q) return reply(c, 'Usage: ' + cfg.prefix + 'getimage topic');
  const d = await json('https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch=' + encodeURIComponent(q) + '&gsrnamespace=6&gsrlimit=5&prop=imageinfo&iiprop=url&iiurlwidth=900&format=json&origin=*');
  const pages = Object.values(d.query?.pages || {});
  const image = pages.find(p => p.imageinfo?.[0]?.thumburl || p.imageinfo?.[0]?.url);
  if (!image) return reply(c, 'No public image results found.');
  const url = image.imageinfo[0].thumburl || image.imageinfo[0].url;
  await c.sock.sendMessage(c.jid, { image: { url }, caption: '🖼️ ' + image.title.replace(/^File:/, '') + '\nSource: Wikimedia Commons' }, { quoted: c.msg });
});

add('ginfo', 'Alias for group information', async c => {
  const { commands: core } = require('./core');
  return core.groupinfo.handler(c);
});

add('jid', 'Show the current chat identifier', async c => {
  await reply(c, 'Chat type: ' + (String(c.jid).endsWith('@g.us') ? 'Group' : 'Private') + '\nChat ID: ' + c.jid);
});

module.exports = commands;
