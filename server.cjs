'use strict';
/**
 * Trận Chiến 2 Vị Thần — Standalone Source Studio Server (Windows & macOS).
 * Serves plain source files from ./game directly with OBS 1080x1920 /stage/,
 * TikFinity WebSocket connector, settings persistence, and test simulator.
 */
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { WebSocketServer, WebSocket: WebSocketClient } = require('ws');

const HOST = '127.0.0.1';
const BASE_PORT = Number(process.env.PORT || process.env.OCG_PORT) || 43218;
const ROOT_DIR = __dirname;
const GAME_DIR = path.join(ROOT_DIR, 'game');
const CORE_DIR = path.join(ROOT_DIR, 'core');
const USER_DATA_DIR = path.join(ROOT_DIR, 'user-data');
const SETTINGS_FILE = path.join(USER_DATA_DIR, 'settings.json');
const GAME_ID = 'tran-chien-2-vi-than';

fs.mkdirSync(USER_DATA_DIR, { recursive: true });

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.htm': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.gltf': 'model/gltf+json',
  '.glb': 'model/gltf-binary',
  '.bin': 'application/octet-stream',
  '.wasm': 'application/wasm',
  '.hdr': 'application/octet-stream',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.m4a': 'audio/mp4',
  '.ogg': 'audio/ogg',
  '.webm': 'video/webm',
  '.mp4': 'video/mp4',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
};

const CSP = [
  "default-src 'self' data: blob: https:",
  "script-src 'self' 'unsafe-inline' 'unsafe-eval' 'wasm-unsafe-eval' blob:",
  "style-src 'self' 'unsafe-inline'",
  "connect-src 'self' ws://127.0.0.1:* ws://localhost:* data: blob: https:",
  "img-src 'self' data: blob: https:",
  "media-src 'self' data: blob:",
  "font-src 'self' data: blob:",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "frame-ancestors 'self'",
].join('; ');

function loadGameMeta() {
  const raw = JSON.parse(fs.readFileSync(path.join(GAME_DIR, 'game.json'), 'utf8'));
  let rules = { chatKeywords: [], giftBands: [], socialActions: {}, demoTickMs: 900 };
  const rulesPath = path.join(GAME_DIR, 'rules.json');
  if (fs.existsSync(rulesPath)) {
    try { rules = { ...rules, ...JSON.parse(fs.readFileSync(rulesPath, 'utf8')) }; } catch {}
  }
  return {
    id: GAME_ID,
    name: String(raw.name || 'Trận Chiến 2 Vị Thần'),
    version: String(raw.version || '1.1.0'),
    tagline: String(raw.tagline || ''),
    description: String(raw.description || ''),
    page: String(raw.page || 'index.html').replace(/^\/+/, ''),
    inject: Array.isArray(raw.inject) ? raw.inject.map(String) : [],
    actions: Array.isArray(raw.actions) ? raw.actions : [],
    roster: raw.roster && typeof raw.roster === 'object' ? raw.roster : {},
    settings: Array.isArray(raw.settings) ? raw.settings : [],
    commands: Array.isArray(raw.commands) ? raw.commands : [],
    rules,
  };
}

const gameMeta = loadGameMeta();
let savedSettings = {};
try {
  if (fs.existsSync(SETTINGS_FILE)) {
    savedSettings = JSON.parse(fs.readFileSync(SETTINGS_FILE, 'utf8')) || {};
  }
} catch {
  savedSettings = {};
}

function persistSettings() {
  try {
    const tmp = `${SETTINGS_FILE}.tmp.${process.pid}`;
    fs.writeFileSync(tmp, JSON.stringify(savedSettings, null, 2), 'utf8');
    fs.renameSync(tmp, SETTINGS_FILE);
  } catch {}
}

function effectiveSettings() {
  const out = {};
  for (const s of (gameMeta.settings || [])) {
    let def = s.default;
    if ((s.key === 'lang' || s.key === 'language') && Array.isArray(s.options) && s.options.some((o) => o.value === 'vi')) {
      def = 'vi';
    }
    out[s.key] = def;
  }
  if (savedSettings && typeof savedSettings === 'object') Object.assign(out, savedSettings);
  return out;
}

function injectIntoGameHtml(html) {
  const bootJson = JSON.stringify(gameMeta).replace(/</g, '\\u003c');
  const savedJson = JSON.stringify(effectiveSettings()).replace(/</g, '\\u003c');
  const headInsert = `<script>window.__OFFLINE_GAME__=${bootJson};window.__OFFLINE_SAVED_SETTINGS__=${savedJson};</script>\n<script src="/core/audio.js"></script>\n`;
  let out = /<head[^>]*>/i.test(html)
    ? html.replace(/<head[^>]*>/i, (m) => `${m}\n${headInsert}`)
    : headInsert + html;

  const tailScripts = [];
  if (!out.includes('src="/core/bridge.js"')) tailScripts.push('<script src="/core/bridge.js"></script>');
  for (const src of (gameMeta.inject || [])) {
    const clean = String(src).replace(/^!/, '');
    if (out.includes(`src="${clean}"`)) continue;
    const mapped = clean.startsWith('/game/') ? `/play/${gameMeta.id}/${clean.slice(6)}` : clean;
    tailScripts.push(`<script src="${mapped}"></script>`);
  }
  if (tailScripts.length) {
    const joined = tailScripts.join('\n');
    const idx = out.toLowerCase().lastIndexOf('</body>');
    out = idx >= 0 ? `${out.slice(0, idx)}${joined}\n${out.slice(idx)}` : `${out}\n${joined}`;
  }
  return Buffer.from(out, 'utf8');
}

function buildObsStageHtml() {
  return `<!doctype html>
<html lang="vi">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=1080,height=1920,initial-scale=1">
<title>OBS Stage 1080x1920 — ${gameMeta.name}</title>
<style>
  html,body{margin:0;padding:0;width:100vw;height:100vh;overflow:hidden;background:transparent;display:flex;align-items:center;justify-content:center}
  iframe{border:0;width:1080px;height:1920px;transform-origin:center center;background:transparent}
</style>
</head>
<body>
<iframe id="stageFrame" src="/play/${gameMeta.id}/${gameMeta.page}" allow="autoplay"></iframe>
<script>
  const frame = document.getElementById('stageFrame');
  function fit() {
    const s = Math.min(window.innerWidth / 1080, window.innerHeight / 1920);
    frame.style.transform = 'scale(' + (s > 0 ? s : 1) + ')';
  }
  window.addEventListener('resize', fit);
  fit();
</script>
</body>
</html>`;
}

// ---- SSRF-safe TikTok Avatar Proxy ----
const ALLOWED_AVATAR_HOSTS = [
  '.tiktokcdn.com', '.tiktokcdn-us.com', '.tiktokcdn-eu.com',
  '.tiktokv.com', '.ibytedtos.com', '.muscdn.com', '.byteimg.com', '.ttwstatic.com',
];
const avatarCache = new Map();

function isAllowedAvatarUrl(rawUrl) {
  try {
    const u = new URL(rawUrl);
    if (u.protocol !== 'https:') return false;
    const h = u.hostname.toLowerCase();
    return ALLOWED_AVATAR_HOSTS.some((s) => h === s.slice(1) || h.endsWith(s));
  } catch { return false; }
}

function wrapAvatarUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return '';
  if (rawUrl.startsWith('/avatar?') || rawUrl.startsWith('/offline-avatar/')) return rawUrl;
  return isAllowedAvatarUrl(rawUrl) ? `/avatar?u=${encodeURIComponent(rawUrl)}` : '';
}

async function handleAvatarProxy(req, res, urlObj) {
  const target = urlObj.searchParams.get('u') || '';
  if (!isAllowedAvatarUrl(target)) { res.writeHead(400).end('Invalid avatar URL'); return; }
  const hit = avatarCache.get(target);
  if (hit) {
    res.writeHead(200, { 'Content-Type': hit.type, 'Content-Length': hit.buf.length, 'Cache-Control': 'public, max-age=1800' });
    return res.end(hit.buf);
  }
  try {
    const upstream = await fetch(target, {
      redirect: 'error',
      signal: AbortSignal.timeout(5000),
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0.0.0 Safari/537.36',
        Referer: 'https://www.tiktok.com/',
      },
    });
    if (!upstream.ok) { res.writeHead(502).end(); return; }
    const ct = (upstream.headers.get('content-type') || 'image/jpeg').toLowerCase();
    if (!ct.startsWith('image/') || ct.includes('svg')) { res.writeHead(415).end(); return; }
    const buf = Buffer.from(await upstream.arrayBuffer());
    if (buf.length > 2 * 1024 * 1024) { res.writeHead(413).end(); return; }
    if (avatarCache.size > 300) avatarCache.delete(avatarCache.keys().next().value);
    avatarCache.set(target, { buf, type: ct });
    res.writeHead(200, { 'Content-Type': ct, 'Content-Length': buf.length, 'Cache-Control': 'public, max-age=1800' });
    res.end(buf);
  } catch { res.writeHead(504).end(); }
}

function resolveInside(baseDir, relPath) {
  const cleaned = String(relPath || '').replace(/^[/\\]+/, '');
  const resolved = path.normalize(path.join(baseDir, cleaned));
  return resolved === baseDir || resolved.startsWith(baseDir + path.sep) ? resolved : null;
}

function sendFileOrBuf(req, res, filePath, overrideBuf = null) {
  const ext = path.extname(filePath).toLowerCase();
  const headers = {
    'Content-Type': MIME[ext] || 'application/octet-stream',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'Accept-Ranges': 'bytes',
    'Content-Security-Policy': CSP,
  };
  const buf = overrideBuf || fs.readFileSync(filePath);
  const rangeHeader = req.headers.range;
  if (rangeHeader && buf.length > 0) {
    const m = /^bytes=(\d*)-(\d*)$/.exec(rangeHeader);
    if (m) {
      const start = m[1] ? Number(m[1]) : Math.max(0, buf.length - Number(m[2]));
      const end = m[1] && m[2] ? Math.min(Number(m[2]), buf.length - 1) : buf.length - 1;
      if (start < buf.length && start <= end) {
        const slice = buf.subarray(start, end + 1);
        headers['Content-Range'] = `bytes ${start}-${end}/${buf.length}`;
        headers['Content-Length'] = slice.length;
        res.writeHead(206, headers);
        if (req.method === 'HEAD') return res.end();
        return res.end(slice);
      }
    }
  }
  headers['Content-Length'] = buf.length;
  res.writeHead(200, headers);
  if (req.method === 'HEAD') return res.end();
  res.end(buf);
}

function readJsonBody(req, maxBytes = 2 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let len = 0;
    req.on('data', (c) => {
      len += c.length;
      if (len > maxBytes) { req.destroy(); reject(new Error('Payload too large')); return; }
      chunks.push(c);
    });
    req.on('end', () => {
      try { resolve(chunks.length ? JSON.parse(Buffer.concat(chunks).toString('utf8')) : {}); }
      catch (e) { reject(e); }
    });
    req.on('error', reject);
  });
}

// ---- WebSocket Hub & TikFinity Connector ----
const wsClients = new Set();
let tikfinityWs = null;
const liveState = {
  connected: false,
  connecting: false,
  wsUrl: 'ws://127.0.0.1:21213/',
  error: '',
  stats: { chat: 0, gift: 0, diamonds: 0, like: 0, follow: 0, share: 0, member: 0 },
};

function broadcastWs(payload, targetRoles = null) {
  if (!wsClients.size) return;
  const raw = JSON.stringify(payload);
  for (const c of wsClients) {
    if (c.ws.readyState !== 1) continue;
    if (targetRoles && !targetRoles.includes(c.role)) continue;
    try { c.ws.send(raw); } catch {}
  }
}

function pushLiveStatus() {
  broadcastWs({ type: 'live-status', status: { ...liveState } }, ['panel']);
}

function emitLiveEvent(ev) {
  if (liveState.stats[ev.type] !== undefined) liveState.stats[ev.type] += 1;
  if (ev.type === 'gift') liveState.stats.diamonds += Number(ev.diamondCount || 0);
  broadcastWs({ type: 'offline-event', gameId: gameMeta.id, event: ev, stats: { ...liveState.stats } }, ['game', 'panel']);
}

function disconnectBridge() {
  if (tikfinityWs) { try { tikfinityWs.close(); } catch {} tikfinityWs = null; }
  liveState.connected = false;
  liveState.connecting = false;
  pushLiveStatus();
}

function connectBridge(wsUrlRaw) {
  disconnectBridge();
  const wsUrl = String(wsUrlRaw || 'ws://127.0.0.1:21213/').trim();
  liveState.wsUrl = wsUrl;
  liveState.error = '';
  liveState.stats = { chat: 0, gift: 0, diamonds: 0, like: 0, follow: 0, share: 0, member: 0 };
  if (!/^wss?:\/\/(127\.0\.0\.1|localhost)(:\d+)?(\/.*)?$/i.test(wsUrl)) {
    liveState.error = 'Chỉ hỗ trợ WebSocket nội bộ (ws://127.0.0.1:21213 hoặc ws://localhost:...).';
    pushLiveStatus();
    return;
  }
  liveState.connecting = true;
  pushLiveStatus();
  const ws = new WebSocketClient(wsUrl);
  tikfinityWs = ws;
  ws.on('open', () => {
    if (tikfinityWs !== ws) return;
    liveState.connecting = false; liveState.connected = true; liveState.error = '';
    pushLiveStatus();
  });
  ws.on('message', (raw) => {
    try {
      const msg = JSON.parse(String(raw));
      const evName = String(msg.event || msg.type || '').toLowerCase();
      const d = msg.data || msg.payload || msg || {};
      const base = {
        userId: String(d.userId || d.uniqueId || 'viewer'),
        uniqueId: String(d.uniqueId || d.userId || 'viewer'),
        nickname: String(d.nickname || d.uniqueId || 'Viewer'),
        avatar: wrapAvatarUrl(d.profilePictureUrl || d.user?.profilePictureUrl || d.avatar || ''),
      };
      if (evName === 'chat' || evName === 'comment') emitLiveEvent({ ...base, type: 'chat', comment: String(d.comment || d.text || '') });
      else if (evName === 'gift') {
        if (d.giftType === 1 && d.repeatEnd === false) return;
        const rep = Math.max(1, Number(d.repeatCount) || 1);
        const unit = Math.max(1, Number(d.diamondCount || d.coins) || 1);
        emitLiveEvent({ ...base, type: 'gift', giftName: String(d.giftName || 'Rose'), giftId: d.giftId, repeatCount: rep, diamondCount: unit * rep, repeatEnd: true });
      } else if (evName === 'like') emitLiveEvent({ ...base, type: 'like', likeCount: Math.max(1, Number(d.likeCount || d.count) || 1) });
      else if (evName === 'follow') emitLiveEvent({ ...base, type: 'follow' });
      else if (evName === 'share') emitLiveEvent({ ...base, type: 'share' });
      else if (evName === 'member' || evName === 'join') emitLiveEvent({ ...base, type: 'member' });
    } catch {}
  });
  ws.on('error', (err) => {
    if (tikfinityWs !== ws) return;
    liveState.connecting = false; liveState.connected = false;
    liveState.error = `Không nối được ${wsUrl}: ${err.message}`;
    pushLiveStatus();
  });
  ws.on('close', () => {
    if (tikfinityWs !== ws) return;
    liveState.connecting = false; liveState.connected = false;
    pushLiveStatus();
  });
}

let activePort = BASE_PORT;
function isTrustedOrigin(req) {
  const orig = String(req.headers.origin || '');
  if (!orig) return true;
  return orig === `http://127.0.0.1:${activePort}` || orig === `http://localhost:${activePort}`;
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${HOST}:${activePort}`);
    const pathname = url.pathname;

    if (req.method === 'POST') {
      if (!isTrustedOrigin(req)) { res.writeHead(403).end('Forbidden origin'); return; }
      if (pathname === '/api/settings') {
        const body = await readJsonBody(req);
        savedSettings = body.reset === true ? {} : { ...savedSettings, ...(body.settings || {}) };
        persistSettings();
        const eff = effectiveSettings();
        broadcastWs({ type: 'offline-settings', gameId: gameMeta.id, settings: eff }, ['game']);
        return sendFileOrBuf(req, res, 'settings.json', Buffer.from(JSON.stringify({ ok: true, settings: eff }), 'utf8'));
      }
      if (pathname === '/api/dispatch') {
        const body = await readJsonBody(req);
        if (body.type === 'offline-event' && body.event) emitLiveEvent(body.event);
        else if (body.type === 'offline-command' && body.command) broadcastWs({ type: 'offline-command', gameId: gameMeta.id, command: body.command }, ['game']);
        return sendFileOrBuf(req, res, 'dispatch.json', Buffer.from(JSON.stringify({ ok: true }), 'utf8'));
      }
      if (pathname === '/api/live/connect') {
        const body = await readJsonBody(req);
        connectBridge(body.wsUrl);
        return sendFileOrBuf(req, res, 'live.json', Buffer.from(JSON.stringify({ ok: true, status: liveState }), 'utf8'));
      }
      if (pathname === '/api/live/disconnect') {
        disconnectBridge();
        return sendFileOrBuf(req, res, 'live.json', Buffer.from(JSON.stringify({ ok: true, status: liveState }), 'utf8'));
      }
      res.writeHead(404).end('Not found');
      return;
    }

    if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405).end(); return; }

    if (pathname === '/' || pathname === '/studio') return sendFileOrBuf(req, res, path.join(ROOT_DIR, 'panel.html'));
    if (pathname === '/favicon.ico') { res.writeHead(204).end(); return; }
    if (pathname === '/stage' || pathname === '/stage/') return sendFileOrBuf(req, res, 'stage.html', Buffer.from(buildObsStageHtml(), 'utf8'));
    if (pathname === '/avatar') return handleAvatarProxy(req, res, url);
    if (pathname === '/api/game') {
      return sendFileOrBuf(req, res, 'game.json', Buffer.from(JSON.stringify({
        game: gameMeta,
        settings: effectiveSettings(),
        liveStatus: liveState,
        stageUrl: `http://${HOST}:${activePort}/stage/`,
      }), 'utf8'));
    }
    if (pathname === '/api/rules-md') {
      const mdPath = path.join(GAME_DIR, 'LUAT-CHOI.md');
      if (fs.existsSync(mdPath)) return sendFileOrBuf(req, res, mdPath);
      return sendFileOrBuf(req, res, 'LUAT-CHOI.md', Buffer.from(`# ${gameMeta.name}\n\n${gameMeta.description}`, 'utf8'));
    }
    if (pathname === '/session.json') {
      return sendFileOrBuf(req, res, 'session.json', Buffer.from(JSON.stringify({ type: 'session', source: 'tiktok', running: true, voice: { lang: 'vi', pro: true } }), 'utf8'));
    }
    if (pathname === '/core/bridge.js') return sendFileOrBuf(req, res, path.join(CORE_DIR, 'offline-bridge.js'));
    if (pathname.startsWith('/core/')) {
      const cf = resolveInside(CORE_DIR, pathname.slice(6));
      if (cf && fs.existsSync(cf) && fs.statSync(cf).isFile()) return sendFileOrBuf(req, res, cf);
      if (/\/i18n\.json$/i.test(pathname)) return sendFileOrBuf(req, res, 'i18n.json', Buffer.from('{}', 'utf8'));
      res.writeHead(404).end('Not found');
      return;
    }
    if (pathname.startsWith('/music/') || pathname.startsWith('/voice/')) { res.writeHead(204).end(); return; }

    const avMatch = /^\/offline-avatar\/(\d{2})\.jpg$/i.exec(pathname);
    if (avMatch) {
      const idx = ((Math.max(1, Number(avMatch[1]) || 1) - 1) % 12) + 1;
      const fp = path.join(GAME_DIR, '__bots', `${String(idx).padStart(2, '0')}.jpg`);
      if (fs.existsSync(fp)) return sendFileOrBuf(req, res, fp);
    }

    let relPath = null;
    const playMatch = /^\/play\/([_a-z0-9-]+)\/(.*)$/i.exec(pathname);
    if (playMatch && playMatch[1] === gameMeta.id) relPath = playMatch[2] || gameMeta.page;
    else if (pathname.startsWith('/game/')) relPath = pathname.slice(6);
    else relPath = pathname.slice(1);

    if (relPath) {
      let decoded = relPath;
      try { decoded = decodeURIComponent(relPath); } catch {}
      const fp = resolveInside(GAME_DIR, decoded);
      if (fp && fs.existsSync(fp) && fs.statSync(fp).isFile()) {
        const cleanRel = decoded.replace(/^\/+/, '');
        if (cleanRel === gameMeta.page || cleanRel === 'index.html') {
          return sendFileOrBuf(req, res, fp, injectIntoGameHtml(fs.readFileSync(fp, 'utf8')));
        }
        return sendFileOrBuf(req, res, fp);
      }
      if (/(^|\/)i18n\.json$/i.test(decoded)) return sendFileOrBuf(req, res, 'i18n.json', Buffer.from('{}', 'utf8'));
    }

    res.writeHead(404).end('Not found');
  } catch (err) {
    res.writeHead(500).end('Server error: ' + err.message);
  }
});

const wss = new WebSocketServer({ noServer: true });
server.on('upgrade', (req, socket, head) => {
  const remote = String(req.socket.remoteAddress || '').replace(/^::ffff:/, '');
  if ((remote !== '127.0.0.1' && remote !== '::1') || !isTrustedOrigin(req)) { socket.destroy(); return; }
  const u = new URL(req.url, `http://${HOST}:${activePort}`);
  if (u.pathname !== '/ws') { socket.destroy(); return; }
  wss.handleUpgrade(req, socket, head, (ws) => {
    const client = { ws, role: u.searchParams.get('role') || 'panel' };
    wsClients.add(client);
    if (client.role === 'panel') ws.send(JSON.stringify({ type: 'live-status', status: liveState }));
    ws.on('close', () => wsClients.delete(client));
    ws.on('error', () => wsClients.delete(client));
  });
});

function startListening(portToTry, attemptsLeft) {
  server.once('error', (err) => {
    if (err.code === 'EADDRINUSE' && attemptsLeft > 0) { startListening(portToTry + 1, attemptsLeft - 1); return; }
    console.error('[FATAL]', err.message);
    process.exit(1);
  });
  server.listen(portToTry, HOST, () => {
    activePort = server.address().port;
    console.log(JSON.stringify({
      ok: true,
      game: gameMeta.name,
      url: `http://${HOST}:${activePort}/`,
      obsStageUrl: `http://${HOST}:${activePort}/stage/`,
    }));
  });
}

startListening(BASE_PORT, 15);

// Tắt gọn: server.close() chờ mọi kết nối đóng, mà panel/game/OBS giữ WebSocket mở mãi → phải tự ngắt,
// nếu không Ctrl+C chỉ đóng cổng còn tiến trình node treo tới khi đóng hết tab.
let shuttingDown = false;
function shutdown() {
  if (shuttingDown) process.exit(0); // Ctrl+C lần hai: thoát ngay
  shuttingDown = true;
  disconnectBridge();
  for (const c of wsClients) { try { c.ws.terminate(); } catch {} }
  wsClients.clear();
  server.close(() => process.exit(0));
  if (typeof server.closeAllConnections === 'function') server.closeAllConnections();
  setTimeout(() => process.exit(0), 1500).unref();
}
for (const sig of ['SIGTERM', 'SIGINT']) process.on(sig, shutdown);
