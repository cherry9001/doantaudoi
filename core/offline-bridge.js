// Upgraded Offline & Local LIVE TikTokBridge + Roster + Audio + WS Stage Sync adapter (OngChuLive Studio Stage SDK).
(function () {
  'use strict';
  if (window.TikTokBridge) return;

  const game = window.__OFFLINE_GAME__ || {
    id: 'unknown',
    actions: [],
    settings: [],
    commands: [],
    roster: {},
    rules: { chatKeywords: [], giftBands: [], socialActions: {} }
  };
  const rules = game.rules || { chatKeywords: [], giftBands: [], socialActions: {} };

  // Build default settings with smart Vietnamese ('vi') preference unless overridden by saved user settings
  const savedInitial = (window.__OFFLINE_SAVED_SETTINGS__ && typeof window.__OFFLINE_SAVED_SETTINGS__ === 'object')
    ? window.__OFFLINE_SAVED_SETTINGS__
    : {};
  const settings = {};
  for (const s of game.settings || []) {
    let def = s.default;
    if ((s.key === 'lang' || s.key === 'language') && Array.isArray(s.options) && s.options.some(o => o.value === 'vi')) {
      def = 'vi';
    }
    settings[s.key] = def;
  }
  for (const ti of game.textInputs || []) {
    if (ti && ti.key && !(ti.key in settings)) settings[ti.key] = '';
  }
  for (const iu of game.imageUploads || []) {
    if (iu && iu.key && !(iu.key in settings)) settings[iu.key] = '';
  }
  Object.assign(settings, savedInitial);

  const appliedDomSettings = {};
  let handlers = {};
  let started = false;
  const keyed = new Map();
  let batchHandler = null;
  let configHandler = null;
  let eventCount = 0;
  let commandCount = 0;
  let stageMuted = false;

  const EVENT_TYPE = {
    chat: 'comment',
    gift: 'gift',
    like: 'like',
    follow: 'follow',
    share: 'share',
    member: 'join'
  };

  const KEY_CODES = {
    Escape: 'Escape',
    Enter: 'Enter',
    Space: 'Space',
    Tab: 'Tab',
    ArrowUp: 'ArrowUp',
    ArrowDown: 'ArrowDown',
    ArrowLeft: 'ArrowLeft',
    ArrowRight: 'ArrowRight'
  };

  // Canonical TikTok gift lookup table for accurate TTGifts matching across all 87 games
  const CANONICAL_GIFTS = {
    rose: { name: 'Rose', coins: 1 },
    tiktok: { name: 'TikTok', coins: 1 },
    gg: { name: 'GG', coins: 1 },
    heartme: { name: 'Heart Me', coins: 1 },
    heart: { name: 'Heart', coins: 1 },
    icecreamcone: { name: 'Ice Cream Cone', coins: 1 },
    thumbsup: { name: 'Thumbs Up', coins: 1 },
    glowstick: { name: 'Glow Stick', coins: 1 },
    loveyou1: { name: 'Love you', coins: 1 },
    fingerheart: { name: 'Finger Heart', coins: 5 },
    icecream: { name: 'Ice cream', coins: 5 },
    rosa: { name: 'Rosa', coins: 10 },
    iloveyou: { name: 'I love you', coins: 10 },
    perfume: { name: 'Perfume', coins: 20 },
    doughnut: { name: 'Doughnut', coins: 30 },
    bouquetflower: { name: 'Bouquet Flower', coins: 30 },
    cap: { name: 'Cap', coins: 99 },
    hatandmustache: { name: 'Hat and Mustache', coins: 99 },
    papercrane: { name: 'Paper Crane', coins: 99 },
    littlecrown: { name: 'Little Crown', coins: 99 },
    handheart: { name: 'Hand Heart', coins: 100 },
    confetti: { name: 'Confetti', coins: 100 },
    hearts: { name: 'Hearts', coins: 199 },
    sunglasses: { name: 'Sunglasses', coins: 199 },
    corgi: { name: 'Corgi', coins: 299 },
    boxinggloves: { name: 'Boxing Gloves', coins: 299 },
    moneygun: { name: 'Money Gun', coins: 500 },
    swan: { name: 'Swan', coins: 699 },
    galaxy: { name: 'Galaxy', coins: 1000 },
    whale: { name: 'Whale diving', coins: 2150 },
    motorcycle: { name: 'Motorcycle', coins: 2988 },
    sports_car: { name: 'Sports Car', coins: 7000 },
    interstellar: { name: 'Interstellar', coins: 10000 },
    falcon: { name: 'Falcon', coins: 10999 },
    lion: { name: 'Lion', coins: 29999 },
    tiktokuniverse: { name: 'TikTok Universe', coins: 44999 }
  };

  function hashString(str) {
    let h = 2166136261;
    const s = String(str || 'viewer');
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function defaultOfflineAvatar(seedStr) {
    const idx = (hashString(seedStr) % 54) + 1;
    return `/offline-avatar/${String(idx).padStart(2, '0')}.jpg`;
  }

  const normalized = s => String(s || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase()
    .trim();

  function noop() {}

  function safe(fn, arg) {
    if (typeof fn !== 'function') return;
    try {
      fn(arg);
    } catch (err) {
      console.error('[offline-bridge]', err);
    }
  }

  // ---- Audio mute helper (works with both WebAudio via /core/audio.js and HTMLMediaElement) ----
  function setMuted(muted) {
    stageMuted = Boolean(muted);
    if (typeof window.__studioAudio === 'function') {
      try {
        // core/audio.js chỉ đọc các khóa sfx/music/user/voice/master → tắt tiếng bằng âm lượng chung (master).
        window.__studioAudio({ master: stageMuted ? 0 : 1 });
      } catch {}
    }
    try {
      document.querySelectorAll('audio, video').forEach(el => { el.muted = stageMuted; });
    } catch {}
  }

  // ---- Lightweight offline Roster simulator (10 Hz) for games using onRoster ----
  const rosterMembers = new Map();
  const rosterSlots = [];
  const ROSTER_DEFAULTS = { maxPlayers: 18, spawnRadius: 5, minGap: 1.3, walkSpeed: 0.9, maxScale: 2 };
  const ROSTER_MOVES = new Set(['pose', 'skin', 'grow', 'move', 'front', 'back', 'medal']);

  function rosterOpt(key) {
    const v = settings[key];
    return typeof v === 'number' ? v : ROSTER_DEFAULTS[key];
  }

  function rosterSpot(ignore) {
    const radius = rosterOpt('spawnRadius');
    const minGap = rosterOpt('minGap');
    let best = { x: 0, z: 0 };
    let bestDist = -1;
    for (let i = 0; i < 24; i++) {
      const ang = Math.random() * Math.PI * 2;
      const dist = 0.8 + Math.random() * radius;
      const pt = { x: Math.cos(ang) * dist, z: Math.sin(ang) * dist };
      let nearest = Infinity;
      for (const m of rosterMembers.values()) {
        if (m === ignore) continue;
        const d = Math.hypot(m.x - pt.x, m.z - pt.z);
        if (d < nearest) nearest = d;
      }
      if (nearest >= minGap) return pt;
      if (nearest > bestDist) {
        bestDist = nearest;
        best = pt;
      }
    }
    return best;
  }

  function applyRoster(ev) {
    if (!ev.userId) return;
    let m = rosterMembers.get(ev.userId);
    if (!m) {
      const maxP = Math.floor(rosterOpt('maxPlayers'));
      let slot = -1;
      for (let i = 0; i < maxP; i++) {
        if (!rosterSlots[i]) { slot = i; break; }
      }
      if (slot < 0) return;
      const pt = rosterSpot(null);
      m = {
        userId: ev.userId,
        nickname: ev.nickname || ev.userId,
        uniqueId: ev.uniqueId || ev.userId,
        avatar: ev.avatar || '',
        slot,
        seed: Math.floor(Math.random() * 100000),
        variant: 0,
        pose: 0,
        x: pt.x,
        z: pt.z,
        tx: pt.x,
        tz: pt.z,
        scale: 1,
        score: 0,
        medal: ''
      };
      rosterSlots[slot] = m;
      rosterMembers.set(m.userId, m);
    }
    m.nickname = ev.nickname || m.nickname;
    if (ev.avatar) m.avatar = ev.avatar;
    m.score += ev.type === 'gift' ? Math.ceil((ev.diamondCount || 0) / 10) + 1 : ev.type === 'like' ? Math.max(1, ev.likeCount || 1) : 1;
    const move = (game.roster || {})[ev.action];
    if (ROSTER_MOVES.has(move)) {
      const r = rosterOpt('spawnRadius');
      if (move === 'pose') m.pose += 1;
      if (move === 'skin') m.variant += 1;
      if (move === 'grow') m.scale = Math.min(rosterOpt('maxScale'), m.scale * 1.12);
      if (move === 'move') { const p = rosterSpot(m); m.tx = p.x; m.tz = p.z; }
      if (move === 'front') { m.tx = 0; m.tz = r * 0.5; }
      if (move === 'back') { m.tx = 0; m.tz = -r * 0.7; }
      if (move === 'medal') m.medal = ev.label || 'VIP';
    }
    pushRoster();
  }

  function pushRoster() {
    if (typeof handlers.onRoster !== 'function') return;
    const list = [...rosterMembers.values()].map(m => ({
      userId: m.userId,
      nickname: m.nickname,
      uniqueId: m.uniqueId,
      avatar: m.avatar,
      slot: m.slot,
      seed: m.seed,
      variant: m.variant,
      pose: m.pose,
      x: Math.round(m.x * 1000) / 1000,
      z: Math.round(m.z * 1000) / 1000,
      scale: Math.round(m.scale * 1000) / 1000,
      score: m.score,
      medal: m.medal
    }));
    safe(handlers.onRoster, list);
  }

  setInterval(() => {
    if (!rosterMembers.size || typeof handlers.onRoster !== 'function') return;
    let moved = false;
    const speed = rosterOpt('walkSpeed') * 0.1;
    for (const m of rosterMembers.values()) {
      const dx = m.tx - m.x;
      const dz = m.tz - m.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 0.05) {
        const step = Math.min(speed, dist);
        m.x += (dx / dist) * step;
        m.z += (dz / dist) * step;
        moved = true;
      }
    }
    if (moved) pushRoster();
  }, 100);

  // ---- DOM helpers for remoteCommand & remoteSettings ----
  function findElement(selector, text) {
    let list;
    try { list = document.querySelectorAll(selector); } catch { return null; }
    if (!text) return list[0] || null;
    const want = text.toLowerCase();
    for (let i = 0; i < list.length; i++) {
      if ((list[i].textContent || '').trim().toLowerCase().indexOf(want) === 0) return list[i];
    }
    return null;
  }

  function whenFound(selector, text, fn, tries = 24) {
    const el = findElement(selector, text);
    if (el) { fn(el); return; }
    if (tries > 0) setTimeout(() => whenFound(selector, text, fn, tries - 1), 250);
  }

  function pressKey(key) {
    const name = key === 'Space' ? ' ' : key;
    const code = KEY_CODES[key] || (key.length === 1 ? (/[0-9]/.test(key) ? 'Digit' + key : 'Key' + key.toUpperCase()) : key);
    const target = document.activeElement || document.body || document;
    for (const type of ['keydown', 'keyup']) {
      target.dispatchEvent(new KeyboardEvent(type, { key: name, code, bubbles: true, cancelable: true }));
    }
  }

  function setInput(el, value) {
    if (el.tagName === 'INPUT' && el.type === 'checkbox') {
      if (el.checked !== Boolean(value)) el.click();
      return;
    }
    const proto = el.tagName === 'SELECT' ? window.HTMLSelectElement : el.tagName === 'TEXTAREA' ? window.HTMLTextAreaElement : window.HTMLInputElement;
    const desc = proto && Object.getOwnPropertyDescriptor(proto.prototype, 'value');
    if (desc && desc.set) desc.set.call(el, String(value));
    else el.value = String(value);
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }

  function applyDomCommand(name) {
    const entry = (game.commands || []).find(c => c.key === name);
    if (!entry) return;
    if (entry.click) whenFound(entry.click, entry.text, el => el.click());
    if (entry.press) pressKey(entry.press);
  }

  function applyDomSettings(nextSettings) {
    for (const s of game.settings || []) {
      if (!(s.key in nextSettings)) continue;
      const val = nextSettings[s.key];
      if (appliedDomSettings[s.key] === val) continue;
      appliedDomSettings[s.key] = val;
      if (s.type === 'choice') {
        const opt = (s.options || []).find(o => o.value === val);
        if (opt && opt.click) whenFound(opt.click, opt.text, el => el.click());
        else if (s.input) whenFound(s.input, '', el => setInput(el, val));
        continue;
      }
      if (!s.input) continue;
      const shown = s.type === 'number' ? val / (s.scale || 1) : val;
      whenFound(s.input, '', el => setInput(el, shown));
    }
  }

  function buildConfig() {
    const list = [];
    for (const b of rules.giftBands || []) {
      list.push({
        interaction: b.action,
        key: b.action,
        eventType: 'gift',
        count: 1,
        tiktokEventCount: 1,
        giftName: b.label || null,
        minDiamonds: b.minDiamonds
      });
    }
    for (const r of rules.chatKeywords || []) {
      list.push({
        interaction: r.action,
        key: r.action,
        eventType: 'comment',
        count: 1,
        tiktokEventCount: 1,
        keyword: (r.match && r.match[0]) || ''
      });
    }
    for (const type of ['like', 'follow', 'share', 'member']) {
      const action = rules.socialActions && rules.socialActions[type];
      if (action && action !== 'none') {
        list.push({ interaction: action, key: action, eventType: EVENT_TYPE[type] || type, count: 1, tiktokEventCount: 1 });
      }
    }
    return { interactions: list.filter(x => x.interaction && x.interaction !== 'none') };
  }

  function normalizeGiftFields(e) {
    if (e.type !== 'gift') return;
    const rawKey = String(e.giftKey || e.giftName || 'Rose').trim();
    const cleanKey = rawKey.toLowerCase().replace(/^tt-/, '').replace(/[^a-z0-9]/g, '');
    const canon = CANONICAL_GIFTS[cleanKey];
    if (canon) {
      if (!e.giftName || e.giftName === e.giftKey || /^\d+$/.test(e.giftName)) {
        e.giftName = canon.name;
      }
      if (!e.diamondCount || e.diamondCount <= 0) {
        e.diamondCount = canon.coins * Math.max(1, Number(e.repeatCount) || 1);
      }
    } else if (!e.giftName || /^\d+$/.test(e.giftName)) {
      // Check window.TTGifts if loaded by the game
      if (window.TTGifts && typeof window.TTGifts.get === 'function') {
        const gObj = window.TTGifts.get(cleanKey);
        if (gObj && gObj.name) {
          e.giftName = gObj.name;
          if (!e.diamondCount || e.diamondCount <= 0) {
            e.diamondCount = (gObj.coins || 1) * Math.max(1, Number(e.repeatCount) || 1);
          }
        } else {
          e.giftName = 'Rose';
        }
      } else {
        e.giftName = 'Rose';
      }
    }
    if (e.repeatEnd === undefined) e.repeatEnd = true;
  }

  function toKeyedPayload(event) {
    const repeat = event.repeatCount > 0 ? event.repeatCount : 1;
    const copy = {
      ...event,
      interaction: event.action,
      user: event.nickname,
      userUniqueId: event.uniqueId || null,
      userProfilePicture: event.avatar || null,
      count: event.type === 'gift' ? repeat : 1,
      eventType: EVENT_TYPE[event.type] || event.type,
      timestamp: Date.now()
    };
    if (event.type === 'gift') {
      copy.giftCount = repeat;
      copy.diamonds = Math.max(1, Math.round((event.diamondCount || 1) / repeat));
      copy.diamondsShare = event.diamondCount || copy.diamonds * repeat;
    }
    if (event.type === 'like') {
      copy.likes = event.likeCount || 1;
      copy.likeScope = 'viewer';
    }
    if (event.type === 'chat') copy.keyword = event.comment || '';
    return copy;
  }

  function fireKeyed(event) {
    if (!event || !event.action || event.action === 'none') return;
    const specific = keyed.get(event.action) || [];
    const wildcard = keyed.get('*') || [];
    if (!specific.length && !wildcard.length && !batchHandler) return;
    const payload = toKeyedPayload(event);
    for (const fn of specific) safe(fn, payload);
    for (const fn of wildcard) safe(fn, payload);
    if (batchHandler) safe(batchHandler, [payload]);
  }

  function resolveRule(e) {
    normalizeGiftFields(e);
    if (!e.avatar) {
      e.avatar = defaultOfflineAvatar(e.uniqueId || e.userId || e.nickname || 'guest');
    }
    e.avatarUrl = e.avatar;
    e.profilePictureUrl = e.avatar;

    if (e.action) return e;
    let matched = null;
    if (e.type === 'chat') {
      const msg = normalized(e.comment);
      matched = (rules.chatKeywords || []).find(r => Array.isArray(r.match) && r.match.some(m => msg.includes(normalized(m))));
    } else if (e.type === 'gift') {
      const sorted = [...(rules.giftBands || [])].sort((a, b) => (b.minDiamonds || 0) - (a.minDiamonds || 0));
      matched = sorted.find(b => (e.diamondCount || 0) >= (b.minDiamonds || 0));
    }
    if (matched) {
      const { label, ...restMatched } = matched;
      Object.assign(e, restMatched);
      if (label && !e.label) e.label = label;
    } else {
      e.action = (rules.socialActions && rules.socialActions[e.type]) || (game.actions && game.actions.includes(e.type) ? e.type : 'none');
    }
    return e;
  }

  function dispatch(rawEvent) {
    const e = resolveRule({ ...rawEvent });
    applyRoster(e);
    if (!e.action || e.action === 'none') return;
    fireKeyed(e);
    safe(handlers.onEvent, e);
    eventCount++;
  }

  window.offlineGame = {
    ready: false,
    send(event) {
      const count = Math.max(1, Math.min(500, Number(event.repeatCount) || 1));
      const nick = event.nickname || 'Khách VIP';
      const uid = event.uniqueId || nick.toLowerCase().replace(/\s+/g, '_');
      const common = {
        userId: event.userId || uid,
        uniqueId: uid,
        nickname: nick,
        avatar: event.avatar || defaultOfflineAvatar(uid),
        likeCount: count,
        repeatCount: count,
        diamondCount: 1,
        ...event
      };
      dispatch(common);
    },
    command(name) {
      applyDomCommand(name);
      safe(handlers.onCommand, name);
      commandCount++;
    },
    settings(values) {
      if (!values || typeof values !== 'object') return;
      Object.assign(settings, values);
      applyDomSettings(settings);
      safe(handlers.onSettings, { ...settings });
    },
    mute(muted) {
      setMuted(muted);
    },
    getSettings() {
      return { ...settings };
    },
    status() {
      return { id: game.id, ready: this.ready, eventCount, commandCount, rosterSize: rosterMembers.size, settings: { ...settings } };
    }
  };

  function markReady() {
    if (window.offlineGame.ready) return;
    window.offlineGame.ready = true;
    try {
      if (parent && parent !== window) {
        parent.postMessage({ type: 'offline-ready', id: game.id, settings: { ...settings } }, location.origin);
      }
    } catch {}
  }

  window.TikTokBridge = {
    start(next) {
      if (started) return;
      started = true;
      handlers = next || {};
      applyDomSettings(settings);
      const cfg = buildConfig();
      if (configHandler) safe(configHandler, cfg);
      safe(handlers.onSession, {
        game,
        rules,
        settings: { ...settings },
        source: 'tiktok',
        user: 'live_studio',
        running: true,
        generation: 1
      });
      safe(handlers.onSettings, { ...settings });
      pushRoster();
      markReady();
    },
    send: noop,
    speak(text) {
      // Optional browser SpeechSynthesis fallback if unmuted and supported
      if (stageMuted || !text || typeof window.speechSynthesis === 'undefined') return;
      try {
        const u = new SpeechSynthesisUtterance(String(text));
        u.lang = settings.lang === 'en' ? 'en-US' : 'vi-VN';
        u.rate = 1.08;
        window.speechSynthesis.speak(u);
      } catch {}
    },
    phone: {
      available: () => false,
      state: () => null,
      open: noop,
      live: noop,
      scroll: noop,
      top: noop,
      follow: noop,
      close: noop,
      grab: () => Promise.resolve(null)
    },
    on(action, fn) {
      if (typeof fn !== 'function') return;
      if (!keyed.has(action)) keyed.set(action, []);
      keyed.get(action).push(fn);
      markReady();
    },
    off(action, fn) {
      if (!keyed.has(action)) return;
      keyed.set(action, keyed.get(action).filter(x => x !== fn));
    },
    onBatch(fn) {
      batchHandler = typeof fn === 'function' ? fn : null;
      markReady();
    },
    onConfig(fn) {
      configHandler = typeof fn === 'function' ? fn : null;
      if (configHandler) safe(configHandler, buildConfig());
      markReady();
    },
    fire: fireKeyed,
    ready: markReady,
    progress: noop,
    error(msg) { console.warn('[offline-bridge] game:', msg); },
    isEmbedded: () => true,
    preloadAvatar(url) {
      return new Promise((resolve, reject) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src = url || defaultOfflineAvatar('fallback');
      });
    },
    shop: { onState: noop, state: () => null, buy: noop, equip: noop },
    challenges: { report: noop, available: () => false },
    controls: { available: () => false, attach: noop, detach: noop, state: () => ({}), set: noop, show: noop },
    multiplayer: {
      isActive: () => false,
      role: null,
      onRoomInfo: noop,
      onRoundStart: noop,
      onEvent: noop,
      sendInput: noop,
      sendState: noop,
      setStateRate: noop,
      onState: noop,
      setRoundConfig: noop,
      reportResults: noop,
      onRoundEnd: noop,
      onPeerLeft: noop,
      onPeerRejoined: noop,
      lobby: { onState: noop, refresh: noop, create: noop, join: noop, leave: noop, ready: noop, setName: noop, updateSettings: noop, start: noop, restart: noop }
    },
    status: () => 'live'
  };

  window.addEventListener('load', () => setTimeout(markReady, 350));

  // 1. Listen to parent iframe postMessage (Control Panel preview)
  window.addEventListener('message', event => {
    if (event.origin !== location.origin || event.source !== parent || !event.data) return;
    const m = event.data;
    if (m.type === 'offline-event') window.offlineGame.send(m.event);
    if (m.type === 'offline-command') window.offlineGame.command(m.command);
    if (m.type === 'offline-settings') window.offlineGame.settings(m.settings);
    if (m.type === 'offline-mute') window.offlineGame.mute(m.muted);
  });

  // 2. Real-time WebSocket sync for standalone OBS /stage/ Browser Source AND live TikTok events!
  // Only connect direct game WS if we are NOT inside the control panel preview iframe (or connect in both, deduplicated by panel!).
  // Actually: connecting ONLY when parent === window (or inside /stage/ wrapper) avoids double-firing when Control Panel forwards via postMessage,
  // OR even cleaner: server broadcasts live TikTok events + settings + commands over WS to ALL game instances, while UI buttons POST/WS to server!
  const isInsideControlPanel = (() => {
    try { return window.parent && window.parent !== window && window.parent.__IS_OFFLINE_STUDIO_PANEL__ === true; }
    catch { return false; }
  })();

  if (!isInsideControlPanel && typeof WebSocket !== 'undefined' && /^https?:/.test(location.protocol)) {
    const wsProto = location.protocol === 'https:' ? 'wss:' : 'ws:';
    let ws = null;
    const connectWs = () => {
      try {
        ws = new WebSocket(`${wsProto}//${location.host}/ws?role=game&game=${encodeURIComponent(game.id)}`);
        ws.addEventListener('message', raw => {
          try {
            const m = JSON.parse(raw.data);
            if (m.gameId && m.gameId !== game.id) return;
            if (m.type === 'offline-event') window.offlineGame.send(m.event);
            if (m.type === 'offline-command') window.offlineGame.command(m.command);
            if (m.type === 'offline-settings') window.offlineGame.settings(m.settings);
            if (m.type === 'offline-mute') window.offlineGame.mute(m.muted);
          } catch {}
        });
        ws.addEventListener('close', () => setTimeout(connectWs, 2000));
        ws.addEventListener('error', () => { try { ws.close(); } catch {} });
      } catch {}
    };
    connectWs();
  }
})();
