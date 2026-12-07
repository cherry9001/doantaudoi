/* =========================================================================
   Zombie Về Đích — art.js: mọi hình vẽ của game dựng bằng mã Canvas 2D (không bóc hình của game gốc):
   zombie, người dân, xe rác, tàu hoả, xe tăng, thiên thạch, lốc xoáy, sóng thủy thần, người khổng lồ đá, nhà zombie,
   trực thăng, xe con, xu, hộp "?", cảnh nền 6 vùng (phố, Paris, núi tuyết, sa mạc, rừng Maya, hẻm núi) + đường + đất.
   Toạ độ: hình đứng trên mặt đất tại (0, 0), hướng sang PHẢI (lật bằng scale(-1, 1)). Đơn vị px của khung 1080×1920.
   ========================================================================= */
(function () {
  'use strict';
  var A = {};
  var INK = '#1d1813';
  var TAU = Math.PI * 2;

  function rr(x, X, Y, w, h, r) { r = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2); x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + w, Y, X + w, Y + h, r); x.arcTo(X + w, Y + h, X, Y + h, r); x.arcTo(X, Y + h, X, Y, r); x.arcTo(X, Y, X + w, Y, r); x.closePath(); }
  function ell(x, cx, cy, rx, ry, rot) { x.beginPath(); x.ellipse(cx, cy, Math.max(0.1, rx), Math.max(0.1, ry), rot || 0, 0, TAU); }
  function fs(x, fill, stroke, lw) { if (fill) { x.fillStyle = fill; x.fill(); } if (stroke) { x.lineWidth = lw || 3; x.strokeStyle = stroke; x.stroke(); } }
  function poly(x, pts, close) { x.beginPath(); x.moveTo(pts[0], pts[1]); for (var i = 2; i < pts.length; i += 2) x.lineTo(pts[i], pts[i + 1]); if (close !== false) x.closePath(); }
  function lin(x, x0, y0, x1, y1, stops) { var g = x.createLinearGradient(x0, y0, x1, y1); for (var i = 0; i < stops.length; i += 2) g.addColorStop(stops[i], stops[i + 1]); return g; }
  function rad(x, cx, cy, r0, r1, stops, fx, fy) { var g = x.createRadialGradient(fx === undefined ? cx : fx, fy === undefined ? cy : fy, r0, cx, cy, r1); for (var i = 0; i < stops.length; i += 2) g.addColorStop(stops[i], stops[i + 1]); return g; }
  function rng(seed) { var s = seed >>> 0 || 1; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  function mk(w, h) { var c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }
  function shade(hex, k) {
    var n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    if (k < 0) { r *= 1 + k; g *= 1 + k; b *= 1 + k; } else { r += (255 - r) * k; g += (255 - g) * k; b += (255 - b) * k; }
    return 'rgb(' + Math.round(r) + ',' + Math.round(g) + ',' + Math.round(b) + ')';
  }
  // nét dày viền mực + lõi màu (tay, chân, ống)
  function limb(x, pts, w, col) {
    x.beginPath(); x.moveTo(pts[0], pts[1]); for (var i = 2; i < pts.length; i += 2) x.lineTo(pts[i], pts[i + 1]);
    x.lineCap = 'round'; x.lineJoin = 'round';
    x.lineWidth = w + 6; x.strokeStyle = INK; x.stroke();
    x.lineWidth = w; x.strokeStyle = col; x.stroke();
  }
  var U2 = { shade: function (h, k) { return shade(h, k); } };
  A.util = { rr: rr, ell: ell, fs: fs, poly: poly, lin: lin, rad: rad, rng: rng, mk: mk, shade: shade, limb: limb, INK: INK };

  // ================================================================ ZOMBIE ==
  // Kiểu zombie hoạt hình: đầu xanh to, 2 mắt lồi to nhỏ khác nhau, miệng há, tay giơ ra trước, mặc lại quần áo người đã bị cắn.
  var SKINS = [['#b5dd4e', '#7aa82a', '#58801c'], ['#a8d65a', '#6f9e30', '#4f7a1e'], ['#bfe36a', '#86b23a', '#628a26'], ['#9fcf48', '#6a9a24', '#4a7414']];
  A.SKINS = SKINS;
  function zHead(x, v, t, big) {
    var sk = SKINS[v.skin % SKINS.length];
    // tai sau
    ell(x, -22, 4, 7, 9, 0.2); fs(x, sk[1], INK, 3);
    // khối đầu
    x.beginPath();
    x.moveTo(-24, -8); x.bezierCurveTo(-26, -30, -4, -36, 10, -32); x.bezierCurveTo(26, -28, 34, -12, 32, 4);
    x.bezierCurveTo(31, 18, 20, 26, 6, 26); x.bezierCurveTo(-10, 26, -22, 18, -24, -8); x.closePath();
    x.fillStyle = rad(x, 2, -6, 4, 40, [0, sk[0], 0.7, sk[1], 1, sk[2]], -6, -18); x.fill();
    x.lineWidth = 3.6; x.strokeStyle = INK; x.stroke();
    // đốm thối
    x.fillStyle = 'rgba(70,100,20,0.45)'; ell(x, -12, 10, 5, 3.5, 0.4); x.fill(); ell(x, -16, -14, 3, 2.4); x.fill(); ell(x, 6, 18, 3.4, 2.2); x.fill();
    // bóng sáng
    x.fillStyle = 'rgba(255,255,230,0.35)'; ell(x, -6, -24, 10, 4, -0.2); x.fill();
    // mắt: to nhỏ khác nhau, lồi
    var blink = big ? 0 : (Math.sin(t * 0.37 + v.seed * 3) > 0.985 ? 1 : 0);
    var eA = v.eyeA, eB = v.eyeB;
    ell(x, 10, -12, eA, blink ? 1.5 : eA); fs(x, '#fbfbf0', INK, 3);
    ell(x, 25, -9, eB, blink ? 1.2 : eB * 1.05); fs(x, '#fbfbf0', INK, 3);
    if (!blink) {
      x.strokeStyle = 'rgba(210,40,40,0.55)'; x.lineWidth = 1.1;
      x.beginPath(); x.moveTo(10 - eA * 0.9, -12); x.lineTo(10 - eA * 0.4, -11); x.moveTo(10, -12 + eA * 0.9); x.lineTo(9, -12 + eA * 0.4); x.stroke();
      x.fillStyle = INK; ell(x, 10 + eA * 0.35, -11 + (v.look || 0), 2.6, 2.6); x.fill(); ell(x, 25 + eB * 0.3, -8 + (v.look || 0), 2.2, 2.2); x.fill();
    }
    // mí mắt nặng
    if (v.lid) { x.beginPath(); x.ellipse(10, -12, eA + 0.5, eA + 0.5, 0, Math.PI * 1.08, Math.PI * 1.92); x.closePath(); fs(x, sk[1], INK, 2.4); }
    // miệng há + răng
    var mo = 5 + Math.abs(Math.sin(t * 6 + v.seed)) * 3;
    x.beginPath(); x.ellipse(22, 11, 8.5, mo, 0.15, 0, TAU); fs(x, '#5a1416', INK, 3);
    x.fillStyle = '#f4f0dc'; x.fillRect(17, 11 - mo + 1.5, 3.4, 4); x.fillRect(23, 11 - mo + 1, 3.4, 3.5);
    x.fillStyle = '#c94a5a'; ell(x, 23, 11 + mo * 0.55, 4.5, 2); x.fill();
    if (v.drool) { x.strokeStyle = 'rgba(200,240,255,0.8)'; x.lineWidth = 2; x.beginPath(); x.moveTo(17, 14); x.quadraticCurveTo(16, 20 + mo, 18, 22 + mo); x.stroke(); }
    // mũ / tóc
    hat(x, v.hat, v);
  }
  function hat(x, h, v) {
    switch (h) {
      case 'police':
        x.beginPath(); x.moveTo(-22, -22); x.quadraticCurveTo(-18, -44, 8, -44); x.quadraticCurveTo(30, -42, 30, -24); x.closePath(); fs(x, '#22346a', INK, 3);
        rr(x, -24, -27, 56, 8, 3); fs(x, '#151d3a', INK, 2.6);
        ell(x, 30, -21, 12, 4, -0.15); fs(x, '#10162c', INK, 2.4);
        ell(x, 6, -36, 4.5, 5); fs(x, '#f2c94c', INK, 1.6);
        break;
      case 'bowler':
        ell(x, 4, -26, 30, 6, -0.05); fs(x, '#2b2522', INK, 3);
        x.beginPath(); x.ellipse(4, -28, 19, 17, 0, Math.PI, TAU); x.closePath(); fs(x, '#3a322d', INK, 3);
        x.fillStyle = '#7a2e2e'; x.fillRect(-14, -32, 36, 4);
        break;
      case 'safari':
        ell(x, 4, -27, 34, 7, -0.05); fs(x, '#c9a86a', INK, 3);
        x.beginPath(); x.ellipse(4, -29, 20, 18, 0, Math.PI, TAU); x.closePath(); fs(x, '#d8b97a', INK, 3);
        x.fillStyle = '#8a6a36'; x.fillRect(-15, -33, 38, 4.5);
        break;
      case 'beanie':
        x.beginPath(); x.ellipse(2, -24, 26, 20, 0, Math.PI, TAU); x.closePath(); fs(x, v.hatCol || '#d24a3a', INK, 3);
        rr(x, -25, -28, 54, 9, 4); fs(x, shade(v.hatCol || '#d24a3a', -0.25), INK, 2.6);
        ell(x, 2, -45, 6, 6); fs(x, '#f3f0e8', INK, 2.4);
        break;
      case 'cap':
        x.beginPath(); x.ellipse(0, -24, 25, 17, 0, Math.PI, TAU); x.closePath(); fs(x, v.hatCol || '#2f6fd1', INK, 3);
        x.beginPath(); x.moveTo(18, -26); x.quadraticCurveTo(40, -27, 44, -20); x.lineTo(20, -20); x.closePath(); fs(x, shade(v.hatCol || '#2f6fd1', -0.25), INK, 2.6);
        break;
      case 'tuft':
        x.fillStyle = v.hairCol || '#5a3a22'; x.strokeStyle = INK; x.lineWidth = 2.6;
        for (var i = 0; i < 4; i += 1) { x.beginPath(); x.moveTo(-14 + i * 8, -28); x.quadraticCurveTo(-18 + i * 9, -44, -6 + i * 8, -40); x.lineTo(-4 + i * 8, -30); x.closePath(); x.fill(); x.stroke(); }
        break;
      case 'long':
        x.beginPath(); x.moveTo(-26, 10); x.quadraticCurveTo(-34, -30, 0, -34); x.quadraticCurveTo(26, -34, 26, -22); x.quadraticCurveTo(6, -28, -6, -18); x.quadraticCurveTo(-14, 0, -18, 20); x.closePath();
        fs(x, v.hairCol || '#e8c34a', INK, 3);
        break;
      case 'bald':
        x.strokeStyle = INK; x.lineWidth = 2; x.beginPath(); x.moveTo(-2, -32); x.quadraticCurveTo(0, -42, 6, -40); x.moveTo(4, -32); x.quadraticCurveTo(8, -44, 14, -38); x.stroke();
        break;
      case 'helmet':   // mũ cầu thủ
        x.beginPath(); x.ellipse(2, -16, 30, 26, 0, Math.PI * 0.95, TAU * 1.02); x.closePath(); fs(x, '#d7262b', INK, 3);
        x.fillStyle = '#fff'; x.fillRect(-2, -42, 6, 22);
        x.strokeStyle = INK; x.lineWidth = 2.6; x.beginPath(); x.moveTo(26, -10); x.lineTo(36, -2); x.lineTo(36, 12); x.moveTo(30, 0); x.lineTo(36, 2); x.stroke();
        break;
      case 'ninja':
        x.fillStyle = '#16161a'; x.beginPath(); x.ellipse(2, -16, 28, 24, 0, Math.PI * 0.9, TAU * 1.03); x.closePath(); x.fill(); x.lineWidth = 3; x.strokeStyle = INK; x.stroke();
        rr(x, -26, -20, 58, 8, 3); fs(x, '#c8202a', INK, 2);
        x.strokeStyle = '#c8202a'; x.lineWidth = 4; x.beginPath(); x.moveTo(-26, -16); x.quadraticCurveTo(-40, -18, -50, -8); x.moveTo(-26, -14); x.quadraticCurveTo(-38, -8, -46, 2); x.stroke();
        break;
      default: break;
    }
  }
  // ==== ZOMBIE kiểu live gốc: đầu xanh to bè ngang cúi về trước, mắt lồi tròng màu, miệng há thè lưỡi hồng, thân nhỏ, 1 tay giơ cao
  var ZSK = [['#e8f8a0', '#b4dc4c', '#76a226', '#4f7418'], ['#e0f590', '#a8d440', '#6c9a22', '#476c14'], ['#ecf9b0', '#bce258', '#7eaa2c', '#56801c'], ['#dcf28c', '#9ccc3c', '#64921e', '#426612']];
  var IRIS = ['#e0287a', '#2a46d0', '#d42222', '#8a2ad8', '#e0287a', '#2a46d0'];
  function eyeball(x, cx, cy, r, iris, look, lid, skin) {
    ell(x, cx, cy + r * 0.25, r * 1.02, r * 0.9); x.fillStyle = 'rgba(40,60,10,0.35)'; x.fill();   // bóng hốc mắt
    ell(x, cx, cy, r, r); x.fillStyle = rad(x, cx, cy, 1, r, [0, '#ffffff', 0.7, '#f2f0e6', 1, '#c8c4b4'], cx - r * 0.35, cy - r * 0.4); x.fill();
    x.lineWidth = 1.4; x.strokeStyle = 'rgba(70,80,40,0.7)'; x.stroke();
    var ix = cx + r * 0.32, iy = cy + r * 0.12 + (look || 0);
    ell(x, ix, iy, r * 0.56, r * 0.6); x.fillStyle = rad(x, ix, iy, 0.5, r * 0.6, [0, U2.shade(iris, 0.35), 1, iris], ix - r * 0.15, iy - r * 0.2); x.fill();
    ell(x, ix + r * 0.06, iy, r * 0.26, r * 0.28); x.fillStyle = '#120a10'; x.fill();
    ell(x, ix - r * 0.18, iy - r * 0.22, r * 0.16, r * 0.14); x.fillStyle = 'rgba(255,255,255,0.95)'; x.fill();
    x.strokeStyle = 'rgba(200,40,40,0.45)'; x.lineWidth = 0.9; x.beginPath(); x.moveTo(cx - r * 0.85, cy + r * 0.1); x.lineTo(cx - r * 0.45, cy); x.moveTo(cx - r * 0.2, cy + r * 0.85); x.lineTo(cx - r * 0.1, cy + r * 0.5); x.stroke();
    if (lid) { x.beginPath(); x.ellipse(cx, cy, r * 1.04, r * 1.04, 0, Math.PI * 1.05, Math.PI * 1.95); x.closePath(); x.fillStyle = rad(x, cx, cy - r, 1, r * 1.2, [0, skin[0], 1, skin[2]]); x.fill(); }
  }
  // đầu (gốc = tâm đầu), dùng cả cho zombie lái xe / biểu tượng
  function zHeadT(x, v, t, big) {
    var sk = ZSK[(v.skin | 0) % ZSK.length];
    x.save(); x.rotate(0.14);
    // khối đầu bè ngang
    ell(x, 0, 0, 40, 28);
    x.fillStyle = rad(x, 0, 0, 2, 44, [0, sk[0], 0.45, sk[1], 0.85, sk[2], 1, sk[3]], -12, -16); x.fill();
    x.lineWidth = 2; x.strokeStyle = 'rgba(50,80,16,0.75)'; x.stroke();
    // má phệ dưới cằm
    ell(x, 18, 16, 22, 12); x.fillStyle = rad(x, 18, 16, 1, 24, [0, sk[1], 1, sk[2]], 14, 8); x.fill();
    // đốm + nếp nhăn
    x.fillStyle = 'rgba(70,110,20,0.35)'; ell(x, -18, 6, 6, 4, 0.4); x.fill(); ell(x, -6, 14, 4, 3); x.fill(); ell(x, -26, -6, 3, 2.5); x.fill();
    x.strokeStyle = 'rgba(60,90,20,0.45)'; x.lineWidth = 1.4; x.beginPath(); x.moveTo(6, -6); x.quadraticCurveTo(14, -2, 12, 6); x.moveTo(10, 4); x.quadraticCurveTo(18, 8, 16, 14); x.stroke();
    // bóng sáng đỉnh đầu
    x.fillStyle = 'rgba(255,255,230,0.45)'; ell(x, -10, -18, 16, 6, -0.15); x.fill();
    // miệng há + lưỡi hồng thè ra
    var mo = 6 + Math.abs(Math.sin(t * 7 + (v.seed || 0))) * 3;
    x.beginPath(); x.ellipse(33, 12, 10, mo, 0.35, 0, TAU); x.fillStyle = '#4a0c14'; x.fill();
    x.fillStyle = '#f4f0dc'; poly(x, [26, 7, 29, 12, 31, 6]); x.fill(); poly(x, [33, 6, 35, 11, 37, 7]); x.fill();
    x.beginPath(); x.moveTo(28, 14); x.quadraticCurveTo(30, 26 + mo, 37, 27 + mo); x.quadraticCurveTo(44, 25 + mo, 41, 13); x.closePath();
    x.fillStyle = lin(x, 0, 12, 0, 30 + mo, [0, '#f07a92', 1, '#d8406a']); x.fill();
    x.strokeStyle = 'rgba(150,30,60,0.6)'; x.lineWidth = 1; x.beginPath(); x.moveTo(35, 16); x.lineTo(36, 24 + mo); x.stroke();
    x.restore();
    // 2 mắt lồi trên đỉnh, phía trước
    var ir = (v.iris | 0);
    eyeball(x, 10, -26, 10.5 * ((v.eyeA || 10) / 10), IRIS[ir % IRIS.length], v.look || 0, v.lid, sk);
    eyeball(x, 30, -18, 12 * ((v.eyeB || 10) / 10), IRIS[(ir + 1) % IRIS.length], v.look || 0, false, sk);
    hatT(x, v.hat, v);
  }
  function hatT(x, h, v) {
    switch (h) {
      case 'police':
        x.save(); x.translate(-22, -24); x.rotate(-0.3);
        rr(x, -24, -22, 44, 24, 6); x.fillStyle = lin(x, 0, -22, 0, 2, [0, '#3a4a9a', 1, '#1c2660']); x.fill();
        ell(x, -2, -22, 22, 6); x.fillStyle = '#4a5ab0'; x.fill();
        ell(x, 16, 4, 20, 5, 0.2); x.fillStyle = '#0c0e18'; x.fill();
        ell(x, -2, -10, 4.5, 5); x.fillStyle = '#f2c94c'; x.fill();
        x.restore(); break;
      case 'cap':
        x.save(); x.translate(-20, -22); x.rotate(-0.28);
        x.beginPath(); x.ellipse(0, 0, 26, 18, 0, Math.PI, TAU); x.closePath(); x.fillStyle = lin(x, 0, -18, 0, 0, [0, U2.shade(v.hatCol || '#e23a3a', 0.2), 1, v.hatCol || '#e23a3a']); x.fill();
        ell(x, 22, 1, 18, 4.5, 0.1); x.fillStyle = U2.shade(v.hatCol || '#e23a3a', -0.3); x.fill();
        x.restore(); break;
      case 'helmet':   // mũ bóng bầu dục vàng sọc đỏ chữ Z + mặt nạ
        x.save(); x.translate(-2, -8);
        x.beginPath(); x.ellipse(0, 0, 40, 32, 0, Math.PI * 0.92, TAU * 1.04); x.closePath();
        x.fillStyle = rad(x, 0, 0, 2, 42, [0, '#fff3b0', 0.4, '#f2c43a', 1, '#a87a10'], -14, -18); x.fill();
        x.fillStyle = '#d42a2a'; x.fillRect(-6, -32, 12, 30);
        x.font = "900 22px 'ZvdLilita', sans-serif"; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#d42a2a'; x.fillText('Z', -22, -6);
        x.strokeStyle = '#bfc4cc'; x.lineWidth = 3.4; x.beginPath(); x.moveTo(30, -6); x.quadraticCurveTo(46, 4, 40, 22); x.moveTo(30, 6); x.lineTo(44, 8); x.moveTo(32, 16); x.lineTo(42, 18); x.stroke();
        x.restore(); break;
      case 'bowler':
        x.save(); x.translate(-20, -22); x.rotate(-0.26);
        ell(x, 0, 2, 28, 6); x.fillStyle = '#2b2522'; x.fill();
        x.beginPath(); x.ellipse(0, 0, 18, 16, 0, Math.PI, TAU); x.closePath(); x.fillStyle = lin(x, 0, -16, 0, 0, [0, '#4a423c', 1, '#26201c']); x.fill();
        x.fillStyle = '#7a2e2e'; x.fillRect(-17, -5, 34, 4);
        x.restore(); break;
      case 'safari':
        x.save(); x.translate(-20, -22); x.rotate(-0.26);
        ell(x, 0, 2, 34, 7); x.fillStyle = '#c4a466'; x.fill();
        x.beginPath(); x.ellipse(0, 0, 21, 17, 0, Math.PI, TAU); x.closePath(); x.fillStyle = lin(x, 0, -17, 0, 0, [0, '#e2c88e', 1, '#b8975a']); x.fill();
        x.fillStyle = '#7a5a2e'; x.fillRect(-20, -5, 40, 4);
        x.restore(); break;
      case 'beanie':
        x.save(); x.translate(-20, -20); x.rotate(-0.26);
        x.beginPath(); x.ellipse(0, 0, 27, 20, 0, Math.PI, TAU); x.closePath(); x.fillStyle = lin(x, 0, -20, 0, 0, [0, U2.shade(v.hatCol || '#e8a020', 0.25), 1, v.hatCol || '#e8a020']); x.fill();
        rr(x, -27, -5, 54, 8, 4); x.fillStyle = U2.shade(v.hatCol || '#e8a020', -0.25); x.fill();
        ell(x, 0, -22, 6, 6); x.fillStyle = '#f3f0e8'; x.fill();
        x.restore(); break;
      case 'tuft': case 'long':
        x.fillStyle = v.hairCol || '#5a3a22';
        for (var i = 0; i < 5; i += 1) { x.beginPath(); x.moveTo(-38 + i * 9, -14); x.quadraticCurveTo(-44 + i * 10, -36 - (i % 2) * 6, -30 + i * 9, -30); x.lineTo(-26 + i * 9, -16); x.closePath(); x.fill(); }
        if (h === 'long') { x.beginPath(); x.moveTo(-38, -4); x.quadraticCurveTo(-52, 20, -40, 34); x.lineTo(-30, 10); x.closePath(); x.fill(); }
        break;
      case 'ninja':
        x.save(); x.rotate(0.14);
        x.beginPath(); x.ellipse(-8, -2, 34, 27, 0, Math.PI * 0.85, Math.PI * 1.75); x.lineTo(-8, -2); x.closePath(); x.fillStyle = '#18181e'; x.fill();
        x.fillStyle = '#c8202a'; x.fillRect(-40, -14, 44, 7);
        x.strokeStyle = '#c8202a'; x.lineWidth = 4; x.beginPath(); x.moveTo(-40, -9); x.quadraticCurveTo(-56, -10, -66, -2); x.moveTo(-40, -7); x.quadraticCurveTo(-52, -2, -60, 8); x.stroke();
        x.restore(); break;
      default: break;
    }
  }
  A.zHead = zHeadT;
  // zombie chạy: v = biến thể, ph = pha chạy 0..1, t = giờ (giây)
  A.zombie = function (x, px, py, s, ph, v, t, opt) {
    opt = opt || {};
    var a = ph * TAU, bob = -Math.abs(Math.sin(a)) * 4;
    var sk = ZSK[(v.skin | 0) % ZSK.length];
    x.save(); x.translate(px, py); x.scale(s * (opt.flip ? -1 : 1), s);
    if (!opt.noShadow) { x.fillStyle = 'rgba(0,0,0,0.22)'; ell(x, 4, 2, 30, 5.5); x.fill(); }
    if (opt.rot) x.rotate(opt.rot);
    var sw = Math.sin(a) * (opt.idle ? 0.15 : 0.9);
    // chân (quần nâu ngắn)
    legT(x, -6, -22 + bob, sw, v.pants); 
    // thân nhỏ dưới đầu
    rr(x, -14, -38 + bob, 30, 22, 9); x.fillStyle = lin(x, 0, -38, 0, -16, [0, U2.shade(v.shirt, 0.15), 1, U2.shade(v.shirt, -0.2)]); x.fill();
    legT(x, 6, -22 + bob, -sw, v.pants);
    // tay sau giơ cao xoè bàn tay
    var wv = Math.sin(t * 6 + (v.seed || 0) * 3) * 0.25;
    x.save(); x.translate(-16, -54 + bob); x.rotate(-0.2 + wv);
    x.lineCap = 'round'; x.lineWidth = 8; x.strokeStyle = sk[2]; x.beginPath(); x.moveTo(0, 0); x.lineTo(-4, -34); x.stroke();
    x.fillStyle = sk[1]; ell(x, -5, -42, 8, 9); x.fill();
    x.lineWidth = 3.4; x.strokeStyle = sk[1]; x.beginPath();
    for (var f = 0; f < 4; f += 1) { var fa = -2.1 + f * 0.42; x.moveTo(-5, -44); x.lineTo(-5 + Math.cos(fa) * 13, -44 + Math.sin(fa) * 13); }
    x.moveTo(-5, -40); x.lineTo(5, -44); x.stroke();
    x.restore();
    // đầu
    x.save(); x.translate(12, -60 + bob); x.rotate(Math.sin(a * 0.5) * 0.04);
    zHeadT(x, v, t, opt.big);
    x.restore();
    // tay trước với ra
    x.lineCap = 'round'; x.lineWidth = 7; x.strokeStyle = sk[2];
    var hy = -24 + bob + Math.sin(a) * 3;
    x.beginPath(); x.moveTo(12, -30 + bob); x.lineTo(30, hy); x.stroke();
    x.fillStyle = sk[1]; ell(x, 33, hy, 6, 5); x.fill();
    if (opt.balloon) {   // bóng bay buộc vào tay
      x.strokeStyle = 'rgba(40,30,20,0.8)'; x.lineWidth = 1.4; x.beginPath(); x.moveTo(-20, -96 + bob); x.quadraticCurveTo(-16, -130, -12, -160); x.stroke();
      ell(x, -12, -180, 17, 21); x.fillStyle = rad(x, -12, -180, 2, 22, [0, U2.shade(opt.balloon, 0.4), 1, opt.balloon], -18, -188); x.fill();
      x.fillStyle = 'rgba(255,255,255,0.5)'; ell(x, -18, -188, 5, 7, -0.4); x.fill();
    }
    x.restore();
  };
  function legT(x, hx, hy, ang, col) {
    x.save(); x.translate(hx, hy); x.rotate(ang);
    x.lineCap = 'round'; x.lineWidth = 10; x.strokeStyle = U2.shade(col, -0.15); x.beginPath(); x.moveTo(0, 0); x.lineTo(0, 15); x.stroke();
    ell(x, 4, 19, 9, 5); x.fillStyle = '#2e2018'; x.fill();
    x.restore();
  }
  function leg(x, hx, hy, ang, col) {
    x.save(); x.translate(hx, hy); x.rotate(ang);
    limb(x, [0, 0, 0, 20], 9.5, col);
    ell(x, 5, 25, 9.5, 5.5); fs(x, '#3a2a20', INK, 2.6);
    x.restore();
  }

  // ================================================================ NGƯỜI ==
  var SKIN_H = ['#f6d2ad', '#ebbd92', '#d9a073', '#b97c52', '#8d5a3c'];
  A.HUMANS = [
    { kind: 'explorer', skin: 1, shirt: '#c8b07a', pants: '#7a6440', hat: 'safari', hairCol: '#6a4022' },
    { kind: 'oldman', skin: 0, shirt: '#f2f2ee', pants: '#4a4f5a', hat: 'bald', hairCol: '#e8e8e8', glasses: true },
    { kind: 'blonde', skin: 0, shirt: '#ef6fa4', pants: '#3d63b8', hat: 'long', hairCol: '#f2cf5a', lips: true },
    { kind: 'redhead', skin: 1, shirt: '#3fb3a0', pants: '#2b2f45', hat: 'long', hairCol: '#c8502a', lips: true },
    { kind: 'guy', skin: 2, shirt: '#3b6fd6', pants: '#2a2a36', hat: 'tuft', hairCol: '#3a2618' },
    { kind: 'cop', skin: 3, shirt: '#2a3f7a', pants: '#1c2440', hat: 'police', badge: true },
    { kind: 'suit', skin: 1, shirt: '#3a3a44', pants: '#26262e', hat: 'tuft', hairCol: '#1e1612', tie: '#c8202a' },
    { kind: 'granny', skin: 0, shirt: '#8a5bb8', pants: '#5a3d7a', hat: 'bun', hairCol: '#cfcfd6', glasses: true },
    { kind: 'kid', skin: 2, shirt: '#f2a531', pants: '#3d63b8', hat: 'cap', hatCol: '#e23a3a' },
    { kind: 'chef', skin: 3, shirt: '#ffffff', pants: '#3a3a3a', hat: 'chef' },
    { kind: 'beanie', skin: 4, shirt: '#5cae4a', pants: '#2b2b2b', hat: 'beanie', hatCol: '#e8a020' },
    { kind: 'bowler', skin: 1, shirt: '#8a2a2a', pants: '#2a2020', hat: 'bowler' }
  ];
  function hHead(x, v, t, scared) {
    var sk = SKIN_H[v.skin % SKIN_H.length];
    // tóc sau (tóc dài)
    if (v.hat === 'long') { x.beginPath(); x.moveTo(-20, -10); x.quadraticCurveTo(-30, 18, -16, 30); x.lineTo(-4, 20); x.closePath(); fs(x, v.hairCol, INK, 3); }
    if (v.hat === 'bun') { ell(x, -16, -26, 10, 9); fs(x, v.hairCol, INK, 3); }
    ell(x, -18, 2, 6, 8, 0.2); fs(x, sk, INK, 3);
    ell(x, 2, -2, 23, 24); x.fillStyle = rad(x, 2, -2, 4, 28, [0, shade(sk, 0.12), 1, shade(sk, -0.12)], -6, -12); x.fill(); x.lineWidth = 3.4; x.strokeStyle = INK; x.stroke();
    // má hồng
    x.fillStyle = 'rgba(230,90,90,0.25)'; ell(x, 16, 8, 5, 3); x.fill();
    // mắt sợ hãi nhìn về sau
    ell(x, 6, -6, 6.5, 8); fs(x, '#fff', INK, 2.6); ell(x, 18, -5, 5.5, 7); fs(x, '#fff', INK, 2.6);
    x.fillStyle = INK; ell(x, 4, -5, 2.6, 2.8); x.fill(); ell(x, 16, -4, 2.2, 2.6); x.fill();
    // lông mày nhướng
    x.strokeStyle = INK; x.lineWidth = 2.6; x.lineCap = 'round';
    x.beginPath(); x.moveTo(0, -17); x.lineTo(10, -20); x.moveTo(14, -18); x.lineTo(22, -16); x.stroke();
    if (v.glasses) { x.lineWidth = 2; x.beginPath(); x.arc(6, -6, 8, 0, TAU); x.moveTo(26, -5); x.arc(18, -5, 7.5, 0, TAU); x.moveTo(14, -6); x.lineTo(11, -6); x.stroke(); }
    // miệng chữ O
    var mo = 5 + (scared ? Math.abs(Math.sin(t * 9)) * 2.5 : 0);
    ell(x, 14, 12, 4.5, mo); fs(x, '#4a1414', INK, 2.4);
    if (v.lips) { x.strokeStyle = '#d23a5a'; x.lineWidth = 1.6; ell(x, 14, 12, 5.5, mo + 1); x.stroke(); }
    // mũ / tóc trên
    if (v.hat === 'bun') { x.beginPath(); x.ellipse(2, -10, 24, 18, 0, Math.PI * 1.05, TAU * 0.99); x.closePath(); fs(x, v.hairCol, INK, 3); }
    else if (v.hat === 'chef') { rr(x, -16, -34, 34, 12, 3); fs(x, '#fff', INK, 2.6); ell(x, -6, -42, 11, 10); fs(x, '#fff', INK, 2.6); ell(x, 10, -44, 12, 11); fs(x, '#fff', INK, 2.6); }
    else if (v.hat === 'bald') { x.fillStyle = v.hairCol; ell(x, -16, -6, 7, 9); x.fill(); x.strokeStyle = INK; x.lineWidth = 2; x.stroke(); }
    else if (v.hat === 'long') { x.beginPath(); x.moveTo(-22, 0); x.quadraticCurveTo(-26, -30, 4, -28); x.quadraticCurveTo(26, -28, 24, -14); x.quadraticCurveTo(8, -22, -4, -14); x.quadraticCurveTo(-12, -8, -16, 4); x.closePath(); fs(x, v.hairCol, INK, 3); }
    else hat(x, v.hat, v);
  }
  // người dân chạy trốn (hướng phải, mặt ngoái lại), ph pha chạy
  A.human = function (x, px, py, s, ph, v, t, opt) {
    opt = opt || {};
    var a = ph * TAU, bob = -Math.abs(Math.sin(a)) * 5, sk = SKIN_H[v.skin % SKIN_H.length];
    x.save(); x.translate(px, py); x.scale(s * (opt.flip ? -1 : 1), s);
    x.fillStyle = 'rgba(0,0,0,0.2)'; ell(x, 2, 2, 22, 5); x.fill();
    var sw = Math.sin(a) * (opt.idle ? 0.2 : 0.9);
    leg(x, -4, -30 + bob, sw, v.pants);
    // tay sau giơ lên vẫy
    var wv = Math.sin(t * 10 + (v.seed || 0)) * 0.3;
    limb(x, [-4, -50 + bob, -14, -66 + bob, -16 + wv * 10, -82 + bob], 7.5, shade(sk, -0.1));
    ell(x, -16 + wv * 10, -86 + bob, 5.5, 5.5); fs(x, shade(sk, -0.1), INK, 2.4);
    x.save(); x.translate(0, -30 + bob); x.rotate(-0.06);
    if (v.kind === 'blonde' || v.kind === 'redhead' || v.kind === 'granny') { poly(x, [-13, -26, 13, -26, 17, 4, -17, 4]); fs(x, v.shirt, INK, 3.2); }
    else { rr(x, -13, -27, 26, 30, 9); fs(x, v.shirt, INK, 3.2); }
    if (v.tie) { poly(x, [0, -25, 4, -18, 0, -2, -4, -18]); fs(x, v.tie, INK, 1.6); }
    if (v.badge) { ell(x, -5, -16, 3.4, 3.4); fs(x, '#f2c94c', INK, 1.4); }
    x.restore();
    leg(x, 4, -30 + bob, -sw, v.pants);
    x.save(); x.translate(4, -72 + bob); x.rotate(-0.08);
    hHead(x, v, t, true);
    x.restore();
    limb(x, [6, -48 + bob, 18, -60 + bob, 26 - wv * 8, -74 + bob], 7.5, sk);
    ell(x, 27 - wv * 8, -78 + bob, 5.5, 5.5); fs(x, sk, INK, 2.4);
    x.restore();
  };
  // khói xanh lúc người bị cắn hoá zombie
  A.puff = function (x, px, py, k, col) {
    x.save(); x.globalAlpha = Math.max(0, 1 - k);
    for (var i = 0; i < 7; i += 1) {
      var an = i / 7 * TAU, r = 14 + k * 46;
      ell(x, px + Math.cos(an) * r, py + Math.sin(an) * r * 0.6 - k * 20, 16 * (1 - k * 0.5), 14 * (1 - k * 0.5));
      x.fillStyle = col || '#9fd65a'; x.fill();
    }
    x.restore();
  };

  // ============================================================== XE CỘ ==
  function wheel(x, cx, cy, r, ang, rim) {
    ell(x, cx, cy, r, r); fs(x, '#1e1e22', INK, 3);
    ell(x, cx, cy, r * 0.56, r * 0.56); fs(x, rim || '#b9bcc2', INK, 2.4);
    x.strokeStyle = 'rgba(40,40,40,0.8)'; x.lineWidth = 2.4;
    for (var i = 0; i < 5; i += 1) { var a = ang + i / 5 * TAU; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + Math.cos(a) * r * 0.5, cy + Math.sin(a) * r * 0.5); x.stroke(); }
    ell(x, cx, cy, r * 0.16, r * 0.16); fs(x, '#555', INK, 1.6);
  }
  A.wheel = wheel;
  function recycleSign(x, cx, cy, r) {
    ell(x, cx, cy, r, r); fs(x, '#ffffff', INK, 3);
    x.save(); x.translate(cx, cy); x.fillStyle = '#2f8f3a'; x.strokeStyle = '#2f8f3a'; x.lineWidth = r * 0.16; x.lineCap = 'round';
    for (var i = 0; i < 3; i += 1) {
      x.save(); x.rotate(i * TAU / 3);
      x.beginPath(); x.moveTo(-r * 0.36, r * 0.32); x.lineTo(r * 0.02, -r * 0.36); x.stroke();
      poly(x, [r * 0.12, -r * 0.5, r * 0.18, -r * 0.18, -r * 0.12, -r * 0.3]); x.fill();
      x.restore();
    }
    x.restore();
  }
  function binSign(x, cx, cy, r) {
    ell(x, cx, cy, r, r); fs(x, '#ffffff', INK, 3);
    x.fillStyle = '#2f8f3a'; rr(x, cx - r * 0.36, cy - r * 0.3, r * 0.72, r * 0.74, r * 0.08); x.fill();
    x.fillRect(cx - r * 0.46, cy - r * 0.44, r * 0.92, r * 0.1); x.fillRect(cx - r * 0.12, cy - r * 0.56, r * 0.24, r * 0.1);
    x.fillStyle = '#fff'; for (var i = -1; i <= 1; i += 1) x.fillRect(cx + i * r * 0.2 - r * 0.04, cy - r * 0.16, r * 0.08, r * 0.46);
  }
  // XE RÁC (hướng phải), dài ~360, cao ~165
  A.truck = function (x, px, py, s, ang, opt) {
    opt = opt || {};
    x.save(); x.translate(px, py); x.scale(s * (opt.flip ? -1 : 1), s);
    x.fillStyle = 'rgba(0,0,0,0.28)'; ell(x, 0, 2, 190, 12); x.fill();
    // khung gầm
    rr(x, -182, -58, 352, 22, 6); fs(x, '#2a2a2e', INK, 3);
    // thùng xe xanh
    rr(x, -186, -166, 260, 116, 14); x.fillStyle = lin(x, 0, -166, 0, -50, [0, '#5cc95a', 0.55, '#3aa33e', 1, '#277a2c']); x.fill(); x.lineWidth = 4; x.strokeStyle = INK; x.stroke();
    x.fillStyle = 'rgba(255,255,255,0.18)'; rr(x, -180, -160, 248, 18, 8); x.fill();
    x.strokeStyle = 'rgba(20,60,20,0.55)'; x.lineWidth = 2.5;
    for (var i = 0; i < 5; i += 1) { var lx = -150 + i * 50; x.beginPath(); x.moveTo(lx, -160); x.lineTo(lx, -56); x.stroke(); }
    // dải vàng + đèn hậu
    x.fillStyle = '#f2c230'; x.fillRect(-184, -74, 256, 7);
    x.fillStyle = '#e8402a'; rr(x, -190, -100, 8, 18, 3); x.fill();
    recycleSign(x, -118, -112, 28); binSign(x, -34, -112, 28);
    // phễu sau
    poly(x, [-186, -150, -204, -138, -204, -62, -186, -56]); fs(x, '#2f8a34', INK, 3.4);
    // cabin trắng
    x.beginPath(); x.moveTo(80, -50); x.lineTo(80, -150); x.quadraticCurveTo(82, -158, 92, -158); x.lineTo(132, -158); x.quadraticCurveTo(146, -156, 154, -130); x.lineTo(166, -92); x.quadraticCurveTo(172, -78, 172, -60); x.lineTo(172, -50); x.closePath();
    x.fillStyle = lin(x, 80, 0, 172, 0, [0, '#e9ece8', 1, '#ffffff']); x.fill(); x.lineWidth = 4; x.strokeStyle = INK; x.stroke();
    poly(x, [96, -146, 132, -146, 148, -104, 96, -104]); x.fillStyle = lin(x, 96, -146, 148, -104, [0, '#bfe6ff', 1, '#6fb3dd']); x.fill(); x.lineWidth = 3; x.strokeStyle = INK; x.stroke();
    x.fillStyle = 'rgba(255,255,255,0.6)'; poly(x, [104, -142, 116, -142, 104, -118]); x.fill();
    x.strokeStyle = 'rgba(30,30,30,0.6)'; x.lineWidth = 2; x.beginPath(); x.moveTo(110, -100); x.lineTo(110, -56); x.stroke();
    rr(x, 116, -88, 16, 5, 2); x.fillStyle = '#555'; x.fill();
    x.fillStyle = '#2aa04a'; x.fillRect(82, -74, 88, 8);
    ell(x, 164, -74, 6, 8); fs(x, '#ffe680', INK, 2);
    rr(x, 150, -58, 28, 12, 4); fs(x, '#3a3a3e', INK, 2.6);
    // đèn hiệu cam
    rr(x, 112, -170, 18, 12, 4); fs(x, (opt.t % 0.5) < 0.25 ? '#ffb020' : '#e07010', INK, 2.4);
    if (opt.zombie) { x.save(); x.beginPath(); x.rect(96, -146, 52, 42); x.clip(); x.translate(118, -114); x.scale(0.5, 0.5); zHeadT(x, opt.zombie, opt.t || 0); x.restore(); }
    wheel(x, -130, -30, 28, ang); wheel(x, -66, -30, 28, ang); wheel(x, 126, -30, 28, ang);
    x.restore();
  };
  // TÀU HOẢ hơi nước (hướng TRÁI — đầu máy bên trái), dài ~620
  A.train = function (x, px, py, s, ang, opt) {
    opt = opt || {};
    x.save(); x.translate(px, py); x.scale(s * (opt.flip ? -1 : 1), s);
    x.fillStyle = 'rgba(0,0,0,0.28)'; ell(x, 60, 2, 330, 12); x.fill();
    // toa sau
    for (var w = 0; w < 2; w += 1) {
      var wx = 150 + w * 170;
      rr(x, wx, -128, 160, 82, 6); x.fillStyle = lin(x, 0, -128, 0, -46, [0, '#f39a3a', 1, '#c45a12']); x.fill(); x.lineWidth = 3.6; x.strokeStyle = INK; x.stroke();
      x.strokeStyle = 'rgba(90,40,10,0.6)'; x.lineWidth = 2.4;
      for (var k = 1; k < 5; k += 1) { x.beginPath(); x.moveTo(wx + k * 32, -124); x.lineTo(wx + k * 32, -50); x.stroke(); }
      rr(x, wx - 4, -138, 168, 12, 4); fs(x, '#5a3018', INK, 3);
      x.fillStyle = '#7a2a12'; x.fillRect(wx + 4, -50, 152, 10);
      wheel(x, wx + 34, -30, 18, ang * 1.5, '#c8402a'); wheel(x, wx + 126, -30, 18, ang * 1.5, '#c8402a');
      x.strokeStyle = INK; x.lineWidth = 5; x.beginPath(); x.moveTo(wx - 14, -54); x.lineTo(wx, -54); x.stroke();
    }
    // toa than
    rr(x, 40, -112, 100, 70, 6); fs(x, '#3a2c24', INK, 3.4);
    ell(x, 66, -114, 18, 9); fs(x, '#151210', null); ell(x, 98, -116, 22, 10); fs(x, '#151210', null);
    wheel(x, 64, -30, 18, ang * 1.5, '#c8402a'); wheel(x, 118, -30, 18, ang * 1.5, '#c8402a');
    // cabin
    rr(x, -60, -168, 96, 128, 6); x.fillStyle = lin(x, 0, -168, 0, -40, [0, '#f0802a', 1, '#b4500e']); x.fill(); x.lineWidth = 4; x.strokeStyle = INK; x.stroke();
    rr(x, -70, -184, 116, 20, 6); fs(x, '#2a1c16', INK, 3.4);
    rr(x, -44, -150, 46, 40, 5); fs(x, '#ffd77a', INK, 3);
    x.fillStyle = 'rgba(255,255,255,0.4)'; x.fillRect(-40, -146, 14, 32);
    // nồi hơi đen
    rr(x, -240, -128, 190, 70, 30); x.fillStyle = lin(x, 0, -128, 0, -58, [0, '#5a5a62', 0.35, '#2a2a30', 1, '#121216']); x.fill(); x.lineWidth = 4; x.strokeStyle = INK; x.stroke();
    x.fillStyle = '#d9a52a'; for (var b = 0; b < 3; b += 1) x.fillRect(-206 + b * 52, -127, 7, 68);
    ell(x, -244, -93, 12, 34); fs(x, '#2a2a30', INK, 3.4); ell(x, -246, -93, 6, 14); fs(x, '#d9a52a', INK, 2);
    // ống khói + vòm
    poly(x, [-214, -128, -208, -176, -222, -200, -170, -200, -184, -176, -178, -128]); x.fillStyle = lin(x, -222, 0, -170, 0, [0, '#3a3a40', 1, '#16161a']); x.fill(); x.lineWidth = 3.6; x.strokeStyle = INK; x.stroke();
    rr(x, -226, -208, 60, 12, 4); fs(x, '#22222a', INK, 3);
    x.beginPath(); x.ellipse(-120, -128, 20, 18, 0, Math.PI, TAU); x.closePath(); fs(x, '#e0b23a', INK, 3);
    // khung đỏ + mũi gạt
    rr(x, -250, -60, 300, 16, 4); fs(x, '#a8261c', INK, 3);
    poly(x, [-252, -60, -292, -10, -252, -10]); fs(x, '#c8302a', INK, 3.4);
    x.strokeStyle = INK; x.lineWidth = 2.4; for (var g = 0; g < 4; g += 1) { x.beginPath(); x.moveTo(-256, -52 + g * 11); x.lineTo(-284 + g * 7, -14); x.stroke(); }
    ell(x, -258, -110, 10, 10); fs(x, '#fff3a0', INK, 2.6);
    // bánh dẫn động lớn + thanh truyền
    var wx2 = [-196, -134, -72];
    wheel(x, -232, -24, 16, ang * 1.6, '#c8402a');
    for (var q = 0; q < 3; q += 1) wheel(x, wx2[q], -34, 30, ang, '#d8402e');
    var ox = Math.cos(ang) * 14, oy = Math.sin(ang) * 14;
    x.strokeStyle = INK; x.lineWidth = 9; x.lineCap = 'round'; x.beginPath(); x.moveTo(wx2[0] + ox, -34 + oy); x.lineTo(wx2[2] + ox, -34 + oy); x.stroke();
    x.strokeStyle = '#c9c9cf'; x.lineWidth = 5; x.stroke();
    x.restore();
  };
  // XE TĂNG (hướng phải), dài ~280
  A.tank = function (x, px, py, s, ang, opt) {
    opt = opt || {};
    x.save(); x.translate(px, py); x.scale(s * (opt.flip ? -1 : 1), s);
    x.fillStyle = 'rgba(0,0,0,0.28)'; ell(x, 0, 2, 140, 10); x.fill();
    // xích
    rr(x, -128, -46, 256, 46, 23); fs(x, '#2b2b26', INK, 3.6);
    for (var i = 0; i < 6; i += 1) wheel(x, -98 + i * 39, -22, 16, ang * 1.4, '#7a8a5a');
    x.strokeStyle = 'rgba(200,200,180,0.35)'; x.lineWidth = 2; x.setLineDash([6, 6]); x.lineDashOffset = -ang * 16; rr(x, -124, -43, 248, 40, 20); x.stroke(); x.setLineDash([]);
    // thân
    poly(x, [-122, -46, -104, -84, 112, -84, 136, -50, 124, -42, -116, -42]); x.fillStyle = lin(x, 0, -84, 0, -42, [0, '#7f9a4a', 1, '#55703a']); x.fill(); x.lineWidth = 4; x.strokeStyle = INK; x.stroke();
    // tháp pháo
    x.beginPath(); x.moveTo(-58, -84); x.quadraticCurveTo(-56, -124, -10, -128); x.lineTo(30, -128); x.quadraticCurveTo(62, -124, 66, -84); x.closePath();
    x.fillStyle = lin(x, 0, -128, 0, -84, [0, '#8aa858', 1, '#5f7a3c']); x.fill(); x.lineWidth = 4; x.strokeStyle = INK; x.stroke();
    // nòng
    rr(x, 60, -114, 118, 16, 5); fs(x, '#5f7a3c', INK, 3.6); rr(x, 168, -118, 22, 24, 4); fs(x, '#4a6030', INK, 3);
    // ngôi sao
    x.save(); x.translate(4, -104); x.fillStyle = '#f4f2e6'; x.beginPath();
    for (var k = 0; k < 10; k += 1) { var r = k % 2 ? 6 : 14, a = -Math.PI / 2 + k * Math.PI / 5; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
    x.closePath(); x.fill(); x.restore();
    x.fillStyle = 'rgba(255,255,255,0.18)'; x.fillRect(-100, -80, 200, 6);
    // zombie chỉ huy ở nắp
    if (opt.zombie) { x.save(); x.translate(-26, -140); x.scale(0.6, 0.6); zHeadT(x, opt.zombie, opt.t || 0); x.restore(); ell(x, -26, -126, 24, 6); fs(x, '#4a6030', INK, 3); }
    x.restore();
  };
  // XE CON chướng ngại (hướng trái/ phải): kind police|taxi|van|bus
  A.car = function (x, px, py, s, kind, ang, opt) {
    opt = opt || {};
    x.save(); x.translate(px, py); x.scale(s * (opt.flip ? -1 : 1), s); if (opt.rot) x.rotate(opt.rot);
    if (!opt.rot) { x.fillStyle = 'rgba(0,0,0,0.25)'; ell(x, 0, 2, 100, 9); x.fill(); }
    var body = kind === 'taxi' ? '#f6c42c' : kind === 'van' ? '#e8e8ec' : kind === 'bus' ? '#d93a2e' : '#f4f4f6';
    if (kind === 'bus') {
      rr(x, -150, -150, 300, 120, 16); x.fillStyle = lin(x, 0, -150, 0, -30, [0, shade(body, 0.15), 1, shade(body, -0.2)]); x.fill(); x.lineWidth = 4; x.strokeStyle = INK; x.stroke();
      for (var i = 0; i < 6; i += 1) { rr(x, -136 + i * 46, -134, 38, 40, 5); fs(x, '#9fd6f5', INK, 2.6); }
      x.fillStyle = '#f2f2f2'; x.fillRect(-148, -84, 296, 8);
      wheel(x, -96, -30, 24, ang); wheel(x, 96, -30, 24, ang);
    } else {
      x.beginPath(); x.moveTo(-104, -34); x.lineTo(-104, -70); x.quadraticCurveTo(-100, -78, -84, -80); x.lineTo(-56, -82); x.lineTo(-30, -114); x.quadraticCurveTo(-24, -120, -12, -120); x.lineTo(40, -120);
      x.quadraticCurveTo(52, -120, 60, -110); x.lineTo(80, -84); x.quadraticCurveTo(104, -80, 106, -66); x.lineTo(106, -34); x.closePath();
      if (kind === 'van') { x.beginPath(); rr(x, -104, -134, 210, 100, 14); }
      x.fillStyle = lin(x, 0, -120, 0, -34, [0, shade(body, 0.12), 1, shade(body, -0.18)]); x.fill(); x.lineWidth = 4; x.strokeStyle = INK; x.stroke();
      if (kind === 'van') { rr(x, 46, -124, 50, 40, 6); fs(x, '#9fd6f5', INK, 2.6); x.fillStyle = '#3a8ad8'; x.fillRect(-100, -80, 200, 10); }
      else {
        poly(x, [-48, -84, -26, -112, 4, -112, 4, -84]); fs(x, '#9fd6f5', INK, 2.6);
        poly(x, [12, -84, 12, -112, 40, -112, 56, -84]); fs(x, '#9fd6f5', INK, 2.6);
      }
      if (kind === 'police') {
        x.fillStyle = '#1d3f8a'; x.fillRect(-102, -66, 206, 12);
        rr(x, -14, -132, 30, 12, 3); fs(x, (opt.t % 0.4) < 0.2 ? '#ff3030' : '#3060ff', INK, 2.4);
      }
      if (kind === 'taxi') { rr(x, -12, -136, 26, 14, 3); fs(x, '#fff', INK, 2.4); x.fillStyle = INK; for (var c = 0; c < 6; c += 1) x.fillRect(-100 + c * 34, -58, 17, 8); }
      ell(x, 100, -60, 6, 7); fs(x, '#fff3a0', INK, 2);
      wheel(x, -64, -30, 22, ang); wheel(x, 66, -30, 22, ang);
    }
    x.restore();
  };
  // THIÊN THẠCH (đá nham) — chỉ phần đá; lửa đuôi vẽ ở game.js
  A.meteorRock = function (x, px, py, r, rot, t) {
    x.save(); x.translate(px, py); x.rotate(rot);
    var R = rng(77);
    x.beginPath();
    for (var i = 0; i < 18; i += 1) { var a = i / 18 * TAU, rr2 = r * (0.86 + R() * 0.16); x.lineTo(Math.cos(a) * rr2, Math.sin(a) * rr2); }
    x.closePath();
    x.fillStyle = rad(x, 0, 0, r * 0.1, r, [0, '#4a2a1a', 0.7, '#2a1810', 1, '#140c08'], -r * 0.3, -r * 0.3); x.fill();
    x.lineWidth = 4; x.strokeStyle = '#0c0806'; x.stroke();
    x.save(); x.clip();
    // vết nứt dung nham phát sáng
    var glow = 0.7 + Math.sin(t * 7) * 0.3;
    x.strokeStyle = 'rgba(255,' + Math.round(120 + 60 * glow) + ',30,' + (0.8 + 0.2 * glow) + ')'; x.lineWidth = 4; x.lineCap = 'round'; x.lineJoin = 'round';
    x.shadowColor = '#ff7a10'; x.shadowBlur = 12;
    var R2 = rng(19);
    for (var k = 0; k < 9; k += 1) {
      var sx = (R2() - 0.5) * r * 1.6, sy = (R2() - 0.5) * r * 1.6;
      x.beginPath(); x.moveTo(sx, sy);
      for (var j = 0; j < 4; j += 1) { sx += (R2() - 0.5) * r * 0.6; sy += (R2() - 0.5) * r * 0.6; x.lineTo(sx, sy); }
      x.stroke();
    }
    x.shadowBlur = 0;
    // mặt sáng phía trước (cháy)
    x.fillStyle = rad(x, -r * 0.6, 0, 2, r * 1.1, [0, 'rgba(255,200,80,0.55)', 1, 'rgba(255,90,20,0)']); x.fillRect(-r, -r, r * 2, r * 2);
    x.restore();
    x.restore();
  };

  // ================================================================ NHÀ ==
  A.house = function (x, px, py, s, shake, t) {
    x.save(); x.translate(px + (shake ? (Math.random() - 0.5) * shake : 0), py); x.scale(s, s);
    x.fillStyle = 'rgba(0,0,0,0.25)'; ell(x, 0, 2, 150, 10); x.fill();
    // ống khói
    rr(x, -90, -300, 30, 70, 3); fs(x, '#4a3a5a', INK, 3.4);
    // tường gỗ tím
    rr(x, -130, -200, 260, 200, 4); x.fillStyle = lin(x, 0, -200, 0, 0, [0, '#8a6bb0', 1, '#5d4580']); x.fill(); x.lineWidth = 4; x.strokeStyle = INK; x.stroke();
    x.strokeStyle = 'rgba(40,20,60,0.45)'; x.lineWidth = 2; for (var i = 1; i < 10; i += 1) { x.beginPath(); x.moveTo(-128, -200 + i * 20); x.lineTo(128, -200 + i * 20); x.stroke(); }
    // mái
    poly(x, [-160, -194, 0, -310, 160, -194, 140, -184, 0, -286, -140, -184]); fs(x, '#3e2f55', INK, 4);
    poly(x, [-150, -196, 0, -302, 150, -196]); x.fillStyle = '#4c3a68'; x.fill(); x.strokeStyle = INK; x.lineWidth = 3; x.stroke();
    // nhớt xanh chảy từ mái
    x.fillStyle = '#7cc84a'; for (var d = 0; d < 7; d += 1) { var dx = -130 + d * 42; x.beginPath(); x.moveTo(dx - 8, -194); x.lineTo(dx + 8, -194); x.lineTo(dx + 3, -194 + 14 + (d % 3) * 6); x.arc(dx, -194 + 14 + (d % 3) * 6, 3, 0, Math.PI); x.closePath(); x.fill(); }
    // cửa sổ tròn trên mái
    ell(x, 0, -236, 18, 18); fs(x, '#ffe27a', INK, 3.4); x.strokeStyle = INK; x.lineWidth = 2.4; x.beginPath(); x.moveTo(-18, -236); x.lineTo(18, -236); x.moveTo(0, -254); x.lineTo(0, -218); x.stroke();
    // cửa sổ đóng ván có mắt sáng
    var wins = [[-96, -170], [-40, -170], [-96, -102], [-40, -102]];
    for (var w = 0; w < 4; w += 1) {
      var X0 = wins[w][0], Y0 = wins[w][1];
      rr(x, X0, Y0, 46, 46, 3); fs(x, '#1a1420', INK, 3);
      var bl = Math.sin(t * 1.3 + w * 2) > 0.95;
      if (!bl) { x.fillStyle = '#fff36a'; ell(x, X0 + 15, Y0 + 22, 5, 5); x.fill(); ell(x, X0 + 31, Y0 + 22, 5, 5); x.fill(); x.fillStyle = INK; ell(x, X0 + 16, Y0 + 23, 2, 2); x.fill(); ell(x, X0 + 32, Y0 + 23, 2, 2); x.fill(); }
      x.save(); x.translate(X0 + 23, Y0 + 23); x.rotate(w % 2 ? 0.35 : -0.3); rr(x, -30, -6, 60, 11, 2); fs(x, '#a8875a', INK, 2.4); x.restore();
    }
    // cửa chữ Z
    x.beginPath(); x.moveTo(30, 0); x.lineTo(30, -110); x.quadraticCurveTo(62, -140, 94, -110); x.lineTo(94, 0); x.closePath(); fs(x, '#7a5a3a', INK, 3.6);
    x.strokeStyle = 'rgba(40,20,10,0.5)'; x.lineWidth = 2; for (var p = 1; p < 4; p += 1) { x.beginPath(); x.moveTo(30 + p * 16, -124); x.lineTo(30 + p * 16, 0); x.stroke(); }
    x.font = "900 54px 'ZvdLilita', sans-serif"; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 6; x.strokeStyle = INK; x.strokeText('Z', 62, -62); x.fillStyle = '#9be04a'; x.fillText('Z', 62, -62);
    // bậc thềm
    rr(x, -140, -6, 280, 12, 3); fs(x, '#6a6a72', INK, 3);
    x.restore();
  };

  // ============================================================ TRỰC THĂNG ==
  A.heli = function (x, px, py, s, t) {
    x.save(); x.translate(px, py); x.scale(s, s);
    // đuôi
    rr(x, 40, -16, 120, 14, 6); fs(x, '#3d4a2e', INK, 3);
    ell(x, 160, -22, 8, 22, Math.sin(t * 40) * 0.6 + 0.3); fs(x, 'rgba(60,60,60,0.5)', null);
    // thân
    x.beginPath(); x.moveTo(-80, -10); x.quadraticCurveTo(-90, -50, -40, -56); x.lineTo(40, -56); x.quadraticCurveTo(70, -40, 60, -6); x.quadraticCurveTo(0, 12, -80, -10); x.closePath();
    x.fillStyle = lin(x, 0, -56, 0, 6, [0, '#5f7240', 1, '#3a4a28']); x.fill(); x.lineWidth = 4; x.strokeStyle = INK; x.stroke();
    x.beginPath(); x.moveTo(-82, -14); x.quadraticCurveTo(-88, -46, -48, -50); x.lineTo(-40, -16); x.closePath(); fs(x, '#a8d8f0', INK, 3);
    // càng
    x.strokeStyle = INK; x.lineWidth = 5; x.beginPath(); x.moveTo(-50, 6); x.lineTo(-56, 20); x.moveTo(30, 4); x.lineTo(36, 20); x.moveTo(-76, 20); x.lineTo(56, 20); x.stroke();
    // cánh quạt
    rr(x, -6, -70, 12, 14, 3); fs(x, '#2a2a2a', INK, 2);
    var bl = Math.abs(Math.sin(t * 30));
    x.fillStyle = 'rgba(40,40,40,' + (0.35 + 0.3 * bl) + ')'; ell(x, 0, -72, 130 * (0.4 + 0.6 * bl), 5); x.fill();
    x.restore();
  };
  A.crate = function (x, px, py, s, t) {
    x.save(); x.translate(px, py); x.scale(s, s);
    rr(x, -24, -48, 48, 48, 5); x.fillStyle = lin(x, 0, -48, 0, 0, [0, '#e8c27a', 1, '#b5873e']); x.fill(); x.lineWidth = 3.4; x.strokeStyle = INK; x.stroke();
    x.strokeStyle = 'rgba(80,50,10,0.6)'; x.lineWidth = 2; x.strokeRect(-18, -42, 36, 36);
    x.font = "900 34px 'ZvdLilita', sans-serif"; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 5; x.strokeStyle = INK; x.strokeText('?', 0, -23); x.fillStyle = '#ff5a8a'; x.fillText('?', 0, -23);
    x.restore();
  };
  A.coin = function (x, px, py, r, t) {
    var w = Math.abs(Math.cos(t * 4)) * 0.85 + 0.15;
    ell(x, px, py, r * w, r); x.fillStyle = rad(x, px, py, 1, r, [0, '#fff6b0', 0.5, '#f6c52a', 1, '#c8860a'], px - r * 0.3 * w, py - r * 0.3); x.fill();
    x.lineWidth = 2.6; x.strokeStyle = '#7a4a06'; x.stroke();
    if (w > 0.5) { x.fillStyle = 'rgba(160,100,10,0.8)'; ell(x, px, py, r * w * 0.55, r * 0.55); x.fill(); x.fillStyle = '#ffe680'; ell(x, px - 1, py - 1, r * w * 0.45, r * 0.45); x.fill(); }
  };

  // ============================================================ CẢNH NỀN ==
  // Mỗi vùng: bầu trời (dải màu) + lớp xa + lớp giữa (ảnh rộng 2160 lặp liền mạch, vẽ sẵn 1 lần).
  var BGL = 'rgba(40,28,24,0.38)';   // nét mảnh nhạt (cảnh nền gốc không có viền đen)
  var TILE_W = 2160, TILE_H = 620;   // lớp vẽ từ y = 440 đến 1060 của khung
  A.TILE_W = TILE_W; A.TILE_H = TILE_H;
  function wrap(fn, w) { return function (x, X, a, b, c, d) { fn(x, X, a, b, c, d); if (X < 260) fn(x, X + w, a, b, c, d); if (X > w - 260) fn(x, X - w, a, b, c, d); }; }
  function windowsGrid(x, X, Y, w, h, cols, rows, col, R, lit) {
    var cw = w / cols, ch = h / rows;
    for (var i = 0; i < cols; i += 1) for (var j = 0; j < rows; j += 1) {
      x.fillStyle = lit && R() < 0.4 ? '#ffd97a' : col; x.fillRect(X + i * cw + cw * 0.22, Y + j * ch + ch * 0.2, cw * 0.56, ch * 0.6);
    }
  }
  // --- phố (giống cảnh đầu live: nhà gạch đỏ, toà tháp trắng, cầu vượt, đường chân trời xa)
  var skyline = wrap(function (x, X, w, h, col, spire) {
    x.fillStyle = col; x.fillRect(X, TILE_H - 170 - h, w, h + 170);
    if (spire) { poly(x, [X + w * 0.3, TILE_H - 170 - h, X + w * 0.5, TILE_H - 170 - h - 60, X + w * 0.7, TILE_H - 170 - h]); x.fill(); x.fillRect(X + w * 0.48, TILE_H - 170 - h - 100, w * 0.04, 50); }
  }, TILE_W);
  var brick = wrap(function (x, X, w, h, R) {
    var top = TILE_H - 60 - h;
    x.fillStyle = '#a94a3c'; x.fillRect(X, top, w, h + 60); x.strokeStyle = BGL; x.lineWidth = 1.6; x.strokeRect(X, top, w, h + 60);
    x.fillStyle = '#8a3a2e'; x.fillRect(X - 6, top - 12, w + 12, 14); x.strokeRect(X - 6, top - 12, w + 12, 14);
    var cols = Math.max(2, Math.round(w / 52)), rows = Math.max(2, Math.round(h / 62));
    for (var i = 0; i < cols; i += 1) for (var j = 0; j < rows; j += 1) {
      var wx = X + 14 + i * (w - 20) / cols, wy = top + 16 + j * (h - 10) / rows, ww = (w - 20) / cols - 16, wh = (h - 10) / rows - 22;
      x.beginPath(); x.moveTo(wx, wy + wh); x.lineTo(wx, wy + ww / 2); x.arc(wx + ww / 2, wy + ww / 2, ww / 2, Math.PI, 0); x.lineTo(wx + ww, wy + wh); x.closePath();
      x.fillStyle = '#4a3a3a'; x.fill(); x.strokeStyle = '#e8d8c8'; x.lineWidth = 1.6; x.stroke();
    }
    // cầu thang thoát hiểm
    x.strokeStyle = '#2a2222'; x.lineWidth = 1.6;
    for (var k = 0; k < rows; k += 1) { var fy = top + 16 + (k + 1) * (h - 10) / rows - 8; x.strokeRect(X + w * 0.55, fy - 16, w * 0.3, 16); }
    if (R() < 0.5) { rr(x, X + w * 0.2, top - 50, 30, 38, 4); x.fillStyle = '#6a4a32'; x.fill(); x.strokeStyle = BGL; x.stroke(); }
  }, TILE_W);
  var tower = wrap(function (x, X, w, h) {
    var top = TILE_H - 60 - h;
    x.fillStyle = '#eef0f2'; x.fillRect(X, top, w, h + 60); x.strokeStyle = BGL; x.lineWidth = 1.6; x.strokeRect(X, top, w, h + 60);
    x.fillStyle = '#9aa6b4'; for (var j = 0; j < h / 22; j += 1) x.fillRect(X + 4, top + 10 + j * 22, w - 8, 8);
    x.fillStyle = '#6a7684'; x.fillRect(X + w * 0.4, top - 30, 4, 30);
  }, TILE_W);
  function bgCity(far, mid) {
    var R = rng(11), x = far.getContext('2d'), X;
    for (X = 0; X < TILE_W; X += 60 + R() * 70) skyline(x, X, 50 + R() * 70, 60 + R() * 170, R() < 0.5 ? '#aec2d8' : '#9fb4cc', R() < 0.12);
    // cầu vượt xa
    x.strokeStyle = '#6f88a8'; x.lineWidth = 16; x.beginPath(); x.moveTo(0, TILE_H - 150); for (X = 0; X <= TILE_W; X += 40) x.lineTo(X, TILE_H - 150 + Math.sin(X / 300) * 18); x.stroke();
    x.strokeStyle = '#5b7394'; x.lineWidth = 1.6; x.stroke();
    var y = mid.getContext('2d');
    for (X = 20; X < TILE_W - 40; X += 180 + R() * 160) {
      if (R() < 0.3) tower(y, X, 90 + R() * 40, 260 + R() * 160); else brick(y, X, 150 + R() * 110, 150 + R() * 120, R);
    }
  }
  // --- Paris (nhà kem mái xám xanh, tháp lưới xa)
  function bgParis(far, mid) {
    var R = rng(23), x = far.getContext('2d'), X;
    for (X = 0; X < TILE_W; X += 80 + R() * 90) skyline(x, X, 70 + R() * 60, 40 + R() * 80, '#c9d4e2', false);
    // tháp lưới
    x.strokeStyle = '#7d8ea8'; x.fillStyle = '#8fa0b8'; x.lineWidth = 1.6;
    var tx = 1300, tb = TILE_H - 150;
    poly(x, [tx - 70, tb, tx - 8, tb - 330, tx + 8, tb - 330, tx + 70, tb]); x.fill();
    x.fillStyle = '#c9d4e2'; x.beginPath(); x.moveTo(tx - 44, tb); x.quadraticCurveTo(tx, tb - 110, tx + 44, tb); x.closePath(); x.fill();
    x.fillStyle = '#8fa0b8'; x.fillRect(tx - 40, tb - 130, 80, 10); x.fillRect(tx - 24, tb - 240, 48, 8); x.fillRect(tx - 2, tb - 380, 4, 52);
    var y = mid.getContext('2d');
    var house = wrap(function (c, X0, w, h, R2) {
      var top = TILE_H - 60 - h;
      c.fillStyle = '#ecdcbc'; c.fillRect(X0, top, w, h + 60); c.strokeStyle = BGL; c.lineWidth = 1.6; c.strokeRect(X0, top, w, h + 60);
      poly(c, [X0 - 6, top, X0 + 16, top - 56, X0 + w - 16, top - 56, X0 + w + 6, top]); c.fillStyle = '#6f7f9c'; c.fill(); c.stroke();
      for (var i = 0; i < w / 50; i += 1) { rr(c, X0 + 14 + i * 50, top - 44, 22, 30, 8); c.fillStyle = '#e8eef6'; c.fill(); c.stroke(); }
      var cols = Math.max(2, Math.round(w / 46)), rows = Math.max(2, Math.round(h / 58));
      for (var a = 0; a < cols; a += 1) for (var b = 0; b < rows; b += 1) {
        var wx = X0 + 12 + a * (w - 16) / cols, wy = top + 14 + b * (h - 6) / rows;
        c.fillStyle = '#5a6a86'; c.fillRect(wx, wy, (w - 16) / cols - 14, (h - 6) / rows - 22);
        c.strokeStyle = '#2a2a2a'; c.lineWidth = 2; c.strokeRect(wx - 3, wy + (h - 6) / rows - 26, (w - 16) / cols - 8, 6);
      }
      c.fillStyle = '#d8c8a8'; c.fillRect(X0, top + h - 20, w, 80); c.strokeStyle = BGL; c.lineWidth = 1.6; c.strokeRect(X0, top + h - 20, w, 80);
      for (var q = 0; q < w / 60; q += 1) { rr(c, X0 + 12 + q * 60, top + h, 36, 60, 14); c.fillStyle = '#7a5a3a'; c.fill(); c.stroke(); }
      if (R2() < 0.6) { c.fillStyle = '#a8584a'; c.fillRect(X0 + w * 0.7, top - 80, 18, 30); c.strokeRect(X0 + w * 0.7, top - 80, 18, 30); }
    }, TILE_W);
    for (X = 10; X < TILE_W - 30; X += 230 + R() * 70) house(y, X, 200 + R() * 30, 200 + R() * 80, R);
    for (X = 120; X < TILE_W; X += 420 + R() * 200) treeRound(y, X, TILE_H - 40, 60 + R() * 20);
  }
  function treeRound(c, X, Y, r) {
    c.fillStyle = '#6a4a2a'; c.fillRect(X - 7, Y - r * 1.2, 14, r * 1.2); c.strokeStyle = BGL; c.lineWidth = 1.6; c.strokeRect(X - 7, Y - r * 1.2, 14, r * 1.2);
    for (var i = 0; i < 4; i += 1) { ell(c, X + (i - 1.5) * r * 0.45, Y - r * 1.5 - (i % 2) * r * 0.4, r * 0.62, r * 0.55); fs(c, i % 2 ? '#5aa83a' : '#4a9632', BGL, 1.6); }
  }
  // --- núi tuyết
  function bgSnow(far, mid) {
    var R = rng(31), x = far.getContext('2d'), X;
    function peak(c, X0, w, h, base, snow, col) {
      var top = TILE_H - base - h;
      poly(c, [X0 - w / 2, TILE_H, X0 - w * 0.12, top + h * 0.12, X0, top, X0 + w * 0.1, top + h * 0.08, X0 + w / 2, TILE_H]); c.fillStyle = lin(c, X0 - w / 2, 0, X0 + w / 2, 0, [0, shade(col, 0.1), 0.5, col, 1, shade(col, -0.25)]); c.fill(); c.strokeStyle = 'rgba(40,50,70,0.5)'; c.lineWidth = 2; c.stroke();
      poly(c, [X0 - w * 0.18, top + h * snow, X0 - w * 0.12, top + h * 0.12, X0, top, X0 + w * 0.1, top + h * 0.08, X0 + w * 0.2, top + h * snow, X0 + w * 0.1, top + h * snow * 0.75, X0, top + h * snow * 1.05, X0 - w * 0.08, top + h * snow * 0.8]); c.fillStyle = '#fbfdff'; c.fill();
    }
    var pk = wrap(function (c, X0, w, h) { peak(c, X0, w, h, 140, 0.38, '#7f94b0'); }, TILE_W);
    for (X = 0; X < TILE_W; X += 160 + R() * 140) pk(x, X, 300 + R() * 200, 220 + R() * 160);
    var y = mid.getContext('2d');
    var pk2 = wrap(function (c, X0, w, h) { peak(c, X0, w, h, 60, 0.5, '#93a8c2'); }, TILE_W);
    for (X = 0; X < TILE_W; X += 260 + R() * 200) pk2(y, X, 420 + R() * 160, 160 + R() * 120);
    // sườn tuyết + thông
    y.fillStyle = '#eef4fa'; y.beginPath(); y.moveTo(0, TILE_H); for (X = 0; X <= TILE_W; X += 30) y.lineTo(X, TILE_H - 70 - Math.sin(X / 340) * 30 - Math.sin(X / 130) * 10); y.lineTo(TILE_W, TILE_H); y.closePath(); y.fill();
    var pine = wrap(function (c, X0, h) {
      c.fillStyle = '#5a3a22'; c.fillRect(X0 - 5, TILE_H - 80, 10, 24);
      for (var i = 0; i < 3; i += 1) { poly(c, [X0 - h * (0.42 - i * 0.08), TILE_H - 78 - i * h * 0.24, X0, TILE_H - 78 - h * (0.5 + i * 0.22), X0 + h * (0.42 - i * 0.08), TILE_H - 78 - i * h * 0.24]); c.fillStyle = i % 2 ? '#2f6a3a' : '#285c32'; c.fill(); c.strokeStyle = BGL; c.lineWidth = 1.6; c.stroke(); }
      c.fillStyle = '#fff'; poly(c, [X0 - 10, TILE_H - 78 - h * 0.86, X0, TILE_H - 78 - h * 0.94, X0 + 10, TILE_H - 78 - h * 0.86]); c.fill();
    }, TILE_W);
    for (X = 40; X < TILE_W; X += 90 + R() * 260) pine(y, X, 70 + R() * 60);
  }
  // --- sa mạc Ai Cập
  function bgDesert(far, mid) {
    var R = rng(41), x = far.getContext('2d'), X;
    x.fillStyle = '#e6c68a'; x.beginPath(); x.moveTo(0, TILE_H); for (X = 0; X <= TILE_W; X += 30) x.lineTo(X, TILE_H - 150 - Math.sin(X / 260) * 26 - Math.sin(X / 90) * 6); x.lineTo(TILE_W, TILE_H); x.closePath(); x.fill();
    var pyr = wrap(function (c, X0, w) {
      var top = TILE_H - 150 - w * 0.62;
      poly(c, [X0 - w / 2, TILE_H - 140, X0, top, X0 + w / 2, TILE_H - 140]); c.fillStyle = '#e2b866'; c.fill();
      poly(c, [X0, top, X0 + w / 2, TILE_H - 140, X0 + w * 0.12, TILE_H - 140]); c.fillStyle = '#c09048'; c.fill();
      c.strokeStyle = 'rgba(120,80,30,0.5)'; c.lineWidth = 2; for (var i = 1; i < 8; i += 1) { var yy = top + (TILE_H - 140 - top) * i / 8, hw = w / 2 * i / 8; c.beginPath(); c.moveTo(X0 - hw, yy); c.lineTo(X0 + hw, yy); c.stroke(); }
    }, TILE_W);
    for (X = 100; X < TILE_W; X += 380 + R() * 300) { pyr(x, X, 260 + R() * 160); if (R() < 0.6) pyr(x, X + 180, 160 + R() * 60); }
    var y = mid.getContext('2d');
    y.fillStyle = '#f0d49a'; y.beginPath(); y.moveTo(0, TILE_H); for (X = 0; X <= TILE_W; X += 30) y.lineTo(X, TILE_H - 60 - Math.sin(X / 200) * 18); y.lineTo(TILE_W, TILE_H); y.closePath(); y.fill();
    var palm = wrap(function (c, X0, h) {
      c.strokeStyle = BGL; c.lineWidth = 16; c.lineCap = 'round'; c.beginPath(); c.moveTo(X0, TILE_H - 50); c.quadraticCurveTo(X0 + 20, TILE_H - 50 - h * 0.6, X0 + 6, TILE_H - 50 - h); c.stroke();
      c.strokeStyle = '#9a6a3a'; c.lineWidth = 10; c.stroke();
      for (var i = 0; i < 6; i += 1) {
        var a = -Math.PI / 2 + (i - 2.5) * 0.6, ex = X0 + 6 + Math.cos(a) * 90, ey = TILE_H - 50 - h + Math.sin(a) * 40 + 40;
        c.beginPath(); c.moveTo(X0 + 6, TILE_H - 50 - h); c.quadraticCurveTo((X0 + 6 + ex) / 2, TILE_H - 50 - h - 40, ex, ey); c.quadraticCurveTo((X0 + 6 + ex) / 2, TILE_H - 50 - h - 10, X0 + 6, TILE_H - 50 - h);
        c.fillStyle = i % 2 ? '#3f9a3a' : '#2f8030'; c.fill(); c.strokeStyle = BGL; c.lineWidth = 1.6; c.stroke();
      }
    }, TILE_W);
    var column = wrap(function (c, X0, h) {
      rr(c, X0 - 22, TILE_H - 50 - h, 44, h, 4); c.fillStyle = '#d8b878'; c.fill(); c.strokeStyle = BGL; c.lineWidth = 1.6; c.stroke();
      c.strokeStyle = 'rgba(120,80,30,0.45)'; c.lineWidth = 2; for (var k = -1; k <= 1; k += 1) { c.beginPath(); c.moveTo(X0 + k * 11, TILE_H - 50 - h + 10); c.lineTo(X0 + k * 11, TILE_H - 50); c.stroke(); }
      rr(c, X0 - 30, TILE_H - 62 - h, 60, 16, 3); c.fillStyle = '#c8a868'; c.fill(); c.strokeStyle = BGL; c.lineWidth = 1.6; c.stroke();
    }, TILE_W);
    for (X = 60; X < TILE_W; X += 200 + R() * 260) { if (R() < 0.6) palm(y, X, 200 + R() * 90); else { column(y, X, 110 + R() * 90); column(y, X + 70, 70 + R() * 90); } }
  }
  // --- rừng Maya (kim tự tháp bậc, tượng đầu đá)
  function bgMaya(far, mid) {
    var R = rng(53), x = far.getContext('2d'), X;
    x.fillStyle = '#7dbb5a'; x.beginPath(); x.moveTo(0, TILE_H); for (X = 0; X <= TILE_W; X += 30) x.lineTo(X, TILE_H - 170 - Math.sin(X / 230) * 40 - Math.sin(X / 70) * 8); x.lineTo(TILE_W, TILE_H); x.closePath(); x.fill();
    var step = wrap(function (c, X0, w) {
      for (var i = 0; i < 6; i += 1) { var ww = w * (1 - i * 0.14), yy = TILE_H - 160 - i * 34; rr(c, X0 - ww / 2, yy - 34, ww, 36, 2); c.fillStyle = i % 2 ? '#8f9a7a' : '#a0aa88'; c.fill(); c.strokeStyle = 'rgba(40,50,30,0.6)'; c.lineWidth = 1.6; c.stroke(); }
      c.fillStyle = '#6f7a5a'; c.fillRect(X0 - w * 0.08, TILE_H - 160 - 6 * 34 - 40, w * 0.16, 40);
      c.fillStyle = '#c8a050'; c.fillRect(X0 - 10, TILE_H - 160 - 34 * 6 + 4, 20, 34 * 6 - 4);
    }, TILE_W);
    for (X = 200; X < TILE_W; X += 560 + R() * 300) step(x, X, 300 + R() * 100);
    var y = mid.getContext('2d');
    // sông
    y.fillStyle = '#5ab0d8'; y.beginPath(); y.moveTo(0, TILE_H - 40); for (X = 0; X <= TILE_W; X += 40) y.lineTo(X, TILE_H - 70 - Math.sin(X / 180) * 10); y.lineTo(TILE_W, TILE_H - 40); y.closePath(); y.fill();
    var head = wrap(function (c, X0, s) {
      c.save(); c.translate(X0, TILE_H - 50); c.scale(s, s);
      rr(c, -60, -170, 120, 170, 14); c.fillStyle = lin(c, 0, -170, 0, 0, [0, '#c0b48a', 1, '#8c8060']); c.fill(); c.strokeStyle = BGL; c.lineWidth = 1.6; c.stroke();
      rr(c, -70, -196, 140, 34, 8); c.fillStyle = '#a89c72'; c.fill(); c.stroke();
      c.fillStyle = '#5a5240'; rr(c, -44, -132, 30, 22, 6); c.fill(); rr(c, 14, -132, 30, 22, 6); c.fill();
      c.fillStyle = '#e8e0c0'; ell(c, -29, -121, 8, 7); c.fill(); ell(c, 29, -121, 8, 7); c.fill();
      rr(c, -10, -108, 20, 36, 6); c.fillStyle = '#a89c72'; c.fill(); c.stroke();
      rr(c, -34, -56, 68, 18, 6); c.fillStyle = '#5a5240'; c.fill(); c.stroke();
      c.fillStyle = '#e8e0c0'; for (var t2 = 0; t2 < 5; t2 += 1) c.fillRect(-28 + t2 * 12, -54, 8, 8);
      c.restore();
    }, TILE_W);
    var bush = wrap(function (c, X0, r) { for (var i = 0; i < 3; i += 1) { ell(c, X0 + (i - 1) * r * 0.7, TILE_H - 50 - (i === 1 ? r * 0.5 : r * 0.2), r * 0.7, r * 0.6); fs(c, i === 1 ? '#3f9a3a' : '#358a32', BGL, 1.6); } }, TILE_W);
    for (X = 80; X < TILE_W; X += 260 + R() * 220) { if (R() < 0.55) head(y, X, 0.8 + R() * 0.4); else bush(y, X, 50 + R() * 30); }
  }
  // --- hẻm núi đá (khối đá tròn, mặt đá)
  function bgCanyon(far, mid) {
    var R = rng(67), x = far.getContext('2d'), X;
    var mesa = wrap(function (c, X0, w, h) {
      var top = TILE_H - 120 - h;
      poly(c, [X0 - w / 2, TILE_H, X0 - w * 0.38, top + 20, X0 - w * 0.3, top, X0 + w * 0.3, top, X0 + w * 0.4, top + 24, X0 + w / 2, TILE_H]);
      c.fillStyle = lin(c, 0, top, 0, TILE_H, [0, '#d8a46a', 1, '#a8703e']); c.fill(); c.strokeStyle = 'rgba(80,40,10,0.5)'; c.lineWidth = 1.6; c.stroke();
      c.strokeStyle = 'rgba(120,60,20,0.35)'; for (var i = 1; i < 5; i += 1) { c.beginPath(); c.moveTo(X0 - w * 0.4, top + i * 34); c.lineTo(X0 + w * 0.42, top + i * 34 + 6); c.stroke(); }
    }, TILE_W);
    for (X = 0; X < TILE_W; X += 300 + R() * 220) mesa(x, X, 320 + R() * 200, 120 + R() * 140);
    var y = mid.getContext('2d');
    var boulder = wrap(function (c, X0, r, wheelLike) {
      var cy = TILE_H - 50 - r * 0.9;
      ell(c, X0, cy, r, r * 0.9); c.fillStyle = rad(c, X0, cy, 4, r, [0, '#d8b88a', 1, '#9a7a52'], X0 - r * 0.3, cy - r * 0.3); c.fill(); c.strokeStyle = BGL; c.lineWidth = 1.6; c.stroke();
      if (wheelLike) { ell(c, X0, cy, r * 0.42, r * 0.38); c.fillStyle = '#7a5a3a'; c.fill(); c.stroke(); c.strokeStyle = 'rgba(60,40,20,0.6)'; c.lineWidth = 1.6; for (var k = 0; k < 8; k += 1) { var a = k / 8 * TAU; c.beginPath(); c.moveTo(X0 + Math.cos(a) * r * 0.45, cy + Math.sin(a) * r * 0.4); c.lineTo(X0 + Math.cos(a) * r * 0.85, cy + Math.sin(a) * r * 0.78); c.stroke(); } }
      else { c.strokeStyle = 'rgba(80,50,20,0.5)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(X0 - r * 0.4, cy - r * 0.2); c.lineTo(X0 + r * 0.1, cy + r * 0.1); c.lineTo(X0 + r * 0.3, cy + r * 0.5); c.stroke(); }
    }, TILE_W);
    for (X = 60; X < TILE_W; X += 170 + R() * 230) boulder(y, X, 60 + R() * 90, R() < 0.25);
  }
  var BIOMES = [
    { key: 'city', sky: ['#3b9cee', '#55aef2', '#8ccaf6'], fn: bgCity },
    { key: 'paris', sky: ['#3f9fee', '#5cb2f2', '#9ad0f6'], fn: bgParis },
    { key: 'snow', sky: ['#4ba6ec', '#6cbcf2', '#b4dcf6'], fn: bgSnow },
    { key: 'desert', sky: ['#5fb2d8', '#7cc2dc', '#b8e0e8'], fn: bgDesert },
    { key: 'maya', sky: ['#62b8f0', '#82c8f4', '#bce4f8'], fn: bgMaya },
    { key: 'canyon', sky: ['#2c4aae', '#3554b4', '#4664c0'], fn: bgCanyon }
  ];
  A.BIOMES = BIOMES;
  var bgCache = {};
  A.biome = function (i) {
    var b = BIOMES[i % BIOMES.length];
    if (!bgCache[b.key]) {
      var far = mk(TILE_W, TILE_H), mid = mk(TILE_W, TILE_H);
      try { b.fn(far, mid); } catch (e) { console.warn('bg', b.key, e); }
      bgCache[b.key] = { far: far, mid: mid, sky: b.sky, key: b.key };
    }
    return bgCache[b.key];
  };
  // đất dưới đường: tấm lặp có sỏi / rễ
  var dirtTile = null;
  A.dirt = function () {
    if (dirtTile) return dirtTile;
    var c = mk(540, 900), x = c.getContext('2d'), R = rng(5);
    x.fillStyle = lin(x, 0, 0, 0, 900, [0, '#6a4a2e', 0.25, '#56391f', 1, '#2e1d10']); x.fillRect(0, 0, 540, 900);
    for (var i = 0; i < 160; i += 1) { var px = R() * 540, py = R() * 900, r = 2 + R() * 7; ell(x, px, py, r * 1.3, r); x.fillStyle = R() < 0.5 ? 'rgba(30,18,8,0.35)' : 'rgba(140,100,60,0.25)'; x.fill(); }
    x.strokeStyle = 'rgba(20,10,4,0.35)'; x.lineWidth = 2;
    for (var k = 0; k < 14; k += 1) { var sx = R() * 540, sy = 40 + R() * 800; x.beginPath(); x.moveTo(sx, sy); for (var j = 0; j < 4; j += 1) { sx += (R() - 0.5) * 50; sy += R() * 30; x.lineTo(sx, sy); } x.stroke(); }
    dirtTile = c;
    return c;
  };

  // ======================================================= THỦY TINH dâng nước (UP) ==
  // nửa người trên nhô khỏi sóng, hướng phải: đinh ba giơ cao, tay trước phóng nước. Gốc = eo (0, 0), cao ~300.
  A.seaGod = function (x, px, py, s, t, opt) {
    opt = opt || {};
    x.save(); x.translate(px, py); x.scale(s, s);
    var br = Math.sin(t * 2) * 3;
    var skin = function (y0, y1) { return lin(x, 0, y0, 0, y1, [0, '#6fd0f2', 0.5, '#2f9ad0', 1, '#1a5f92']); };
    // đinh ba (sau)
    x.save(); x.translate(-70, -170 + br); x.rotate(-0.12);
    rr(x, -5, -150, 10, 300, 4); fs(x, '#e8b830', INK, 3);
    x.beginPath(); x.moveTo(-34, -150); x.quadraticCurveTo(-34, -120, 0, -118); x.quadraticCurveTo(34, -120, 34, -150); x.lineWidth = 9; x.strokeStyle = INK; x.stroke(); x.lineWidth = 5; x.strokeStyle = '#f2c84a'; x.stroke();
    for (var p = -1; p <= 1; p += 1) { poly(x, [p * 34 - 8, -150, p * 34, -186, p * 34 + 8, -150]); fs(x, '#f6d860', INK, 2.6); }
    x.restore();
    // tay sau giơ đinh ba
    limb(x, [-40, -170 + br, -66, -210 + br, -72, -250 + br], 26, '#2a86bc');
    ell(x, -72, -258 + br, 18, 16); fs(x, '#2a86bc', INK, 3);
    // thân
    x.beginPath(); x.moveTo(-58, 0); x.quadraticCurveTo(-70, -120, -52, -170 + br); x.quadraticCurveTo(0, -200 + br, 56, -170 + br); x.quadraticCurveTo(74, -110, 60, 0); x.closePath();
    x.fillStyle = skin(-200, 0); x.fill(); x.lineWidth = 4.5; x.strokeStyle = INK; x.stroke();
    x.strokeStyle = 'rgba(10,50,90,0.55)'; x.lineWidth = 3;
    x.beginPath(); x.moveTo(0, -150 + br); x.lineTo(0, -20); x.moveTo(-34, -132 + br); x.quadraticCurveTo(-4, -116 + br, -2, -140 + br); x.moveTo(34, -132 + br); x.quadraticCurveTo(4, -116 + br, 2, -140 + br);
    for (var a = 0; a < 3; a += 1) { x.moveTo(-26, -92 + a * 26); x.lineTo(26, -92 + a * 26); }
    x.stroke();
    x.fillStyle = 'rgba(255,255,255,0.22)'; ell(x, -28, -140 + br, 18, 10, -0.4); x.fill();
    // râu trắng dài
    x.beginPath(); x.moveTo(-26, -196 + br); x.quadraticCurveTo(-36, -130 + br, -6, -96 + br); x.quadraticCurveTo(4, -120 + br, 14, -94 + br); x.quadraticCurveTo(40, -136 + br, 30, -196 + br); x.closePath();
    x.fillStyle = lin(x, 0, -200, 0, -96, [0, '#ffffff', 1, '#bfe8f6']); x.fill(); x.lineWidth = 3.4; x.strokeStyle = INK; x.stroke();
    // đầu
    x.save(); x.translate(4, -232 + br);
    x.beginPath(); x.moveTo(-34, 18); x.quadraticCurveTo(-56, -30, -14, -44); x.quadraticCurveTo(-60, -10, -50, 40); x.closePath(); x.fillStyle = '#e8f8ff'; x.fill(); x.lineWidth = 3; x.strokeStyle = INK; x.stroke();
    ell(x, 0, 0, 32, 36); x.fillStyle = skin(-36, 36); x.fill(); x.lineWidth = 4; x.strokeStyle = INK; x.stroke();
    x.fillStyle = '#fff'; x.shadowColor = '#9ff2ff'; x.shadowBlur = 14; ell(x, 8, -4, 7, 4); x.fill(); ell(x, 24, -3, 6, 4); x.fill(); x.shadowBlur = 0;
    x.strokeStyle = INK; x.lineWidth = 3.4; x.beginPath(); x.moveTo(0, -14); x.lineTo(16, -10); x.moveTo(20, -10); x.lineTo(30, -12); x.stroke();
    x.beginPath(); x.moveTo(-6, 16); x.quadraticCurveTo(14, 30, 34, 14); x.quadraticCurveTo(14, 22, -6, 16); x.fillStyle = '#fff'; x.fill(); x.stroke();
    // vương miện vàng
    x.beginPath(); x.moveTo(-30, -26);
    for (var k = 0; k < 7; k += 1) { var cxk = -30 + k * 10; x.lineTo(cxk + 5, -26 - (k % 2 ? 22 : 40)); x.lineTo(cxk + 10, -26); }
    x.lineTo(40, -14); x.lineTo(-30, -14); x.closePath(); x.fillStyle = lin(x, 0, -66, 0, -14, [0, '#fff3a0', 0.5, '#f2c032', 1, '#b07a10']); x.fill(); x.lineWidth = 3; x.strokeStyle = INK; x.stroke();
    ell(x, 6, -22, 6, 5); fs(x, '#3fd2ff', INK, 2);
    x.restore();
    // tay trước phóng nước
    limb(x, [40, -160 + br, 88, -150 + br, 130, -158 + br], 26, '#3aa2d6');
    ell(x, 140, -158 + br, 20, 18); fs(x, '#3aa2d6', INK, 3);
    x.restore();
  };
  // ===================================================== SƠN TINH dâng núi (DOWN) ==
  // người đá nhô khỏi vách núi, hướng TRÁI: tay phải giơ búa đá, tay trái đẩy về trước. Gốc = eo, cao ~320.
  A.titan = function (x, px, py, s, t) {
    x.save(); x.translate(px, py); x.scale(s, s);
    var br = Math.sin(t * 1.6) * 3;
    var rock = function (y0, y1) { return lin(x, 0, y0, 0, y1, [0, '#a49a88', 0.5, '#7a7062', 1, '#4e463c']); };
    // tay sau giơ búa
    limb(x, [40, -170 + br, 70, -230 + br, 64, -290 + br], 34, '#6e665a');
    x.save(); x.translate(64, -300 + br); x.rotate(0.2 + Math.sin(t * 1.6) * 0.06);
    rr(x, -7, -10, 14, 120, 4); fs(x, '#6a4a2a', INK, 3);
    rr(x, -44, -60, 88, 52, 8); x.fillStyle = lin(x, 0, -60, 0, -8, [0, '#c8b890', 1, '#8a7a58']); x.fill(); x.lineWidth = 4; x.strokeStyle = INK; x.stroke();
    x.strokeStyle = 'rgba(60,40,20,0.5)'; x.lineWidth = 2.4; x.beginPath(); x.moveTo(-30, -50); x.lineTo(-10, -20); x.moveTo(14, -54); x.lineTo(30, -24); x.stroke();
    x.restore();
    // thân đá
    x.beginPath(); x.moveTo(-70, 0); x.lineTo(-78, -90); x.quadraticCurveTo(-80, -170 + br, -40, -186 + br); x.lineTo(44, -190 + br); x.quadraticCurveTo(84, -176 + br, 80, -100); x.lineTo(74, 0); x.closePath();
    x.fillStyle = rock(-190, 0); x.fill(); x.lineWidth = 5; x.strokeStyle = INK; x.stroke();
    var R = rng(91);
    x.strokeStyle = 'rgba(30,24,18,0.6)'; x.lineWidth = 2.6;
    for (var i = 0; i < 9; i += 1) { var sx = -60 + R() * 120, sy = -170 + R() * 160; x.beginPath(); x.moveTo(sx, sy); x.lineTo(sx + (R() - 0.5) * 40, sy + 14 + R() * 20); x.lineTo(sx + (R() - 0.5) * 30, sy + 34 + R() * 10); x.stroke(); }
    x.fillStyle = 'rgba(90,140,60,0.75)'; for (var m = 0; m < 6; m += 1) { ell(x, -60 + R() * 120, -160 + R() * 150, 10 + R() * 12, 6 + R() * 6, R()); x.fill(); }
    // đầu với vương miện đá kiểu tháp
    x.save(); x.translate(-6, -224 + br);
    rr(x, -36, -30, 72, 62, 14); x.fillStyle = rock(-30, 32); x.fill(); x.lineWidth = 4.5; x.strokeStyle = INK; x.stroke();
    for (var k = 0; k < 4; k += 1) { rr(x, -34 + k * 18, -60 - (k % 2) * 16, 14, 34 + (k % 2) * 16, 2); x.fillStyle = '#8a8070'; x.fill(); x.lineWidth = 3; x.strokeStyle = INK; x.stroke(); }
    x.fillStyle = '#ffb030'; x.shadowColor = '#ff8a10'; x.shadowBlur = 16; rr(x, -26, -8, 16, 8, 3); x.fill(); rr(x, 0, -8, 14, 8, 3); x.fill(); x.shadowBlur = 0;
    x.fillStyle = '#2a241c'; rr(x, -22, 12, 30, 8, 3); x.fill();
    x.restore();
    // tay trước đẩy sang trái
    limb(x, [-50, -160 + br, -100, -150 + br, -146, -160 + br], 34, '#7a7264');
    ell(x, -156, -160 + br, 24, 22); fs(x, '#7a7264', INK, 3.4);
    x.restore();
  };
  // ================================================================= RỒNG ==
  A.dragonHead = function (x, px, py, s, ang, t) {
    x.save(); x.translate(px, py); x.rotate(ang); x.scale(s, s);
    var jaw = 0.25 + Math.abs(Math.sin(t * 5)) * 0.2;
    // bờm vàng xù phía sau
    for (var i = 0; i < 9; i += 1) { var a = Math.PI * 0.55 + i * 0.2; ell(x, -20 + Math.cos(a) * 46, Math.sin(a) * 40 - 6, 16, 10, a); x.fillStyle = i % 2 ? '#f2c230' : '#e8902a'; x.fill(); }
    // hàm dưới
    x.save(); x.translate(10, 14); x.rotate(jaw);
    x.beginPath(); x.moveTo(-20, 0); x.quadraticCurveTo(30, 6, 66, 4); x.quadraticCurveTo(60, 26, 20, 28); x.quadraticCurveTo(-14, 24, -20, 0); x.closePath();
    x.fillStyle = lin(x, 0, 0, 0, 28, [0, '#e8262a', 1, '#9a1014']); x.fill();
    x.fillStyle = '#fff'; for (var k = 0; k < 5; k += 1) poly(x, [10 + k * 11, 4, 14 + k * 11, -4, 18 + k * 11, 4]); x.fill();
    x.fillStyle = '#f2c230'; x.fillRect(-16, 20, 70, 5);
    x.restore();
    // đầu trên
    x.beginPath(); x.moveTo(-34, 8); x.quadraticCurveTo(-36, -38, 6, -42); x.quadraticCurveTo(50, -42, 70, -8); x.quadraticCurveTo(52, 12, 20, 14); x.closePath();
    x.fillStyle = rad(x, 10, -20, 4, 60, [0, '#ff6a4a', 0.6, '#e02020', 1, '#8a0c10'], 0, -30); x.fill();
    x.fillStyle = '#f2c230'; x.beginPath(); x.moveTo(-30, -6); x.quadraticCurveTo(10, -30, 66, -10); x.lineTo(64, -4); x.quadraticCurveTo(10, -22, -30, 2); x.closePath(); x.fill();
    // sừng vàng
    x.fillStyle = '#f2c230'; poly(x, [-14, -36, -30, -64, -4, -40]); x.fill(); poly(x, [6, -40, 0, -70, 18, -42]); x.fill();
    // mắt to tròng xanh
    ell(x, 14, -24, 13, 11); x.fillStyle = '#fff'; x.fill(); x.lineWidth = 2.4; x.strokeStyle = '#3a0a06'; x.stroke();
    ell(x, 18, -24, 6, 7); x.fillStyle = '#18a87a'; x.fill(); ell(x, 19, -24, 3, 3.6); x.fillStyle = '#081008'; x.fill();
    x.beginPath(); x.ellipse(14, -28, 15, 12, 0, Math.PI * 1.1, Math.PI * 1.9); x.lineWidth = 4; x.strokeStyle = '#2a1a10'; x.stroke();
    // mũi cầu đỏ
    ell(x, 66, -16, 15, 15); x.fillStyle = rad(x, 66, -16, 2, 16, [0, '#ff9a8a', 0.4, '#e82020', 1, '#900c10'], 61, -21); x.fill();
    // râu
    x.strokeStyle = '#f2e4a0'; x.lineWidth = 2.6; x.beginPath(); x.moveTo(50, 2); x.quadraticCurveTo(80, 14 + Math.sin(t * 5) * 6, 100, 4); x.moveTo(44, 6); x.quadraticCurveTo(66, 30 + Math.sin(t * 5 + 1) * 6, 90, 30); x.stroke();
    x.restore();
  };
  // khúc thân rồng: vảy vàng nâu chồng lớp
  A.dragonSeg = function (x, px, py, r, k) {
    ell(x, px, py, r, r * 0.92); x.fillStyle = rad(x, px, py, 1, r, [0, '#f6d27a', 0.5, '#c8862a', 1, '#6a3a10'], px - r * 0.3, py - r * 0.4); x.fill();
    x.strokeStyle = 'rgba(80,40,10,0.7)'; x.lineWidth = 1.4;
    for (var i = 0; i < 3; i += 1) { x.beginPath(); x.arc(px - r * 0.2 + i * r * 0.25, py + r * 0.1, r * 0.4, Math.PI * 1.1, Math.PI * 1.9); x.stroke(); }
    x.fillStyle = k % 2 ? '#e02a2a' : '#f2c230'; poly(x, [px - r * 0.3, py - r * 0.9, px, py - r * 1.35, px + r * 0.3, py - r * 0.9]); x.fill();
  };
  // LỐC XOÁY: phễu xám xanh xoay, rác bay quanh. Gốc = chân lốc (0,0), cao h.
  A.tornado = function (x, px, py, h, t, a) {
    x.save(); x.translate(px, py); x.globalAlpha = a === undefined ? 1 : a;
    var n = 22;
    for (var i = n; i >= 0; i -= 1) {
      var k = i / n, y = -k * h, w = 18 + k * k * h * 0.55, sway = Math.sin(t * 2.2 + k * 3) * (10 + k * 30);
      ell(x, sway, y, w, 9 + k * 16, 0);
      x.fillStyle = 'rgba(' + Math.round(170 + 50 * k) + ',' + Math.round(190 + 40 * k) + ',' + Math.round(210 + 30 * k) + ',' + (0.22 + 0.2 * (1 - k)) + ')'; x.fill();
      x.strokeStyle = 'rgba(70,90,120,0.35)'; x.lineWidth = 2;
      x.beginPath(); x.ellipse(sway, y, w, 9 + k * 16, 0, (t * 6 + i) % TAU, (t * 6 + i) % TAU + 2.2); x.stroke();
    }
    // rác bay
    for (var d = 0; d < 9; d += 1) {
      var kk = (d * 0.13 + t * 0.15) % 1, ang = t * 5 + d * 1.7, rr2 = 20 + kk * h * 0.5;
      var dx = Math.cos(ang) * rr2 + Math.sin(t * 2.2 + kk * 3) * (10 + kk * 30), dy = -kk * h;
      x.save(); x.translate(dx, dy); x.rotate(ang * 2);
      x.fillStyle = ['#8a6a3a', '#5a5a5a', '#c8a050', '#3a6a3a'][d % 4]; x.fillRect(-7, -4, 14, 8); x.strokeStyle = INK; x.lineWidth = 1.6; x.strokeRect(-7, -4, 14, 8);
      x.restore();
    }
    x.restore();
  };

  window.ZVD_ART = A;
}());
