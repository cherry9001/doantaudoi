/* =========================================================================
   Zombie Về Đích (zombie-ve-dich) — làm lại game TikTok LIVE của @vikhang079 (20/11/2026):
   đàn zombie tự chạy trên con đường dài 40.000 m qua nhiều vùng, cắn người dân cho đàn đông thêm, nhặt xu.
   Cột quà TRÁI "UP" đẩy đàn tiến về đích (xe rác, lốc xoáy, thủy thần…), cột PHẢI "DOWN" đẩy lùi (tàu hoả, thiên thạch,
   khổng lồ đá…). Mỗi quà = một xe / chiêu mang N mét: một phe thì đẩy với tốc độ của xe, hai phe gặp nhau thì "VS"
   (tia nước xanh đấu tia lửa) — hai bên bị trừ mét bằng nhau, đàn trôi về phía phe yếu.
   Về đích: đứng trong vùng đích 10 giây là CHIẾN THẮNG (WIN +1). Bị đẩy lùi về 0: trừ máu nhà zombie, nhà sập = THẤT BẠI (WIN −1).
   Hình vẽ: art.js. File này: cầu nối TikTokBridge, luật, cảnh, HUD đúng bố cục live mẫu (khung 1080×1920), acc clone, âm thanh.
   ========================================================================= */
(function () {
  'use strict';
  var W = 1080, H = 1920;
  var BASE = ((document.currentScript && document.currentScript.src) || location.href).replace(/[?#].*$/, '').replace(/[^/]*$/, '');
  var A = window.ZVD_ART, U = A.util, INK = U.INK, TAU = Math.PI * 2;
  var rr = U.rr, ell = U.ell, fs = U.fs, poly = U.poly, lin = U.lin, rad = U.rad;

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function num(v, d) { var n = parseFloat(v); return isFinite(n) ? n : d; }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function lerp(a, b, k) { return a + (b - a) * k; }
  function TT() { return window.TTGifts || null; }
  function fmtN(n) { n = Math.max(0, Math.round(n)); return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function fmt(s, o) { return String(s).replace(/\{(\w+)\}/g, function (m, k) { return o && o[k] !== undefined ? o[k] : m; }); }
  function nowMs() { return window.performance && performance.now ? performance.now() : Date.now(); }

  // khung live mẫu 720×1280: dải game y 215→875 → khung 1080×1920 (×1.5, đẩy xuống 323)
  function LY(y) { return 323 + (y - 215) * 1.5; }
  function LX(x) { return x * 1.5; }
  var ROAD_Y = 1012, PXM = 3, MAXVIS = 42, GROUND_PX = ROAD_Y + 34;
  var Wd = null, w3err = '', w3t0 = 0;   // cảnh 3D thật (world3d.js); w3err = máy không chạy được 3D → vẽ 2D dự phòng

  // ------------------------------------------------------------------ chữ --
  var STR = {
    vi: {
      hold: 'GIỮ VỮNG!', holdSub: 'Đứng trong vùng đích {n} giây để chiến thắng',
      win: 'CHIẾN THẮNG!', winSub: 'Về đích {d} m · Coin {c} · Còn x{z} zombie',
      lose: 'THẤT BẠI!', loseSub: 'Nhà zombie đã bị phá · Coin {c} · Còn x{z} zombie', next: 'Ván mới sau {n} giây',
      giant: 'KHỔNG LỒ!', dragon: 'RỒNG!', ninja: 'NINJA', balloon: 'BÓNG BAY!', gold: 'VÀNG!', football: 'CẦU THỦ!', tsunami: 'SÓNG THẦN!',
      boom: 'NỔ!!', bang: 'BOANG!', crash: 'RẦMMM!', plusZ: '+{n} ZOMBIE', zMax: 'ĐÃ ĐỦ {n} ZOMBIE!',
      name_tank: 'XE TĂNG', name_truck: 'XE RÁC', name_tornado: 'LỐC XOÁY', name_wave: 'VUA BIỂN CẢ', name_train: 'TÀU HOẢ', name_meteor: 'THIÊN THẠCH', name_titan: 'THẦN SẤM', combo_up: 'cả 3 xe', combo_dn: 'cả 3 chiêu'
    },
    en: {
      hold: 'HOLD ON!', holdSub: 'Stay in the finish zone for {n} seconds to win',
      win: 'VICTORY!', winSub: 'Finished {d} m · Coin {c} · x{z} zombies left',
      lose: 'DEFEAT!', loseSub: 'The zombie house was destroyed · Coin {c} · x{z} zombies left', next: 'Next round in {n}s',
      giant: 'GIANT!', dragon: 'DRAGON!', ninja: 'NINJA', balloon: 'BALLOONS!', gold: 'GOLD!', football: 'FOOTBALL!', tsunami: 'TSUNAMI!',
      boom: 'BOOM!!', bang: 'BANG!', crash: 'RAMMM!', plusZ: '+{n} ZOMBIE', zMax: 'MAX {n} ZOMBIES!',
      name_tank: 'TANK', name_truck: 'GARBAGE TRUCK', name_tornado: 'TORNADO', name_wave: 'SEA KING', name_train: 'TRAIN', name_meteor: 'METEOR', name_titan: 'THUNDER GOD', combo_up: 'all 3', combo_dn: 'all 3'
    }
  };
  // các loại xe / chiêu: phe (+1 UP, −1 DOWN), tốc độ đẩy khi 1 phe (m/s), bề ngang trên màn, thứ tự đứng (0 = sát đàn zombie)
  var UT = {
    tank: { side: 1, speed: 180, w: 320, order: 0, col: '#9be86a', shout: { vi: 'XE TĂNG!!', en: 'TANK!!' } },
    truck: { side: 1, speed: 234, w: 410, order: 1, col: '#5fe08a', shout: { vi: 'XE RÁC!! RẦMMM!', en: 'GARBAGE TRUCK!! RAMMM!' } },
    tornado: { side: 1, speed: 260, w: 230, order: 2, col: '#8fe4ff', shout: { vi: 'LỐC XOÁY!!', en: 'TORNADO!!' } },
    wave: { side: 1, speed: 300, w: 0, order: 3, col: '#4fd0ff', shout: { vi: 'VUA BIỂN CẢ!!', en: 'KING OF THE SEA!!' } },
    train: { side: -1, speed: 234, w: 760, order: 0, col: '#ffa040', shout: { vi: 'TÀU HOẢ!', en: 'TRAIN!' } },
    meteor: { side: -1, speed: 300, w: 250, order: 1, col: '#ff7a30', shout: { vi: 'THIÊN THẠCH!!', en: 'METEOR!!' } },
    titan: { side: -1, speed: 260, w: 0, order: 2, col: '#c8d8ff', shout: { vi: 'THẦN SẤM!!', en: 'THUNDER GOD!!' } }
  };
  // 6 hàng quà mỗi cột — đúng thứ tự 2 cột của live mẫu (cùng hàng = cùng giá, cùng số mét)
  var ROWS = [
    { up: 'rose', down: 'gg', m: 1000, kind: 'unit', upT: 'truck', downT: 'train' },
    { up: 'journeypass', down: 'rosa', m: 10000, kind: 'unit', upT: 'tornado', downT: 'meteor' },
    { up: 'perfume', down: 'littlekisses', m: 20000, kind: 'unit', upT: 'wave', downT: 'titan' },
    { up: 'handheart', down: 'marvelousconfetti', m: 120000, kind: 'combo' },
    { up: 'boxinggloves', down: 'corgi', m: 400000, kind: 'combovip' },
    { up: 'watermelonlove', down: 'themagiclamp', m: 1500000, kind: 'vip' }
  ];
  var NR = ROWS.length;
  var INTER = { like: 1, follow: 1, share: 1, none: 1 };

  // -------------------------------------------------------------- cài đặt --
  var DEFAULTS = {
    lang: 'vi', nameShow: 'nick', scene: 'random', sceneRound: true, sceneMin: 0,
    dist: 40000, houseHp: 40000, houseRegen: false, vsHouse: true,
    vsSpeed: 0.21, vsDrift: 50, runSpeed: 50, vsSlowEnd: false, vsBoost: false, vsShake: true, boomM: 0, beamSize: 100, avatarSec: 2,
    holdSec: 10, winGoal: 30, winStart: 0, celebSec: 7,
    likeM: 300, followM: 1000, shareM: 1000, otherGifts: 'up',
    humansOn: true, carsOn: true, powerOn: true, heliPush: 1000, zStart: 12, zMax: 100,
    legendOn: true, legendBlink: false, legendShowSec: 8, legendHideSec: 2,
    loud: 70,
    cloneOn: true, cloneIdleSec: 8, cloneEvery: 6, cloneCount: 1
  };
  for (var ri = 0; ri < NR; ri += 1) { DEFAULTS['u' + (ri + 1)] = ROWS[ri].up; DEFAULTS['d' + (ri + 1)] = ROWS[ri].down; DEFAULTS['m' + (ri + 1)] = ROWS[ri].m; }
  var cfg = {};
  Object.keys(DEFAULTS).forEach(function (k) { cfg[k] = DEFAULTS[k]; });
  // chữ trên màn theo 23 ngôn ngữ của trang OngChuLive (lang.js); thiếu file / thiếu khoá thì lùi về tiếng Anh rồi tiếng Việt
  function L() { var Z = window.ZVD_LANG || {}; return Z[cfg.lang] || STR[cfg.lang] || Z.en || STR.en; }
  function T(k) { var v = L()[k]; if (v === undefined) v = ((window.ZVD_LANG || {}).en || STR.en)[k]; return v === undefined ? (STR.vi[k] || '') : v; }
  // phông hệ thống cho chữ không phải La-tinh (Thái, Lào, Khmer, Myanmar, Nhật, Hàn, Trung, Hindi, Bengal, Ả Rập…)
  var FONT_BY = {
    th: "'Leelawadee UI', 'Thonburi', 'Tahoma'", lo: "'Leelawadee UI', 'Lao UI', 'Lao Sangam MN', 'Lao MN'", km: "'Khmer UI', 'Leelawadee UI', 'Khmer Sangam MN', 'Khmer MN'",
    my: "'Myanmar Text', 'Noto Sans Myanmar', 'Myanmar Sangam MN', 'Myanmar MN'", ja: "'Yu Gothic UI', 'Meiryo', 'Hiragino Sans', 'Hiragino Kaku Gothic ProN'",
    ko: "'Malgun Gothic', 'Apple SD Gothic Neo'", 'zh-TW': "'Microsoft JhengHei', 'PingFang TC', 'Heiti TC'", hi: "'Nirmala UI', 'Kohinoor Devanagari', 'Devanagari Sangam MN'",
    ne: "'Nirmala UI', 'Kohinoor Devanagari', 'Devanagari Sangam MN'", bn: "'Nirmala UI', 'Kohinoor Bangla', 'Bangla Sangam MN'", ar: "'Segoe UI', 'Geeza Pro', 'Arial'", ur: "'Segoe UI', 'Geeza Pro', 'Arial'"
  };
  var FONT_ALL = "'Segoe UI', 'Arial', 'Helvetica Neue', 'Leelawadee UI', 'Thonburi', 'Lao Sangam MN', 'Khmer UI', 'Khmer Sangam MN', 'Myanmar Text', 'Noto Sans Myanmar', 'Nirmala UI', 'Kohinoor Devanagari', 'Kohinoor Bangla', 'Geeza Pro', 'Microsoft JhengHei', 'PingFang TC', 'Yu Gothic UI', 'Hiragino Sans', 'Malgun Gothic', 'Apple SD Gothic Neo', 'Noto Sans', 'Arial Unicode MS', sans-serif";
  function SYS() { return (FONT_BY[cfg.lang] ? FONT_BY[cfg.lang] + ', ' : '') + FONT_ALL; }
  function rtl() { return cfg.lang === 'ar' || cfg.lang === 'ur'; }   // Ả Rập / Urdu: chữ của game viết phải → trái (tên người xem vẫn trái → phải)
  var LAT = /^[\x20-\x7e]*$/;
  function titleFont(size, text) { return (text && !LAT.test(text) ? '800 ' + Math.round(size * 1.02) + "px 'ZvdBaloo', 'ZvdLilita', " + SYS() : Math.round(size) + "px 'ZvdLilita', 'ZvdBaloo', sans-serif"); }
  function nameFont(size) { return '800 ' + Math.round(size) + "px 'ZvdNunito', 'ZvdBaloo', " + SYS(); }
  function rowMeters(i) { return Math.max(0, Math.round(num(cfg['m' + (i + 1)], ROWS[i].m))); }
  function rowKey(side, i) { return cfg[(side > 0 ? 'u' : 'd') + (i + 1)]; }
  function rowGift(side, i) { var k = rowKey(side, i); if (INTER[k]) return null; var t = TT(); return t ? t.get(k) : null; }

  // -------------------------------------------------------------- trạng thái --
  var running = false, clock = 0, lastTs = 0, liveSrc = '', fontsReady = false, gotSettings = false;
  var viewers = Object.create(null), viewerN = 0, tagSeq = 0;
  var stuck = false, dist = 0, vel = 0, visV = 0, scroll = 0, holdT = 0, houseHp = 40000, houseHit = 0, houseLastHit = -99;
  var phase = 'run', phaseUntil = 0, winCount = 0, totW = 0, totL = 0, roundNo = 1;
  var coins = 0, zCount = 12, biome = 0, biomePrev = -1, biomeFade = 1, biomeBase = 0;
  var units = [], unitSeq = 0, vsOn = false, vsT = 0, clashX = 540, beamShare = 0.5, vsHitAt = 0, hit3D = 0;
  // [va là rung] mọi va chạm đều rung màn NHẸ (2 bên VS vả nhau, đàn vồ xe, quà cộng thêm vào xe / chiêu đang chạy, thần lao vào chỗ,
  // đạn trực thăng trúng đàn); tắt bằng ô "⚔️ VS: rung màn khi va nhau" (vsShake)
  function hitShake(a) { if (cfg.vsShake !== false && phase === 'run') shake = Math.max(shake, a); }
  var horde = [], hordeFront = 400, hordeBack = 200, hordeC = 300, squeezeK = 0;
  var objs = [], nextObjWx = 900, parts = [], shouts = [], pops = [];
  var power = null, nextHeliAt = 25, heli = null, shots = [], heliPend = 0;   // heliPend: số mét trực thăng bắn lùi còn chờ trừ
  var shake = 0, lastRealAt = -1e9, nextCloneAt = 3, testSeq = 0, lastGroan = 0;
  var oceanX = -400, oceanA = 0, cliffX = 1500, cliffA = 0, storm = 0;
  var oceanRise = -120, mtnRise = 0, seaHand = null, camZ = 1, PIV_Y = ROAD_Y + 40, VX0 = 0, VX1 = W, VY0 = 0, VY1 = H;   // máy quay lùi ra xa khi có sóng thần / vách núi
  // thế giới game phóng to WS lần + hạ đường xuống DROP px (nhân vật / xe to, cảnh lấp đầy khung); camZ lùi ra khi có thần
  var WS = 1.45, DROP = 330;
  function CZ() { return camZ * WS; }
  function camVis() { var px = hordeC, cz = CZ(), ps = PIV_Y + DROP; VX0 = px - px / cz; VX1 = px + (W - px) / cz; VY0 = PIV_Y - ps / cz; VY1 = PIV_Y + (H - ps) / cz; }
  function sx(wx) { return hordeC + (wx - hordeC) * CZ(); }
  function sy(wy) { return PIV_Y + DROP + (wy - PIV_Y) * CZ(); }
  var frameEl = null, cv = null, X = null, viewK = 1;
  var ROUND_END = { d: 0, c: 0, z: 0 };

  // ------------------------------------------------------------- người xem --
  var photos = Object.create(null), photoN = 0;
  var botsImg = new Image(); botsImg.src = BASE + 'assets/bots.jpg';
  var logoImg = new Image(); logoImg.src = BASE + 'assets/studio-logo.jpg';
  function ok(img) { return img && img.complete && img.naturalWidth > 1; }
  function photo(url) {
    var p = photos[url];
    if (!p) {
      if (photoN >= 600) { photos = Object.create(null); photoN = 0; }
      p = photos[url] = { img: null, state: 'loading' }; photoN += 1;
      var im = new Image(); im.crossOrigin = 'anonymous'; im.referrerPolicy = 'no-referrer'; im.decoding = 'async';
      im.onload = function () { p.img = im; p.state = im.naturalWidth ? 'ok' : 'fail'; };
      im.onerror = function () { p.state = 'fail'; };
      im.src = url;
    }
    return p;
  }
  function plainName(s) { return String(s || '').replace(/[\u{1D400}-\u{1D7FF}℀-⅏！-～①-⓿]/gu, function (c) { return c.normalize('NFKC'); }); }
  function newViewer(id, clone) {
    if (viewerN >= 3000) pruneViewers();
    viewerN += 1; tagSeq += 1;
    return (viewers[id] = { id: id, tag: tagSeq, nick: '', handle: '', avatar: '', bot: -1, female: null, clone: !!clone, seen: clock, lastShare: -1e9, side: 1 });
  }
  var FAKE_AV = /^https:\/\/api\.dicebear\.com\//i;
  function isFakeViewer(e) { return liveSrc === 'demo' || /^demo_/.test(String(e.userId || '')) || FAKE_AV.test(String(e.avatar || '')); }
  function viewerOf(e) {
    var id = e.userId || e.uniqueId || e.nickname || 'anon';
    var v = viewers[id] || newViewer(id, false);
    v.seen = clock;
    if (isFakeViewer(e)) {
      // người xem của dữ liệu chạy thử (live giả) = acc clone: tên tiếng Anh + mặt người nước ngoài
      if (v.fakeSlot === undefined) v.fakeSlot = nextCloneSlot();
      var fs2 = v.fakeSlot, ff = fs2 >= 48, fi = fs2 % 48, fh = (ff ? CLONE_F : CLONE_M)[fi];
      v.nick = cloneNick(fh); v.handle = fh; v.female = ff; v.bot = cloneIdx(fi, ff); v.avatar = ''; v.clone = true;
      return v;
    }
    v.nick = plainName(e.nickname || e.uniqueId || v.nick || 'TikTok user');
    if (e.uniqueId) v.handle = String(e.uniqueId).replace(/^@/, '');
    v.clone = false; v.bot = -1;
    if (e.avatar) { v.avatar = e.avatar; photo(e.avatar); }
    return v;
  }
  function pruneViewers() {
    var list = Object.keys(viewers).map(function (id) { return viewers[id]; }).sort(function (a, b) { return a.seen - b.seen; });
    for (var i = 0; i < list.length - 2000; i += 1) delete viewers[list[i].id];
    viewerN = Object.keys(viewers).length;
  }
  function cleanText(s, max) {
    var t = plainName(s).replace(/[\u0000-\u001f]/g, '').replace(/\s+/g, ' ').trim(), arr = Array.from(t);
    if (arr.length > max) t = arr.slice(0, max - 1).join('').trim() + '…';
    return t;
  }
  function nameOf(v, max) {
    max = max || 16;
    if (!v) return '';
    if (v.id === ONGCHULIVE.id) return ONGCHULIVE.nick;
    var nick = cleanText(v.nick && v.nick !== 'TikTok user' ? v.nick : '', max), id = v.handle ? '@' + cleanText(v.handle, max) : '';
    if (!id) return nick || 'TikTok user';
    if (cfg.nameShow === 'id' || !nick) return id;
    if (cfg.nameShow === 'both' && nick !== v.handle) return cleanText(nick + ' ' + id, max + 10);
    return nick;
  }
  function faceState(v) {
    if (!v) return 'logo';
    if (v.id === ONGCHULIVE.id) return ok(logoImg) ? 'logo' : 'wait';
    if (v.bot >= 0) return ok(botsImg) ? 'bot' : 'wait';
    if (v.avatar) { var p = photo(v.avatar); return p.state === 'ok' ? 'ok' : p.state === 'fail' ? (ok(logoImg) ? 'logo' : 'wait') : 'wait'; }
    return ok(logoImg) ? 'logo' : 'wait';
  }
  function drawFace(v, cx, cy, r, ring) {
    var st = faceState(v);
    X.save(); X.beginPath(); X.arc(cx, cy, r, 0, TAU); X.closePath(); X.clip();
    X.imageSmoothingEnabled = true; X.imageSmoothingQuality = 'high';
    if (st === 'logo') X.drawImage(logoImg, cx - r, cy - r, r * 2, r * 2);
    else if (st === 'bot') { var cell = botsImg.naturalWidth / 10, idx = v.bot % 96; X.drawImage(botsImg, (idx % 10) * cell, Math.floor(idx / 10) * cell, cell, cell, cx - r, cy - r, r * 2, r * 2); }
    else if (st === 'ok') { var im = photos[v.avatar].img, w = im.naturalWidth, h = im.naturalHeight, s = Math.min(w, h); X.drawImage(im, (w - s) / 2, (h - s) / 2, s, s, cx - r, cy - r, r * 2, r * 2); }
    else { X.fillStyle = '#d9dde4'; X.fillRect(cx - r, cy - r, r * 2, r * 2); X.fillStyle = '#9aa2ae'; ell(X, cx, cy - r * 0.18, r * 0.36, r * 0.36); X.fill(); ell(X, cx, cy + r * 0.62, r * 0.66, r * 0.44); X.fill(); }
    X.restore();
    if (ring) { X.beginPath(); X.arc(cx, cy, r + 2, 0, TAU); X.lineWidth = Math.max(3, r * 0.14); X.strokeStyle = ring; X.stroke(); X.lineWidth = 1.6; X.strokeStyle = 'rgba(0,0,0,0.6)'; X.beginPath(); X.arc(cx, cy, r + 2 + r * 0.08, 0, TAU); X.stroke(); }
  }

  // -------------------------------------------------------------- âm thanh --
  // Tiếng thật CC0 (Kenney) gộp trong assets/sfx.mp3 (vị trí ở sfx-map.js), giải mã 1 lần rồi CẮT thành đoạn ngắn
  // (app OngChuLive coi nguồn > 30 giây là nhạc nền và tắt tiếng) + tiếng tổng hợp WebAudio (còi xe, còi tàu, gió, xu, zombie rên).
  var sfx = (function () {
    var ac = null, master = null, comp = null, nb = null, clips = null, loading = false, loadTry = 0, voices = 0, last = Object.create(null);
    var skill = null, skLoading = false, skTry = 0; var skPlayed = Object.create(null);   // tiếng kỹ năng thu thật (assets/skill.mp3, bản đồ window.ZVD_SKILL)
    function init() {
      if (ac) { if (ac.state === 'suspended') ac.resume(); load(); return; }
      try {
        ac = new (window.AudioContext || window.webkitAudioContext)();
        comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.knee.value = 10; comp.ratio.value = 5; comp.attack.value = 0.004; comp.release.value = 0.2; comp.connect(ac.destination);
        master = ac.createGain(); master.connect(comp);
        var n = Math.floor(ac.sampleRate * 1.5); nb = ac.createBuffer(1, n, ac.sampleRate); var d = nb.getChannelData(0); for (var i = 0; i < n; i += 1) d[i] = Math.random() * 2 - 1;
      } catch (e) { ac = null; }
      load();
    }
    function loadSkill() {
      if (!ac || skill || skLoading || !window.ZVD_SKILL || skTry > 5) return;
      skLoading = true; skTry += 1;
      fetch(BASE + 'assets/skill.mp3').then(function (r) { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
        .then(function (buf) { return new Promise(function (res, rej) { ac.decodeAudioData(buf, res, rej); }); })
        .then(function (all) {
          var sr = all.sampleRate, src = all.getChannelData(0), out = Object.create(null), map = window.ZVD_SKILL;
          Object.keys(map).forEach(function (k) {
            var segs = Array.isArray(map[k][0]) ? map[k] : [map[k]];
            out['sk_' + k] = segs.map(function (seg) { var s0 = Math.max(0, Math.round(seg[0] * sr)), n = Math.max(1, Math.min(src.length - s0, Math.round(seg[1] * sr))); var b = ac.createBuffer(1, n, sr); b.copyToChannel(src.subarray(s0, s0 + n), 0); return b; });
          });
          skill = out; skLoading = false;
        })
        .catch(function () { skLoading = false; setTimeout(loadSkill, 4000 * skTry); });
    }
    function load() {
      loadSkill();
      if (!ac || clips || loading || !window.ZVD_SFX || loadTry > 5) return;
      loading = true; loadTry += 1;
      fetch(BASE + 'assets/sfx.mp3').then(function (r) { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
        .then(function (buf) { return new Promise(function (res, rej) { ac.decodeAudioData(buf, res, rej); }); })
        .then(function (all) {
          var sr = all.sampleRate, src = all.getChannelData(0), out = Object.create(null), map = window.ZVD_SFX;
          Object.keys(map).forEach(function (k) {
            out[k] = map[k].map(function (seg) {
              var s0 = Math.max(0, Math.round(seg[0] * sr)), n = Math.max(1, Math.min(src.length - s0, Math.round(seg[1] * sr)));
              var b = ac.createBuffer(1, n, sr); b.copyToChannel(src.subarray(s0, s0 + n), 0); return b;
            });
          });
          clips = out; loading = false;
        })
        .catch(function () { loading = false; setTimeout(load, 4000 * loadTry); });
    }
    function on() { return ac && master && num(cfg.loud, 70) > 0; }
    function vol() { return clamp(num(cfg.loud, 70), 0, 100) / 100; }
    function play(name, v, rate, pan, delay) {
      var list = (clips && clips[name]) || (skill && skill[name]);
      if (!list || voices > 28) return false;
      if (name.charAt(0) === 's' && name.charAt(2) === '_') skPlayed[name] = (skPlayed[name] || 0) + 1;
      var b = list[Math.floor(Math.random() * list.length)];
      var t0 = ac.currentTime + (delay || 0), src = ac.createBufferSource(), g = ac.createGain();
      src.buffer = b; src.playbackRate.value = rate || 1;
      g.gain.setValueAtTime(clamp(v, 0, 2), t0);
      var node = g;
      if (pan && ac.createStereoPanner) { var p = ac.createStereoPanner(); p.pan.value = clamp(pan, -1, 1); g.connect(p); node = p; }
      src.connect(g); node.connect(master);
      voices += 1; src.onended = function () { voices -= 1; try { src.disconnect(); g.disconnect(); if (node !== g) node.disconnect(); } catch (e) { /* bỏ qua */ } };
      src.start(t0);
      return true;
    }
    function env(g, t0, a, peak, d) { g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(peak, t0 + a); g.gain.exponentialRampToValueAtTime(0.0001, t0 + a + d); }
    function tone(type, f0, f1, dur, peak, delay, lp, vib) {
      var t0 = ac.currentTime + (delay || 0); var o = ac.createOscillator(), g = ac.createGain(); g.gain.value = 0; o.type = type; o.frequency.setValueAtTime(f0, t0); if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
      if (vib) { var lfo = ac.createOscillator(), lg = ac.createGain(); lfo.frequency.value = vib[0]; lg.gain.value = vib[1]; lfo.connect(lg); lg.connect(o.frequency); lfo.start(t0); lfo.stop(t0 + dur + 0.1); }
      env(g, t0, 0.02, peak, dur);
      if (lp) { var f = ac.createBiquadFilter(); f.type = lp[0] || 'lowpass'; f.frequency.value = lp[1]; f.Q.value = lp[2] || 0.8; o.connect(f); f.connect(g); } else o.connect(g);
      g.connect(master); o.start(t0); o.stop(t0 + dur + 0.08);
    }
    function noise(dur, freq, q, peak, delay, type, att, pan, f1) {
      var t0 = ac.currentTime + (delay || 0); var s = ac.createBufferSource(); s.buffer = nb; var f = ac.createBiquadFilter(); f.type = type || 'bandpass'; f.frequency.setValueAtTime(freq, t0); if (f1) f.frequency.exponentialRampToValueAtTime(f1, t0 + dur); f.Q.value = q || 1;
      var g = ac.createGain(); g.gain.value = 0; env(g, t0, att || 0.006, peak, dur); s.connect(f); f.connect(g);
      if (pan && ac.createStereoPanner) { var p = ac.createStereoPanner(); p.pan.value = clamp(pan, -1, 1); g.connect(p); p.connect(master); } else g.connect(master);
      s.start(t0, Math.random() * 0.4); s.stop(t0 + dur + 0.1);
    }
    function brass(freqs, t, dur, peak) { freqs.forEach(function (f) { tone('sawtooth', f, f, dur, peak, t, ['lowpass', 1800]); tone('sawtooth', f * 1.004, f * 1.004, dur, peak * 0.6, t, ['lowpass', 1400]); }); }
    function groan(pan, pitch) {   // zombie rên "uuurgh": răng cưa trầm qua lọc dải + rung
      var p = pitch || 1, d = rnd(0.55, 0.9);
      tone('sawtooth', 120 * p, 78 * p, d, 0.06, 0, ['bandpass', 520 * p, 2.4], [rnd(5, 8), 9]);
      tone('sawtooth', 182 * p, 120 * p, d * 0.9, 0.035, 0.02, ['bandpass', 900 * p, 3], [6, 6]);
      noise(d * 0.8, 700 * p, 1.5, 0.02, 0, 'bandpass', 0.08, pan);
    }
    var FX = {
      truck: function (v, pan) { if (play('sk_truck_hit', 1, 1, pan)) return; noise(0.9, 160, 0.7, 0.16, 0, 'lowpass', 0.05, pan); tone('square', 330, 330, 0.32, 0.05, 0.05, ['lowpass', 1600]); tone('square', 415, 415, 0.32, 0.04, 0.05, ['lowpass', 1600]); play('smash', 0.8, 0.8, pan, 0.35); play('boom', 0.5, 1, pan, 0.38); },
      train: function (v, pan) { if (play('sk_train_hit', 1, 1, pan)) return; tone('sine', 760, 740, 0.9, 0.07, 0, null, [5, 6]); tone('sine', 1010, 990, 0.9, 0.05, 0, null, [5, 8]); for (var k = 0; k < 5; k += 1) noise(0.12, 1200, 0.8, 0.07, 0.2 + k * 0.17, 'bandpass', 0.01, pan); play('smash', 0.7, 0.7, pan, 0.5); },
      meteor: function (v, pan) { if (play('sk_meteor_hit', 1, 1, pan)) return; noise(1.0, 2600, 0.8, 0.1, 0, 'bandpass', 0.3, pan, 300); play('lowboom', 1.0, 0.8, pan, 0.75); play('rock', 0.6, 0.8, pan, 0.85); },
      tornado: function (v, pan) { if (play('sk_tornado_hit', 1, 1, pan)) return; noise(1.6, 500, 0.6, 0.12, 0, 'bandpass', 0.5, pan, 900); noise(1.4, 1600, 1.2, 0.04, 0.2, 'bandpass', 0.4, pan, 700); },
      wave: function (v, pan) { if (play('sk_wave_hit', 1, 1, pan)) return; noise(1.5, 1800, 0.5, 0.16, 0, 'lowpass', 0.2, pan, 250); play('lowboom', 0.9, 0.7, pan, 0.4); },
      titan: function (v, pan) { if (play('sk_titan_hit', 1, 1, pan)) return; noise(0.12, 3800, 0.6, 0.22, 0, 'highpass', 0.002, pan); play('zap', 0.9, 0.5, pan, 0.02); play('lowboom', 1.0, 0.55, pan, 0.08); noise(1.6, 120, 0.6, 0.16, 0.1, 'lowpass', 0.05, pan); },
      tank: function (v, pan) { if (play('sk_tank_hit', 1, 1, pan)) return; play('boom', 0.6, 1.2, pan); noise(0.6, 140, 0.7, 0.1, 0, 'lowpass', 0.05, pan); },
      truckAmb: function (v, pan) { play('sk_truck_amb', v, 1 + rnd(-0.04, 0.04), pan); },
      tankAmb: function (v, pan) { play('sk_tank_amb', v, 1 + rnd(-0.04, 0.04), pan); },
      trainAmb: function (v, pan) { play('sk_train_amb', v, 1 + rnd(-0.03, 0.03), pan); },
      meteorAmb: function (v, pan) { play('sk_meteor_amb', v, 1 + rnd(-0.05, 0.05), pan); },
      tornadoAmb: function (v, pan) { play('sk_tornado_amb', v, 1 + rnd(-0.05, 0.05), pan); },
      waveAmb: function (v, pan) { play('sk_wave_amb', v, 1 + rnd(-0.04, 0.04), pan); },
      titanAmb: function (v, pan) { play('sk_titan_amb', v, 1 + rnd(-0.05, 0.05), pan); },
      strike: function (v, pan) { if (!play('sk_strike', 0.75, 1 + rnd(-0.08, 0.08), pan)) { play('zap', 0.9, 1, pan); play('boom', 0.5, 0.4, pan); } },
      combo: function (v, pan) { if (!play(v >= 1 ? 'sk_vip_hit' : 'sk_combo_hit', 1, 1, pan)) brass([392, 494, 587], 0, 0.5, 0.05); },
      eat: function (v, pan) { play('punch', 0.35, 1.5 + Math.random() * 0.3, pan); if (Math.random() < 0.55) groan(pan, rnd(0.9, 1.2)); },
      groan: function (v, pan) { groan(pan, rnd(0.8, 1.15)); },
      coin: function () { tone('square', 1318, 1318, 0.07, 0.035, 0, ['lowpass', 5000]); tone('square', 1760, 1760, 0.16, 0.035, 0.06, ['lowpass', 5000]); },
      car: function (v, pan) { play('smash', 0.7, 1, pan); play('glass', 0.5, 1.1, pan, 0.05); },
      power: function () { play('magic', 0.6, 1, 0); tone('square', 523, 523, 0.1, 0.04, 0); tone('square', 659, 659, 0.1, 0.04, 0.1); tone('square', 784, 784, 0.1, 0.04, 0.2); tone('square', 1046, 1046, 0.25, 0.05, 0.3); },
      heli: function () { if (play('sk_heli_fly', 0.9, 1, 0.35)) return; for (var k = 0; k < 8; k += 1) noise(0.08, 300, 0.8, 0.05, k * 0.11, 'bandpass', 0.01); },
      gun: function (v, pan) { if (play('sk_heli_gun', 0.85, 0.94 + Math.random() * 0.12, pan)) return; for (var k = 0; k < 9; k += 1) { noise(0.045, 2200, 0.7, 0.07, k * 0.07, 'bandpass', 0.002, pan); noise(0.07, 160, 0.9, 0.1, k * 0.07, 'lowpass', 0.002, pan); } },
      rocket: function (v, pan) { if (play('sk_heli_rocket', 0.8, 0.95 + Math.random() * 0.1, pan)) return; noise(1.0, 2400, 0.7, 0.07, 0, 'bandpass', 0.01, pan, 500); },
      rboom: function (v, pan) { if (play('sk_heli_boom', 0.95, 0.92 + Math.random() * 0.16, pan)) return; play('boom', 0.8, 1, pan); play('lowboom', 0.7, 1, pan, 0.03); },
      zap: function (v) { play('zap', 0.12 + 0.1 * v, 0.8 + Math.random() * 0.5, rnd(-0.3, 0.3)) || noise(0.12, 2600, 1, 0.03, 0, 'bandpass', 0.01); },
      fire: function () { play('fire', 0.2, 0.9 + Math.random() * 0.3, 0.3); },
      boom: function (v, pan) { play('boom', 0.9, 0.9, pan); play('lowboom', 0.8, 0.9, pan, 0.05); },
      house: function (v, pan) { play('wood', 0.45, 0.8 + Math.random() * 0.3, pan); },
      hold: function (n) { if (n <= 3 && play('v_' + n, 0.9, 1, 0)) return; tone('square', 880, 880, 0.09, 0.05); },
      win: function () {
        brass([262, 330, 392], 0, 0.22, 0.05); brass([294, 370, 440], 0.22, 0.22, 0.05); brass([330, 415, 494], 0.44, 0.22, 0.05); brass([392, 494, 587, 784], 0.66, 1.3, 0.06);
        play('jingle', 0.6, 1, 0, 0.1); play('v_winner', 1, 1, 0, 1.1);
        for (var k = 0; k < 7; k += 1) noise(rnd(1.4, 2.4), 600 + Math.random() * 1800, 0.9, 0.05, 0.5 + Math.random() * 0.4, 'bandpass', 0.35);
      },
      lose: function () { brass([392, 494], 0, 0.3, 0.05); brass([349, 440], 0.32, 0.3, 0.05); brass([311, 392], 0.64, 0.3, 0.05); brass([262, 330], 0.96, 1.1, 0.05); play('v_destroyed', 0.9, 1, 0, 1.2); play('lowboom', 1, 0.7, 0, 0.1); },
      round: function () { play('bell', 0.5, 1, 0); play('v_go', 0.8, 1, 0, 0.4); }
    };
    var GAP = { eat: 90, coin: 45, groan: 2500, zap: 260, fire: 400, house: 160, car: 120, truck: 300, train: 300, meteor: 300, tornado: 400, wave: 600, titan: 600, tank: 250, strike: 180, combo: 500, gun: 250, rocket: 150, rboom: 150,
      truckAmb: 1500, tankAmb: 1500, trainAmb: 1500, meteorAmb: 1500, tornadoAmb: 1500, waveAmb: 1800, titanAmb: 1800 };
    return {
      init: init,
      ready: function () { return { ctx: ac ? ac.state : 'none', clips: clips ? Object.keys(clips).length : 0, skill: skill ? Object.keys(skill).length : 0, played: skPlayed, voices: voices }; },
      fx: function (name, v, pan) {
        if (!on() || !FX[name]) return;
        var t = nowMs(); if (GAP[name] && t - (last[name] || 0) < GAP[name] * (0.7 + Math.random() * 0.6)) return; last[name] = t;
        master.gain.value = vol();
        try { FX[name](v === undefined ? 0.5 : v, pan || 0); } catch (e) { /* bỏ qua */ }
      }
    };
  })();

  // ------------------------------------------------------- xe / chiêu (units) --
  function sideUnits(side) { return units.filter(function (u) { return u.side === side && !u.leaving; }); }
  function sidePool(side) { var s = 0; for (var i = 0; i < units.length; i += 1) if (units[i].side === side && !units[i].leaving) s += units[i].m; return s; }
  function topOwners(side) {
    var map = Object.create(null), arr = [];
    units.forEach(function (u) { if (u.side !== side || u.leaving) return; u.own.forEach(function (o) { if (!map[o.v.id]) { map[o.v.id] = { v: o.v, m: 0, at: 0 }; arr.push(map[o.v.id]); } map[o.v.id].m += o.m * (u.m / Math.max(1, u.tot)); map[o.v.id].at = Math.max(map[o.v.id].at, o.at); }); });
    arr.sort(function (a, b) { return b.m - a.m; });
    return arr;
  }
  // MỖI QUÀ = 1 XE / 1 THẦN RIÊNG (5 người tặng tàu hoả → 5 tàu hoả lần lượt phi ra, chồng lên nhau; chiếc nào hết số mét thì
  // rời đi, chiếc đang chờ phi vào thay). Riêng xe tăng của tim / theo dõi / chia sẻ gộp chung 1 xe.
  // Số xe / thần cùng loại hiện cùng lúc: dư thì chờ ngoài màn, tới lượt mới phi ra.
  var SLOTS = { tank: 1, truck: 12, train: 12, tornado: 12, meteor: 12, wave: 4, titan: 4 };   // [đủ từng quà] xe / chiêu cùng loại nhập làm 1 nên cho tới 12 chiếc lao vào liền (mỗi quà 1 lần húc), không phải chờ chiếc trước hết mét
  function newUnit(type, ut) {
    unitSeq += 1;
    var u = { id: unitSeq, type: type, side: ut.side, w: ut.w, m: 0, tot: 0, own: [], mult: 0, born: clock, x: ut.side > 0 ? -ut.w - 80 : W + 80, ent: 0, leaving: false, lv: 0, vip: 0, ang: 0, bump: 0, lastAdd: clock, wait: clock, slot: 0, hid: false };
    if (type === 'meteor') { u.fx = W + 260; u.fy = 420; }
    units.push(u);
    return u;
  }
  function addUnit(type, m, v, cnt, opts) {
    opts = opts || {};
    var ut = UT[type]; if (!ut || m <= 0 || cloneBlocked(v)) return null;
    if (v.clone) {   // clone (cả người xem của live giả) giữ tối đa cloneRoom() mét mỗi phe — người thật không giới hạn
      var room = cloneRoom() - cloneMeters(ut.side);
      if (room < 50) return null;
      m = Math.min(m, room);
    }
    cnt = Math.max(1, Math.round(cnt || 1));
    var u = null, fresh = true;
    if (type === 'tank') {
      for (var i = 0; i < units.length; i += 1) if (units[i].type === type && !units[i].leaving) { u = units[i]; fresh = false; break; }
      if (!u) u = newUnit(type, ut);
      u.m += m; u.tot += m; u.mult += cnt; u.lastAdd = clock; u.vip = Math.max(u.vip, opts.vip || 0);
      var o = null; for (var k = 0; k < u.own.length; k += 1) if (u.own[k].v === v) { o = u.own[k]; break; }
      if (!o) { o = { v: v, m: 0, at: clock, clone: !!v.clone }; u.own.push(o); }
      o.m += m; o.at = clock;
    } else {
      // tặng ×N (combo) → N xe, cách nhau 0,35 giây; quá 200 thì chia đều số mét cho 200 xe (không mất mét nào)
      var n = Math.min(cnt, 200), each = m / n, last = 0;
      units.forEach(function (q) { if (q.type === type && !q.leaving) last = Math.max(last, q.wait); });
      for (var j = 0; j < n; j += 1) {
        var q = newUnit(type, ut);
        q.m = each; q.tot = each; q.mult = 1; q.vip = opts.vip || 0;
        q.wait = Math.max(clock, last + 0.35) + j * 0.35;
        q.own.push({ v: v, m: each, at: clock, clone: !!v.clone });
        if (!u) u = q;
      }
    }
    if (!opts.quiet) {
      shout(T('shout_' + type), ut.col, ut.side, opts.vip); if (v.clone) shouts[shouts.length - 1].clone = true;
      sfx.fx(type, 0.8, ut.side > 0 ? -0.4 : 0.4);
      if (!fresh) { u.bump = 1; hitShake(10); }   // [va là rung] quà cộng thêm vào xe / chiêu đang chạy: xe giật + rung nhẹ
    }
    if (!opts.noPop) popPush({ v: v, side: ut.side, type: type, m: m, cnt: cnt, gift: opts.gift || null, inter: type === 'tank' });
    return u;
  }
  // xếp lượt từng loại: chiếc cũ nhất đứng đầu (đang bị trừ mét), quá số chỗ thì chờ ngoài màn
  function assignSlots() {
    var by = {};
    units.forEach(function (u) { if (!u.leaving) (by[u.type] = by[u.type] || []).push(u); });
    Object.keys(by).forEach(function (ty) {
      by[ty].sort(function (a, b) { return a.id - b.id; });
      var cap = SLOTS[ty] || 4, k = 0;
      by[ty].forEach(function (u) { if (k < cap && clock >= u.wait) { u.slot = k; u.hid = false; k += 1; } else { u.hid = true; u.slot = cap; if (u.ent < 1) u.x = u.side > 0 ? -u.w - 80 : W + 80; } });
    });
  }
  function splitAdd(side, m, v, cnt, vip) {
    var types = side > 0 ? ['truck', 'tornado', 'wave'] : ['train', 'meteor', 'titan'];
    types.forEach(function (t) { addUnit(t, m / types.length, v, cnt, { vip: vip, quiet: true, noPop: true }); });
    popPush({ v: v, side: side, type: types[0], m: m, cnt: cnt || 1, gift: curGift, inter: false });
    var ut = UT[types[0]];
    shout(vip >= 2 ? '1,500,000M VIP SUPPER!!' : vip ? 'COMBO VIP!!' : 'COMBO!!', side > 0 ? '#6ff0ff' : '#ffb040', side, vip);
    sfx.fx('combo', vip ? 1 : 0, 0);
    sfx.fx(side > 0 ? 'wave' : 'titan', 1, side > 0 ? -0.4 : 0.4);
    sfx.fx(types[0], 1, side > 0 ? -0.4 : 0.4);
    shake = Math.max(shake, vip >= 2 ? 26 : 14);
    return ut;
  }
  // bỏ phần mét của acc clone khỏi mọi xe (người thật tới / tắt clone)
  function dropCloneUnits() {
    units.forEach(function (u) {
      var cm = 0; u.own.forEach(function (o) { if (o.clone) cm += o.m; });
      if (cm <= 0) return;
      var share = cm / Math.max(1, u.tot);
      u.m = Math.max(0, u.m - u.m * share); u.tot -= cm;
      u.own = u.own.filter(function (o) { return !o.clone; });
      if (u.m < 1 || !u.own.length) { u.m = 0; u.leaving = true; }
    });
    pops = pops.filter(function (p) { return !p.v.clone; });
  }
  var curGift = null;
  function giveSide(v, side, rowIdx, cnt) {
    var row = ROWS[rowIdx], m = rowMeters(rowIdx) * cnt;
    if (m <= 0) return;
    v.side = side;
    var gk = rowKey(side, rowIdx); curGift = INTER[gk] ? null : gk;
    if (row.kind === 'unit') addUnit(side > 0 ? row.upT : row.downT, m, v, cnt, { gift: curGift });
    else splitAdd(side, m, v, cnt, row.kind === 'vip' ? 2 : row.kind === 'combovip' ? 1 : 0);
  }
  function rowOfGift(giftName, unit) {
    var t = TT(); if (!t) return null;
    var g = t.fromEvent(giftName, unit), n = t.norm(giftName || '');
    for (var s = 0; s < 2; s += 1) for (var i = 0; i < NR; i += 1) {
      var side = s ? -1 : 1, sg = rowGift(side, i); if (!sg) continue;
      if ((g && g.key === sg.key) || (!g && n && (t.norm(sg.tt) === n || t.norm(sg.vi || '') === n))) return [side, i];
    }
    return null;
  }
  function rowsOfInter(kind) { var r = []; for (var s = 0; s < 2; s += 1) for (var i = 0; i < NR; i += 1) { var side = s ? -1 : 1; if (rowKey(side, i) === kind) r.push([side, i]); } return r; }

  // --------------------------------------------------------------- sự kiện --
  function canPlay() { return phase === 'run'; }
  function cloneBlocked(v) { return !!(v && v.clone && !cfg.cloneOn); }   // tắt clone: không clone nào được ra (cả quà để dành)
  function giftEvent(v, e) {
    if (cloneBlocked(v)) return;
    var unit = Math.max(1, Math.round(e.diamondCount && e.repeatCount ? e.diamondCount / Math.max(1, e.repeatCount) : (e.diamondCount || 1)));
    var t = TT(), g = e.giftName && t ? t.fromEvent(e.giftName, unit) : null; if (g) unit = g.coins;
    var cnt = Math.max(1, Math.round(e.repeatCount || 1));
    if (!canPlay()) { var pf = function () { giftEvent(v, e); }; pf.clone = !!v.clone; pending.push(pf); return; }
    var r = rowOfGift(e.giftName, unit);
    if (r) { giveSide(v, r[0], r[1], cnt); return; }
    // quà ngoài 2 cột: tính như xe rác UP (mỗi xu = số mét hàng 1) — không để mất quà của người xem
    if (cfg.otherGifts === 'up' || cfg.otherGifts === 'down') {
      var side = cfg.otherGifts === 'down' ? -1 : 1;
      addUnit(side > 0 ? 'truck' : 'train', rowMeters(0) * unit * cnt, v, cnt, {});
    }
  }
  var pending = [];   // quà tới lúc màn thắng / thua: để dành, ván mới chạy ngay
  // hàng quà đặt là tim / theo dõi / chia sẻ: mỗi lượt (cả từng tim trong 1 lần thả nhiều tim) = 1 phần quà của hàng đó
  function interEvent(v, kind, mult) {
    if (cloneBlocked(v)) return true;
    var list = rowsOfInter(kind), n = Math.max(1, Math.round(mult || 1));
    if (!list.length) return false;
    if (!canPlay()) { var pf = function () { interEvent(v, kind, n); }; pf.clone = !!v.clone; pending.push(pf); return true; }
    list.forEach(function (s) { giveSide(v, s[0], s[1], n); });
    return true;
  }
  // tương tác tới lúc màn thắng / thua: cộng dồn theo người (không giới hạn, không mất lượt), ván mới chạy ngay
  var pendingTank = Object.create(null);
  function interTank(v, m) {
    if (cloneBlocked(v)) return;
    if (m <= 0) return;
    if (!canPlay()) { var q = pendingTank[v.id]; if (q) q.m += m; else pendingTank[v.id] = { v: v, m: m }; return; }
    addUnit('tank', m, v, 1, { quiet: unitAlive('tank') });
  }
  // các thần cùng loại đang hiện, theo lượt (chiếc tới trước = vị trí chính); k = mức trồi lên 0 → 1, rời đi thì chìm xuống
  function godList(type) {
    var arr = units.filter(function (u) { return u.type === type && !u.hid && clock >= u.wait && (!u.leaving || u.lv < 1); });
    arr.sort(function (a, b) { return a.id - b.id; });
    return arr.map(function (u, i) { return { id: u.id, slot: i, vip: u.vip, k: clamp(u.ent, 0, 1) * (u.leaving ? clamp(1 - u.lv, 0, 1) : 1) }; });
  }
  function unitAlive(type) { for (var i = 0; i < units.length; i += 1) if (units[i].type === type && !units[i].leaving) return true; return false; }
  // MỌI lượt tim / theo dõi / chia sẻ đều được tính (không trần số tim, không chặn lặp) — user 21/11: "không được bỏ lỡ cái nào"
  function handleLike(v, n) { n = Math.max(1, Math.round(n || 1)); if (interEvent(v, 'like', n)) return; interTank(v, Math.round(num(cfg.likeM, 300) * n)); }
  function handleFollow(v) { if (interEvent(v, 'follow')) return; interTank(v, Math.round(num(cfg.followM, 1000))); }
  function handleShare(v) { if (interEvent(v, 'share')) return; interTank(v, Math.round(num(cfg.shareM, 1000))); }

  // ------------------------------------------------------------ hiệu ứng --
  function shout(text, col, side, vip) {
    shouts.push({ text: text, col: col, t0: clock, dur: vip ? 2 : 1.4, side: side || 0, big: !!vip });
    if (shouts.length > 3) shouts.shift();
  }
  function part(o) { if (parts.length < 700) parts.push(o); }
  function puffAt(x, y, col, n) { for (var i = 0; i < (n || 6); i += 1) part({ k: 'smoke', x: x + rnd(-20, 20), y: y + rnd(-20, 10), vx: rnd(-60, 60), vy: rnd(-90, -20), life: 0, max: rnd(0.6, 1.1), r: rnd(14, 26), col: col || 'rgba(230,225,215,0.9)' }); }
  function sparks(x, y, col, n, sp) { for (var i = 0; i < n; i += 1) { var a = rnd(0, TAU), s = rnd(120, sp || 520); part({ k: 'spark', x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 80, life: 0, max: rnd(0.25, 0.6), r: rnd(2, 5), col: col }); } }
  function floatText(text, x, y, col, size) { part({ k: 'text', x: x, y: y, vx: 0, vy: -80, life: 0, max: 1, text: text, col: col, r: size || 36 }); }

  // ------------------------------------------------------------- đàn zombie --
  var ZCOATS = ['#7a5230', '#7a5230', '#6a4628', '#8a5a34', '#5a4a3a', '#6e5a3c'];
  var HAT_OF = { police: 'police', cap: 'cap', bowler: 'bowler', safari: 'safari', beanie: 'cap', helmet: 'football' };
  function zVariant(fromHuman) {
    var h = fromHuman, r = Math.random();
    var hat = h && HAT_OF[h.hat] ? HAT_OF[h.hat] : r < 0.22 ? 'cone' : r < 0.34 ? 'bucket' : r < 0.4 ? 'football' : 'none';
    var v = {
      skin: Math.floor(Math.random() * 4), seed: Math.random() * 10, hat: hat, hatCol: h ? h.hatCol : pick(['#d24a3a', '#2f6fd1', '#e8a020']),
      coat: h && Math.random() < 0.6 ? h.shirt : pick(ZCOATS), pants: h ? h.pants : pick(['#5a4632', '#4a3a2a', '#3a3a44', '#5a4030']),
      shirt: '#f2efe6', tie: h && h.tie ? h.tie : '#c8161e',
      eyeA: rnd(0.95, 1.15), eyeB: rnd(0.85, 1.1), look: rnd(-1.2, 1.2), drool: Math.random() < 0.35, flag: !h && Math.random() < 0.06
    };
    if (hat === 'football') { v.coat = '#b81a1a'; v.pants = '#e8e8e8'; v.tie = '#b81a1a'; v.shirt = '#b81a1a'; }
    v.model = h ? (h.model === 0 ? 1 : (Math.random() < 0.5 ? 0 : 2)) : pick([0, 0, 1, 2, 2]);
    return v;
  }
  function newZ(v) { return { v: v, x: hordeBack - 40, y: ROAD_Y + 30, ph: Math.random(), hopT: rnd(0, 3), hopH: 0, sc: rnd(0.78, 0.86) }; }
  // live gốc chỉ vẽ vài con chụm lại (14 con → 3–4 hình, 70 con → cột ~10 hình khi VS)
  function visCount(n) { return n <= 3 ? Math.max(1, n) : Math.round(clamp(2 + n / 9, 3, 14)); }
  function syncHorde() {
    var want = visCount(zCount);
    while (horde.length < want) horde.push(newZ(zVariant(null)));
    while (horde.length > want) horde.pop();
  }
  // giới hạn số zombie (cài đặt zMax): đủ rồi thì ăn người không cộng thêm
  function zLimit() { return Math.max(1, Math.round(num(cfg.zMax, 100))); }
  function addZombie(fromHuman, x, y) {
    if (zCount >= zLimit()) return false;
    zCount += 1;
    if (horde.length < visCount(zCount)) { var z = newZ(zVariant(fromHuman)); z.x = x; z.y = y; horde.push(z); }
    else if (horde.length) horde[Math.floor(Math.random() * horde.length)].v = zVariant(fromHuman);   // mặc đồ người vừa bị cắn
    return true;
  }
  // chữ "+N ZOMBIE": ăn nhiều người liền nhau thì GỘP vào 1 chữ, số N đúng bằng số vừa cộng vào bộ đếm (không chồng "1 ZOMBIE" lên nhau)
  var zPop = null, zMaxPopAt = -99;
  function zombiePlus(x, y) {
    var p = zPop && clock - zPop.at < 0.9 && parts.indexOf(zPop.part) >= 0 ? zPop : null;
    if (p) { p.n += 1; p.at = clock; p.part.life = 0; p.part.x = x; p.part.y = y; p.part.text = fmt(T('plusZ'), { n: p.n }); return; }
    floatText(fmt(T('plusZ'), { n: 1 }), x, y, '#9be84a', 34);
    zPop = { part: parts[parts.length - 1], n: 1, at: clock };
  }
  function roadTop(sx) { if (!w3err) return ROAD_Y; var wx = scroll + sx; return ROAD_Y + 22 * Math.sin(wx / 520) + 12 * Math.sin(wx / 190 + 1.3); }
  function feetY(sx) { return roadTop(sx) + 34; }

  // ---------------------------------------------------------- vật trên đường --
  var HUMAN_LIST = A.HUMANS;
  function spawnObjs() {
    while (nextObjWx < scroll + W + 260) {
      var wx = nextObjWx, r = Math.random();
      if (r < 0.42 && cfg.humansOn) {
        var n = Math.random() < 0.35 ? 2 + Math.floor(Math.random() * 3) : 1;
        for (var i = 0; i < n; i += 1) { var hv = Object.assign({ seed: Math.random() * 10 }, pick(HUMAN_LIST)); hv.model = /blonde|redhead|granny/.test(hv.kind) ? 0 : 1; objs.push({ k: 'human', wx: wx + i * 60, v: hv, ph: Math.random(), run: 0, s: rnd(0.9, 1.02), lane: i }); }
        nextObjWx += rnd(320, 620) + n * 50;
      } else if (r < 0.72) {
        var pat = Math.random(), nc = 5 + Math.floor(Math.random() * 5);
        if (pat < 0.4) {   // cột xu đứng (như live mẫu)
          for (var j = 0; j < nc; j += 1) for (var q = 0; q < 3; q += 1) objs.push({ k: 'coin', wx: wx + j * 50, h: 50 + q * 44, ph: j * 0.3 + q * 0.1 });
        } else {
          for (var j2 = 0; j2 < nc; j2 += 1) objs.push({ k: 'coin', wx: wx + j2 * 46, h: pat < 0.7 ? 50 + Math.sin(j2 / (nc - 1) * Math.PI) * 110 : 60, ph: j2 * 0.3 });
        }
        nextObjWx += nc * 50 + rnd(200, 420);
      } else if (r < 0.88 && cfg.carsOn) {
        // xe có người ngồi bên trong (xe cảnh sát 1–2 người, xe dân 1–4 người, sơn nhiều màu): zombie lao tới thì cửa bật, người nhảy ra
        var pol = Math.random() < 0.3, nOcc = pol ? 1 + (Math.random() < 0.6 ? 1 : 0) : 1 + Math.floor(Math.random() * 4), occ = [];
        for (var si = 0; si < nOcc; si += 1) { var ov = Object.assign({ seed: Math.random() * 10 }, pick(HUMAN_LIST)); ov.model = /blonde|redhead|granny/.test(ov.kind) ? 0 : 1; occ.push({ v: ov }); }
        objs.push({ k: 'car', wx: wx, kind: pol ? 'police' : 'civ', paint: Math.floor(Math.random() * 8), flip: Math.random() < 0.5, hit: false, rot: 0, vy: 0, vx: 0, y: 0, occ: occ, doors: 0 });
        nextObjWx += rnd(460, 800);
      } else {
        nextObjWx += rnd(200, 400);
      }
    }
  }
  function startPower(kind) {
    if (!cfg.powerOn) return;
    power = { kind: kind || pick(w3err ? ['giant', 'dragon', 'ninja', 'balloon', 'gold', 'football', 'tsunami'] : ['giant', 'balloon', 'gold']), t0: clock, dur: 9 };
    sfx.fx('power');
    if (power.kind === 'gold') for (var i = 0; i < 26; i += 1) objs.push({ k: 'coin', wx: scroll + W + 40 + i * 42, h: 50 + (i % 6) * 26, ph: i * 0.3 });
  }
  function stepObjs(dt) {
    var front = hordeFront, back = hordeBack;
    for (var i = objs.length - 1; i >= 0; i -= 1) {
      var o = objs[i], sx = o.wx - scroll;
      if (o.k === 'human') {
        if (o.jump) {   // người nhảy ra khỏi xe: cung nhảy từ ghế ra mặt đường, chưa bị cắn khi còn trên không
          var jk = clamp((clock - o.jump.t0) / o.jump.dur, 0, 1), je = jk * jk * (3 - 2 * jk);
          o.jy = o.jump.y0 * (1 - jk) + o.jump.h * 4 * jk * (1 - jk); o.zz = lerp(o.jump.z0, o.jump.z1, je);
          if (jk >= 1) { o.jy = 0; o.jump = null; }
          else { o.ph += dt * 2.2; continue; }
        }
        if (!o.gone) {
          if (sx - front < (w3err ? 420 : 760)) o.run = 1;
          if (o.run && vel > 0) o.wx += 70 * dt;
          o.ph += dt * (o.run ? 2.2 : 0.4);
          var reach = power && (power.kind === 'giant' || power.kind === 'dragon') ? 140 : 8;
          if (sx <= front + reach && sx > back - (o.fromCar ? 340 : 60) && phase === 'run') {   // người nhảy từ xe ra rơi vào giữa / sau đàn vẫn bị cắn
            o.gone = true; puffAt(sx, feetY(sx) - 50, 'rgba(160,214,90,0.9)', 8);
            if (addZombie(o.v, sx, feetY(sx))) zombiePlus(sx, feetY(sx) - 130);
            else if (clock - zMaxPopAt > 3) { zMaxPopAt = clock; floatText(fmt(T('zMax'), { n: fmtN(zLimit()) }), sx, feetY(sx) - 130, '#ffd84a', 34); }
            sfx.fx('eat', 0.6, (sx / W - 0.5)); objs.splice(i, 1); continue;
          }
        }
      } else if (o.k === 'coin') {
        if (sx <= front + 10 && sx > back - 80) { coins += 1; sparks(sx, feetY(sx) - o.h, '#ffe680', 4, 220); sfx.fx('coin'); objs.splice(i, 1); continue; }
      } else if (o.k === 'car') {
        if (!o.hitAt && sx - 110 <= front && sx > back - 160 && phase === 'run') carStruck(o, 420, -620, 0.3);
        if (o.hitAt) {
          o.doors = Math.min(1, (clock - o.hitAt) / 0.18);   // cửa bật mở
          if (!o.hit && clock - o.hitAt > o.flyAfter) { o.hit = true; o.vx = o.fvx; o.vy = o.fvy; o.y = 0; o.spin = rnd(4, 8); }   // người ra hết rồi xe mới bị hất tung
          else if (!o.hit) o.rot = Math.sin((clock - o.hitAt) * 60) * 0.03;   // xe rung lắc khi bị đàn zombie vồ
        }
        if (o.hit) { o.wx += o.vx * dt; o.y += o.vy * dt; o.vy += 1500 * dt; o.rot += o.spin * dt; if (o.y > 900) { objs.splice(i, 1); continue; } }
      } else if (o.k === 'crate') {
        if (o.fall) { o.h = Math.max(0, o.h - 520 * dt); }
        if (o.h <= 0 && sx <= front + 10 && sx > back - 80) { startPower(null); sparks(sx, feetY(sx) - 30, '#ff8ad0', 18, 380); objs.splice(i, 1); continue; }
      }
      if (sx < -400 || sx > W + 900) objs.splice(i, 1);
    }
    // trực thăng chiến đấu: bay từ phía trước tới đón đầu đàn zombie, xả súng máy + phóng tên lửa VÀO đàn → đàn bị đẩy lùi; thả hộp "?"
    if (cfg.powerOn && !heli && clock > nextHeliAt && phase === 'run') spawnHeli();
    if (heli) {
      var firing = heliFire(); heli.kick *= Math.exp(-dt * 9); heli.rkick *= Math.exp(-dt * 6);   // giật lùi tắt dần như lò xo
      heli.fire = lerp(heli.fire, firing ? 1 : 0, Math.min(1, dt * 4));
      heli.x -= (330 - 120 * heli.fire) * dt;   // đang xả súng thì bay chậm lại
      if (!heli.drop && heli.x < 760 && cfg.powerOn) { heli.drop = true; objs.push({ k: 'crate', wx: scroll + heli.x, h: feetY(heli.x) - heli.y - 40, fall: true }); }
      if (heli.x < -320) { heli = null; nextHeliAt = clock + rnd(35, 60); }
    }
    stepShots(dt);
    if (power && clock - power.t0 > power.dur) power = null;
  }
  function spawnHeli() { heli = { x: W + 300, y: LY(470), drop: false, burst: 0, nextShot: clock + 0.45, nextRocket: clock + 0.8, rockets: 0, flash: -9, fire: 0, kick: 0, rkick: 0 }; sfx.fx('heli'); }
  // nòng súng / ống tên lửa (toạ độ logic): bản 3D lấy từ mô hình, bản 2D ước theo hình vẽ
  function heliGun(kind) {
    var a = !w3err && Wd && Wd.anchors && Wd.anchors[kind];
    if (a) { var k = CZ(); return { x: hordeC + (a.x - hordeC) / k, y: PIV_Y + (a.y - PIV_Y - DROP) / k }; }
    return kind === 'heliGun' ? { x: heli.x - 90, y: heli.y + 30 } : { x: heli.x - 30, y: heli.y + 40 };
  }
  // bắn THẲNG vào đàn zombie: mỗi viên đạn / quả tên lửa trúng đàn đẩy đàn lùi lại (tổng mỗi lượt bay ≈ ô cài đặt heliPush mét),
  // không mất zombie nào; đàn bị đẩy thì cảnh nền trôi ngược (tụt về)
  function heliPushM(k) { return Math.max(0, num(cfg.heliPush, 1000)) * k; }
  function heliFire() {
    if (phase !== 'run' || !heli) return false;
    var m = heliGun('heliGun'), hi = Math.min(m.x - 70, hordeFront + 10), lo = Math.max(hordeBack - 10, m.x - 700);
    if (m.x > W + 40 || hi - lo < 30) return false;   // chỉ bắn khi đã vào màn và đàn zombie còn ở phía trước mũi
    if (clock >= heli.nextShot) {
      if (heli.burst <= 0) { heli.burst = 8 + Math.floor(Math.random() * 5); heli.sweep = hi; sfx.fx('gun', 1, clamp(m.x / W - 0.5, -0.8, 0.8)); }
      var tx = clamp(heli.sweep + rnd(-22, 22), lo, hi);
      heli.sweep = Math.max(lo, heli.sweep - rnd(14, 30));   // loạt đạn quét dọc đàn zombie
      shots.push({ k: 'b', x0: m.x, y0: m.y, x: m.x, y: m.y, hx: tx, ty: feetY(tx) - rnd(10, 120), life: 0, max: Math.max(0.06, Math.hypot(tx - m.x, feetY(tx) - m.y) / 3400), push: heliPushM(0.012) });
      heli.flash = clock; heli.aim = tx; heli.pitch = Math.atan2(feetY(tx) - m.y, m.x - tx); heli.burst -= 1; heli.kick = Math.min(1.2, heli.kick + 0.32);   // mỗi viên đạn giật lùi
      heli.nextShot = clock + (heli.burst > 0 ? 0.065 : rnd(0.32, 0.55));
    }
    var p = heliGun(heli.rockets % 2 ? 'heliPod2' : 'heliPod');
    if (clock >= heli.nextRocket && heli.rockets < 4 && p.x - 120 > hordeC) {
      var rx = hordeC + rnd(-50, 50), ry = feetY(rx) - rnd(20, 60);
      shots.push({ k: 'r', x0: p.x, y0: p.y, x: p.x, y: p.y, hx: rx, ty: ry, life: 0, max: Math.max(0.2, Math.hypot(rx - p.x, ry - p.y) / 1500), puff: 0, push: heliPushM(0.1) });
      heli.rockets += 1; heli.nextRocket = clock + rnd(0.9, 1.4); heli.kick = Math.min(2.2, heli.kick + 1.3); heli.rkick = 1;   // phóng tên lửa giật mạnh
      sfx.fx('rocket', 1, clamp(p.x / W - 0.5, -0.8, 0.8));
    }
    return true;
  }
  function stepShots(dt) {
    for (var i = shots.length - 1; i >= 0; i -= 1) {
      var s = shots[i]; s.life += dt;
      var tx = s.hx !== undefined ? s.hx : s.car && !s.car.hit ? s.car.wx - scroll - 30 : s.wtx - scroll, f = Math.min(1, s.life / s.max);   // bắn vào đàn: ngắm theo màn hình (đàn đứng yên trên màn)
      s.x = lerp(s.x0, tx, f); s.y = lerp(s.y0, s.ty, f) - (s.k === 'r' ? Math.sin(f * Math.PI) * 26 : 0);
      if (s.k === 'r') { s.puff += dt; while (s.puff > 0.018) { s.puff -= 0.018; part({ k: 'smoke', x: s.x + rnd(-4, 4), y: s.y + rnd(-4, 4), vx: rnd(-20, 20), vy: rnd(-30, 0), life: 0, max: rnd(0.6, 1.0), r: rnd(8, 13), col: 'rgba(214,210,204,0.95)' }); } }
      if (f < 1) continue;
      if (s.push && phase === 'run') { heliPend += s.push; if (s.k === 'b') hitShake(5); }   // trúng đàn zombie: đẩy đàn lùi lại ([va là rung] đạn trúng rung nhẹ)
      if (s.k === 'b') {
        sparks(tx, s.ty, '#ffe48a', 3, 280); sparks(tx, s.ty, '#9be84a', 3, 220);   // tia lửa + nhớt xanh zombie
        part({ k: 'smoke', x: tx, y: s.ty - 6, vx: rnd(-30, 30), vy: rnd(-130, -60), life: 0, max: rnd(0.35, 0.6), r: rnd(7, 12), col: 'rgba(150,190,110,0.8)' });
      } else { rocketBoom(tx, s.ty, s.car); if (s.push >= 1 && phase === 'run') { floatText('-' + fmtN(Math.round(s.push)) + 'm', tx, s.ty - 170, '#ff5a4a', 46); parts[parts.length - 1].fix = true; } }
      shots.splice(i, 1);
    }
  }
  // xe bị đàn zombie vồ / trúng tên lửa: cửa bật, từng người trong xe nhảy ra mặt đường (rồi bị cắn hoá zombie), sau đó xe bị hất tung
  var CAR_SEAT = [[0.04, 0.36], [0.04, -0.36], [0.76, 0.36], [0.76, -0.36]];   // chỗ ngồi trong xe (m, gốc giữa xe; mũi xe hướng −x)
  function carStruck(o, fvx, fvy, flyAfter) {
    if (o.hitAt) return;
    var sx = o.wx - scroll, fl = o.flip ? -1 : 1;
    o.hitAt = clock; o.fvx = fvx; o.fvy = fvy; o.flyAfter = flyAfter; o.out = true; hitShake(11);   // [va là rung] đàn vồ xe
    sfx.fx('car', 0.7, sx / W - 0.5); sparks(sx - 80, feetY(sx) - 60, '#fff3a0', 14, 420);
    if (Math.random() < 0.6) floatText(T('bang'), sx, feetY(sx) - 200, '#ffd84a', 64);
    (o.occ || []).forEach(function (oc, i) {
      var S = CAR_SEAT[i], z0 = 0.2 + S[1] * fl, near = z0 > 0.2;
      objs.push({ k: 'human', wx: o.wx + S[0] * fl * 55, v: oc.v, ph: Math.random(), run: 1, s: 0.85, fromCar: true, zz: z0, jy: -0.4,
        jump: { t0: clock, dur: rnd(0.36, 0.5), y0: -0.4, h: rnd(0.55, 0.95), z0: z0, z1: near ? z0 + rnd(1.2, 1.6) : z0 - rnd(1.2, 1.6) } });
    });
    if ((o.occ || []).length) sfx.fx('groan', 1, sx / W - 0.5);
  }
  function rocketBoom(x, y, car) {
    sparks(x, y - 20, '#ffb040', 24, 640); sparks(x, y - 20, '#fff2b0', 10, 380);
    puffAt(x, y - 40, 'rgba(85,78,72,0.9)', 9); puffAt(x, y - 50, 'rgba(255,150,60,0.85)', 4);
    part({ k: 'flash', x: x, y: y - 30, vx: 0, vy: 0, life: 0, max: 0.3, r: 150 });
    shake = Math.max(shake, 9); sfx.fx('rboom', 1, clamp(x / W - 0.5, -0.8, 0.8));
    if (car && !car.hitAt) carStruck(car, 300, -900, 0.22);
  }
  function drawShots() {
    var fl = heli && clock - heli.flash < 0.05;
    if (!shots.length && !fl) return;
    X.save(); X.lineCap = 'round';
    shots.forEach(function (s) {   // thân tên lửa (vẽ thường, trước lớp sáng)
      if (s.k !== 'r') return;
      var a = Math.atan2(s.y - s.y0, s.x - s.x0); X.save(); X.translate(s.x, s.y); X.rotate(a);
      rr(X, -30, -5, 34, 10, 5); X.fillStyle = '#5b6168'; X.fill(); X.fillStyle = '#d23a2a'; X.fillRect(0, -4, 4, 8);
      X.fillStyle = '#3a3f45'; X.beginPath(); X.moveTo(-30, -5); X.lineTo(-38, -10); X.lineTo(-34, 0); X.lineTo(-38, 10); X.lineTo(-30, 5); X.fill(); X.restore();
    });
    X.globalCompositeOperation = 'lighter';
    shots.forEach(function (s) {
      var dx = s.x - s.x0, dy = s.y - s.y0, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d;
      if (s.k === 'b') {
        var L = Math.min(120, d), bx = s.x - ux * L, by = s.y - uy * L;
        X.strokeStyle = 'rgba(255,160,50,0.45)'; X.lineWidth = 10; X.beginPath(); X.moveTo(bx, by); X.lineTo(s.x, s.y); X.stroke();
        X.strokeStyle = 'rgba(255,248,210,0.95)'; X.lineWidth = 3.5; X.stroke();
      } else {
        var fx = s.x - ux * 36, fy = s.y - uy * 36;
        A.glow(X, fx, fy, 30 + Math.random() * 10, 'rgba(255,170,60,A)', 0.95); A.glow(X, fx, fy, 12, 'rgba(255,250,220,A)', 1);
      }
    });
    if (fl) {   // chớp lửa đầu nòng
      var m = heliGun('heliGun'), ax = (heli.aim || m.x - 300) - m.x, ay = feetY(m.x) - m.y, ad = Math.hypot(ax, ay) || 1;
      A.glow(X, m.x, m.y, 40 + Math.random() * 16, 'rgba(255,200,110,A)', 1);
      X.strokeStyle = 'rgba(255,240,190,0.9)'; X.lineWidth = 7; X.beginPath(); X.moveTo(m.x, m.y); X.lineTo(m.x + ax / ad * 46, m.y + ay / ad * 46); X.stroke();
    }
    X.restore();
  }

  // ----------------------------------------------------------------- luật --
  function vsDrain(Lp, Rp) { return clamp(num(cfg.vsSpeed, 0.21), 0.01, 10) * clamp(Math.min(Lp, Rp) * 0.5, 400, 12500); }
  // tốc độ đẩy: cộng theo LOẠI xe đang có (nhiều xe cùng loại không nhanh hơn — được lâu hơn), tối đa 950 m/s
  function pushSpeed(list) { var best = {}, s = 0; list.forEach(function (u) { best[u.type] = Math.max(best[u.type] || 0, UT[u.type].speed * (u.vip >= 2 ? 1.6 : u.vip ? 1.25 : 1)); }); Object.keys(best).forEach(function (k) { s += best[k]; }); return Math.min(s, 950); }
  // trừ mét: chia cho từng loại theo tỉ lệ số mét; trong 1 loại trừ chiếc tới trước, hết mét thì chiếc đó rời đi, chiếc sau vào thay
  function consume(list, amount) {
    var tot = 0, by = {};
    list.forEach(function (u) { tot += u.m; (by[u.type] = by[u.type] || []).push(u); });
    if (tot <= 0) return;
    Object.keys(by).forEach(function (ty) {
      var arr = by[ty].sort(function (a, b) { return a.id - b.id; }), tt = 0; arr.forEach(function (u) { tt += u.m; });
      var left = amount * tt / tot;
      for (var i = 0; i < arr.length && left > 1e-9; i += 1) { var u = arr[i], d = Math.min(u.m, left); u.m -= d; left -= d; if (u.m < 0.5) { u.m = 0; u.leaving = true; } }
    });
  }
  function stepRules(dt) {
    var up = sideUnits(1), dn = sideUnits(-1), Lp = sidePool(1), Rp = sidePool(-1), D = Math.max(1000, num(cfg.dist, 40000));
    var wasVs = vsOn;
    vsOn = Lp > 0 && Rp > 0;
    // 2 phe va nhau: vừa vào VS rung mạnh + tiếng ầm; đang giằng co thì rung nhẹ liên tục + từng nhịp va (0,55–1 giây / lần)
    if (vsOn && phase === 'run') {   // [va là rung] rung nhẹ mà thấy rõ: vừa vả nhau 16, từng nhịp va 9–12, giằng co rung lăn tăn 3
      if (!wasVs) { hitShake(16); sfx.fx('boom', 0.9, 0); vsHitAt = clock + rnd(0.5, 0.9); }
      else if (clock >= vsHitAt) { hitShake(rnd(9, 12)); vsHitAt = clock + rnd(0.55, 1.0); }
      hitShake(3);
    }
    var v;
    if (vsOn) {
      vsT += dt;
      var d = vsDrain(Lp, Rp) * dt, drift = Math.max(0, num(cfg.vsDrift, 50));
      if (cfg.vsBoost) { var ratio = Math.max(Lp, Rp) / Math.max(1, Math.min(Lp, Rp)); drift *= clamp(1 + Math.log(ratio) / Math.LN10, 1, 3); }
      if (cfg.vsSlowEnd) { var minP = Math.min(Lp, Rp), rate = vsDrain(Lp, Rp); drift *= clamp(minP / (rate * 4), 0.25, 1); }
      v = Lp > Rp ? drift : Lp < Rp ? -drift : 0;
      consume(up, Math.min(d, Lp)); consume(dn, Math.min(d, Rp));
      if (Math.random() < dt * 3) sfx.fx('zap', 0.6);
    } else {
      vsT = 0;
      if (Lp > 0) { v = pushSpeed(up); consume(up, v * dt); }
      else if (Rp > 0) { v = -pushSpeed(dn); consume(dn, -v * dt); }
      else v = Math.max(0, num(cfg.runSpeed, 50));
    }
    // trực thăng bắn trúng: đàn bị đẩy lùi (trừ dần số mét chờ, tối đa 1.200 m/s) — cảnh nền trôi ngược như đang tụt về
    if (heliPend > 0 && phase === 'run') { var hp = Math.min(heliPend, clamp(heliPend * 3, 250, 1200) * dt); heliPend -= hp; v -= hp / Math.max(dt, 1e-3); } else if (phase !== 'run') heliPend = 0;
    if (phase !== 'run') v = 0;
    vel = v;
    var nd = dist + v * dt;
    if (nd < 0) {
      var over = -nd; nd = 0;
      if (cfg.vsHouse && phase === 'run') {
        houseHp = Math.max(0, houseHp - over); houseHit = Math.min(1, houseHit + dt * 4); houseLastHit = clock;
        if (Math.random() < dt * 6) { sfx.fx('house', 0.6, -0.6); hitShake(8); }   // [va là rung] đàn bị ép vào nhà
        if (houseHp <= 0) endRound(false);
      }
    }
    if (nd > D) nd = D;
    // tới đích (hoặc bị ép sát nhà ở vạch 0) thì đàn đứng yên tại chỗ: cảnh nền thôi trôi, zombie đứng thở
    stuck = phase === 'run' && ((nd >= D && v > 0) || (nd <= 0 && v < 0));
    if (stuck) vel = 0;
    dist = nd;
    if (cfg.houseRegen && clock - houseLastHit > 5) houseHp = Math.min(num(cfg.houseHp, 40000), houseHp + num(cfg.houseHp, 40000) * 0.01 * dt);
    houseHit = Math.max(0, houseHit - dt * 2);
    // vùng đích: giữ đủ N giây
    if (phase === 'run') {
      var zone = Math.max(30, D * 0.002);
      if (dist >= D - zone) {
        var hs = Math.max(1, num(cfg.holdSec, 10)), before = Math.ceil(hs - holdT);
        holdT += dt;
        var after = Math.ceil(hs - holdT);
        if (after !== before && after > 0) sfx.fx('hold', after);
        if (holdT >= hs) endRound(true);
      } else holdT = 0;
    }
    // vùng cảnh theo quãng đường
    biomeFade = Math.min(1, biomeFade + dt * 0.9);
  }
  function endRound(won) {
    if (phase !== 'run') return;
    ROUND_END = { d: Math.round(dist), c: coins, z: zCount };
    phase = won ? 'win' : 'lose';
    phaseUntil = clock + clamp(num(cfg.celebSec, 7), 3, 30);
    if (won) { winCount += 1; totW += 1; sfx.fx('win'); } else { winCount -= 1; totL += 1; sfx.fx('lose'); shake = 30; puffAt(hordeBack - 160, ROAD_Y - 100, 'rgba(120,90,140,0.9)', 18); }
    units.forEach(function (u) { u.leaving = true; });
    holdT = 0;
    if (sceneByRound()) { sceneNext = scenePick(biome); if (Wd) Wd.preload(sceneNext); }
  }
  // mỗi ván (thắng hay thua) sang 1 cảnh nền khác — chỉ khi chọn "Ngẫu nhiên"; trong ván vẫn giữ 1 cảnh.
  // Cảnh kế được tải sẵn ngay lúc hiện màn thắng / thua, ván mới bắt đầu là đổi (tối dần 0,45 s rồi sáng ở cảnh mới).
  var sceneNext = -1;
  function sceneByRound() { return String(cfg.scene || 'random') === 'random' && cfg.sceneRound !== false; }
  function newRound() {
    if (sceneByRound()) { var nx = sceneNext >= 0 && sceneNext !== biome ? sceneNext : scenePick(biome); sceneGo(nx); }
    sceneNext = -1;
    phase = 'run'; roundNo += 1;
    dist = 0; vel = 0; holdT = 0; houseHp = Math.max(1000, num(cfg.houseHp, 40000)); houseHit = 0;
    coins = 0; zCount = Math.min(zLimit(), Math.max(1, Math.round(num(cfg.zStart, 12)))); horde = []; syncHorde();
    units = []; parts = []; shouts = []; objs = []; power = null; heli = null; shots = []; heliPend = 0;   // thẻ người tặng (pops) giữ nguyên hàng chờ: không mất ai khi sang ván
    nextObjWx = scroll + W + 200; nextHeliAt = clock + rnd(20, 40);
    sfx.fx('round');
    var q = pending; pending = [];
    q.forEach(function (fn) { try { fn(); } catch (e) { /* bỏ qua */ } });
    var pt = pendingTank; pendingTank = Object.create(null);
    Object.keys(pt).forEach(function (id) { try { interTank(pt[id].v, pt[id].m); } catch (e) { /* bỏ qua */ } });
  }
  // ------------------------------------------------------------- cảnh nền --
  // Giữ 1 cảnh suốt buổi live (không đổi theo quãng đường / theo ván). Cài đặt "scene": chọn cảnh cố định hoặc ngẫu nhiên (lần mở
  // game sau khác lần trước). "sceneMin" > 0: tự đổi sang cảnh khác sau mỗi N phút giờ thật. Nút "scene-next": đổi ngay.
  // Đổi cảnh: chờ cảnh mới tải xong → tối dần 0,45 s → đổi → sáng dần 0,6 s.
  var SCENE_KEYS = ['nightcity', 'sunset', 'beach', 'oldtown', 'cityday', 'field'];
  var sceneDue = Infinity, sceneFade = null, sceneDeck = [], sceneCfg = '';
  function sceneMinutes() { return Math.max(0, num(cfg.sceneMin, 0)); }
  function sceneSave(i) { try { localStorage.setItem('zvd.scene', SCENE_KEYS[i]); } catch (e) { /* không lưu được thì thôi */ } }
  function sceneLast() { try { return SCENE_KEYS.indexOf(localStorage.getItem('zvd.scene') || ''); } catch (e) { return -1; } }
  function scenePick(except) {
    if (!sceneDeck.length) { for (var i = 0; i < SCENE_KEYS.length; i += 1) if (i !== except) sceneDeck.push(i); for (var j = sceneDeck.length - 1; j > 0; j -= 1) { var k = Math.floor(Math.random() * (j + 1)), tt = sceneDeck[j]; sceneDeck[j] = sceneDeck[k]; sceneDeck[k] = tt; } }
    var n = sceneDeck.pop(); if (n === except) n = sceneDeck.length ? sceneDeck.pop() : (except + 1) % SCENE_KEYS.length;
    return n;
  }
  function sceneSet(i) { biomePrev = biome; biome = i; biomeFade = 0; sceneSave(i); }
  function sceneGo(i, instant) {
    if (i < 0 || i >= SCENE_KEYS.length) return;
    if (i === biome && !sceneFade) return;
    if (instant || !Wd) { sceneFade = null; sceneSet(i); biomeFade = instant ? 1 : 0; return; }
    Wd.preload(i);
    sceneFade = { to: i, t0: nowMs(), stage: 'wait' };
  }
  function sceneTick() {   // giờ thật (performance.now), chạy cả lúc tạm dừng
    var tn = nowMs(), f = sceneFade;
    if (f) {
      if (f.stage === 'wait') { if (!Wd || Wd.ready(f.to) || tn - f.t0 > 9000) { f.stage = 'out'; f.t1 = tn; } }
      else if (f.stage === 'out') { if (tn - f.t1 >= 450) { sceneSet(f.to); biomeFade = 1; f.stage = 'in'; f.t2 = tn; } }
      else if (tn - f.t2 >= 600) sceneFade = null;
    }
    if (sceneMinutes() > 0 && tn >= sceneDue && !sceneFade) { sceneDue = tn + sceneMinutes() * 60000; sceneGo(scenePick(biome)); }
  }
  function sceneFadeAlpha() {
    var f = sceneFade; if (!f) return 0; var tn = nowMs();
    return f.stage === 'out' ? clamp((tn - f.t1) / 450, 0, 1) : f.stage === 'in' ? clamp(1 - (tn - f.t2) / 600, 0, 1) : 0;
  }
  // cài đặt cảnh đổi (hoặc lần đầu nhận cài đặt)
  function sceneApplyCfg(first) {
    var key = String(cfg.scene || 'random'), m = sceneMinutes();
    if (key !== sceneCfg) {
      sceneCfg = key;
      var idx = SCENE_KEYS.indexOf(key);
      if (idx >= 0 && idx !== biome) sceneGo(idx, first || !Wd || clock < 3);
    }
    sceneDue = m > 0 ? nowMs() + m * 60000 : Infinity;
  }
  (function () { var last = sceneLast(); biome = scenePick(last); biomePrev = -1; biomeFade = 1; sceneSave(biome); })();
  var ambAt = Object.create(null), ambAny = -99, AMB = { truck: 2.4, tank: 2.6, train: 2.3, meteor: 2.8, tornado: 2.6, wave: 3.0, titan: 3.4 };
  function skillAmbience() {
    if (phase !== 'run') return;
    var live = {};
    units.forEach(function (u) { if (AMB[u.type] && !u.leaving && !u.hid && clock >= u.wait && (u.ent >= 1 || u.type === 'wave' || u.type === 'titan')) live[u.type] = u.side; });
    Object.keys(ambAt).forEach(function (ty) { if (!live[ty]) delete ambAt[ty]; });
    var pick = null;
    Object.keys(live).forEach(function (ty) {
      if (ambAt[ty] === undefined) { ambAt[ty] = clock; return; }   // tiếng xuất hiện đang kêu: lượt lặp đầu chờ 1 nhịp
      if (clock - ambAt[ty] >= AMB[ty] && (!pick || ambAt[ty] < ambAt[pick])) pick = ty;
    });
    if (!pick || clock - ambAny < 0.9) return;
    ambAt[pick] = clock + rnd(-0.3, 0.3); ambAny = clock;
    sfx.fx(pick + 'Amb', 0.5, live[pick] > 0 ? -0.35 : 0.35);
  }
  function stepPhase() {
    if ((phase === 'win' || phase === 'lose') && clock >= phaseUntil) newRound();
  }

  // ------------------------------------------------------------- acc clone --
  var CLONE_M = ['jake.miller99', 'noah_brooks', 'mason.p03', 'ethan.cole_official', 'logan.reed07', 'tyler.hayes', 'dylan.foster.88', 'caleb.ward_',
    'owen.parker.01', 'henry.blake_96', 'jack.turner.pro', 'oliver.grant02', 'james.hughes_99', 'connor.bennett', 'aiden.price.official', 'brandon_cook',
    'austin.wells00', 'jason.fisher.97', 'justin_m', 'eric.dawson__', 'adam.mitchell.04', 'aaron.pro', 'chase.r_', 'hunter.lawson.88',
    'wyatt.palmer_00', 'landon.gray', 'cameron.fox__', 'evan.sullivan.07', 'isaac.porter.92', 'gavin.russell_', 'colton.webb.00', 'cody_harrison',
    'derek.knight.pro', 'kyle.dixon_', 'zach.powell.05', 'travis.hunt_99', 'trevor.mills.89', 'garrett.stone.official', 'dominic.hale_03', 'ryan.j_',
    'nathan.ellis.90', 'joshua.wade_', 'matthew.shaw.02', 'andrew.lane_', 'harry.walsh.97', 'george_spencer', 'charlie.west.00', 'sean.murphy.94'];
  var CLONE_F = ['emma.johnson_05', 'lily.anne', 'chloe.0911', 'olivia_grace', 'ava.thompson_', 'amber.cute04', 'savannah.hall.98', 'charlotte.king_',
    'amelia.clark.03', 'harper.lewis.official', 'evelyn.scott__', 'abigail.young.02', 'emily.adams_99', 'ella_b', 'lucy.w_', 'scarlett.hill.00',
    'victoria.green.97', 'zoe.allen_', 'nora.wright.04', 'hannah.martin_', 'evie.cute', 'kate.m_01', 'natalie.carter', 'audrey.collins_',
    'claire.morris.95', 'ellie.watson_00', 'hailey.brown_99', 'madison.taylor', 'allison.ford_', 'alice.barnes_', 'ruby.jenkins.07', 'sophia.r_',
    'sadie.perry.03', 'ashley.ross_96', 'megan.fletcher', 'lauren.gibson_05', 'jessica.wood.official', 'rachel.bell_', 'rebecca.marshall.04', 'sarah.owens_',
    'molly.edwards.97', 'holly.evans__', 'kayla.stewart_', 'brianna.rogers.00', 'paige.hamilton', 'courtney.holmes_', 'kelsey.warren.98', 'jenna.harris_02'];
  function cloneIdx(i, f) { return f ? (i < 24 ? 24 + i : 72 + i - 24) : (i < 24 ? i : 48 + i - 24); }
  function cloneNick(h) {
    return h.replace(/[._]+/g, ' ').replace(/\d+/g, ' ').replace(/\b(official|cute|pro)\b/gi, ' ').trim().split(/\s+/)
      .map(function (w) { return w.charAt(0).toUpperCase() + w.slice(1); }).join(' ') || h;
  }
  var cloneDeck = [];
  function nextCloneSlot() {
    if (!cloneDeck.length) {
      for (var k = 0; k < 96; k += 1) if (k !== 35 && k !== 1 && k !== 46) cloneDeck.push(k);   // bỏ ô bots trùng / ảnh đen trắng
      for (var i = cloneDeck.length - 1; i > 0; i -= 1) { var j = Math.floor(Math.random() * (i + 1)), t = cloneDeck[i]; cloneDeck[i] = cloneDeck[j]; cloneDeck[j] = t; }
    }
    return cloneDeck.pop();
  }
  var ONGCHULIVE = { id: 'clone:ocmm-game-live', nick: 'ocmm game live' };
  function ocmmBusy() { return units.some(function (u) { return !u.leaving && u.own.some(function (o) { return o.v.id === ONGCHULIVE.id; }); }); }
  function cloneViewer() {
    if (Math.random() < 0.07 && !ocmmBusy()) {
      var t = viewers[ONGCHULIVE.id] || newViewer(ONGCHULIVE.id, true);
      t.nick = ONGCHULIVE.nick; t.handle = ''; t.avatar = ''; t.bot = -1; t.clone = true; t.seen = clock;
      return t;
    }
    var slot = nextCloneSlot(), f = slot >= 48, i = slot % 48, h = (f ? CLONE_F : CLONE_M)[i], id = 'clone:' + h;
    var v = viewers[id] || newViewer(id, true);
    v.nick = cloneNick(h); v.handle = h; v.female = f; v.bot = cloneIdx(i, f); v.clone = true; v.seen = clock;
    return v;
  }
  function realIdle() { return clock - lastRealAt >= Math.max(0, num(cfg.cloneIdleSec, 8)); }
  function realActive() { return units.some(function (u) { return !u.leaving && u.own.some(function (o) { return !o.clone; }); }); }
  function cloneMeters(side) { var s = 0; units.forEach(function (u) { if (u.side === side && !u.leaving) u.own.forEach(function (o) { if (o.clone) s += o.m * (u.m / Math.max(1, u.tot)); }); }); return s; }
  function cloneTick() {
    if (!running || !gotSettings || !cfg.cloneOn || phase !== 'run' || clock < nextCloneAt) return;
    nextCloneAt = clock + Math.max(1, num(cfg.cloneEvery, 6)) * rnd(0.6, 1.4);
    if (!realIdle() || realActive()) return;   // người thật đang chơi: clone không chen
    var v = cloneViewer(); if (!v) return;
    var D = Math.max(1000, num(cfg.dist, 40000));
    // clone giữ trận vui: gần đích thì hay chặn (DOWN), gần nhà thì hay đẩy (UP); chỉ quà nhỏ (2 hàng đầu) + tim
    var pUp = clamp(0.62 - (dist / D - 0.5) * 0.5, 0.25, 0.85);
    var side = Math.random() < pUp ? 1 : -1;
    if (cloneMeters(side) > cloneRoom() - 50) side = -side;
    if (cloneMeters(side) > cloneRoom() - 50) return;
    var g = smallestGift(side) || smallestGift(-side); if (!g) return;
    giftEvent(v, { giftName: g.tt, repeatCount: cloneCount(), diamondCount: g.coins });
  }
  // quà nhỏ nhất của 1 phe: hàng có quà ít xu nhất (mặc định hàng ①: Hoa hồng / GG); hàng đặt là tim / theo dõi / chia sẻ thì bỏ qua
  function smallestGift(side) {
    var best = null;
    for (var i = 0; i < NR; i += 1) { var g = rowGift(side, i); if (g && (!best || (g.coins || 0) < (best.coins || 0))) best = g; }
    return best;
  }
  // mỗi phe clone giữ tối đa khoảng 6 xe quà nhỏ nhất (nhiều quà mỗi lượt thì cho thêm), để hàng chờ không dài
  function cloneRoom() { return rowMeters(0) * Math.max(6, cloneCount() * 2) + 1; }
  function cloneCount() { return clamp(Math.round(num(cfg.cloneCount, 1)), 1, 50); }
  function isTestId(id) { return /^test:/.test(String(id)); }
  function realArrived() { lastRealAt = clock; dropCloneUnits(); }
  function clonesOff() {
    dropCloneUnits();
    shouts = shouts.filter(function (sh) { return !sh.clone; });
    pending = pending.filter(function (fn) { return !fn.clone; });
    Object.keys(pendingTank).forEach(function (id) { if (pendingTank[id].v.clone) delete pendingTank[id]; });
  }

  // ============================================================ VẼ CẢNH ==
  var TINT = { sunset: 'rgba(255,110,70,0.08)', neon: 'rgba(40,16,90,0.10)', grave: 'rgba(40,16,70,0.12)', beach: null, volcano: 'rgba(120,24,8,0.08)', aurora: 'rgba(16,40,80,0.08)' };
  function drawSky(t) {
    var bA = A.biome(biome), bB = biomePrev >= 0 && biomeFade < 1 ? A.biome(biomePrev) : null;
    function skyOf(b) { var g = X.createLinearGradient(0, 0, 0, sy(ROAD_Y)); b.sky.forEach(function (c, k) { g.addColorStop(k / (b.sky.length - 1), c); }); return g; }
    X.save(); X.setTransform(viewK, 0, 0, viewK, 0, 0);
    X.fillStyle = skyOf(bA); X.fillRect(0, 0, W, H);
    if (bB) { X.globalAlpha = 1 - biomeFade; X.fillStyle = skyOf(bB); X.fillRect(0, 0, W, H); X.globalAlpha = 1; }
    A.skyFx(X, bA, t, W, 0, sy(ROAD_Y) - 60, bB ? biomeFade : 1);
    if (bB) A.skyFx(X, bB, t, W, 0, sy(ROAD_Y) - 60, 1 - biomeFade);
    if (storm > 0.01) { X.fillStyle = 'rgba(20,24,40,' + (0.45 * storm) + ')'; X.fillRect(0, 0, W, H); }
    X.restore();
    function layer(b, img, k, y0, a) {
      var TWd = A.TILE_W, off = ((scroll * k) % TWd + TWd) % TWd;
      X.globalAlpha = a;
      for (var x = Math.floor((VX0 + off) / TWd) * TWd - off; x < VX1; x += TWd) X.drawImage(img, x, y0, TWd, A.TILE_H);
      X.globalAlpha = 1;
    }
    var y0 = ROAD_Y - A.TILE_H + 70;
    if (bB) layer(bB, bB.far, 0.12, y0 - 60, 1 - biomeFade);
    layer(bA, bA.far, 0.12, y0 - 60, bB ? biomeFade : 1);
    // sương chân trời theo màu trời của cảnh (lớp xa lùi sâu)
    var hz = bA.sky[bA.sky.length - 1];
    X.globalAlpha = 0.45; X.fillStyle = lin(X, 0, ROAD_Y - 420, 0, ROAD_Y - 30, [0, 'rgba(0,0,0,0)', 1, hz]); X.fillRect(VX0 - 40, ROAD_Y - 420, VX1 - VX0 + 80, 390); X.globalAlpha = 1;
    if (bB) layer(bB, bB.mid, 0.35, y0, 1 - biomeFade);
    layer(bA, bA.mid, 0.35, y0, bB ? biomeFade : 1);
    X.save(); X.setTransform(viewK, 0, 0, viewK, 0, 0);
    A.frontFx(X, bA, t, W, 300, sy(ROAD_Y), bB ? biomeFade : 1);
    X.restore();
  }
  // màu ánh sáng của cảnh phủ lên nhân vật / xe để hoà vào nền (đêm tối hơn, hoàng hôn ấm hơn)
  function drawTint() {
    var c = TINT[A.biome(biome).key]; if (!c) return;
    X.save(); X.setTransform(viewK, 0, 0, viewK, 0, 0); X.fillStyle = c; X.fillRect(0, 0, W, H); X.restore();
  }
  var dirtPat = null;
  function drawRoad() {
    var pts = [];
    for (var sx = Math.floor(VX0 / 24) * 24 - 48; sx <= VX1 + 48; sx += 24) pts.push(sx, roadTop(sx));
    // đất
    if (!dirtPat) dirtPat = X.createPattern(A.dirt(), 'repeat-x');
    X.save();
    X.beginPath(); X.moveTo(pts[0], VY1 + 20); for (var i = 0; i < pts.length; i += 2) X.lineTo(pts[i], pts[i + 1] + 70); X.lineTo(pts[pts.length - 2], VY1 + 20); X.closePath();
    X.clip();
    X.fillStyle = '#1a0e08'; X.fillRect(VX0 - 60, ROAD_Y + 900, VX1 - VX0 + 120, Math.max(0, VY1 - ROAD_Y - 860));
    X.translate(-(((scroll % 1080) + 1080) % 1080), ROAD_Y + 50);
    X.fillStyle = dirtPat; X.fillRect(Math.floor(VX0 / 1080) * 1080 - 1080, 0, VX1 - VX0 + 3300, 900);
    X.restore();
    // mặt đường nhựa
    X.beginPath(); X.moveTo(pts[0], pts[1]); for (var j = 2; j < pts.length; j += 2) X.lineTo(pts[j], pts[j + 1]);
    for (var k = pts.length - 2; k >= 0; k -= 2) X.lineTo(pts[k], pts[k + 1] + 76);
    X.closePath();
    X.fillStyle = lin(X, 0, ROAD_Y - 30, 0, ROAD_Y + 110, [0, '#9a9aa0', 0.4, '#808086', 1, '#5e5e64']); X.fill();
    X.lineWidth = 4; X.strokeStyle = '#3a3a40'; X.stroke();
    function line(dy, w, col) { X.beginPath(); X.moveTo(pts[0], pts[1] + dy); for (var q = 2; q < pts.length; q += 2) X.lineTo(pts[q], pts[q + 1] + dy); X.lineWidth = w; X.strokeStyle = col; X.stroke(); }
    line(5, 8, 'rgba(255,255,255,0.18)');
    line(40, 6, '#f0c030');
    line(46, 2, 'rgba(120,80,0,0.4)');
    // vết nứt nhỏ trôi theo đường
    X.strokeStyle = 'rgba(40,40,44,0.35)'; X.lineWidth = 2;
    for (var c = 0; c < 9; c += 1) { var cx2 = VX0 + ((c * 230 - scroll) % 2070 + 2070) % 2070 - 150, cy2 = roadTop(cx2) + 58; X.beginPath(); X.moveTo(cx2, cy2); X.lineTo(cx2 + 14, cy2 + 6); X.lineTo(cx2 + 26, cy2 + 2); X.stroke(); }
  }
  // biển Vua Biển Cả dâng (bên trái); Thần Sấm trong mây giông (bên phải) — drawThunder
  function drawOcean(t) {
    if (oceanA <= 0.01) return;
    var fx = oceanX, top = ROAD_Y - oceanRise;
    X.save(); X.globalAlpha = oceanA;
    // nước dâng phủ đường + đất
    var x0 = VX0 - 20, bot = VY1 + 20;
    var wh = 90 + Math.max(0, oceanRise) * 0.8 + Math.sin(t * 1.7) * 12, crest = fx + 30;
    X.beginPath(); X.moveTo(x0, top + 16);
    for (var x = x0; x <= fx - 360; x += 20) X.lineTo(x, top + 10 + Math.sin(x / 60 + t * 3) * 7);
    X.bezierCurveTo(fx - 250, top - wh * 0.35, fx - 120, top - wh * 1.05, crest - 10, top - wh * 0.92);
    X.bezierCurveTo(crest + 50, top - wh * 0.86, crest + 72, top - wh * 0.56, crest + 32, top - wh * 0.4);
    X.bezierCurveTo(crest + 4, top - wh * 0.54, crest - 30, top - wh * 0.48, crest - 20, top - wh * 0.28);
    X.bezierCurveTo(crest - 8, top - wh * 0.08, fx + 14, top + 20, fx + 4, ROAD_Y + 70);
    X.quadraticCurveTo(fx + 10, ROAD_Y + 160, fx - 6, bot); X.lineTo(x0, bot); X.closePath();
    X.fillStyle = lin(X, 0, top - wh, 0, bot, [0, '#9ff0ff', 0.08, '#4ab8ec', 0.2, '#1f78c0', 0.45, '#0f4a8a', 0.75, '#08284e', 1, '#041428']); X.fill();
    X.lineWidth = 3; X.strokeStyle = 'rgba(200,245,255,0.55)'; X.stroke();
    // lòng sóng sáng xuyên
    X.save(); X.clip();
    X.globalCompositeOperation = 'lighter';
    X.fillStyle = rad(X, fx - 120, top - wh * 0.5, 10, 260, [0, 'rgba(120,230,255,0.45)', 1, 'rgba(120,230,255,0)']); ell(X, fx - 120, top - wh * 0.5, 260, 180); X.fill();
    // vân sáng đáy biển (caustics)
    X.strokeStyle = 'rgba(140,220,255,0.18)'; X.lineWidth = 3;
    for (var q = 0; q < 9; q += 1) { var ly = top + 50 + q * 90; X.beginPath(); for (var xx = x0; xx < fx + 20; xx += 26) X.lineTo(xx, ly + Math.sin(xx / 44 + t * 2.2 + q) * 9 + Math.sin(xx / 17 - t * 3) * 3); X.stroke(); }
    // bong bóng nổi
    for (var bb = 0; bb < 22; bb += 1) { var kk = ((t * 0.25 + bb * 0.091) % 1), bx2 = x0 + ((bb * 97) % Math.max(80, fx - x0)), by2 = bot - kk * (bot - top); ell(X, bx2 + Math.sin(t * 3 + bb) * 6, by2, 3 + (bb % 3), 3 + (bb % 3)); X.fillStyle = 'rgba(200,245,255,0.35)'; X.fill(); }
    X.restore();
    // bọt trắng đỉnh sóng + bụi nước bắn
    X.fillStyle = 'rgba(255,255,255,0.92)';
    for (var i = 0; i < 14; i += 1) { var a = i / 13, bx = lerp(fx - 240, crest + 44, a), by = top - wh * (0.76 + 0.2 * Math.sin(a * Math.PI)) + Math.sin(t * 6 + i) * 5; ell(X, bx, by, 18 - a * 6, 10); X.fill(); }
    for (var s2 = 0; s2 < 18; s2 += 1) { var k2 = (t * 0.9 + s2 * 0.057) % 1; ell(X, crest + 20 + k2 * 130, top - wh * 0.7 + k2 * k2 * 280 - 40, 7 * (1 - k2) + 2, 7 * (1 - k2) + 2); X.fillStyle = 'rgba(220,245,255,' + (1 - k2) * 0.9 + ')'; X.fill(); }
    // gợn bọt trên mặt biển
    X.fillStyle = 'rgba(220,245,255,0.6)';
    for (var fq = 0; fq < 20; fq += 1) { var fxq = x0 + ((fq * 83 + t * 40) % Math.max(60, fx - 300 - x0)), fyq = top + 12 + (fq % 3) * 16 + Math.sin(t * 3 + fq) * 4; ell(X, fxq, fyq, 24, 4); X.fill(); }
    X.restore();
  }
  // THẦN SẤM: dải mây giông bên phải, thần nhô khỏi mây, phóng sét xuống đường ngay trước đàn zombie
  var strikes = [], nextStrike = 0, thunderHand = null;
  // sinh tia sét đánh xuống đường trước đàn zombie (logic, chạy cả bản 3D lẫn 2D)
  function stepThunder() {
    // mỗi Thần Sấm phóng sét từ tay mình; nhiều thần thì sét dày hơn (tối đa ×2,5 để màn không chớp liên tục)
    var gods = godList('titan').filter(function (g) { return g.k > 0.6; }), titan = gods.length ? gods[0] : null, vipG = gods.some(function (g) { return g.vip; });
    if (titan && phase === 'run' && clock > nextStrike && cliffA > 0.4) {
      nextStrike = clock + rnd(0.45, 1.2) / (vipG ? 1.6 : 1) / Math.min(2.5, gods.length);
      var sx = hordeFront + rnd(30, 170);
      strikes.push({ x: sx, y: feetY(sx), t0: clock, seed: Math.floor(Math.random() * 1e6), god: gods[Math.floor(Math.random() * gods.length)].slot });
      sparks(sx, feetY(sx) - 10, '#d8e4ff', 18, 520); puffAt(sx, feetY(sx) - 20, 'rgba(60,60,80,0.8)', 5);
      shake = Math.max(shake, 10); sfx.fx('strike', 1, 0.35);
    }
    if (titan && vsOn && phase === 'run' && Math.random() < 0.012) { var sx2 = hordeFront + rnd(20, 120); strikes.push({ x: sx2, y: feetY(sx2), t0: clock, seed: Math.floor(Math.random() * 1e6), god: 0 }); }
    for (var i = strikes.length - 1; i >= 0; i -= 1) if (clock - strikes[i].t0 > 0.4) strikes.splice(i, 1);
  }
  function drawThunder(t) {
    thunderHand = null;
    if (cliffA <= 0.01) return;
    var gods = godList('titan'), rise = clamp(mtnRise / 420, 0, 1), hands = [];
    for (var gi = gods.length - 1; gi >= 0; gi -= 1) {
      var g = gods[gi], gs = (g.vip >= 2 ? 1.22 : g.vip ? 1.12 : 1.02) * (1 - gi * 0.12), gx = cliffX + 210 + gi * 120, gy = ROAD_Y - 70 - rise * 30 - gi * 40 + (1 - g.k) * 200;
      X.save(); X.globalAlpha = cliffA * clamp(g.k * 1.5, 0, 1);
      for (var c = 0; c < 4; c += 1) A.stormCloud(X, gx - 200 + c * 170, gy - 280 + (c % 2) * 50, 380, t, (t * 3 + c) % 5 < 0.15);
      var hp = A.thunderGod(X, gx, gy + Math.sin(t * 1.4 + gi) * 8, gs, t);
      for (var c2 = 0; c2 < 5; c2 += 1) A.stormCloud(X, gx - 280 + c2 * 150, gy + 10 + (c2 % 2) * 16, 300, t + 2, false);
      X.restore();
      hands[gi] = { x: hp.handX, y: hp.handY };
    }
    if (!hands.length) return;
    thunderHand = hands[0];
    for (var i = strikes.length - 1; i >= 0; i -= 1) {
      var st = strikes[i], age = clock - st.t0;
      if (age > 0.35) continue;
      X.save(); X.globalAlpha = 1 - age / 0.35;
      var hd = hands[st.god || 0] || thunderHand; A.bolt(X, hd.x, hd.y, st.x, st.y, 5, st.seed + Math.floor(age * 30));
      A.glow(X, st.x, st.y, 140, 'rgba(200,220,255,A)', 0.8);
      X.beginPath(); X.ellipse(st.x, st.y + 6, 30 + age * 400, 8 + age * 60, 0, 0, Math.PI * 2); X.lineWidth = 4; X.strokeStyle = 'rgba(220,235,255,' + (1 - age / 0.35) + ')'; X.stroke();
      X.restore();
    }
  }
  function drawRain(t, a) {
    if (a <= 0.02) return;
    X.save();
    // trời bão: mây đen dày phía trên dải game, tối dần xuống
    var wl = clamp(oceanA, 0, 1), cr = clamp(cliffA, 0, 1);
    X.fillStyle = lin(X, 0, 323, 0, 1100, [0, 'rgba(18,22,34,' + (0.7 * a) + ')', 0.4, 'rgba(30,36,52,' + (0.3 * a) + ')', 1, 'rgba(30,36,52,0)']);
    X.fillRect(0, 323, W, 990);
    X.fillStyle = lin(X, 0, 0, W, 0, [0, 'rgba(14,20,34,' + (0.45 * a * wl) + ')', 0.55, 'rgba(14,20,34,' + (0.12 * a * wl) + ')', 1, 'rgba(14,20,34,' + (0.18 * a * cr) + ')']);
    X.fillRect(0, 323, W, 990);
    for (var c = 0; c < 8; c += 1) {
      var cx = ((c * 190 + t * 10) % (W + 400)) - 200, cy = 380 + (c % 3) * 46;
      X.fillStyle = rad(X, cx, cy, 10, 210, [0, 'rgba(70,78,96,' + (0.55 * a) + ')', 0.6, 'rgba(50,56,72,' + (0.3 * a) + ')', 1, 'rgba(40,46,60,0)']);
      ell(X, cx, cy, 210, 110); X.fill();
    }
    // chớp
    var fl = Math.sin(t * 0.9) > 0.985 || Math.sin(t * 1.37 + 2) > 0.99;
    if (fl) { X.fillStyle = 'rgba(220,235,255,' + (0.18 * a) + ')'; X.fillRect(0, 323, W, 990); X.strokeStyle = 'rgba(235,245,255,' + (0.9 * a) + ')'; X.lineWidth = 3; X.beginPath(); var lx = 120 + (Math.floor(t) * 377) % 840, ly = 360; X.moveTo(lx, ly); for (var k = 0; k < 6; k += 1) { lx += rnd(-40, 40); ly += rnd(40, 70); X.lineTo(lx, ly); } X.stroke(); }
    // mưa
    X.globalAlpha = a; X.strokeStyle = 'rgba(220,235,255,0.5)'; X.lineWidth = 2;
    X.beginPath();
    for (var i = 0; i < 130; i += 1) { var x0 = ((i * 97.3 + t * 260) % (W + 200)) - 100, y0 = ((i * 151.7 + t * 1300) % 990) + 323; X.moveTo(x0, y0); X.lineTo(x0 - 10, y0 + 34); }
    X.stroke();
    X.restore();
  }
  function drawHouse(t) {
    // nhà zombie ở vạch xuất phát: hiện khi đàn ở gần 0 m
    var hx = hordeBack - 135 - dist / 260 * 900;
    if (hx < -260 || phase === 'win') return;
    if (phase === 'lose') return;
    A.house(X, hx, feetY(hx) - 4, 0.8, houseHit * 8, t);
    // thanh máu nhà
    var hpMax = Math.max(1000, num(cfg.houseHp, 40000)), k = clamp(houseHp / hpMax, 0, 1), by = feetY(hx) - 300;
    rr(X, hx - 110, by, 220, 22, 11); X.fillStyle = 'rgba(0,0,0,0.6)'; X.fill();
    rr(X, hx - 106, by + 4, 212 * k, 14, 7); X.fillStyle = k > 0.5 ? '#7fe04a' : k > 0.25 ? '#f2c230' : '#ff4a3a'; X.fill();
    X.font = titleFont(30); X.textAlign = 'left'; X.textBaseline = 'middle';
    heart(hx - 132, by + 11, 15);
    outText(fmtN(houseHp) + 'm', hx + 120, by + 11, '#ffffff', 6);
  }
  function drawFinish() {
    var D = Math.max(1000, num(cfg.dist, 40000)), left = D - dist;
    if (left > 360) return;
    var fx = hordeFront + 70 + left / 360 * 1000;
    var y = feetY(fx);
    // cổng đích ca-rô
    for (var p = -1; p <= 1; p += 2) { rr(X, fx + p * 10 - 7, y - 300, 14, 300, 4); fs(X, '#e8e8ea', INK, 3); }
    var bw = 170, bh = 46;
    for (var i = 0; i < 10; i += 1) for (var j = 0; j < 3; j += 1) { X.fillStyle = (i + j) % 2 ? '#111' : '#fff'; X.fillRect(fx - bw / 2 + i * bw / 10, y - 320 + j * bh / 3, bw / 10, bh / 3); }
    X.lineWidth = 3; X.strokeStyle = INK; X.strokeRect(fx - bw / 2, y - 320, bw, bh);
    X.fillStyle = 'rgba(255,230,80,0.25)'; X.fillRect(fx, y - 20, W, 40);
  }
  function drawObjs(t) {
    for (var i = 0; i < objs.length; i += 1) {
      var o = objs[i], sx = o.wx - scroll;
      if (sx < -300 || sx > W + 300) continue;
      if (o.k === 'coin') A.coin(X, sx, feetY(sx) - o.h, 17, t + o.ph);
      else if (o.k === 'human') A.human(X, sx, feetY(sx) - (o.jy || 0) * 55, o.s, o.ph, o.v, t, { idle: !o.run });
      else if (o.k === 'car') A.car(X, sx, feetY(sx) + (o.hit ? o.y : 0), 1, o.kind === 'civ' ? (o.paint === 5 ? 'taxi' : 'van') : o.kind, scroll / 30, { flip: o.flip, rot: o.hit || o.hitAt ? o.rot : 0, t: t });
      else if (o.k === 'crate') { var cy = feetY(sx) - o.h; if (o.fall && o.h > 0) { X.strokeStyle = 'rgba(30,30,30,0.6)'; X.lineWidth = 2; X.beginPath(); X.moveTo(sx, cy - 48); X.lineTo(sx, cy - 110); X.stroke(); ell(X, sx, cy - 120, 40, 18); fs(X, '#f2f2f2', INK, 3); } A.crate(X, sx, cy, 1.1, t); }
    }
    if (heli) { X.save(); X.translate(heli.x + heli.kick * 32 + heli.rkick * 26, (Math.random() - 0.5) * heli.kick * 6); A.heli(X, 0, heli.y, 1, t); X.restore(); }   // mũi hướng phải (bay cùng chiều đàn zombie)
  }

  // vị trí đàn zombie + xe 2 bên
  function layout(dt) {
    assignSlots();
    var vis = function (u) { return !u.hid && clock >= u.wait; };
    var up = sideUnits(1).filter(function (u) { return u.type !== 'wave' && vis(u); }), dn = sideUnits(-1).filter(function (u) { return u.type !== 'titan' && vis(u); });
    up.sort(function (a, b) { return UT[a.type].order - UT[b.type].order; }); dn.sort(function (a, b) { return UT[a.type].order - UT[b.type].order; });
    var waveOn = unitAlive('wave'), titanOn = unitAlive('titan');
    var n = horde.length, squeezeUp = up.length > 0 || waveOn, squeezeDn = dn.length > 0 || titanOn;
    squeezeK = squeezeUp && squeezeDn ? 2 : squeezeUp || squeezeDn ? 1 : 0;
    var width = squeezeK === 2 ? 96 : squeezeK ? 170 : clamp(80 + n * 46, 100, 380);
    var center = squeezeUp && squeezeDn ? 470 : squeezeUp ? 470 : squeezeDn ? 360 : 330;
    if (phase !== 'run') center = 400;
    hordeC = lerp(hordeC, center, Math.min(1, dt * 2.5));
    hordeFront = hordeC + width / 2; hordeBack = hordeC - width / 2;
    // xe UP xếp sau đàn, xe DOWN xếp trước
    var bigOn = waveOn || titanOn;
    camVis();
    // mọi xe / chiêu cùng phe CHỒNG LÊN NHAU ngay sát đàn zombie (không xếp hàng nối đuôi); cảnh 3D đặt mỗi loại 1 độ sâu riêng
    // xe cùng loại thứ 2, 3, 4 lùi nhẹ ra sau (cảnh 3D còn xếp mỗi chiếc 1 làn sâu khác nhau) → thành đống xe chồng lên nhau
    function arrive(u, tgt) {
      u.x = u.ent < 1 ? lerp(u.x, tgt, Math.min(1, dt * 5)) : lerp(u.x, tgt, Math.min(1, dt * 8));
      if (u.ent < 1 && Math.abs(u.x - tgt) < 30) { u.ent = 1; shake = Math.max(shake, 12); puffAt(tgt, feetY(tgt) - 30, 'rgba(230,225,215,0.9)', 8); sfx.fx(u.type, 0.7, u.side > 0 ? -0.4 : 0.4); }
    }
    var edge = hordeBack - 4, upW = 0, floats = [];
    up.forEach(function (u) {
      var ut = UT[u.type], tgt = hordeBack - 4 - (u.type === 'tank' ? u.slot * 26 : 0);   // u.x = mép trước (phải) của xe UP ([gộp quà] cùng loại đứng đúng 1 chỗ, nhập làm 1)
      u.onSea = false;
      if (u.type === 'tornado' && waveOn) { floats.push(u); return; }   // có biển của Vua Biển Cả: lốc xoáy nổi trên mặt nước
      arrive(u, tgt);
      upW = Math.max(upW, ut.w);
    });
    edge = hordeBack - 4 - upW - 10;
    floats.forEach(function (u) { var ft = oceanX - 300; u.onSea = true; u.x = u.ent < 1 ? lerp(u.x, ft, Math.min(1, dt * 4)) : ft; if (Math.abs(u.x - ft) < 30) u.ent = 1; });
    var e2 = hordeFront + 4, dnW = 0;
    dn.forEach(function (u) {
      var ut = UT[u.type], tgt = hordeFront + 4 + (u.type === 'tank' ? u.slot * 26 : 0);   // u.x = mép trước (trái) của xe DOWN ([gộp quà] cùng loại đứng đúng 1 chỗ)
      arrive(u, tgt);
      dnW = Math.max(dnW, ut.w);
    });
    e2 = hordeFront + 4 + dnW + 10;
    // máy quay: lùi ra xa khi có sóng thần / vách núi, hoặc khi xe thứ 2 trở đi của 1 phe bị khuất ngoài màn
    // [lia xa] nhiều người tặng quà (nhiều chiêu cùng lúc) thì máy quay lùi xa thêm cho đủ chỗ mọi chiêu: mỗi loại chiêu thêm −5%,
    // mỗi chiêu thêm cùng loại −1,2%, xa nhất 0,64 (thần / sóng / mây vẫn đủ to); hết chiêu thì từ từ tiến lại
    var busyT = {}, busyN = 0; units.forEach(function (u) { if (!u.leaving && vis(u)) { busyT[u.type] = 1; busyN += 1; } });
    var nT = Object.keys(busyT).length;
    var zT = (bigOn ? 0.84 : 1) - 0.05 * Math.max(0, nT - 1) - 0.012 * Math.max(0, busyN - nT);
    camZ = lerp(camZ, clamp(zT, 0.64, 1), Math.min(1, dt * 1.2));
    // biển + vách
    // Thủy Tinh dâng nước / Sơn Tinh dâng núi: càng nhiều mét nước càng dâng cao, núi càng cao (dâng dần, rút dần)
    function lvl(type) { var m = 0; units.forEach(function (u) { if (u.type === type && !u.leaving) m += u.m; }); return m > 0 ? clamp((Math.log(m) / Math.LN10 - 3.3) / 2.9, 0.12, 1) : -1; }
    var wl = lvl('wave'), ml = lvl('titan');
    var rT = wl >= 0 ? 60 + 90 * wl : -120, mT = ml >= 0 ? 150 + 270 * ml : 0;
    oceanRise += clamp(rT - oceanRise, -220 * dt, 110 * dt);
    mtnRise += clamp(mT - mtnRise, -260 * dt, 130 * dt);
    var oT = waveOn ? Math.min(Math.max(edge + 6, VX0 + 0.44 * (VX1 - VX0)), hordeBack - 30) : VX0 - 500;   // sóng luôn chiếm ~1/3 màn trái, xe UP chạy trước mép sóng
    oceanX = lerp(oceanX, oT, Math.min(1, dt * (waveOn ? 3.5 : 1.2))); oceanA = clamp(oceanA + (waveOn ? dt * 2 : -dt * 1.2), 0, 1);   // [lao từ rìa] biển + vua lao vào nhanh
    var cT = titanOn ? clamp(e2 - 6, 560, VX1 - 420) : VX1 + 500;
    cliffX = lerp(cliffX, cT, Math.min(1, dt * (titanOn ? 3.5 : 1.2))); cliffA = clamp(cliffA + (titanOn ? dt * 2 : -dt * 1.2), 0, 1);   // [lao từ rìa] mây + thần lao vào nhanh
    storm = clamp(storm + ((waveOn || titanOn) ? dt : -dt * 0.6), 0, 1);
    units.forEach(function (u) { if ((u.type === 'wave' || u.type === 'titan') && !u.leaving && vis(u)) u.ent = Math.min(1, u.ent + dt / 0.6); });   // thần trồi lên dần (0,6 s: tặng là thấy ngay)
    // xe đang rời đi
    units.forEach(function (u) { if (u.leaving) { u.lv += dt; u.x += (u.side > 0 ? -700 : 700) * dt; } });
    units = units.filter(function (u) { return !u.leaving || u.lv < 1.4; });
  }
  function drawUnit(u, t) {
    var ut = UT[u.type], a = u.leaving ? clamp(1 - u.lv / 1.2, 0, 1) : 1, ang = scroll / 28 + t * (vel > 0 ? 6 : 2);
    var bump = u.bump > 0 ? Math.sin(u.bump * Math.PI) * 10 : 0;
    X.save(); X.globalAlpha = a;
    var vipS = u.vip >= 2 ? 1.18 : u.vip ? 1.08 : 1;
    if (u.type === 'truck') { var cx = u.x - 172 * vipS; A.truck(X, cx - bump, feetY(cx) - 2, vipS, ang, { t: t, zombie: horde[0] ? horde[0].v : null }); }
    else if (u.type === 'tank') { var cx2 = u.x - 192; A.tank(X, cx2 - bump, feetY(cx2) - 2, 1, ang, { t: t, zombie: horde[1] ? horde[1].v : (horde[0] ? horde[0].v : null) }); if (Math.random() < 0.01) { sparks(cx2 + 190, feetY(cx2) - 108, '#ffd060', 10, 300); sfx.fx('tank', 0.4, -0.5); } }
    else if (u.type === 'tornado') { var tx = u.x - 110, base = oceanA > 0.5 && tx < oceanX ? ROAD_Y - 10 : feetY(tx); A.tornado(X, tx, base, 330 * vipS, t, 1); }
    else if (u.type === 'train') { var cx3 = u.x + 292 * vipS; A.train(X, cx3 + bump, feetY(cx3) - 2, vipS, -ang, {}); if (Math.random() < 0.3) part({ k: 'smoke', x: cx3 - 196, y: feetY(cx3) - 210, vx: rnd(20, 80), vy: rnd(-120, -60), life: 0, max: rnd(0.8, 1.4), r: rnd(16, 26), col: 'rgba(70,70,74,0.75)' }); }
    else if (u.type === 'meteor') {
      var mr = 104 * vipS, mx, my;
      if (u.ent < 1) { u.fx = lerp(u.fx, u.x + mr, Math.min(1, 1 / 60 * 4)); u.fy = lerp(u.fy, feetY(u.x + mr) - mr, Math.min(1, 1 / 60 * 4)); mx = u.fx; my = u.fy; }
      else { mx = u.x + mr + bump; my = feetY(u.x + mr) - mr + 6; }
      flameTrail(mx, my, mr, t);
      A.meteorRock(X, mx, my, mr, -t * 3, t);
      if (Math.random() < 0.4) part({ k: 'smoke', x: mx + mr * 1.6, y: my - mr * 0.4, vx: rnd(40, 140), vy: rnd(-80, -20), life: 0, max: rnd(0.8, 1.4), r: rnd(18, 30), col: 'rgba(60,56,56,0.6)' });
    }
    X.restore();
    if (u.bump > 0) u.bump = Math.max(0, u.bump - 1 / 60 * 3);
  }
  function flameTrail(mx, my, r, t) {
    X.save(); X.globalCompositeOperation = 'lighter';
    for (var i = 0; i < 26; i += 1) {
      var k = i / 26, len = Math.max(r * 6, VX1 - mx + 80), fx = mx + r * 0.2 + k * len, fy = my + Math.sin(t * 14 + i) * r * 0.2 * k - k * r * 0.35;
      var rr2 = r * (1.05 - k * 0.45) * (0.9 + Math.sin(t * 20 + i * 2) * 0.12);
      ell(X, fx, fy, rr2 * 1.2, rr2 * 0.85);
      X.fillStyle = 'rgba(' + 255 + ',' + Math.round(210 - k * 140) + ',' + Math.round(90 - k * 80) + ',' + (0.5 * (1 - k * 0.8)) + ')'; X.fill();
    }
    // lưỡi lửa liếm quanh đá
    for (var j = 0; j < 8; j += 1) { var an2 = -1.2 + j * 0.34 + Math.sin(t * 9 + j) * 0.1, lr = r * (1.15 + Math.random() * 0.3); ell(X, mx + Math.cos(an2) * lr * 0.7 + r * 0.3, my + Math.sin(an2) * lr * 0.7, r * 0.35, r * 0.22, an2); X.fillStyle = 'rgba(255,170,40,0.45)'; X.fill(); }
    X.restore();
  }
  // khổng lồ trong cảnh lớn (thủy thần trong sóng, người đá trên vách)
  function drawBig(t) {
    var wave = null, titan = null;
    units.forEach(function (u) { if (u.type === 'wave') wave = u; if (u.type === 'titan') titan = u; });

  }
  var BALLOONS = ['#ff3a5a', '#3aa8ff', '#ffd23a', '#5ad85a', '#c05aff'];
  // bản 3D: đàn zombie là đám đông chen theo làn sâu ngang mặt đường (không chồng tháp như hình phẳng)
  function placeHorde3D(dt, t) {
    var n = horde.length, squeezed = squeezeK > 0, tower = squeezeK === 2, pk = power ? power.kind : '';
    var Ln = tower ? Math.min(5, n) : n <= 2 ? n : n <= 5 ? 2 : n <= 9 ? 3 : n <= 12 ? 4 : 5; Ln = Math.max(1, Ln);
    var gap = tower ? 30 : squeezed ? 42 : 62;
    for (var idx = 0; idx < n; idx += 1) {
      var z = horde[idx], lane = idx % Ln, col = Math.floor(idx / Ln);
      if (z.jit === undefined) { z.jit = rnd(-10, 10); z.rate = rnd(0.85, 1.15); }
      var tx = hordeFront - 34 - col * gap - (lane % 2) * 16 + z.jit;
      z.x = lerp(z.x, tx, Math.min(1, dt * 6)); z.y = GROUND_PX; z.lane = lane; z.hopH = 0;
      z.big = pk === 'giant' && idx === 0; z.idle = phase !== 'run' || stuck;
      z.balloon = pk === 'balloon' ? BALLOONS[idx % BALLOONS.length] : null;
      z.lift = pk === 'balloon' ? 60 + Math.sin(t * 2 + idx) * 12 : 0;
    }
  }
  function drawHorde(dt, t) {
    if (!w3err) { placeHorde3D(dt, t); return; }
    var n = horde.length, hw = hordeFront - hordeBack, squeezed = squeezeK > 0, tower = squeezeK === 2;
    // kẹp 2 bên: chồng thành cột hẹp (1–2 con ngang); 1 bên: cụm 2 tầng; chạy tự do: cụm sát nhau
    var cols = tower ? (n > 7 ? 2 : 1) : squeezed ? Math.ceil(n / 2) : Math.min(n, 7);
    var list = [];
    for (var idx = 0; idx < n; idx += 1) {
      var z = horde[idx], row = Math.floor(idx / cols), c = idx % cols;
      var gap = tower ? 30 : squeezed ? Math.min(34, (hw - 40) / Math.max(1, cols - 1)) : Math.min(52, (hw - 40) / Math.max(1, cols - 1));
      var tx = hordeFront - 30 - c * gap - (row % 2) * (tower ? 8 : 14);
      var ty = feetY(tx) - row * (tower ? 52 : 44);
      z.x = lerp(z.x, tx, Math.min(1, dt * 6)); z.y = lerp(z.y, ty, Math.min(1, dt * 8));
      z.ph += dt * (phase === 'run' ? (1.5 + Math.min(4, Math.abs(vel) / 90)) : 0.8);
      z.hopT -= dt; if (z.hopT <= 0 && !squeezed && row === 0) { z.hopT = rnd(1.5, 4); z.hopV = rnd(260, 420); }
      if (z.hopV) { z.hopH += z.hopV * dt; z.hopV -= 1500 * dt; if (z.hopH <= 0) { z.hopH = 0; z.hopV = 0; } }
      list.push({ z: z, row: row });
    }
    var pk = power ? power.kind : '';
    var floatY = pk === 'balloon' ? -70 - Math.sin(t * 2) * 10 : 0;
    // sóng thần (sức mạnh) dưới chân
    if (pk === 'tsunami') {
      X.save(); var bx = hordeBack - 120, bw = hordeFront - hordeBack + 260, by = feetY(hordeC) + 10;
      X.beginPath(); X.moveTo(bx, by + 20); X.quadraticCurveTo(bx + bw * 0.4, by - 120, bx + bw, by - 60); X.quadraticCurveTo(bx + bw + 40, by - 20, bx + bw - 10, by + 20); X.closePath();
      X.fillStyle = lin(X, 0, by - 120, 0, by + 20, [0, '#7fe0ff', 1, '#1a6ec0']); X.fill(); X.lineWidth = 4; X.strokeStyle = 'rgba(10,40,80,0.8)'; X.stroke(); X.restore();
      floatY = -70;
    }
    for (var i = list.length - 1; i >= 0; i -= 1) {
      var it = list[i], zz = it.z, v = zz.v;
      if (pk === 'ninja') v = Object.assign({}, v, { hat: 'ninja', coat: '#1c1c22', pants: '#1c1c22' }); else if (pk === 'football') v = Object.assign({}, v, { hat: 'football', coat: '#b81a1a', pants: '#e8e8e8', tie: '#b81a1a', shirt: '#b81a1a' });
      var big = pk === 'giant' && i === 0;
      var sc = zz.sc * (big ? 2.3 : 1);
      A.zombie(X, zz.x + (big ? 40 : 0), zz.y - zz.hopH + floatY, sc, zz.ph % 1, v, t, { big: big, balloon: pk === 'balloon' && i % 2 === 0 ? ['#ff4a6a', '#4ac0ff', '#ffd84a', '#7fe04a'][i % 4] : null, idle: phase !== 'run' });
      if (pk === 'ninja' && i % 3 === 0) { X.strokeStyle = 'rgba(255,255,255,0.6)'; X.lineWidth = 3; X.beginPath(); X.moveTo(zz.x - 60, zz.y - 60); X.lineTo(zz.x - 140, zz.y - 60); X.moveTo(zz.x - 50, zz.y - 30); X.lineTo(zz.x - 110, zz.y - 30); X.stroke(); }
    }
    if (pk === 'giant' && horde[0]) {   // tia laser hồng từ mắt người khổng lồ
      var gz = horde[0], gsc = gz.sc * 2.3, ex = gz.x + 40 + 38 * gsc, ey = gz.y - 166 * gsc;
      X.save(); X.globalCompositeOperation = 'lighter'; X.strokeStyle = 'rgba(255,90,220,0.85)'; X.lineWidth = 10; X.beginPath(); X.moveTo(ex, ey); X.lineTo(ex + 220, feetY(ex + 220)); X.stroke();
      X.strokeStyle = 'rgba(255,255,255,0.9)'; X.lineWidth = 3; X.stroke(); X.restore();
      if (Math.random() < 0.3) sparks(ex + 220, feetY(ex + 220), '#ff8ae0', 3, 200);
    }
    if (pk === 'dragon') {   // rồng uốn lượn trên đầu đàn, phun lửa
      var hx = hordeFront + 60, hy = feetY(hordeFront) - 240 + Math.sin(t * 3) * 20;
      for (var s = 16; s >= 1; s -= 1) {
        var bx2 = hx - 20 - s * 30, by2 = hy + 20 + Math.sin(t * 4 - s * 0.6) * 22 + s * 3;
        A.dragonSeg(X, bx2, by2, 30 - s * 0.6, s);
      }
      A.dragonHead(X, hx + 10, hy, 1, 0.05, t);
      flameBreath(hx + 80, hy + 6, t);
    }
  }
  // tia nước từ tay Vua Biển Cả đấu sét Thần Sấm / luồng lửa phe DOWN (tầng dưới, như live mẫu)
  function lowBeam(t) {
    var y = seaHand.y, x0 = seaHand.x + 6, xr = thunderHand ? thunderHand.x : VX1 + 40, yr = thunderHand ? thunderHand.y : y;
    var bk = 0.5 + (beamShare - 0.5) * 0.8, cx = lerp(x0, xr, bk), cy = lerp(y, yr, bk);   // bên nhiều điểm đẩy điểm va chạm về phía bên ít điểm
    X.save(); X.globalCompositeOperation = 'lighter';
    X.lineCap = 'round';
    // nước xoáy từ tay Vua Biển Cả
    for (var k = 0; k < 3; k += 1) { X.beginPath(); for (var q = 0; q <= 20; q += 1) { var f = q / 20, px = lerp(x0, cx, f), py = lerp(y, cy, f) + Math.sin(f * 14 - t * 18 + k * 2) * (6 + k * 5) * (1 - f * 0.3); if (q) X.lineTo(px, py); else X.moveTo(px, py); } X.lineWidth = [30, 16, 6][k]; X.strokeStyle = ['rgba(40,140,255,0.45)', 'rgba(120,220,255,0.7)', 'rgba(240,255,255,0.95)'][k]; X.stroke(); }
    X.restore();
    if (thunderHand) A.bolt(X, xr, yr, cx, cy, 5, Math.floor(t * 20));
    else { X.save(); X.globalCompositeOperation = 'lighter'; band(cx - 4, VX1 + 40, cy, 54, t, 'rgba(255,110,20,0.45)', 12, 1.8); X.restore(); band(cx - 4, VX1 + 40, cy, 36, t, lin(X, 0, cy - 18, 0, cy + 18, [0, '#ff5a10', 0.5, '#ffe070', 1, '#ff5a10']), 9, 2.2); }
    A.glow(X, cx, cy, 90, 'rgba(230,245,255,A)', 0.9);
    if (Math.random() < 0.6) part({ k: 'spark', x: cx, y: cy, vx: rnd(-260, 260), vy: rnd(-320, -60), life: 0, max: 0.5, r: rnd(2, 4), col: Math.random() < 0.5 ? '#d8f6ff' : '#e8e0ff' });
  }
  function flameBreath(x0, y0, t) {
    X.save(); X.globalCompositeOperation = 'lighter';
    for (var i = 0; i < 12; i += 1) { var k = i / 12; ell(X, x0 + k * 200, y0 + Math.sin(t * 20 + i) * 6 + k * 30, 14 + k * 30, 10 + k * 20); X.fillStyle = 'rgba(255,' + Math.round(220 - k * 160) + ',60,' + (0.5 * (1 - k)) + ')'; X.fill(); }
    X.restore();
  }
  function stepParts(dt) {
    for (var i = parts.length - 1; i >= 0; i -= 1) {
      var p = parts[i]; p.life += dt;
      if (p.life >= p.max) { parts.splice(i, 1); continue; }
      p.x += p.vx * dt - (p.fix ? 0 : visV * dt * (p.k === 'smoke' ? 1 : 0.5)); p.y += p.vy * dt;   // fix: chữ gắn theo đàn (không trôi theo cảnh)
      if (p.k === 'spark') p.vy += 900 * dt; else if (p.k === 'smoke') { p.vx *= 0.98; p.vy *= 0.97; }
    }
  }
  function drawParts() {
    for (var i = 0; i < parts.length; i += 1) {
      var p = parts[i], k = p.life / p.max;
      if (p.k === 'smoke') { var pr = p.r * (1 + k) * (w3err ? 1 : 1.5); if (w3err) { ell(X, p.x, p.y, pr, pr * 0.9); X.globalAlpha = 1 - k; X.fillStyle = p.col; X.fill(); X.globalAlpha = 1; } else { X.globalAlpha = (1 - k) * 0.55; X.fillStyle = rad(X, p.x, p.y, 0, pr, [0, p.col, 1, 'rgba(120,120,120,0)']); ell(X, p.x, p.y, pr, pr); X.fill(); X.globalAlpha = 1; } }
      else if (p.k === 'spark') { X.globalAlpha = 1 - k; X.fillStyle = p.col; ell(X, p.x, p.y, p.r, p.r); X.fill(); X.globalAlpha = 1; }
      else if (p.k === 'flash') { var fr = p.r * (0.6 + k * 0.7); X.save(); X.globalCompositeOperation = 'lighter'; X.globalAlpha = 1 - k; X.fillStyle = rad(X, p.x, p.y, 0, fr, [0, 'rgba(255,244,200,0.95)', 0.35, 'rgba(255,150,50,0.6)', 1, 'rgba(255,90,20,0)']); ell(X, p.x, p.y, fr, fr * 0.8); X.fill(); X.restore(); }
      else if (p.k === 'text') { X.globalAlpha = 1 - k * k; X.direction = rtl() ? 'rtl' : 'ltr'; X.font = titleFont(p.r * (1 + 0.2 * (1 - k)), p.text); X.textAlign = 'center'; X.textBaseline = 'middle'; outText(p.text, p.x, p.y, p.col, 7); X.globalAlpha = 1; X.direction = 'ltr'; }
    }
  }

  // ===================================================== VS: tia xanh / lửa ==
  function nz(x, t, a, b) { return Math.sin(x * 0.045 + t * a) * 0.5 + Math.sin(x * 0.13 - t * b) * 0.3 + Math.sin(x * 0.29 + t * (a + b)) * 0.2; }
  function drawBeams(t, Lp, Rp) {
    var cy = LY(395), share = Lp / Math.max(1, Lp + Rp), size = clamp(num(cfg.beamSize, 100), 20, 250) / 100;
    beamShare = lerp(beamShare, share, 0.05);
    var target = 540 + (beamShare - 0.5) * 560;
    clashX = lerp(clashX, target, 0.06) + Math.sin(t * 7) * 2;
    var tL = 62 * size * (0.55 + 0.9 * beamShare), tR = 62 * size * (0.55 + 0.9 * (1 - beamShare));
    // tia nước xanh (UP) từ trái
    X.save(); X.globalCompositeOperation = 'lighter';
    band(0, clashX + 10, cy, tL * 1.6, t, 'rgba(30,110,255,0.3)', 9, 1);
    band(clashX - 6, W, cy, tR * 1.55, t, 'rgba(255,90,10,0.32)', 12, 1.7);
    X.restore();
    band(0, clashX + 6, cy, tL, t, lin(X, 0, cy - tL / 2, 0, cy + tL / 2, [0, '#1a6af0', 0.3, '#3fb4ff', 0.5, '#bff4ff', 0.7, '#3fb4ff', 1, '#1a5ae0']), 7, 1.3);
    band(0, clashX, cy, tL * 0.18, t, 'rgba(240,252,255,0.9)', 2, 2);
    // tia lửa (DOWN) từ phải
    band(clashX - 4, W, cy, tR, t, lin(X, 0, cy - tR, 0, cy + tR, [0, '#ff5a10', 0.5, '#ffd040', 1, '#ff5a10']), 10, 2.2);
    band(clashX, W, cy, tR * 0.3, t, 'rgba(255,250,210,0.95)', 3, 2.6);
    // tia điện chạy dọc tia xanh
    X.strokeStyle = 'rgba(225,250,255,0.85)'; X.lineWidth = 1.8; X.beginPath();
    for (var k = 0; k < 2; k += 1) { var x = Math.random() * clashX * 0.5; X.moveTo(x, cy + (Math.random() - 0.5) * tL * 0.6); for (var n2 = 0; n2 < 8 && x < clashX; n2 += 1) { x += 24 + Math.random() * 40; X.lineTo(x, cy + (Math.random() - 0.5) * tL * 0.8); } }
    X.stroke();
    // điểm va chạm
    X.save(); X.globalCompositeOperation = 'lighter';
    var fl = 34 + Math.random() * 18;
    X.fillStyle = rad(X, clashX, cy, 0, fl * 1.6, [0, 'rgba(255,255,255,1)', 0.35, 'rgba(255,236,160,0.75)', 1, 'rgba(255,170,60,0)']); ell(X, clashX, cy, fl * 1.6, fl * 1.25); X.fill();
    // tia lửa toé hình gai
    X.strokeStyle = 'rgba(255,240,200,0.8)'; X.lineWidth = 3;
    for (var g = 0; g < 8; g += 1) { var an = g / 8 * TAU + t * 3, rl = fl * (1.2 + Math.random() * 1.4); X.beginPath(); X.moveTo(clashX + Math.cos(an) * fl * 0.5, cy + Math.sin(an) * fl * 0.4); X.lineTo(clashX + Math.cos(an) * rl, cy + Math.sin(an) * rl * 0.8); X.stroke(); }
    X.restore();
    if (Math.random() < 0.7) sparks(clashX, cy, Math.random() < 0.5 ? '#bff0ff' : '#ffd060', 3, 520);
  }
  function band(x0, x1, cy, th, t, fill, amp, sp) {
    if (x1 <= x0) return;
    X.beginPath();
    var step = 18;
    X.moveTo(x0, cy - th / 2 + nz(x0, t, 22 * sp, 31 * sp) * amp);
    for (var x = x0; x <= x1; x += step) X.lineTo(x, cy - th / 2 + nz(x, t, 22 * sp, 31 * sp) * amp);
    X.lineTo(x1, cy);
    for (var x2 = x1; x2 >= x0; x2 -= step) X.lineTo(x2, cy + th / 2 + nz(x2 + 50, t, 27 * sp, 19 * sp) * amp);
    X.closePath(); X.fillStyle = fill; X.fill();
  }

  // ================================================================== HUD ==
  function outText(text, x, y, fill, lw, stroke) {
    X.lineJoin = 'round'; X.miterLimit = 2;
    if (lw > 0) { X.strokeStyle = stroke || '#14100c'; X.lineWidth = lw; X.strokeText(text, x, y); }
    X.fillStyle = fill; X.fillText(text, x, y);
  }
  function heart(cx, cy, r) {
    X.save(); X.translate(cx, cy); X.beginPath(); X.moveTo(0, r * 0.9); X.bezierCurveTo(-r * 1.4, -r * 0.1, -r * 0.7, -r * 1.2, 0, -r * 0.4); X.bezierCurveTo(r * 0.7, -r * 1.2, r * 1.4, -r * 0.1, 0, r * 0.9); X.closePath();
    X.fillStyle = '#ff3a5a'; X.fill(); X.lineWidth = 2.6; X.strokeStyle = INK; X.stroke(); X.restore();
  }
  function coinIcon(cx, cy, r) {
    ell(X, cx, cy, r, r); X.fillStyle = rad(X, cx, cy, 1, r, [0, '#fff3a0', 0.6, '#f2bc2a', 1, '#b07a10'], cx - r * 0.3, cy - r * 0.3); X.fill(); X.lineWidth = 2.4; X.strokeStyle = '#6a4006'; X.stroke();
    ell(X, cx, cy, r * 0.6, r * 0.6); X.strokeStyle = 'rgba(140,90,10,0.7)'; X.lineWidth = 2; X.stroke();
  }
  var ICON_Z = { skin: 0, seed: 1, eyeA: 1, eyeB: 1, hat: 'none' };
  function zHeadOnly(v) { X.save(); X.translate(-14, 40); X.scale(0.7, 0.7); A.zombieHeadIcon(X, Object.assign({}, v, { hat: 'none', flag: false }), clock); X.restore(); }   // đầu zombie (biểu tượng), tâm tại gốc
  function speedIcon(cx, cy, r) {
    X.beginPath(); X.arc(cx, cy, r, Math.PI * 0.75, Math.PI * 2.25); X.lineWidth = 9; X.strokeStyle = INK; X.stroke(); X.lineWidth = 5; X.strokeStyle = '#7fd0ff'; X.stroke();
    var an = -Math.PI / 2 + clamp(vel / 300, -1, 1) * 1.2;
    X.beginPath(); X.moveTo(cx, cy); X.lineTo(cx + Math.cos(an) * r * 0.85, cy + Math.sin(an) * r * 0.85); X.lineCap = 'round'; X.lineWidth = 6; X.strokeStyle = INK; X.stroke(); X.lineWidth = 3; X.strokeStyle = '#ff5a4a'; X.stroke();
    ell(X, cx, cy, 3.5, 3.5); X.fillStyle = INK; X.fill();
  }
  function trophy(cx, cy, s) {
    X.save(); X.translate(cx, cy); X.scale(s, s);
    var g = X.createLinearGradient(-10, -20, 10, 20); g.addColorStop(0, '#fff2a0'); g.addColorStop(0.5, '#f0b828'); g.addColorStop(1, '#9a6a10');
    X.fillStyle = g; X.strokeStyle = 'rgba(60,35,0,0.9)'; X.lineWidth = 1.8;
    X.beginPath(); X.moveTo(-9, -18); X.lineTo(9, -18); X.quadraticCurveTo(10, -2, 2, 3); X.lineTo(2, 9); X.lineTo(7, 13); X.lineTo(7, 18); X.lineTo(-7, 18); X.lineTo(-7, 13); X.lineTo(-2, 9); X.lineTo(-2, 3); X.quadraticCurveTo(-10, -2, -9, -18); X.closePath(); X.fill(); X.stroke();
    X.beginPath(); X.arc(-10, -10, 5, Math.PI * 0.5, Math.PI * 1.5); X.moveTo(10, -15); X.arc(10, -10, 5, -Math.PI * 0.5, Math.PI * 0.5); X.stroke();
    X.restore();
  }
  function flagIcon(cx, cy, s) {
    X.fillStyle = '#ddd'; X.fillRect(cx - s * 0.5, cy - s * 0.7, 3, s * 1.4);
    for (var i = 0; i < 4; i += 1) for (var j = 0; j < 3; j += 1) { X.fillStyle = (i + j) % 2 ? '#111' : '#fff'; X.fillRect(cx - s * 0.5 + 3 + i * s * 0.24, cy - s * 0.7 + j * s * 0.22, s * 0.24, s * 0.22); }
  }
  // ảnh nhỏ từng loại xe (bảng quà + danh sách)
  var thumbs = {};
  function thumb(type, w, h, card) {
    var key = type + w + 'x' + h + (card ? 'c' : '');
    if (thumbs[key]) return thumbs[key];
    var c = U.mk(w * 2, h * 2), x = c.getContext('2d'); x.scale(2, 2);
    if (card) { rr(x, 2, 2, w - 4, h - 4, 10); x.fillStyle = lin(x, 0, 0, 0, h, card); x.fill(); x.lineWidth = 3; x.strokeStyle = INK; x.stroke(); x.save(); rr(x, 4, 4, w - 8, h - 8, 8); x.clip(); }
    var zv = { skin: 0, seed: 1, eyeA: 1, eyeB: 1, hat: 'cone' };
    if (type === 'truck') A.truck(x, w * 0.5 - 4, h - 4, (w - 8) / 400, 0.3, { t: 0, zombie: zv });
    else if (type === 'train') A.train(x, w * 0.52, h - 4, (w - 4) / 640, 0.3, {});
    else if (type === 'tank') A.tank(x, w * 0.44, h - 4, (w - 8) / 330, 0.3, { t: 0, zombie: zv });
    else if (type === 'meteor') { x.save(); x.globalCompositeOperation = 'source-over'; for (var i = 0; i < 8; i += 1) { var k = i / 8; ell(x, h * 0.42 + k * w * 0.6, h * 0.5 - k * h * 0.12, h * 0.36 * (1 - k * 0.6), h * 0.26 * (1 - k * 0.6)); x.fillStyle = 'rgba(255,' + Math.round(200 - k * 140) + ',40,' + (0.85 - k * 0.6) + ')'; x.fill(); } x.restore(); A.meteorRock(x, h * 0.42, h * 0.5, h * 0.34, 0.4, 0.3); }
    else if (type === 'tornado') A.tornado(x, w / 2, h - 6, h * 0.9, 0.7, 1);
    else if (type === 'wave') { x.fillStyle = lin(x, 0, 0, 0, h, [0, '#0a3a6a', 1, '#2a8ad8']); x.fillRect(0, 0, w, h); A.seaKing(x, w * 0.5, h * 1.55, h / 300, 0.4); x.fillStyle = lin(x, 0, h * 0.7, 0, h, [0, 'rgba(95,208,255,0.85)', 1, '#1a5ea8']); x.beginPath(); x.moveTo(0, h * 0.82); for (var q = 0; q <= w; q += 6) x.lineTo(q, h * 0.82 + Math.sin(q / 7) * 3); x.lineTo(w, h); x.lineTo(0, h); x.closePath(); x.fill(); }
    else if (type === 'titan') { x.fillStyle = lin(x, 0, 0, 0, h, [0, '#14142a', 1, '#3a3a6a']); x.fillRect(0, 0, w, h); A.thunderGod(x, w * 0.46, h * 1.55, h / 300, 0.4); A.stormCloud(x, w * 0.5, h * 0.95, w * 1.1, 0, false); }
    if (card) x.restore();
    thumbs[key] = c;
    return c;
  }
  function drawThumb(type, x, y, w, h, card) { var c = Wd ? Wd.thumb(type, Math.round(w), Math.round(h)) : null; if (!c && !w3err) return; if (!c) c = thumb(type, w, h, card); X.drawImage(c, x, y, w, h); }
  function zIcon(cx, cy, size) { var c = Wd ? Wd.thumb('zhead', 64, 64) : null; if (c) { X.drawImage(c, cx - size / 2, cy - size / 2, size, size); return; } if (!w3err) return; X.save(); X.translate(cx, cy); X.scale(size / 80, size / 80); zHeadOnly(horde[0] ? horde[0].v : ICON_Z); X.restore(); }
  function giftImg(side, i) { var g = rowGift(side, i), t = TT(); if (!g || !t) return null; var im = t.image(g.key); return im && im.complete && im.naturalWidth > 1 ? im : null; }
  function interIcon(kind, cx, cy, r) {
    ell(X, cx, cy, r, r); X.fillStyle = kind === 'like' ? '#ff3a6a' : kind === 'follow' ? '#2fbf6a' : '#3a8cff'; X.fill(); X.lineWidth = 3; X.strokeStyle = '#fff'; X.stroke();
    X.font = titleFont(r * 1.1); X.textAlign = 'center'; X.textBaseline = 'middle'; X.fillStyle = '#fff'; X.fillText(kind === 'like' ? '♥' : kind === 'follow' ? '+' : '↗', cx, cy + 2);
  }
  function rowIcon(side, i, cx, cy, s) {
    var key = rowKey(side, i);
    if (key === 'none') return;
    if (INTER[key]) { interIcon(key, cx, cy, s * 0.42); return; }
    var im = giftImg(side, i); if (im) X.drawImage(im, cx - s / 2, cy - s / 2, s, s);
  }
  function arrow(x0, y, dir, col, w) {
    X.save(); X.translate(x0, y); X.scale(dir, 1);
    X.beginPath(); X.moveTo(0, -8); X.lineTo(w * 0.55, -8); X.lineTo(w * 0.55, -20); X.lineTo(w, 0); X.lineTo(w * 0.55, 20); X.lineTo(w * 0.55, 8); X.lineTo(0, 8); X.closePath();
    X.fillStyle = col; X.fill(); X.lineWidth = 5; X.strokeStyle = INK; X.stroke(); X.restore();
  }
  function shortM(m) { return m >= 1e6 ? (Math.round(m / 1e5) / 10) + 'M' : m >= 1e5 ? Math.round(m / 1e3) + 'K' : fmtN(m); }
  // thẻ 1 hàng quà (làm rõ 21/11): nền đậm gần như đặc, viền màu phe, icon quà to trong vòng tròn, hình kỹ năng to,
  // TÊN kỹ năng + số mét; hàng COMBO hiện cả 3 hình kỹ năng nhỏ (ra cả 3) + chữ COMBO
  function fitFont(txt, size, maxW, minSize) { var sz = size; X.font = titleFont(sz, txt); while (X.measureText(txt).width > maxW && sz > (minSize || 11)) { sz -= 1; X.font = titleFont(sz, txt); } return sz; }
  // quầng sáng mềm sau hình kỹ năng (tàu đen / lốc xoáy xám không chìm vào nền thẻ)
  function thumbGlow(cx, cy, rx, ry) { X.save(); X.translate(cx, cy); X.scale(1, ry / rx); var g = X.createRadialGradient(0, 0, 0, 0, 0, rx); g.addColorStop(0, 'rgba(255,255,255,0.55)'); g.addColorStop(0.6, 'rgba(255,255,255,0.22)'); g.addColorStop(1, 'rgba(255,255,255,0)'); X.fillStyle = g; X.beginPath(); X.arc(0, 0, rx, 0, TAU); X.fill(); X.restore(); }
  function legendRow(side, i, x0, y0, w, h) {
    var row = ROWS[i], up = side > 0, key = rowKey(side, i);
    if (key === 'none') return;
    var c1 = up ? '#3ad8ff' : '#ff5a44';
    var big = row.kind !== 'unit', edge = row.kind === 'vip' ? '#ffd84a' : row.kind === 'combovip' ? '#ff7ae8' : big ? c1 : (up ? 'rgba(120,220,255,0.75)' : 'rgba(255,150,130,0.75)');
    X.save();
    X.shadowColor = 'rgba(0,0,0,0.55)'; X.shadowBlur = 10; X.shadowOffsetY = 3;
    rr(X, x0, y0, w, h, h / 2); X.fillStyle = lin(X, x0, y0, x0, y0 + h, up ? [0, 'rgba(18,64,120,0.95)', 1, 'rgba(6,26,58,0.95)'] : [0, 'rgba(130,30,18,0.95)', 1, 'rgba(58,10,6,0.95)']); X.fill();
    X.restore();
    X.fillStyle = 'rgba(255,255,255,0.13)'; rr(X, x0 + h * 0.4, y0 + 3, w - h * 0.8, h * 0.3, h * 0.15); X.fill();   // ánh bóng trên
    rr(X, x0, y0, w, h, h / 2); X.lineWidth = big ? 3.5 : 2.5; X.strokeStyle = edge; X.stroke();
    // icon quà: vòng tròn trắng to ở mép ngoài
    var ix = up ? x0 + h / 2 : x0 + w - h / 2, iy = y0 + h / 2, ir = h / 2 - 3;
    ell(X, ix, iy, ir, ir); X.fillStyle = rad(X, ix, iy, 2, ir, [0, '#ffffff', 1, up ? '#c8eeff' : '#ffd8d0'], ix - ir * 0.3, iy - ir * 0.3); X.fill(); X.lineWidth = 3; X.strokeStyle = c1; X.stroke();
    if (INTER[key]) interIcon(key, ix, iy, ir * 0.8);
    else { var im = giftImg(side, i); if (im) X.drawImage(im, ix - ir * 0.95, iy - ir * 0.95, ir * 1.9, ir * 1.9); }
    var mm = rowMeters(i), mtxt = '+' + (mm >= 10000 && mm % 1000 === 0 && mm < 1e6 ? (mm / 1000) + 'K' : shortM(mm)) + 'm';
    // chỉ chữ (không hình kỹ năng): tên kỹ năng / COMBO + số mét, canh giữa phần còn lại của thẻ
    var tx = up ? x0 + h + (w - h - 10) / 2 + 2 : x0 + 8 + (w - h - 10) / 2, tw = w - h - 18, name, sub = '', ncol = '#ffffff';
    if (row.kind === 'unit') name = T('name_' + (up ? row.upT : row.downT));
    else { name = row.kind === 'vip' ? 'VIP SUPPER' : row.kind === 'combovip' ? 'COMBO VIP' : 'COMBO'; sub = T(up ? 'combo_up' : 'combo_dn'); ncol = row.kind === 'vip' ? '#ffd84a' : row.kind === 'combovip' ? '#ffb0f0' : '#ffffff'; }
    X.textAlign = 'center'; X.textBaseline = 'middle'; X.direction = rtl() ? 'rtl' : 'ltr';
    fitFont(name, 21, tw, 11); outText(name, tx, y0 + h * 0.3, ncol, 5);
    if (sub) { var mw; X.direction = 'ltr'; X.font = titleFont(23); mw = X.measureText(mtxt).width; fitFont(sub, 15, Math.max(30, tw - mw - 8), 9); var sw2 = X.measureText(sub).width;
      X.textAlign = 'left'; X.direction = rtl() ? 'rtl' : 'ltr'; outText(sub, tx - (sw2 + 8 + mw) / 2, y0 + h * 0.71, '#cfe8ff', 4);
      X.direction = 'ltr'; X.font = titleFont(23); outText(mtxt, tx - (sw2 + 8 + mw) / 2 + sw2 + 8, y0 + h * 0.71, '#ffe680', 5); }
    else { X.direction = 'ltr'; X.font = titleFont(24); outText(mtxt, tx, y0 + h * 0.71, '#ffe680', 5); }
    X.direction = 'ltr';
  }
  function legendHead(side, x0, y0, w) {
    var up = side > 0;
    rr(X, x0, y0, w, 50, 25); X.fillStyle = lin(X, 0, y0, 0, y0 + 50, up ? [0, '#5ae8ff', 1, '#0a7ac8'] : [0, '#ff7a5a', 1, '#b81a10']); X.fill();
    X.lineWidth = 3; X.strokeStyle = '#ffffff'; X.stroke();
    X.fillStyle = 'rgba(255,255,255,0.35)'; rr(X, x0 + 8, y0 + 4, w - 16, 14, 7); X.fill();
    X.font = titleFont(30); X.textAlign = 'center'; X.textBaseline = 'middle';
    var lab = up ? 'UP' : 'DOWN';
    var sub = T(up ? 'upSub' : 'downSub');
    arrow(up ? x0 + 14 : x0 + w - 14, y0 + 25, up ? 1 : -1, '#ffffff', 40);
    outText(lab, x0 + w / 2 + (up ? 12 : -12), y0 + 20, '#ffffff', 6, up ? '#063a6a' : '#5a0a06');
    X.font = titleFont(16, sub); outText(sub, x0 + w / 2 + (up ? 12 : -12), y0 + 40, '#ffffff', 4, up ? '#063a6a' : '#5a0a06');
  }
  // bảng quà: tắt hẳn (legendOn), hoặc ẩn hiện liên tục nhẹ nhàng (legendBlink) TỪNG THẺ MỘT, cả 2 bên cùng lúc: hiện N giây →
  // tiêu đề rồi từng hàng quà (trên xuống) lần lượt mờ dần + trượt nhẹ ra mép → ẩn M giây → lần lượt hiện lại từng thẻ (trên xuống)
  var LEG_STEP = 0.24, LEG_F = 0.45;
  function legendItemAlpha(i) {
    if (!cfg.legendOn) return 0;
    if (!cfg.legendBlink) return 1;
    var show = clamp(num(cfg.legendShowSec, 8), 1, 600), hide = clamp(num(cfg.legendHideSec, 2), 0.5, 600), T = LEG_STEP * NR + LEG_F;
    var cyc = show + T + hide + T, t = (nowMs() / 1000) % cyc, k;
    if (t < show) return 1;
    t -= show; if (t < T) { k = clamp((t - i * LEG_STEP) / LEG_F, 0, 1); return 1 - k * k * (3 - 2 * k); }
    t -= T; if (t < hide) return 0;
    t -= hide; k = clamp((t - i * LEG_STEP) / LEG_F, 0, 1); return k * k * (3 - 2 * k);
  }
  function drawLegends() {
    var w = 236, h = 58, gap = 6, yl = LY(380), yr = LY(545);
    for (var it = 0; it <= NR; it += 1) {   // 0 = tiêu đề UP / DOWN, 1..6 = hàng quà
      var a = legendItemAlpha(it); if (a <= 0.005) continue;
      var sl = (1 - a) * 46;
      X.save(); X.globalAlpha = a;
      X.save(); X.translate(-sl, 0); if (it === 0) legendHead(1, 6, yl, w); else legendRow(1, it - 1, 6, yl + 58 + (it - 1) * (h + gap), w, h); X.restore();
      X.save(); X.translate(sl, 0); if (it === 0) legendHead(-1, W - 6 - w, yr, w); else legendRow(-1, it - 1, W - 6 - w, yr + 58 + (it - 1) * (h + gap), w, h); X.restore();
      X.restore();
    }
  }
  function drawTopHud() {
    var D = Math.max(1000, num(cfg.dist, 40000));
    // xu + zombie + tốc độ
    coinIcon(LX(14), LY(233), 18);
    X.font = titleFont(30); X.textAlign = 'left'; X.textBaseline = 'middle';
    outText(fmtN(coins), LX(28), LY(234), '#ffd84a', 6);
    zIcon(LX(13), LY(261), 38);
    outText(fmtN(zCount), LX(28), LY(260), '#9be04a', 6);
    speedIcon(LX(11), LY(288), 15);
    X.font = titleFont(28); outText(String(Math.round(vel)), LX(26), LY(287), '#ffffff', 6);
    var sw = X.measureText(String(Math.round(vel))).width; X.font = titleFont(17); outText('m/s', LX(26) + sw + 6, LY(289), '#ffffff', 4);
    // thanh quãng đường
    var bx = LX(72), bw = LX(465) - LX(72), by = LY(242), bh = 20, k = clamp(dist / D, 0, 1);
    rr(X, bx - 3, by - bh / 2 - 3, bw + 6, bh + 6, 13); X.fillStyle = 'rgba(0,0,0,0.45)'; X.fill();
    rr(X, bx, by - bh / 2, bw, bh, 10); X.fillStyle = 'rgba(120,120,130,0.55)'; X.fill();
    if (k > 0.01) { rr(X, bx, by - bh / 2, bw * k, bh, 10); X.fillStyle = lin(X, 0, by - bh / 2, 0, by + bh / 2, [0, '#b8f05a', 0.5, '#7fd02a', 1, '#4f9a18']); X.fill(); }
    zIcon(bx + bw * k - 6, by - 2, 46);
    // cờ + quãng đường
    flagIcon(LX(484), LY(240), 30);
    X.font = titleFont(36); X.textAlign = 'left'; outText(fmtN(dist), LX(500), LY(243), '#ffffff', 7);
    var dw = X.measureText(fmtN(dist)).width; X.font = titleFont(22); outText(' / ' + fmtN(D) + ' m', LX(500) + dw, LY(246), '#ffffff', 5);
    // cúp tổng thắng / thua
    trophy(LX(656), LY(234), 1.05);
    X.font = titleFont(28); X.textAlign = 'left'; outText(totW + ' / ' + totL, LX(668), LY(235), '#ffd84a', 6);
  }
  function drawUnitList() {
    // gộp theo loại: tổng số mét + ×số xe / thần (mỗi quà 1 chiếc)
    var by = {}, list = [];
    units.forEach(function (u) { if (u.leaving || u.m < 1) return; if (!by[u.type]) { by[u.type] = { type: u.type, side: u.side, m: 0, n: 0 }; list.push(by[u.type]); } by[u.type].m += u.m; by[u.type].n += u.type === 'tank' ? 0 : 1; });
    list = list.slice(0, 7); var y = LY(262);
    X.font = titleFont(26); X.textAlign = 'left'; X.textBaseline = 'middle';
    list.forEach(function (u) {
      var tx = fmtN(u.m) + 'm' + (u.n > 1 ? ' x' + u.n : ''), tw = X.measureText(tx).width, bx = W - 18 - tw - 66;
      rr(X, bx, y - 18, tw + 74, 36, 18); X.fillStyle = u.side > 0 ? 'rgba(8,40,80,0.6)' : 'rgba(80,16,8,0.6)'; X.fill();
      drawThumb(u.type, bx + 6, y - 15, 48, 30);
      outText(tx, bx + 60, y + 1, UT[u.type].col, 5);
      y += 40;
    });
  }
  function vsLogo(cx, cy, s) {
    X.save(); X.translate(cx, cy); X.rotate(-0.06); X.font = titleFont(68 * s); X.textAlign = 'center'; X.textBaseline = 'middle';
    X.lineJoin = 'round'; X.lineWidth = 12 * s; X.strokeStyle = '#3a1a06'; X.strokeText('VS', 0, 0);
    X.fillStyle = lin(X, 0, -30 * s, 0, 30 * s, [0, '#fff3a0', 0.5, '#ffb020', 1, '#e0500a']); X.fillText('VS', 0, 0);
    X.restore();
  }
  function bolt(x0, y0, x1, y1) {
    X.beginPath(); X.moveTo(x0, y0); var n = 7;
    for (var i = 1; i < n; i += 1) { var k = i / n; X.lineTo(lerp(x0, x1, k), lerp(y0, y1, k) + (Math.random() - 0.5) * 14); }
    X.lineTo(x1, y1); X.lineWidth = 6; X.strokeStyle = 'rgba(160,220,255,0.6)'; X.stroke(); X.lineWidth = 2.4; X.strokeStyle = '#ffffff'; X.stroke();
  }
  function drawVsHeader(Lp, Rp) {
    var ay = LY(330), lx = LX(249), rx = LX(446);
    var ownL = topOwners(1), ownR = topOwners(-1);
    bolt(lx + 34, ay, LX(330), ay); bolt(LX(375), ay, rx - 34, ay);
    if (ownL[1]) drawFace(ownL[1].v, LX(208), ay, 18, '#5ab8ff');
    drawFace(ownL[0] ? ownL[0].v : null, lx, ay, 33, '#5ab8ff');
    drawFace(ownR[0] ? ownR[0].v : null, rx, ay, 33, '#ff8a3a');
    if (ownR[1]) drawFace(ownR[1].v, LX(487), ay, 18, '#ff8a3a');
    vsLogo(LX(352), ay, 1.1);
    X.font = titleFont(40); X.textAlign = 'center'; X.textBaseline = 'middle';
    outText(fmtN(Lp) + 'm', lx, LY(297), '#bdf2ff', 7, '#0a2a4a');
    outText(fmtN(Rp) + 'm', rx, LY(297), '#ffb84a', 7, '#4a1a04');
  }
  // nhãn trên xe khi chỉ 1 phe đẩy: avatar + số mét + ×N
  function drawUnitLabels() {
    var seen = {};
    units.forEach(function (u) {
      if (u.leaving || u.m < 1 || seen[u.side] || u.hid || clock < u.wait) return;
      if (vsOn) return;
      var ut = UT[u.type], cx, top;
      if (u.type === 'wave') { cx = oceanX - 95; top = ROAD_Y - oceanRise - 300; }
      else if (u.type === 'titan') { cx = cliffX + 200; top = ROAD_Y - 470; }
      else { cx = u.side > 0 ? u.x - ut.w / 2 : u.x + ut.w / 2; top = feetY(cx) - (u.type === 'train' ? 230 : u.type === 'tornado' ? 360 : u.type === 'meteor' ? 200 : 200); }
      seen[u.side] = 1;
      cx = sx(cx); top = sy(top);
      var own = topOwners(u.side)[0];
      X.font = titleFont(40); X.textAlign = 'center'; X.textBaseline = 'middle';
      outText(fmtN(sidePool(u.side)) + 'm', cx, top - 60, u.side > 0 ? '#bdf2ff' : '#ffb84a', 7, u.side > 0 ? '#0a2a4a' : '#4a1a04');
      if (own) drawFace(own.v, cx, top - 12, 22, u.side > 0 ? '#5ab8ff' : '#ff8a3a');
      var nSide = units.filter(function (q) { return q.side === u.side && !q.leaving && q.type !== 'tank'; }).length;
      if (nSide > 1) {
        var tx = 'x' + nSide; X.font = titleFont(26); var tw = X.measureText(tx).width + 18;
        rr(X, cx + 30, top - 30, tw, 34, 9); X.fillStyle = '#f29a2a'; X.fill(); X.lineWidth = 3; X.strokeStyle = INK; X.stroke();
        X.textAlign = 'left'; outText(tx, cx + 39, top - 12, '#ffffff', 4);
      }
    });
  }
  // người vừa tặng: avatar + tên + quà nổi lên cạnh xe
  function easeBack(k) { var c = 1.7; k -= 1; return k * k * ((c + 1) * k + c) + 1; }
  // THẺ NGƯỜI TẶNG = HÀNG CHỜ, KHÔNG BỎ AI: mỗi phe hiện tối đa 3 thẻ; thẻ chờ ra theo thứ tự quà người thật (quà to trước) →
  // tương tác → clone. Cùng 1 người + cùng loại tương tác (vd tim liên tục) gộp vào 1 thẻ đang chờ / đang hiện (cộng mét, kéo dài).
  // Hàng chờ dài thì mỗi thẻ hiện ngắn lại (tối thiểu 0,9 s) nhưng ai cũng được hiện; clone chờ quá nhiều thì bỏ bớt clone.
  function popPush(c) {
    if (clamp(num(cfg.avatarSec, 2), 0, 10) <= 0) return;
    c.clone = !!(c.v && c.v.clone); c.prio = c.clone ? 0 : c.inter ? 1 : 2; c.at = clock; c.t0 = null;
    for (var i = 0; i < pops.length; i += 1) {
      var o = pops[i];
      if (o.v === c.v && o.side === c.side && o.inter && c.inter && (o.t0 === null || clock - o.t0 < popDur(o.side) - 0.2)) {
        o.m += c.m; o.cnt += c.cnt; if (o.t0 !== null) o.t0 = Math.max(o.t0, clock - 0.4); return;
      }
    }
    pops.push(c);
    var cl = pops.filter(function (o) { return o.clone && o.t0 === null; });
    if (cl.length > 6) pops.splice(pops.indexOf(cl[0]), 1);   // chỉ clone mới được bỏ
  }
  function popWaiting(side) { var n = 0; pops.forEach(function (o) { if (o.side === side && o.t0 === null) n += 1; }); return n; }
  function popDur(side) { var d = clamp(num(cfg.avatarSec, 2), 0, 10), w = popWaiting(side); return w > 0 ? Math.max(0.9, d * 3 / (3 + w)) : d; }
  function stepPops() {
    if (clamp(num(cfg.avatarSec, 2), 0, 10) <= 0) { pops = []; return; }
    [1, -1].forEach(function (side) {
      var dur = popDur(side);
      pops = pops.filter(function (o) { return !(o.side === side && o.t0 !== null && clock - o.t0 > (o.dur || dur) + 0.3); });
      var showing = pops.filter(function (o) { return o.side === side && o.t0 !== null; }).length;
      while (showing < 3) {
        var best = null;
        pops.forEach(function (o) { if (o.side !== side || o.t0 !== null) return; if (!best || o.prio > best.prio || (o.prio === best.prio && (o.m > best.m * 1.5 || (o.m * 1.5 >= best.m && o.at < best.at)))) best = o; });
        if (!best) break;
        best.t0 = clock; best.dur = dur; showing += 1; popShown += 1;
      }
    });
  }
  var popShown = 0;
  function drawPops() {
    var dur0 = clamp(num(cfg.avatarSec, 2), 0, 10);
    if (dur0 <= 0) return;
    var rows = { '1': [], '-1': [] };
    pops.forEach(function (o) { if (o.t0 !== null) rows[String(o.side)].push(o); });
    ['1', '-1'].forEach(function (sd) { rows[sd].sort(function (a, b) { return a.t0 - b.t0; }); });
    ['1', '-1'].forEach(function (sd) { rows[sd].forEach(function (p, ri) {
      var dur = p.dur || dur0, age = clock - p.t0;
      var up = p.side > 0, k = clamp(age / 0.35, 0, 1), out = clamp((age - dur) / 0.3, 0, 1);
      var wC = 290, hC = 70, x0 = up ? 250 : W - 250 - wC, y0 = LY(430) + ri * (hC + 10);
      var slide = (1 - easeBack(k)) * (up ? -260 : 260) + out * (up ? -80 : 80);
      X.save(); X.globalAlpha = clamp(k * 3, 0, 1) * (1 - out); X.translate(slide, 0);
      rr(X, x0, y0, wC, hC, hC / 2);
      X.fillStyle = lin(X, x0, 0, x0 + wC, 0, up ? [0, 'rgba(10,70,160,0.92)', 1, 'rgba(20,170,230,0.88)'] : [0, 'rgba(230,80,20,0.88)', 1, 'rgba(160,16,10,0.92)']); X.fill();
      X.lineWidth = 3; X.strokeStyle = '#ffffff'; X.stroke();
      X.fillStyle = 'rgba(255,255,255,0.22)'; rr(X, x0 + 12, y0 + 5, wC - 24, 18, 9); X.fill();
      var fx = up ? x0 + hC / 2 : x0 + wC - hC / 2;
      drawFace(p.v, fx, y0 + hC / 2, hC / 2 - 7, '#ffffff');
      var gi = p.gift ? (TT() ? TT().image(p.gift) : null) : null;
      var gx = up ? x0 + wC - 40 : x0 + 40;
      if (gi && gi.complete && gi.naturalWidth > 1) X.drawImage(gi, gx - 28, y0 + hC / 2 - 28, 56, 56);
      else if (p.inter) { X.font = titleFont(34); X.textAlign = 'center'; X.textBaseline = 'middle'; X.fillText(p.type === 'tank' ? '❤️' : '⭐', gx, y0 + hC / 2 + 2); }
      else drawThumb(p.type, gx - 34, y0 + 16, 68, 42, null);
      var tx = up ? x0 + hC + 4 : x0 + 84, tw = wC - hC - 92;
      var name = nameOf(p.v, 13); X.font = nameFont(24); X.textAlign = 'left'; X.textBaseline = 'middle';
      X.fillStyle = '#ffffff'; X.fillText(name, tx, y0 + 24, tw);
      X.font = titleFont(28); outText('+' + fmtN(p.m) + 'm', tx, y0 + 52, '#ffe680', 5);
      if (p.cnt > 1) { var cw = X.measureText('+' + fmtN(p.m) + 'm').width; X.font = titleFont(24); outText('x' + p.cnt, tx + cw + 10, y0 + 52, '#ffffff', 5); }
      X.restore();
    }); });
  }
  // loé vạch tốc độ truyện tranh phủ dải game lúc xe / chiêu vừa tới (như live mẫu) — vẽ DƯỚI bảng quà / chữ trên màn,
  // không thì mỗi lần có quà bảng quà bị phủ tối 0,55 s (trông như ẩn hiện liên tục)
  function drawShoutFlash() {
    var last = shouts.length ? shouts[shouts.length - 1] : null, sa = last ? clock - last.t0 : 9;
    if (sa < 0.55) {
      var k0 = sa / 0.55, cx0 = 540, cy0 = LY(520);
      X.save(); X.beginPath(); X.rect(0, 323, W, 990); X.clip();
      X.fillStyle = 'rgba(40,40,46,' + (0.45 * (1 - k0)) + ')'; X.fillRect(0, 323, W, 990);
      X.globalAlpha = 1 - k0;
      for (var r0 = 0; r0 < 44; r0 += 1) {
        var an = r0 / 44 * TAU + (r0 % 3) * 0.03, w0 = 0.018 + (r0 % 4) * 0.008, d0 = 150 + (r0 % 5) * 30;
        X.beginPath(); X.moveTo(cx0 + Math.cos(an) * d0, cy0 + Math.sin(an) * d0);
        X.lineTo(cx0 + Math.cos(an - w0) * 1400, cy0 + Math.sin(an - w0) * 1400); X.lineTo(cx0 + Math.cos(an + w0) * 1400, cy0 + Math.sin(an + w0) * 1400); X.closePath();
        X.fillStyle = r0 % 2 ? 'rgba(255,255,255,0.85)' : 'rgba(200,200,210,0.6)'; X.fill();
      }
      X.restore();
    }
  }
  function drawShouts(t) {
    for (var i = 0; i < shouts.length; i += 1) {
      var s = shouts[i], age = clock - s.t0;
      if (age > s.dur) continue;
      var k = age / s.dur, pop = age < 0.18 ? 0.4 + age / 0.18 * 0.75 : 1.15 - Math.min(0.15, (age - 0.18) * 0.5);
      var live = 0; for (var j = i + 1; j < shouts.length; j += 1) if (clock - shouts[j].t0 < shouts[j].dur) live += 1;
      var cx = 540 + (s.side > 0 ? -20 : s.side < 0 ? 20 : 0), cy = LY(520) - live * 96;   // giữa 2 bảng quà, không đè lên bảng
      X.save(); X.translate(cx, cy); X.rotate(s.side > 0 ? -0.08 : 0.08); X.scale(pop, pop); X.globalAlpha = clamp((1 - k) * 3, 0, 1);
      // tia sáng truyện tranh
      X.strokeStyle = 'rgba(255,255,255,0.5)'; X.lineWidth = 6;
      for (var r = 0; r < 14; r += 1) { var a = r / 14 * TAU + t; X.beginPath(); X.moveTo(Math.cos(a) * 150, Math.sin(a) * 60); X.lineTo(Math.cos(a) * 260, Math.sin(a) * 110); X.stroke(); }
      var size = s.big ? 84 : 70; X.direction = rtl() ? 'rtl' : 'ltr';
      X.font = titleFont(size, s.text); X.textAlign = 'center'; X.textBaseline = 'middle';
      while (X.measureText(s.text).width > 520 && size > 26) { size -= 3; X.font = titleFont(size, s.text); }
      X.lineJoin = 'round'; X.lineWidth = size * 0.28; X.strokeStyle = '#0e1a08'; X.strokeText(s.text, 0, 0);
      X.fillStyle = lin(X, 0, -size / 2, 0, size / 2, [0, '#ffffff', 0.35, s.col, 1, U.shade(s.col.length === 7 ? s.col : '#88cc44', -0.35)]); X.fillText(s.text, 0, 0);
      X.restore(); X.direction = 'ltr';
    }
  }
  function drawPowerBanner() {
    if (!power) return;
    var left = clamp(1 - (clock - power.t0) / power.dur, 0, 1), txt = L()[power.kind] || power.kind.toUpperCase(), cy = LY(262);
    X.font = titleFont(34, txt); X.textAlign = 'center'; X.textBaseline = 'middle';
    outText(txt, 540, cy, '#7fe04a', 7, '#0c2408');
    rr(X, 540 - 90, cy + 22, 180, 10, 5); X.fillStyle = 'rgba(0,0,0,0.5)'; X.fill();
    rr(X, 540 - 90, cy + 22, 180 * left, 10, 5); X.fillStyle = '#7fe04a'; X.fill();
  }
  function drawWin() {
    var g = Math.max(1, Math.round(num(cfg.winGoal, 30))), n = winCount + Math.round(num(cfg.winStart, 0)), y = sy(ROAD_Y) + 250;
    var a = 'WIN', b = String(n), c = '/' + g;
    X.font = titleFont(70); X.textBaseline = 'middle'; X.textAlign = 'left';
    var wa = X.measureText(a).width, wb = X.measureText(b).width, wc = X.measureText(c).width, x0 = 540 - (wa + wb + wc + 60) / 2;
    outText(a, x0, y, '#ffffff', 12); outText(b, x0 + wa, y, n < 0 ? '#ff4a3a' : '#a8f04a', 12); outText(c, x0 + wa + wb, y, '#ffffff', 12);
    trophy(x0 + wa + wb + wc + 34, y - 2, 1.6);
  }
  function drawHold() {
    if (phase !== 'run' || holdT <= 0) return;
    var hs = Math.max(1, num(cfg.holdSec, 10)), left = Math.max(0, Math.ceil(hs - holdT)), cy = LY(500);
    var t1 = T('hold'), t2 = fmt(T('holdSub'), { n: Math.round(hs) });
    X.font = titleFont(62, t1); X.textAlign = 'center'; X.textBaseline = 'middle'; X.direction = rtl() ? 'rtl' : 'ltr';
    outText(t1, 540, cy, '#ffe04a', 12, '#3a2400');
    X.font = nameFont(24); outText(t2, 540, cy + 46, '#ffffff', 5); X.direction = 'ltr';
    var k = (holdT % 1);
    X.beginPath(); X.arc(540, cy + 112, 36, 0, TAU); X.fillStyle = 'rgba(0,0,0,0.55)'; X.fill();
    X.beginPath(); X.arc(540, cy + 112, 36, -Math.PI / 2, -Math.PI / 2 + TAU * (1 - holdT / hs)); X.lineWidth = 7; X.strokeStyle = '#ffe04a'; X.stroke();
    X.font = titleFont(40); outText(String(left), 540, cy + 114, '#ffffff', 6);
  }
  function drawEnd() {
    if (phase !== 'win' && phase !== 'lose') return;
    var won = phase === 'win', age = clamp(num(cfg.celebSec, 7), 3, 30) - (phaseUntil - clock);
    X.fillStyle = 'rgba(8,12,20,' + clamp(age * 1.2, 0, 0.62) + ')'; X.fillRect(0, 0, W, H);
    var t1 = won ? T('win') : T('lose'), t2 = fmt(won ? T('winSub') : T('loseSub'), { d: fmtN(ROUND_END.d), c: fmtN(ROUND_END.c), z: fmtN(ROUND_END.z) });
    var s = Math.min(1, age * 3);
    X.direction = rtl() ? 'rtl' : 'ltr';
    X.save(); X.translate(540, LY(530)); X.scale(0.6 + 0.4 * s, 0.6 + 0.4 * s);
    X.font = titleFont(92, t1); X.textAlign = 'center'; X.textBaseline = 'middle';
    outText(t1, 0, 0, won ? '#7dff5a' : '#ff4a3a', 14, won ? '#0a2a06' : '#2a0606');
    X.restore();
    X.font = nameFont(28); X.textAlign = 'center'; outText(t2, 540, LY(530) + 76, '#e8f0f8', 5);
    X.font = nameFont(24); outText(fmt(T('next'), { n: Math.max(0, Math.ceil(phaseUntil - clock)) }), 540, LY(530) + 120, '#b8c4d0', 4); X.direction = 'ltr';
    if (won && Math.random() < 0.5) sparks(rnd(100, 980), LY(330), pick(['#ffd84a', '#7fe04a', '#5ab8ff', '#ff6a9a']), 4, 400);
  }

  // ========================================================== VÒNG LẶP ==
  var vigC = null;
  function drawVignette() {
    if (!vigC) { vigC = A.util.mk(270, 480); var vx = vigC.getContext('2d'); vx.fillStyle = rad(vx, 135, 230, 120, 330, [0, 'rgba(0,0,0,0)', 1, 'rgba(0,0,0,0.42)']); vx.fillRect(0, 0, 270, 480); }
    X.save(); X.setTransform(viewK, 0, 0, viewK, 0, 0); X.drawImage(vigC, 0, 0, W, H); X.restore();
  }
  // trạng thái gửi sang cảnh 3D (giữ nguyên đối tượng logic — world3d nhận diện theo đối tượng)
  var S3 = { horde: horde, objs: objs, units: units, ocean: {}, thunder: { strikes: strikes } };
  function state3D(t) {
    var kings = godList('wave'), gods = godList('titan');
    S3.t = t; S3.scroll = scroll; S3.vel = vel; S3.visV = visV; S3.hordeC = hordeC; S3.CZ = CZ(); S3.PIV_Y = PIV_Y; S3.DROP = DROP; S3.GROUND_PX = GROUND_PX;
    units.forEach(function (u) { u.show = !u.hid && clock >= u.wait; });
    S3.biome = biome; S3.storm = storm; S3.shake = shake > 0.3 ? shake : 0; S3.horde = horde; S3.objs = objs; S3.units = units; S3.heli = heli;
    S3.ocean.x = oceanX; S3.ocean.a = oceanA; S3.ocean.rise = oceanRise; S3.ocean.kings = kings; S3.ocean.king = kings.length > 0; S3.ocean.vip = kings.length ? kings[0].vip : 0;
    var th = S3.thunder; th.x = cliffX; th.a = cliffA; th.rise = mtnRise; th.gods = gods; th.god = gods.length > 0; th.vip = gods.length ? gods[0].vip : 0; th.strikes = strikes;
    var hx = hordeBack - 135 - dist / 260 * 900;
    S3.house = hx >= -300 && phase === 'run' ? { x: hx, hit: houseHit } : null;
    var D = Math.max(1000, num(cfg.dist, 40000)), left = D - dist;
    S3.finish = left <= 360 ? { x: hordeFront + 70 + left / 360 * 1000 } : null;
    return S3;
  }
  function drawLoading(t) {
    X.fillStyle = lin(X, 0, 0, 0, H, [0, '#0c1424', 0.6, '#16223a', 1, '#05080e']); X.fillRect(0, 0, W, H);
    var txt = T('loading');
    X.font = titleFont(46, txt); X.textAlign = 'center'; X.textBaseline = 'middle'; outText(txt, 540, 980, '#ffffff', 8);
    for (var i = 0; i < 12; i += 1) { var a = i / 12 * TAU + t * 4; X.globalAlpha = 0.25 + 0.75 * ((i + Math.floor(t * 12)) % 12) / 12; ell(X, 540 + Math.cos(a) * 44, 1080 + Math.sin(a) * 44, 7, 7); X.fillStyle = '#9be84a'; X.fill(); }
    X.globalAlpha = 1;
  }
  // tia nước Vua Biển Cả đấu sét Thần Sấm / luồng lửa (toạ độ màn, từ điểm neo của tượng 3D)
  function lowBeam3D(t) {
    var a = Wd.anchors, sh = a.seaHand; if (!sh) return;
    var th = a.thunderHand, x0 = sh.x + 4, y = sh.y, xr = th ? th.x : W + 40, yr = th ? th.y : y;
    var bk = 0.5 + (beamShare - 0.5) * 0.8, cx = lerp(x0, xr, bk), cy = lerp(y, yr, bk);   // bên nhiều điểm đẩy điểm va chạm về phía bên ít điểm
    X.save(); X.globalCompositeOperation = 'lighter'; X.lineCap = 'round';
    for (var k = 0; k < 3; k += 1) { X.beginPath(); for (var q = 0; q <= 22; q += 1) { var f = q / 22, px = lerp(x0, cx, f), py = lerp(y, cy, f) + Math.sin(f * 14 - t * 18 + k * 2) * (5 + k * 4) * (1 - f * 0.3); if (q) X.lineTo(px, py); else X.moveTo(px, py); } X.lineWidth = [26, 13, 5][k]; X.strokeStyle = ['rgba(40,140,255,0.42)', 'rgba(120,220,255,0.7)', 'rgba(240,255,255,0.95)'][k]; X.stroke(); }
    X.restore();
    if (th) A.bolt(X, xr, yr, cx, cy, 4, Math.floor(t * 20));
    else { X.save(); X.globalCompositeOperation = 'lighter'; band(cx - 4, W + 40, cy, 48, t, 'rgba(255,110,20,0.45)', 12, 1.8); X.restore(); band(cx - 4, W + 40, cy, 30, t, lin(X, 0, cy - 15, 0, cy + 15, [0, '#ff5a10', 0.5, '#ffe070', 1, '#ff5a10']), 9, 2.2); }
    A.glow(X, cx, cy, 80, 'rgba(230,245,255,A)', 0.9);
  }
  // tia laser hồng từ mắt zombie khổng lồ (bản 3D)
  function giantLaser3D() {
    var e = Wd.anchors.giantEye; if (!e || !power || power.kind !== 'giant') return;
    var tx = sx(hordeFront + 260), ty = sy(GROUND_PX);
    X.save(); X.globalCompositeOperation = 'lighter'; X.lineCap = 'round';
    X.strokeStyle = 'rgba(255,60,200,0.5)'; X.lineWidth = 16; X.beginPath(); X.moveTo(e.x, e.y); X.lineTo(tx, ty); X.stroke();
    X.strokeStyle = 'rgba(255,190,240,0.95)'; X.lineWidth = 5; X.stroke();
    A.glow(X, tx, ty, 70, 'rgba(255,120,230,A)', 0.8); A.glow(X, e.x, e.y, 26, 'rgba(255,200,250,A)', 0.9);
    X.restore();
    if (Math.random() < 0.35) sparks(hordeFront + 260, GROUND_PX - 6, '#ff8ae0', 3, 260);
  }
  function houseBar3D() {
    var a = Wd.anchors.house; if (!a || !S3.house) return;
    var hpMax = Math.max(1000, num(cfg.houseHp, 40000)), k = clamp(houseHp / hpMax, 0, 1), bx = a.x, by = a.y;
    rr(X, bx - 110, by, 220, 22, 11); X.fillStyle = 'rgba(0,0,0,0.6)'; X.fill();
    rr(X, bx - 106, by + 4, 212 * k, 14, 7); X.fillStyle = k > 0.5 ? '#7fe04a' : k > 0.25 ? '#f2c230' : '#ff4a3a'; X.fill();
    X.font = titleFont(30); X.textAlign = 'left'; X.textBaseline = 'middle'; heart(bx - 132, by + 11, 15); outText(fmtN(houseHp) + 'm', bx + 120, by + 11, '#ffffff', 6);
  }
  function rainLines(t, a) {
    if (a <= 0.02) return;
    X.save(); X.globalAlpha = a * 0.8; X.strokeStyle = 'rgba(220,235,255,0.5)'; X.lineWidth = 2; X.beginPath();
    for (var i = 0; i < 140; i += 1) { var x0 = ((i * 97.3 + t * 260) % (W + 200)) - 100, y0 = ((i * 151.7 + t * 1500) % 1500) + 260; X.moveTo(x0, y0); X.lineTo(x0 - 9, y0 + 32); }
    X.stroke(); X.restore();
  }
  function render(dt, t) {
    var sk = shake > 0.3 ? shake : 0;
    X.setTransform(viewK, 0, 0, viewK, 0, 0);
    if (!w3err) {
      X.clearRect(0, 0, W, H);
      var ok3 = Wd && Wd.frame(state3D(t));
      if (Wd && Wd.anchors.hit !== hit3D) { if (Wd.anchors.hit > hit3D) hitShake(13); hit3D = Wd.anchors.hit; }   // [va là rung] thần lao tới va vào chỗ
      if (!ok3) drawLoading(t);
      else {
        X.save(); if (sk) X.translate((Math.random() - 0.5) * sk, (Math.random() - 0.5) * sk * 0.6);
        X.translate(hordeC, PIV_Y + DROP); X.scale(CZ(), CZ()); X.translate(-hordeC, -PIV_Y);
        drawParts();
        drawShots();
        X.restore();
        if (vsOn && phase === 'run') lowBeam3D(t);
        giantLaser3D();
        houseBar3D();
        rainLines(t, storm);
        drawVignette();
      }
      var fa3 = sceneFadeAlpha(); if (fa3 > 0) { X.fillStyle = 'rgba(0,0,0,' + fa3 + ')'; X.fillRect(0, 0, W, H); }
      drawOverlays(t);
      return;
    }
    X.save();
    if (sk) X.translate((Math.random() - 0.5) * sk, (Math.random() - 0.5) * sk * 0.6);
    X.translate(hordeC, PIV_Y + DROP); X.scale(CZ(), CZ()); X.translate(-hordeC, -PIV_Y);
    drawSky(t);
    drawThunder(t);
    drawRoad();
    // VUA BIỂN CẢ: nhô khỏi biển (vẽ trước lớp nước phía trước cho thân chìm trong nước)
    seaHand = null;
    if (oceanA > 0.05) {
      var kings = godList('wave'); seaHand = null;
      for (var ki = kings.length - 1; ki >= 0; ki -= 1) { var kg = kings[ki]; X.save(); X.globalAlpha = oceanA * clamp(kg.k * 1.5, 0, 1); var gs = (kg.vip >= 2 ? 1.22 : kg.vip ? 1.12 : 1.02) * (1 - ki * 0.12); var gy = ROAD_Y - oceanRise + 50 + Math.sin(t * 2 + ki) * 6 - ki * 40 + (1 - kg.k) * 260; var hp = A.seaKing(X, oceanX - 95 - ki * 110, gy, gs, t); X.restore(); if (!ki) seaHand = { x: hp.handX, y: hp.handY }; }
    }
    drawOcean(t);
    drawHouse(t);
    drawFinish();
    drawObjs(t);
    var up = units.filter(function (u) { return u.side > 0 && u.type !== 'wave' && !u.hid && clock >= u.wait; }), dn = units.filter(function (u) { return u.side < 0 && u.type !== 'titan' && !u.hid && clock >= u.wait; });
    up.forEach(function (u) { drawUnit(u, t); });
    drawHorde(dt, t);
    dn.forEach(function (u) { drawUnit(u, t); });
    if (seaHand && vsOn && phase === 'run') lowBeam(t);
    drawParts();
    drawShots();
    X.restore();
    drawTint();
    drawRain(t, storm);
    drawVignette();
    var fa2 = sceneFadeAlpha(); if (fa2 > 0) { X.fillStyle = 'rgba(0,0,0,' + fa2 + ')'; X.fillRect(0, 0, W, H); }
    drawOverlays(t);
  }
  function drawOverlays(t) {
    var Lp = sidePool(1), Rp = sidePool(-1);
    drawShoutFlash();
    if (vsOn && phase === 'run') { drawBeams(t, Lp, Rp); drawVsHeader(Lp, Rp); }
    drawUnitLabels();
    drawTopHud();
    drawUnitList();
    drawPowerBanner();
    drawLegends();
    drawPops();
    drawShouts(t);
    drawHold();
    drawWin();
    drawEnd();
  }
  function loop(ts) {
    requestAnimationFrame(loop);
    var now = ts / 1000, rdt = lastTs ? clamp(now - lastTs, 0, 0.1) : 0;
    lastTs = now;
    var dt = Math.min(rdt, 0.05);
    if (running) {
      clock += dt;
      stepRules(dt);
      stepPhase();
      cloneTick();
      visV = lerp(visV, clamp(vel * PXM, -1400, 1400), Math.min(1, dt * 4));
      scroll += visV * dt;
      if (phase === 'run') spawnObjs();
      stepObjs(dt);
      stepParts(dt);
      stepThunder();
      skillAmbience();
      stepPops();
      shake = Math.max(0, shake - dt * 40);
      if (phase === 'run' && clock - lastGroan > rnd(6, 12)) { lastGroan = clock; sfx.fx('groan', 0.5, -0.2); }
    }
    sceneTick();
    syncHorde();
    layout(dt);
    if (!w3err) placeHorde3D(dt, clock);
    try { render(dt, clock); } catch (err) { renderErr = String(err && err.stack || err); renderErrN += 1; }
  }
  var renderErr = '', renderErrN = 0;
  function fit() {
    var s = Math.min(window.innerWidth / W, window.innerHeight / H) || 1;
    frameEl.style.transform = 'scale(' + s + ')';
    var k = clamp(Math.ceil(s * (window.devicePixelRatio || 1) * 4 - 0.01) / 4, 0.5, 1.5);
    if (k !== viewK || cv.width !== Math.round(W * k)) { viewK = k; cv.width = Math.round(W * k); cv.height = Math.round(H * k); dirtPat = null; }
    if (Wd) Wd.resize(Math.min(viewK, 1));
  }

  // ---------------------------------------------------------------- cầu nối --
  function onSettings(s) {
    if (!s) return;
    var firstSet = !gotSettings;
    gotSettings = true;
    var wasClone = cfg.cloneOn, oldSceneMin = cfg.sceneMin;
    Object.keys(DEFAULTS).forEach(function (k) {
      if (s[k] === undefined || s[k] === null) return;
      cfg[k] = typeof DEFAULTS[k] === 'number' ? num(s[k], cfg[k]) : typeof DEFAULTS[k] === 'boolean' ? (s[k] === true || s[k] === 'true') : String(s[k]);
    });
    if (!cfg.cloneOn && wasClone) clonesOff();
    if (cfg.cloneOn && !wasClone) nextCloneAt = clock;
    var D = Math.max(1000, num(cfg.dist, 40000)); if (dist > D) dist = D;
    var hp = Math.max(1000, num(cfg.houseHp, 40000)); if (houseHp > hp) houseHp = hp;
    if (!cfg.humansOn) objs = objs.filter(function (o) { return o.k !== 'human'; });
    if (!cfg.carsOn) objs = objs.filter(function (o) { return o.k !== 'car'; });
    if (!cfg.powerOn) { power = null; heli = null; shots = []; objs = objs.filter(function (o) { return o.k !== 'crate'; }); }
    if (firstSet || String(cfg.scene) !== sceneCfg || num(cfg.sceneMin, 0) !== num(oldSceneMin, 0)) sceneApplyCfg(firstSet);
    preloadIcons();
  }
  function preloadIcons() { var t = TT(); if (!t) return; for (var i = 0; i < NR; i += 1) for (var s = 0; s < 2; s += 1) { var g = rowGift(s ? -1 : 1, i); if (g) t.image(g.key); } }
  function resetAll() {
    viewers = Object.create(null); viewerN = 0;
    winCount = 0; totW = 0; totL = 0; roundNo = 0; pending = [];
    lastRealAt = -1e9; nextCloneAt = clock + 2;
    newRound();
  }
  var generation = null;
  function onSession(session) {
    if (!session) return;
    var gen = session.generation, run = session.running !== false;
    if (typeof session.source === 'string') liveSrc = session.source;
    if (session.settings) onSettings(session.settings);
    if (generation !== null && gen !== undefined && gen !== generation) resetAll();
    else if (!running && run) resetAll();
    if (gen !== undefined) generation = gen;
    running = run;
  }
  function onEvent(e) {
    if (!running || !e || !e.action || e.action === 'none') return;
    var v = viewerOf(e);
    if (v.clone) { if (!gotSettings || !cfg.cloneOn || !realIdle() || realActive()) return; }
    else if (e.action !== 'comment') realArrived();
    sfx.init();
    switch (e.action) {
      case 'gift': giftEvent(v, e); break;
      case 'like': handleLike(v, Math.max(1, Math.round(e.likeCount || 1))); break;
      case 'follow': handleFollow(v); break;
      case 'share': handleShare(v); break;
      default: break;
    }
  }
  function testViewer() {
    testSeq += 1;
    var slot = nextCloneSlot(), f = slot >= 48, i = slot % 48, h = (f ? CLONE_F : CLONE_M)[i];
    var v = newViewer('test:' + testSeq + ':' + h, false);
    v.nick = cloneNick(h); v.handle = h; v.female = f; v.bot = cloneIdx(i, f);
    realArrived();
    return v;
  }
  function testRow(side, i) {
    var v = testViewer(), key = rowKey(side, i);
    if (INTER[key]) { if (key !== 'none') giveSide(v, side, i, 1); return; }
    var g = rowGift(side, i); if (!g) return;
    giftEvent(v, { giftName: g.tt, repeatCount: 1, diamondCount: g.coins });
  }
  function onCommand(name, arg) {
    if (!running) return;
    sfx.init();
    var m = /^(up|down)-(\d+)$/.exec(name);
    if (m) { testRow(m[1] === 'down' ? -1 : 1, clamp(+m[2] - 1, 0, NR - 1)); return; }
    switch (name) {
      case 'like': handleLike(testViewer(), 10); break;
      case 'follow': { var fv = testViewer(); handleFollow(fv); break; }
      case 'share': handleShare(testViewer()); break;
      case 'boom': { var bm = Math.round(num(cfg.boomM, 0)); if (bm > 0 && phase === 'run') { dist = clamp(dist + bm, 0, Math.max(1000, num(cfg.dist, 40000))); shake = 24; shout(T('boom'), '#ffd84a', 0, 1); sfx.fx('boom', 1, 0); sparks(hordeC, ROAD_Y - 60, '#ffd84a', 40, 700); } break; }
      case 'win-plus': winCount += 1; break;
      case 'win-minus': winCount -= 1; break;
      case 'win-reset': winCount = 0; totW = 0; totL = 0; break;
      case 'new-round': newRound(); break;
      case 'goal': if (phase === 'run') dist = Math.max(dist, Math.max(1000, num(cfg.dist, 40000)) - 400); break;
      case 'home': if (phase === 'run') { dist = Math.min(dist, 200); } break;
      case 'power': if (phase === 'run') startPower(null); break;
      case 'heli': if (phase === 'run' && !heli) spawnHeli(); break;
      case 'test-car': if (phase === 'run') { var tn = Math.max(1, Math.min(4, Math.round(num(arg && arg.n, 4)))), to = []; for (var ti = 0; ti < tn; ti += 1) { var tv = Object.assign({ seed: Math.random() * 10 }, pick(HUMAN_LIST)); tv.model = ti % 2; to.push({ v: tv }); } objs.push({ k: 'car', wx: scroll + hordeFront + num(arg && arg.dx, 520), kind: arg && arg.police ? 'police' : 'civ', paint: Math.round(num(arg && arg.paint, 0)), flip: !!(arg && arg.flip), hit: false, rot: 0, vy: 0, vx: 0, y: 0, occ: to, doors: 0 }); } break;   // thử: đặt 1 xe có người ngay trước đàn
      case 'scene-next': sceneGo(scenePick(biome)); if (sceneMinutes() > 0) sceneDue = nowMs() + sceneMinutes() * 60000; break;
      case 'clone-burst': {
        if (!cfg.cloneOn || phase !== 'run') break;
        for (var k = 0; k < 8; k += 1) { var cv2 = cloneViewer(), side = k % 2 ? -1 : 1, g = smallestGift(side); if (cv2 && g) giftEvent(cv2, { giftName: g.tt, repeatCount: cloneCount(), diamondCount: g.coins }); }
        break;
      }
      default: break;
    }
  }

  // ------------------------------------------------------------------ khởi động --
  function start() {
    frameEl = document.getElementById('frame');
    cv = document.getElementById('c'); X = cv.getContext('2d');
    fit(); window.addEventListener('resize', fit);
    preloadIcons();
    window.addEventListener('pointerdown', function () { sfx.init(); });
    sfx.init();
    var done = false, fin = function () { if (!done) { done = true; fontsReady = true; thumbs = {}; } };
    if (document.fonts && document.fonts.load) Promise.all([document.fonts.load("40px 'ZvdLilita'"), document.fonts.load("800 40px 'ZvdBaloo'"), document.fonts.load("800 40px 'ZvdNunito'")]).then(fin, fin); else fin();
    setTimeout(fin, 3000);
    houseHp = num(cfg.houseHp, 40000); syncHorde();
    w3t0 = nowMs();
    import(BASE + 'world3d.js').then(function (mod) {
      return mod.createWorld3D({ canvas: document.getElementById('gl'), base: BASE, biome: biome, k: Math.min(viewK, 1) });
    }).then(function (w) {
      Wd = w; fit(); console.log('3D sẵn sàng sau', Math.round(nowMs() - w3t0), 'ms');
    }).catch(function (err) {
      w3err = String(err && err.stack || err); console.error('3D lỗi → vẽ 2D', err);
      for (var b = 0; b < A.BIOMES.length; b += 1) A.biome(b);
    });
    requestAnimationFrame(loop);
    window.__zvd = {
      state: function () {
        return { running: running, w3d: !!Wd, w3err: w3err.slice(0, 200), phase: phase, dist: Math.round(dist), vel: Math.round(vel), vs: vsOn, up: Math.round(sidePool(1)), down: Math.round(sidePool(-1)), house: Math.round(houseHp), win: winCount, totW: totW, totL: totL,
          units: units.map(function (u) { return u.type + ':' + Math.round(u.m) + (u.leaving ? '(out)' : '') + 'x' + u.mult + (u.own.some(function (o) { return o.clone; }) ? '[clone]' : ''); }),
          coins: coins, scroll: Math.round(scroll), stuck: stuck, zombies: zCount, texts: parts.filter(function (q) { return q.k === 'text'; }).map(function (q) { return q.text; }), horde: horde.length, hx: horde.map(function (z) { return Math.round(z.x) + ',' + Math.round(z.y); }).join(' '), hf: Math.round(hordeFront), hb: Math.round(hordeBack), objs: objs.length, parts: parts.length, shake: +shake.toFixed(1), vs: vsOn, camZ: +camZ.toFixed(3), heli: heli ? Math.round(heli.x) : null, hk: heli ? +(heli.kick * 0.6 + heli.rkick * 0.5).toFixed(2) : 0, shots: shots.length, rk: shots.filter(function (q) { return q.k === 'r'; }).length, flashes: parts.filter(function (q) { return q.k === 'flash'; }).length, power: power ? power.kind : '', biome: biome, info3d: Wd ? Wd.info() : null, hold: +holdT.toFixed(1), pending: pending.length, sfx: sfx.ready(), clock: +clock.toFixed(1), err: renderErr, errN: renderErrN, popShown: popShown, pendTank: Object.keys(pendingTank).reduce(function (a, k) { return a + pendingTank[k].m; }, 0), pendN: pending.length, popWait: pops.filter(function (o) { return o.t0 === null; }).length, k: viewK };
      },
      event: onEvent, command: onCommand, settings: onSettings, session: onSession, cfg: function () { return cfg; },
      set: function (o) { if (o.dist !== undefined) dist = o.dist; if (o.house !== undefined) houseHp = o.house; if (o.z !== undefined) { zCount = o.z; } if (o.power) startPower(o.power); if (o.biome !== undefined) { biome = o.biome; biomePrev = -1; biomeBase = o.biome; } }
    };
  }
  running = true;
  if (window.TikTokBridge && TikTokBridge.start) {
    TikTokBridge.start({ onEvent: onEvent, onSettings: onSettings, onCommand: onCommand, onSession: onSession, onRoster: function () {} });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
}());
