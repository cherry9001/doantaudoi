/* =========================================================================
   Zombie Về Đích — art3.js: Vua Biển Cả (phe UP), Thần Sấm (phe DOWN), sét, 6 cảnh nền động, tầng đất dưới đường.
   Tự vẽ bằng Canvas 2D (gradient, phát sáng, hạt) — không dùng hình ngoài.
   ========================================================================= */
(function () {
  'use strict';
  var A = window.ZVD_ART, U = A.util, TAU = Math.PI * 2;
  var rr = U.rr, ell = U.ell, poly = U.poly, lin = U.lin, rad = U.rad, shade = U.shade, rng = U.rng, mk = U.mk;
  var OL = '#2a1d14';
  function stroke(x, w, c) { x.lineJoin = 'round'; x.lineCap = 'round'; x.lineWidth = w || 2.6; x.strokeStyle = c || OL; x.stroke(); }
  function fillS(x, f, w, c) { x.fillStyle = f; x.fill(); stroke(x, w, c); }
  function glow(x, cx, cy, r, col, a) { x.save(); x.globalCompositeOperation = 'lighter'; x.fillStyle = rad(x, cx, cy, 0, r, [0, col.replace('A', a === undefined ? 0.8 : a), 1, col.replace('A', 0)]); ell(x, cx, cy, r, r); x.fill(); x.restore(); }
  A.glow = glow;
  // cơ bắp: khối bóng
  function muscle(x, cx, cy, rx, ry, rot, c0, c1, c2) { ell(x, cx, cy, rx, ry, rot); x.fillStyle = rad(x, cx, cy, 1, Math.max(rx, ry), [0, c0, 0.6, c1, 1, c2], cx - rx * 0.35, cy - ry * 0.4); x.fill(); }

  // ===================================================== VUA BIỂN CẢ (UP) ==
  // nửa người trên nhô khỏi biển, hướng phải. Gốc = eo (0, 0), cao ~360. t = giờ.
  var SK = ['#ffd9b0', '#e8a874', '#a8643a'];
  A.seaKing = function (x, px, py, s, t, opt) {
    opt = opt || {};
    x.save(); x.translate(px, py); x.scale(s, s);
    var br = Math.sin(t * 1.8) * 4;
    // hào quang sau lưng
    glow(x, 10, -220 + br, 230, 'rgba(120,230,255,A)', 0.35);
    x.save(); x.globalCompositeOperation = 'lighter';
    for (var r0 = 0; r0 < 12; r0 += 1) { var an = r0 / 12 * TAU + t * 0.25; x.beginPath(); x.moveTo(10, -220 + br); x.lineTo(10 + Math.cos(an - 0.06) * 330, -220 + br + Math.sin(an - 0.06) * 330); x.lineTo(10 + Math.cos(an + 0.06) * 330, -220 + br + Math.sin(an + 0.06) * 330); x.closePath(); x.fillStyle = 'rgba(160,240,255,0.08)'; x.fill(); }
    x.restore();
    // áo choàng xanh biển sau lưng
    x.beginPath(); x.moveTo(-70, -250 + br); x.quadraticCurveTo(-130, -120, -110 + Math.sin(t * 2) * 8, 10); x.lineTo(60, 10); x.quadraticCurveTo(40, -160, 60, -250 + br); x.closePath();
    x.fillStyle = lin(x, -120, 0, 60, 0, [0, '#0a3a6a', 0.5, '#1a6aa8', 1, '#0e4a82']); x.fill(); stroke(x, 3);
    // tay sau giơ cây đinh ba vàng
    x.save(); x.translate(-62, -236 + br);
    var arm = function (c) { x.lineCap = 'round'; x.lineWidth = 40; x.strokeStyle = OL; x.beginPath(); x.moveTo(0, 0); x.lineTo(-30, -70); x.lineTo(-34, -132); x.stroke(); x.lineWidth = 34; x.strokeStyle = c; x.stroke(); };
    arm(SK[1]);
    muscle(x, -18, -40, 22, 30, -0.4, SK[0], SK[1], SK[2]);
    ell(x, -34, -144, 22, 20); x.fillStyle = SK[1]; x.fill(); stroke(x, 3);
    // đinh ba
    x.save(); x.translate(-34, -150); x.rotate(-0.08);
    rr(x, -6, -170, 12, 400, 5); x.fillStyle = lin(x, -6, 0, 6, 0, [0, '#8a5a0a', 0.4, '#ffe680', 0.6, '#f2c032', 1, '#8a5a0a']); x.fill(); stroke(x, 2.6);
    x.beginPath(); x.moveTo(-44, -176); x.quadraticCurveTo(-44, -136, 0, -132); x.quadraticCurveTo(44, -136, 44, -176); x.lineWidth = 14; x.strokeStyle = OL; x.stroke(); x.lineWidth = 9; x.strokeStyle = '#f2c84a'; x.stroke();
    for (var p = -1; p <= 1; p += 1) { poly(x, [p * 44 - 11, -176, p * 44, -228 - (p === 0 ? 14 : 0), p * 44 + 11, -176]); x.fillStyle = lin(x, p * 44 - 11, 0, p * 44 + 11, 0, [0, '#c89020', 0.5, '#fff6b0', 1, '#c89020']); x.fill(); stroke(x, 2.4); }
    ell(x, 0, -150, 10, 10); x.fillStyle = rad(x, 0, -150, 1, 11, [0, '#ffffff', 0.5, '#7ff4ff', 1, '#1a8ac8']); x.fill(); stroke(x, 2);
    glow(x, 0, -190, 90 + Math.sin(t * 6) * 10, 'rgba(140,250,255,A)', 0.7);
    // tia điện quanh mũi
    x.strokeStyle = 'rgba(220,255,255,0.9)'; x.lineWidth = 2;
    for (var e = 0; e < 3; e += 1) { var ex = 0, ey = -220; x.beginPath(); x.moveTo(ex, ey); for (var j = 0; j < 4; j += 1) { ex += (Math.random() - 0.5) * 40; ey += (Math.random() - 0.7) * 30; x.lineTo(ex, ey); } x.stroke(); }
    x.restore();
    x.restore();
    // thân cơ bắp + giáp vai vàng
    x.beginPath(); x.moveTo(-76, 10); x.quadraticCurveTo(-92, -150, -64, -236 + br); x.quadraticCurveTo(4, -268 + br, 72, -236 + br); x.quadraticCurveTo(96, -150, 78, 10); x.closePath();
    x.fillStyle = lin(x, -90, 0, 90, 0, [0, SK[2], 0.35, SK[1], 0.6, SK[0], 1, SK[1]]); x.fill(); stroke(x, 3.4);
    muscle(x, -30, -186 + br, 34, 24, 0.15, SK[0], SK[1], SK[2]); muscle(x, 34, -186 + br, 34, 24, -0.15, SK[0], SK[1], SK[2]);
    x.strokeStyle = 'rgba(120,60,20,0.5)'; x.lineWidth = 2.4; x.beginPath(); x.moveTo(2, -200 + br); x.lineTo(2, -40);
    for (var ab = 0; ab < 3; ab += 1) { x.moveTo(-24, -130 + ab * 30); x.quadraticCurveTo(2, -122 + ab * 30, 28, -130 + ab * 30); }
    x.stroke();
    // đai lưng vàng
    rr(x, -80, -30, 160, 26, 8); x.fillStyle = lin(x, 0, -30, 0, -4, [0, '#fff0a0', 0.5, '#e0a82a', 1, '#8a5a0a']); x.fill(); stroke(x, 2.6);
    ell(x, 2, -17, 16, 14); x.fillStyle = rad(x, 2, -17, 1, 16, [0, '#c8ffff', 0.5, '#2ac8e8', 1, '#0a5a8a']); x.fill(); stroke(x, 2);
    // giáp vai vỏ sò vàng
    for (var sd = -1; sd <= 1; sd += 2) {
      x.save(); x.translate(sd * 70, -232 + br); x.scale(sd, 1);
      x.beginPath(); x.moveTo(-30, 10); x.quadraticCurveTo(-34, -30, 10, -34); x.quadraticCurveTo(44, -26, 40, 14); x.closePath();
      x.fillStyle = lin(x, 0, -34, 0, 14, [0, '#fff6b0', 0.4, '#f2c032', 1, '#8a5a0a']); x.fill(); stroke(x, 2.6);
      x.strokeStyle = 'rgba(120,70,10,0.6)'; x.lineWidth = 2; for (var r1 = 0; r1 < 4; r1 += 1) { x.beginPath(); x.moveTo(4, 12); x.lineTo(-24 + r1 * 18, -24); x.stroke(); }
      x.restore();
    }
    // râu bạc dài bay
    x.beginPath(); x.moveTo(-34, -272 + br); x.quadraticCurveTo(-56, -190 + br, -18 + Math.sin(t * 2) * 6, -120 + br); x.quadraticCurveTo(0, -150 + br, 12, -116 + br); x.quadraticCurveTo(30, -150 + br, 50 + Math.sin(t * 2 + 1) * 6, -126 + br); x.quadraticCurveTo(60, -200 + br, 42, -272 + br); x.closePath();
    x.fillStyle = lin(x, 0, -272, 0, -116, [0, '#ffffff', 0.5, '#d8f0ff', 1, '#8ac8e8']); x.fill(); stroke(x, 2.8);
    x.strokeStyle = 'rgba(100,150,190,0.5)'; x.lineWidth = 1.6; for (var bl = 0; bl < 5; bl += 1) { x.beginPath(); x.moveTo(-20 + bl * 14, -250 + br); x.quadraticCurveTo(-24 + bl * 15, -190 + br, -12 + bl * 14, -140 + br); x.stroke(); }
    // đầu
    x.save(); x.translate(4, -300 + br);
    // tóc bạc sau
    x.beginPath(); x.moveTo(-42, 24); x.quadraticCurveTo(-70, -30, -24, -50); x.quadraticCurveTo(-64, -6, -58, 50 + Math.sin(t * 2) * 6); x.closePath(); x.fillStyle = '#e8f6ff'; x.fill(); stroke(x, 2.4);
    ell(x, 0, 0, 38, 44); x.fillStyle = rad(x, 0, 0, 2, 46, [0, SK[0], 0.7, SK[1], 1, SK[2]], -10, -14); x.fill(); stroke(x, 3);
    // lông mày rậm + mắt phát sáng
    x.fillStyle = '#ffffff'; poly(x, [-26, -16, -4, -10, -2, -16, -24, -24]); x.fill(); poly(x, [6, -12, 30, -18, 32, -24, 8, -18]); x.fill();
    x.shadowColor = '#6ff4ff'; x.shadowBlur = 18; x.fillStyle = '#e8ffff'; ell(x, -12, -2, 7, 4.5); x.fill(); ell(x, 18, -4, 7, 4.5); x.fill(); x.shadowBlur = 0;
    x.fillStyle = '#1aa8d8'; ell(x, -10, -2, 3, 3.4); x.fill(); ell(x, 20, -4, 3, 3.4); x.fill();
    x.beginPath(); x.moveTo(4, 2); x.quadraticCurveTo(10, 14, 2, 18); stroke(x, 2.2, 'rgba(110,50,20,0.7)');
    // ria mép
    x.beginPath(); x.moveTo(-22, 26); x.quadraticCurveTo(0, 14, 4, 24); x.quadraticCurveTo(10, 14, 30, 24); x.quadraticCurveTo(10, 32, 4, 28); x.quadraticCurveTo(-4, 32, -22, 26); x.closePath(); x.fillStyle = '#ffffff'; x.fill(); stroke(x, 1.8);
    // vương miện vàng có ngọc
    x.beginPath(); x.moveTo(-38, -28);
    var cp = [[-32, -78], [-22, -44], [-10, -92], [2, -46], [14, -96], [24, -46], [36, -82], [40, -26]];
    cp.forEach(function (q) { x.lineTo(q[0], q[1]); });
    x.lineTo(40, -14); x.lineTo(-38, -14); x.closePath();
    x.fillStyle = lin(x, 0, -96, 0, -14, [0, '#fffbd0', 0.35, '#ffd640', 0.8, '#d0901a', 1, '#8a5a0a']); x.fill(); stroke(x, 2.8);
    var gems = [[-30, -70, '#2ad8f0'], [-10, -84, '#ff3a6a'], [14, -88, '#2ad8f0'], [36, -74, '#ff3a6a']];
    gems.forEach(function (g) { ell(x, g[0], g[1], 5, 5); x.fillStyle = g[2]; x.fill(); glow(x, g[0], g[1], 14, 'rgba(255,255,255,A)', 0.5 + Math.sin(t * 5 + g[0]) * 0.3); });
    rr(x, -38, -30, 78, 14, 4); x.fillStyle = lin(x, 0, -30, 0, -16, [0, '#ffe680', 1, '#b07a10']); x.fill(); stroke(x, 2);
    ell(x, 2, -23, 7, 6); x.fillStyle = '#2ad8f0'; x.fill(); stroke(x, 1.4);
    x.restore();
    // tay trước dang ra phun nước
    x.save(); x.translate(64, -228 + br);
    x.lineCap = 'round'; x.lineWidth = 40; x.strokeStyle = OL; x.beginPath(); x.moveTo(0, 0); x.lineTo(60, 18); x.lineTo(124, 6); x.stroke(); x.lineWidth = 34; x.strokeStyle = SK[1]; x.stroke();
    muscle(x, 30, 4, 30, 18, 0.2, SK[0], SK[1], SK[2]);
    rr(x, 92, -8, 28, 28, 8); x.fillStyle = lin(x, 0, -8, 0, 20, [0, '#ffe680', 1, '#b07a10']); x.fill(); stroke(x, 2.2);   // vòng tay vàng
    ell(x, 136, 4, 22, 20); x.fillStyle = SK[1]; x.fill(); stroke(x, 3);
    glow(x, 146, 4, 60 + Math.sin(t * 8) * 8, 'rgba(120,230,255,A)', 0.6);
    x.restore();
    x.restore();
    return { handX: px + (64 + 146) * s, handY: py + (-228 + br + 4) * s, tipX: px + (-62 - 34) * s, tipY: py + (-236 + br - 150 - 190) * s };
  };

  // ======================================================== THẦN SẤM (DOWN) ==
  // nửa người trên trong mây giông, hướng TRÁI: búa sét giơ cao, tay trước chỉ xuống phóng sét. Gốc = eo.
  var TS = ['#ffe2c4', '#efb488', '#b06e44'];
  A.thunderGod = function (x, px, py, s, t, opt) {
    opt = opt || {};
    x.save(); x.translate(px, py); x.scale(s, s);
    var br = Math.sin(t * 1.6 + 1) * 5;
    glow(x, -10, -220 + br, 240, 'rgba(180,170,255,A)', 0.3);
    // áo choàng đỏ bay
    x.beginPath(); x.moveTo(-60, -250 + br); x.quadraticCurveTo(-40, -120, -10, 20); x.lineTo(150 + Math.sin(t * 3) * 14, 30); x.quadraticCurveTo(160, -100, 70, -250 + br); x.closePath();
    x.fillStyle = lin(x, -60, 0, 160, 0, [0, '#a8141a', 0.5, '#e02a2a', 1, '#7a0a10']); x.fill(); stroke(x, 3);
    // tay sau giơ búa
    x.save(); x.translate(56, -236 + br);
    x.lineCap = 'round'; x.lineWidth = 40; x.strokeStyle = OL; x.beginPath(); x.moveTo(0, 0); x.lineTo(30, -66); x.lineTo(26, -130); x.stroke(); x.lineWidth = 34; x.strokeStyle = TS[1]; x.stroke();
    muscle(x, 16, -36, 22, 30, 0.4, TS[0], TS[1], TS[2]);
    rr(x, 10, -122, 32, 30, 8); x.fillStyle = lin(x, 0, -122, 0, -92, [0, '#e8ecf2', 1, '#7a828c']); x.fill(); stroke(x, 2.2);   // vòng tay bạc
    ell(x, 26, -142, 22, 20); x.fillStyle = TS[1]; x.fill(); stroke(x, 3);
    // búa sét
    x.save(); x.translate(26, -150); x.rotate(-0.25 + Math.sin(t * 1.6) * 0.05);
    rr(x, -7, -10, 14, 110, 5); x.fillStyle = lin(x, -7, 0, 7, 0, [0, '#5a3a20', 0.5, '#9a6a3a', 1, '#4a2a14']); x.fill(); stroke(x, 2.4);
    x.strokeStyle = '#c8a050'; x.lineWidth = 2; for (var w = 0; w < 6; w += 1) { x.beginPath(); x.moveTo(-7, 10 + w * 14); x.lineTo(7, 4 + w * 14); x.stroke(); }
    rr(x, -62, -78, 124, 70, 12); x.fillStyle = lin(x, 0, -78, 0, -8, [0, '#f4f6fa', 0.3, '#b8c0cc', 0.7, '#6a727e', 1, '#3a4048']); x.fill(); stroke(x, 3);
    rr(x, -62, -50, 124, 14, 3); x.fillStyle = lin(x, 0, -50, 0, -36, [0, '#ffe680', 1, '#a87a10']); x.fill(); stroke(x, 1.8);
    x.fillStyle = 'rgba(255,255,255,0.55)'; rr(x, -54, -72, 50, 10, 5); x.fill();
    // ký hiệu sét khắc trên búa
    x.fillStyle = '#6ad8ff'; poly(x, [-6, -74, 10, -74, 2, -58, 14, -58, -8, -30, -2, -50, -12, -50]); x.fill();
    glow(x, 0, -44, 110 + Math.sin(t * 9) * 14, 'rgba(170,200,255,A)', 0.75);
    // tia sét bám quanh búa
    x.strokeStyle = 'rgba(230,240,255,0.95)'; x.lineWidth = 2.6;
    for (var e = 0; e < 4; e += 1) { var ex = (Math.random() - 0.5) * 120, ey = -44 + (Math.random() - 0.5) * 70; x.beginPath(); x.moveTo(ex, ey); for (var j = 0; j < 4; j += 1) { ex += (Math.random() - 0.5) * 50; ey += (Math.random() - 0.5) * 50; x.lineTo(ex, ey); } x.stroke(); }
    x.restore();
    x.restore();
    // thân + giáp bạc
    x.beginPath(); x.moveTo(-80, 20); x.quadraticCurveTo(-98, -150, -70, -238 + br); x.quadraticCurveTo(0, -270 + br, 70, -238 + br); x.quadraticCurveTo(92, -150, 76, 20); x.closePath();
    x.fillStyle = lin(x, -90, 0, 90, 0, [0, '#3a4048', 0.3, '#8a929e', 0.55, '#d8dee6', 0.8, '#8a929e', 1, '#3a4048']); x.fill(); stroke(x, 3.4);
    // vảy giáp
    x.save(); x.clip();
    x.strokeStyle = 'rgba(40,44,52,0.55)'; x.lineWidth = 2;
    for (var ry = 0; ry < 8; ry += 1) for (var rx = 0; rx < 7; rx += 1) { x.beginPath(); x.arc(-84 + rx * 28 + (ry % 2) * 14, -200 + ry * 26, 14, 0, Math.PI); x.stroke(); }
    x.restore();
    // đĩa ngực tròn có sét
    ell(x, -4, -170 + br, 26, 26); x.fillStyle = rad(x, -4, -170 + br, 2, 28, [0, '#ffffff', 0.4, '#c8d8ff', 1, '#5a6a9a'], -12, -178 + br); x.fill(); stroke(x, 2.6);
    x.fillStyle = '#2a7ad8'; poly(x, [-8, -190 + br, 6, -190 + br, -2, -174 + br, 8, -174 + br, -12, -150 + br, -6, -166 + br, -16, -166 + br]); x.fill();
    // đai lưng
    rr(x, -82, -30, 162, 26, 8); x.fillStyle = lin(x, 0, -30, 0, -4, [0, '#6a4a2a', 1, '#2a1a0e']); x.fill(); stroke(x, 2.4);
    rr(x, -16, -32, 32, 30, 6); x.fillStyle = lin(x, 0, -32, 0, -2, [0, '#ffe680', 1, '#a87a10']); x.fill(); stroke(x, 2);
    // râu đỏ cam bện
    x.beginPath(); x.moveTo(-44, -272 + br); x.quadraticCurveTo(-60, -210 + br, -26, -170 + br); x.lineTo(-14, -136 + br); x.lineTo(-2, -170 + br); x.quadraticCurveTo(30, -206 + br, 30, -272 + br); x.closePath();
    x.fillStyle = lin(x, 0, -272, 0, -136, [0, '#ff9a3a', 0.6, '#d8601a', 1, '#8a3a0a']); x.fill(); stroke(x, 2.6);
    rr(x, -20, -158 + br, 12, 12, 3); x.fillStyle = '#c8ccd2'; x.fill(); stroke(x, 1.4);
    // đầu
    x.save(); x.translate(-8, -302 + br);
    ell(x, 0, 0, 38, 44); x.fillStyle = rad(x, 0, 0, 2, 46, [0, TS[0], 0.7, TS[1], 1, TS[2]], -10, -14); x.fill(); stroke(x, 3);
    // tóc vàng dài bay ra sau (bên phải)
    x.beginPath(); x.moveTo(30, -30); x.quadraticCurveTo(80, -20, 92 + Math.sin(t * 3) * 10, 40); x.quadraticCurveTo(66, 10, 40, 30); x.closePath(); x.fillStyle = lin(x, 30, 0, 92, 0, [0, '#ffd860', 1, '#c8901a']); x.fill(); stroke(x, 2.4);
    // mắt trắng phát sáng sét
    x.shadowColor = '#a8c8ff'; x.shadowBlur = 20; x.fillStyle = '#ffffff'; ell(x, -18, -4, 8, 5); x.fill(); ell(x, 12, -2, 8, 5); x.fill(); x.shadowBlur = 0;
    x.fillStyle = '#ff8a3a'; poly(x, [-30, -14, -6, -10, -4, -18, -28, -22]); x.fill(); poly(x, [2, -10, 26, -14, 26, -22, 4, -18]); x.fill();
    x.beginPath(); x.moveTo(-4, 4); x.quadraticCurveTo(-10, 16, -2, 18); stroke(x, 2.2, 'rgba(110,50,20,0.7)');
    x.beginPath(); x.moveTo(-26, 28); x.quadraticCurveTo(-6, 18, 0, 26); x.quadraticCurveTo(6, 18, 24, 26); x.quadraticCurveTo(0, 34, -26, 28); x.closePath(); x.fillStyle = '#e86a1a'; x.fill();
    // mũ giáp bạc có cánh
    x.beginPath(); x.moveTo(-40, -6); x.quadraticCurveTo(-42, -56, 0, -60); x.quadraticCurveTo(42, -56, 40, -6); x.lineTo(28, -10); x.quadraticCurveTo(0, -24, -28, -10); x.closePath();
    x.fillStyle = lin(x, 0, -60, 0, -6, [0, '#ffffff', 0.4, '#c8ced8', 1, '#6a727e']); x.fill(); stroke(x, 2.8);
    rr(x, -4, -60, 8, 50, 3); x.fillStyle = '#ffd640'; x.fill(); stroke(x, 1.4);
    for (var wg = -1; wg <= 1; wg += 2) {
      x.save(); x.translate(wg * 38, -30); x.scale(wg, 1); x.rotate(-0.3 + Math.sin(t * 4) * 0.05);
      for (var f = 0; f < 4; f += 1) { x.beginPath(); x.moveTo(0, 6 - f * 8); x.quadraticCurveTo(30 + f * 6, -10 - f * 12, 50 - f * 4, -30 - f * 14); x.quadraticCurveTo(26, -4 - f * 10, 0, 14 - f * 8); x.closePath(); x.fillStyle = lin(x, 0, 0, 50, -40, [0, '#ffffff', 1, '#b8c4d4']); x.fill(); stroke(x, 1.8); }
      x.restore();
    }
    x.restore();
    // tay trước chỉ xuống trái phóng sét
    x.save(); x.translate(-70, -226 + br);
    x.lineCap = 'round'; x.lineWidth = 40; x.strokeStyle = OL; x.beginPath(); x.moveTo(0, 0); x.lineTo(-58, 30); x.lineTo(-118, 50); x.stroke(); x.lineWidth = 34; x.strokeStyle = TS[1]; x.stroke();
    muscle(x, -28, 14, 30, 18, -0.4, TS[0], TS[1], TS[2]);
    ell(x, -130, 54, 22, 20); x.fillStyle = TS[1]; x.fill(); stroke(x, 3);
    glow(x, -138, 58, 70 + Math.sin(t * 10) * 10, 'rgba(190,210,255,A)', 0.7);
    x.restore();
    x.restore();
    return { handX: px + (-70 - 138) * s, handY: py + (-226 + br + 58) * s, hamX: px + (56 + 26) * s, hamY: py + (-236 + br - 150 - 44) * s };
  };
  // tia sét gấp khúc từ (x0,y0) tới (x1,y1), có nhánh
  A.bolt = function (x, x0, y0, x1, y1, w, seed, col) {
    var R = rng(seed || 7), pts = [[x0, y0]], n = 9;
    for (var i = 1; i < n; i += 1) { var k = i / n; pts.push([x0 + (x1 - x0) * k + (R() - 0.5) * 70, y0 + (y1 - y0) * k + (R() - 0.5) * 20]); }
    pts.push([x1, y1]);
    function path(ps) { x.beginPath(); x.moveTo(ps[0][0], ps[0][1]); for (var j = 1; j < ps.length; j += 1) x.lineTo(ps[j][0], ps[j][1]); }
    x.save(); x.lineCap = 'round'; x.lineJoin = 'round'; x.globalCompositeOperation = 'lighter';
    path(pts); x.lineWidth = w * 5; x.strokeStyle = col || 'rgba(120,140,255,0.25)'; x.stroke();
    x.lineWidth = w * 2.2; x.strokeStyle = 'rgba(170,200,255,0.6)'; x.stroke();
    x.lineWidth = w; x.strokeStyle = '#ffffff'; x.stroke();
    // nhánh
    for (var b = 2; b < n - 1; b += 3) {
      var bx = pts[b][0], by = pts[b][1], br2 = [[bx, by]];
      for (var q = 1; q < 4; q += 1) br2.push([bx + (R() - 0.3) * 60 * q, by + R() * 40 * q]);
      path(br2); x.lineWidth = w * 1.6; x.strokeStyle = 'rgba(170,200,255,0.5)'; x.stroke(); x.lineWidth = w * 0.5; x.strokeStyle = '#ffffff'; x.stroke();
    }
    x.restore();
  };
  // mây giông (đám) — gốc = tâm, rộng w
  A.stormCloud = function (x, cx, cy, w, t, lit) {
    var R = rng(Math.round(cx * 7 + cy) | 0);
    for (var i = 0; i < 9; i += 1) {
      var ox = (R() - 0.5) * w, oy = (R() - 0.5) * w * 0.22, r = w * (0.16 + R() * 0.14);
      ell(x, cx + ox + Math.sin(t * 0.5 + i) * 6, cy + oy, r * 1.3, r);
      x.fillStyle = rad(x, cx + ox, cy + oy - r * 0.3, 1, r * 1.3, [0, lit ? 'rgba(170,170,220,0.95)' : 'rgba(92,96,120,0.95)', 0.6, 'rgba(52,54,74,0.95)', 1, 'rgba(30,30,44,0.85)']); x.fill();
    }
  };

  // ======================================================== CẢNH NỀN v2 ==
  var TW = 2160, TH = 640;
  A.TILE_W = TW; A.TILE_H = TH;
  function wrap(fn) { return function (c, X0) { var r = Array.prototype.slice.call(arguments, 2); fn.apply(null, [c, X0].concat(r)); if (X0 < 300) fn.apply(null, [c, X0 + TW].concat(r)); if (X0 > TW - 300) fn.apply(null, [c, X0 - TW].concat(r)); }; }
  var bldg = wrap(function (c, X0, w, h, col, win, R0) {
    var R = rng(Math.round(((X0 % TW) + TW) % TW) * 13 + 7), top = TH - h;
    c.fillStyle = col; c.fillRect(X0, top, w, h);
    if (R() < 0.35) { c.fillRect(X0 + w * 0.3, top - 30, w * 0.4, 30); }
    if (R() < 0.2) { c.fillRect(X0 + w * 0.48, top - 80, 3, 50); }
    if (win) {
      var cols = Math.max(2, Math.floor(w / 16)), rows = Math.floor(h / 22);
      for (var i = 0; i < cols; i += 1) for (var j = 0; j < rows; j += 1) {
        if (R() > win[1]) continue;
        c.fillStyle = win[0][Math.floor(R() * win[0].length)];
        c.fillRect(X0 + 5 + i * (w - 8) / cols, top + 10 + j * 22, Math.max(3, (w - 8) / cols - 6), 10);
      }
    }
  });
  // 1. Thành phố hoàng hôn
  function bgSunset(far, mid) {
    var R = rng(101), x = far.getContext('2d'), X0;
    for (X0 = 0; X0 < TW; X0 += 40 + R() * 60) bldg(x, X0, 40 + R() * 70, 140 + R() * 260, '#6a2a6a', [['#ffb050', '#ffd27a'], 0.18], R);
    x.fillStyle = lin(x, 0, TH - 200, 0, TH, [0, 'rgba(255,120,90,0)', 1, 'rgba(255,120,90,0.35)']); x.fillRect(0, TH - 200, TW, 200);
    var y = mid.getContext('2d');
    for (X0 = 0; X0 < TW; X0 += 90 + R() * 120) bldg(y, X0, 80 + R() * 110, 120 + R() * 220, '#2a1030', [['#ffcf6a', '#ffe8a0', '#ff9a4a'], 0.32], R);
    // tháp nước + cột điện
    for (X0 = 200; X0 < TW; X0 += 700) { y.fillStyle = '#1a0a20'; y.fillRect(X0, TH - 330, 6, 120); y.fillRect(X0 + 50, TH - 330, 6, 120); rr(y, X0 - 14, TH - 400, 84, 70, 10); y.fill(); poly(y, [X0 - 18, TH - 400, X0 + 28, TH - 440, X0 + 74, TH - 400]); y.fill(); }
  }
  // 2. Đêm neon
  var NEON = ['#ff3ad8', '#3af0ff', '#ffe23a', '#7a5aff', '#3aff8a'];
  var NEON_TXT = ['ZOMBIE', 'BAR', '24H', 'HOTEL', 'CAFE', 'GAME', 'LIVE', 'PIZZA'];
  function neonSign(c, X0, Y0, txt, col) {
    c.save(); c.font = "900 30px 'ZvdLilita', sans-serif"; c.textBaseline = 'middle';
    var w = c.measureText(txt).width + 26;
    rr(c, X0, Y0, w, 46, 8); c.fillStyle = 'rgba(10,6,24,0.92)'; c.fill();
    c.shadowColor = col; c.shadowBlur = 18; c.lineWidth = 3; c.strokeStyle = col; c.stroke();
    c.fillStyle = '#ffffff'; c.fillText(txt, X0 + 13, Y0 + 24); c.fillStyle = col; c.globalAlpha = 0.6; c.fillText(txt, X0 + 13, Y0 + 24);
    c.restore();
  }
  function bgNeon(far, mid) {
    var R = rng(202), x = far.getContext('2d'), X0;
    for (X0 = 0; X0 < TW; X0 += 36 + R() * 50) bldg(x, X0, 40 + R() * 60, 180 + R() * 320, '#1a1440', [['#7a8aff', '#ff7ae8', '#ffe6a0'], 0.3], R);
    var y = mid.getContext('2d');
    for (X0 = 0; X0 < TW; X0 += 110 + R() * 110) {
      var w = 90 + R() * 100, h = 140 + R() * 240;
      bldg(y, X0, w, h, '#0e0a26', [['#5a6aff', '#ffd27a', '#ff6ad8'], 0.28], R);
      if (R() < 0.75) neonSign(y, X0 + 8, TH - h + 20 + R() * Math.max(10, h - 120), NEON_TXT[Math.floor(R() * NEON_TXT.length)], NEON[Math.floor(R() * NEON.length)]);
    }
  }
  // 3. Nghĩa địa trăng tròn
  function deadTree(c, X0, Y0, h, R) {
    c.strokeStyle = '#120a1e'; c.lineCap = 'round';
    function br(x0, y0, a, len, w, d) { if (d > 5 || len < 8) return; var x1 = x0 + Math.cos(a) * len, y1 = y0 + Math.sin(a) * len; c.lineWidth = w; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); br(x1, y1, a - 0.4 - R() * 0.3, len * 0.72, w * 0.68, d + 1); br(x1, y1, a + 0.35 + R() * 0.3, len * 0.66, w * 0.66, d + 1); }
    br(X0, Y0, -Math.PI / 2, h * 0.38, h * 0.07, 0);
  }
  function bgGrave(far, mid) {
    var R = rng(303), x = far.getContext('2d'), X0;
    x.fillStyle = '#2a1a48'; x.beginPath(); x.moveTo(0, TH); for (X0 = 0; X0 <= TW; X0 += 30) x.lineTo(X0, TH - 180 - Math.sin(X0 / 260) * 60 - Math.sin(X0 / 90) * 12); x.lineTo(TW, TH); x.closePath(); x.fill();
    // lâu đài ma
    for (X0 = 500; X0 < TW; X0 += 1100) {
      x.fillStyle = '#1c1032'; x.fillRect(X0, TH - 420, 220, 240); x.fillRect(X0 - 40, TH - 470, 60, 290); x.fillRect(X0 + 200, TH - 500, 60, 320);
      poly(x, [X0 - 48, TH - 470, X0 - 10, TH - 560, X0 + 28, TH - 470]); x.fill(); poly(x, [X0 + 192, TH - 500, X0 + 230, TH - 600, X0 + 268, TH - 500]); x.fill();
      x.fillStyle = '#ffd86a'; for (var wd = 0; wd < 6; wd += 1) if (R() < 0.6) x.fillRect(X0 + 20 + (wd % 3) * 70, TH - 390 + Math.floor(wd / 3) * 70, 16, 26);
    }
    var y = mid.getContext('2d');
    y.fillStyle = '#160c26'; y.beginPath(); y.moveTo(0, TH); for (X0 = 0; X0 <= TW; X0 += 30) y.lineTo(X0, TH - 70 - Math.sin(X0 / 180) * 16); y.lineTo(TW, TH); y.closePath(); y.fill();
    for (X0 = 60; X0 < TW; X0 += 260 + R() * 260) deadTree(y, X0, TH - 60, 260 + R() * 160, R);
    for (X0 = 20; X0 < TW; X0 += 70 + R() * 90) {
      var hh = 40 + R() * 40, ww = 30 + R() * 16; y.fillStyle = '#3a2a5a';
      if (R() < 0.5) { rr(y, X0, TH - 60 - hh, ww, hh + 10, ww / 2); y.fill(); } else { y.fillRect(X0 + ww / 2 - 5, TH - 60 - hh - 10, 10, hh + 20); y.fillRect(X0, TH - 60 - hh + 6, ww, 9); }
    }
    // hàng rào sắt
    y.strokeStyle = '#0c0616'; y.lineWidth = 4;
    for (X0 = 0; X0 < TW; X0 += 22) { y.beginPath(); y.moveTo(X0, TH - 40); y.lineTo(X0, TH - 100); y.stroke(); poly(y, [X0 - 5, TH - 100, X0, TH - 112, X0 + 5, TH - 100]); y.fillStyle = '#0c0616'; y.fill(); }
    y.fillRect(0, TH - 92, TW, 5); y.fillRect(0, TH - 56, TW, 5);
  }
  // 4. Bãi biển nhiệt đới
  function palm(c, X0, Y0, h, lean) {
    c.lineCap = 'round';
    for (var i = 0; i < 12; i += 1) { var k = i / 12, k2 = (i + 1) / 12; c.strokeStyle = i % 2 ? '#8a5a2a' : '#a8743a'; c.lineWidth = 18 - i * 0.8; c.beginPath(); c.moveTo(X0 + lean * k * k * h, Y0 - k * h); c.lineTo(X0 + lean * k2 * k2 * h, Y0 - k2 * h); c.stroke(); }
    var tx = X0 + lean * h, ty = Y0 - h;
    for (var f = 0; f < 7; f += 1) {
      var a = -Math.PI / 2 + (f - 3) * 0.55, ex = tx + Math.cos(a) * 130, ey = ty + Math.sin(a) * 50 + 60;
      c.beginPath(); c.moveTo(tx, ty); c.quadraticCurveTo((tx + ex) / 2, ty - 60, ex, ey); c.quadraticCurveTo((tx + ex) / 2, ty - 20, tx, ty);
      c.fillStyle = f % 2 ? '#2ea83a' : '#1f8a30'; c.fill();
    }
    c.fillStyle = '#6a4a1a'; ell(c, tx - 8, ty + 8, 9, 9); c.fill(); ell(c, tx + 8, ty + 10, 9, 9); c.fill();
  }
  function bgBeach(far, mid) {
    var R = rng(404), x = far.getContext('2d'), X0;
    // biển xa + đảo
    x.fillStyle = lin(x, 0, TH - 220, 0, TH, [0, '#1ab0d8', 1, '#0a7aaa']); x.fillRect(0, TH - 220, TW, 220);
    for (X0 = 300; X0 < TW; X0 += 900) { x.fillStyle = '#2a8a5a'; x.beginPath(); x.ellipse(X0, TH - 220, 180, 50, 0, Math.PI, TAU); x.fill(); palm(x, X0 - 40, TH - 260, 90, 0.3); palm(x, X0 + 50, TH - 250, 70, -0.3); }
    x.fillStyle = 'rgba(255,255,255,0.55)'; for (var g = 0; g < 80; g += 1) x.fillRect(R() * TW, TH - 200 + R() * 180, 20 + R() * 30, 2);
    var y = mid.getContext('2d');
    y.fillStyle = lin(y, 0, TH - 110, 0, TH, [0, '#ffe2a0', 1, '#e8b860']); y.beginPath(); y.moveTo(0, TH); for (X0 = 0; X0 <= TW; X0 += 30) y.lineTo(X0, TH - 70 - Math.sin(X0 / 300) * 20); y.lineTo(TW, TH); y.closePath(); y.fill();
    for (X0 = 40; X0 < TW; X0 += 300 + R() * 300) palm(y, X0, TH - 50, 260 + R() * 100, (R() - 0.5) * 0.8);
    // chòi tranh
    for (X0 = 520; X0 < TW; X0 += 980) { y.fillStyle = '#8a5a2a'; y.fillRect(X0, TH - 180, 8, 120); y.fillRect(X0 + 120, TH - 180, 8, 120); poly(y, [X0 - 30, TH - 170, X0 + 64, TH - 250, X0 + 158, TH - 170]); y.fillStyle = '#d8a84a'; y.fill(); }
    // phao + ô dù
    for (X0 = 900; X0 < TW; X0 += 1200) { y.strokeStyle = '#ffffff'; y.lineWidth = 5; y.beginPath(); y.moveTo(X0, TH - 60); y.lineTo(X0 - 10, TH - 200); y.stroke(); y.beginPath(); y.moveTo(X0 - 90, TH - 190); y.quadraticCurveTo(X0 - 10, TH - 260, X0 + 70, TH - 200); y.closePath(); y.fillStyle = '#ff4a5a'; y.fill(); }
  }
  // 5. Núi lửa
  function bgVolcano(far, mid) {
    var R = rng(505), x = far.getContext('2d'), X0;
    for (X0 = 400; X0 < TW + 400; X0 += 1080) {
      var vx = X0 % TW;
      [vx, vx - TW, vx + TW].forEach(function (cx) {
        x.beginPath(); x.moveTo(cx - 520, TH); x.lineTo(cx - 90, TH - 470); x.quadraticCurveTo(cx, TH - 490, cx + 90, TH - 470); x.lineTo(cx + 520, TH); x.closePath();
        x.fillStyle = lin(x, 0, TH - 480, 0, TH, [0, '#3a1a14', 1, '#140806']); x.fill();
        // dòng dung nham
        x.strokeStyle = '#ff5a10'; x.lineWidth = 7; x.shadowColor = '#ff7a20'; x.shadowBlur = 16;
        for (var f = 0; f < 3; f += 1) { x.beginPath(); x.moveTo(cx - 40 + f * 40, TH - 474); var lx = cx - 40 + f * 40, ly = TH - 474; for (var s2 = 0; s2 < 8; s2 += 1) { lx += (f - 1) * 22 + (R() - 0.5) * 30; ly += 50; x.lineTo(lx, ly); } x.stroke(); }
        x.shadowBlur = 0;
      });
    }
    var y = mid.getContext('2d');
    y.fillStyle = '#100604'; y.beginPath(); y.moveTo(0, TH); for (X0 = 0; X0 <= TW; X0 += 26) y.lineTo(X0, TH - 80 - Math.abs(Math.sin(X0 / 120)) * 60 - R() * 20); y.lineTo(TW, TH); y.closePath(); y.fill();
    y.shadowColor = '#ff6a10'; y.shadowBlur = 20;
    for (X0 = 100; X0 < TW; X0 += 300 + R() * 200) { ell(y, X0, TH - 40, 80, 14); y.fillStyle = lin(y, 0, TH - 54, 0, TH - 26, [0, '#ffe24a', 1, '#ff4a0a']); y.fill(); }
    y.shadowBlur = 0;
  }
  // 6. Cực quang tuyết
  function bgAurora(far, mid) {
    var R = rng(606), x = far.getContext('2d'), X0;
    function peak(c, cx, w, h, col) {
      c.beginPath(); c.moveTo(cx - w / 2, TH); c.lineTo(cx - w * 0.1, TH - h * 0.92); c.lineTo(cx, TH - h); c.lineTo(cx + w * 0.12, TH - h * 0.9); c.lineTo(cx + w / 2, TH); c.closePath();
      c.fillStyle = lin(c, cx - w / 2, 0, cx + w / 2, 0, [0, shade(col, 0.15), 0.5, col, 1, shade(col, -0.3)]); c.fill();
      c.beginPath(); c.moveTo(cx - w * 0.18, TH - h * 0.66); c.lineTo(cx - w * 0.1, TH - h * 0.92); c.lineTo(cx, TH - h); c.lineTo(cx + w * 0.12, TH - h * 0.9); c.lineTo(cx + w * 0.2, TH - h * 0.64); c.lineTo(cx + w * 0.06, TH - h * 0.72); c.lineTo(cx - w * 0.04, TH - h * 0.6); c.closePath(); c.fillStyle = '#e8f2ff'; c.fill();
    }
    var pk = wrap(function (c, cx, w, h) { peak(c, cx, w, h, '#2a4a78'); });
    for (X0 = 0; X0 < TW; X0 += 200 + R() * 200) pk(x, X0, 420 + R() * 260, 300 + R() * 200);
    var y = mid.getContext('2d');
    y.fillStyle = '#dce8f6'; y.beginPath(); y.moveTo(0, TH); for (X0 = 0; X0 <= TW; X0 += 30) y.lineTo(X0, TH - 70 - Math.sin(X0 / 260) * 24); y.lineTo(TW, TH); y.closePath(); y.fill();
    var pine = wrap(function (c, cx, h) {
      c.fillStyle = '#3a2a1a'; c.fillRect(cx - 5, TH - 76, 10, 24);
      for (var i = 0; i < 4; i += 1) { var ww = h * (0.46 - i * 0.09), yy = TH - 70 - i * h * 0.2; poly(c, [cx - ww, yy, cx, yy - h * 0.34, cx + ww, yy]); c.fillStyle = i % 2 ? '#123a2a' : '#0e3024'; c.fill(); poly(c, [cx - ww * 0.6, yy - h * 0.12, cx, yy - h * 0.34, cx + ww * 0.6, yy - h * 0.12]); c.fillStyle = '#f2f8ff'; c.fill(); }
    });
    for (X0 = 30; X0 < TW; X0 += 70 + R() * 180) pine(y, X0, 110 + R() * 110);
  }
  var BIOMES = [
    { key: 'sunset', sky: ['#24164e', '#7a2a6e', '#e8504a', '#ffb46a'], fn: bgSunset, sun: { c: '#ffe08a', y: 0.86 } },
    { key: 'neon', sky: ['#05031a', '#140838', '#3a0e5a', '#6a1a6a'], fn: bgNeon, stars: 1, moon: 1 },
    { key: 'grave', sky: ['#0a0418', '#24103e', '#4a1e5e', '#7a3a6e'], fn: bgGrave, stars: 1, bigMoon: 1, bats: 1, fog: 1 },
    { key: 'beach', sky: ['#1a78e0', '#3aa8f0', '#8ad8f8', '#d8f4ff'], fn: bgBeach, sun: { c: '#fff6c0', y: 0.3, rays: 1 }, gulls: 1 },
    { key: 'volcano', sky: ['#0e0404', '#3a0a06', '#8a1e0a', '#e0581a'], fn: bgVolcano, embers: 1 },
    { key: 'aurora', sky: ['#020a1e', '#06203e', '#0c3a5a', '#2a6a7a'], fn: bgAurora, stars: 1, aurora: 1, snow: 1 }
  ];
  A.BIOMES = BIOMES;
  var cache = {};
  A.biome = function (i) {
    var b = BIOMES[((i % BIOMES.length) + BIOMES.length) % BIOMES.length];
    if (!cache[b.key]) {
      var far = mk(TW, TH), mid = mk(TW, TH);
      try { b.fn(far, mid); } catch (e) { console.warn('bg', b.key, e); }
      cache[b.key] = { far: far, mid: mid, sky: b.sky, key: b.key, def: b };
    }
    return cache[b.key];
  };
  A.biomeReset = function () { cache = {}; };
  // hiệu ứng trời động cho từng cảnh (vẽ theo toạ độ màn hình, sau nền trời, trước lớp xa)
  A.skyFx = function (x, b, t, W, top, bottom, a) {
    var d = b.def; x.save(); x.globalAlpha = a;
    if (d.stars) { var R = rng(9); for (var i = 0; i < 90; i += 1) { var sx = R() * W, sy = top + R() * (bottom - top) * 0.65, tw = 0.4 + 0.6 * Math.abs(Math.sin(t * (1 + R() * 2) + i)); x.fillStyle = 'rgba(255,255,255,' + tw * 0.9 + ')'; x.fillRect(sx, sy, R() < 0.15 ? 3 : 2, R() < 0.15 ? 3 : 2); } }
    if (d.aurora) {
      x.globalCompositeOperation = 'lighter';
      for (var ab = 0; ab < 3; ab += 1) {
        x.beginPath();
        for (var ax = -40; ax <= W + 40; ax += 20) { var ay = top + 180 + ab * 60 + Math.sin(ax / 180 + t * 0.6 + ab) * 50 + Math.sin(ax / 70 - t * 0.9) * 14; if (ax === -40) x.moveTo(ax, ay); else x.lineTo(ax, ay); }
        for (var ax2 = W + 40; ax2 >= -40; ax2 -= 20) { var ay2 = top + 180 + ab * 60 + Math.sin(ax2 / 180 + t * 0.6 + ab) * 50 + Math.sin(ax2 / 70 - t * 0.9) * 14 - 150 - Math.sin(ax2 / 120 + t) * 40; x.lineTo(ax2, ay2); }
        x.closePath(); x.fillStyle = lin(x, 0, top + 40, 0, top + 360, [0, 'rgba(160,80,255,0)', 0.5, ab === 1 ? 'rgba(160,90,255,0.22)' : 'rgba(60,255,170,0.22)', 1, 'rgba(60,255,170,0)']); x.fill();
      }
      x.globalCompositeOperation = 'source-over';
    }
    if (d.sun) {
      var sy2 = top + (bottom - top) * d.sun.y, sx2 = W * 0.72;
      if (d.sun.rays) { x.save(); x.globalCompositeOperation = 'lighter'; for (var r0 = 0; r0 < 16; r0 += 1) { var an = r0 / 16 * TAU + t * 0.1; x.beginPath(); x.moveTo(sx2, sy2); x.lineTo(sx2 + Math.cos(an - 0.05) * 700, sy2 + Math.sin(an - 0.05) * 700); x.lineTo(sx2 + Math.cos(an + 0.05) * 700, sy2 + Math.sin(an + 0.05) * 700); x.closePath(); x.fillStyle = 'rgba(255,250,210,0.07)'; x.fill(); } x.restore(); }
      glow(x, sx2, sy2, 260 + Math.sin(t) * 10, 'rgba(255,200,120,A)', 0.55);
      ell(x, sx2, sy2, 90, 90); x.fillStyle = rad(x, sx2, sy2, 10, 90, [0, '#ffffff', 0.4, d.sun.c, 1, shade(d.sun.c, -0.15)]); x.fill();
    }
    if (d.moon || d.bigMoon) {
      var mr = d.bigMoon ? 140 : 60, mx = W * (d.bigMoon ? 0.68 : 0.8), my = top + (d.bigMoon ? 230 : 140);
      glow(x, mx, my, mr * 2.6, 'rgba(220,200,255,A)', 0.4);
      ell(x, mx, my, mr, mr); x.fillStyle = rad(x, mx, my, 2, mr, [0, '#fffbe8', 0.7, '#f2e8c8', 1, '#d8c8a0'], mx - mr * 0.3, my - mr * 0.3); x.fill();
      x.fillStyle = 'rgba(180,160,120,0.35)'; ell(x, mx - mr * 0.3, my - mr * 0.1, mr * 0.18, mr * 0.15); x.fill(); ell(x, mx + mr * 0.25, my + mr * 0.3, mr * 0.12, mr * 0.1); x.fill(); ell(x, mx + mr * 0.1, my - mr * 0.4, mr * 0.09, mr * 0.08); x.fill();
    }
    if (d.bats) {
      x.fillStyle = '#0a0412';
      for (var bt = 0; bt < 7; bt += 1) {
        var bx = ((bt * 233 + t * (60 + bt * 9)) % (W + 200)) - 100, by = top + 120 + (bt * 71) % 260 + Math.sin(t * 2 + bt) * 30, fl = Math.sin(t * 14 + bt) * 0.6;
        x.save(); x.translate(bx, by); x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(-14, -12 * fl - 4, -26, -2 * fl); x.quadraticCurveTo(-14, 2, 0, 4); x.quadraticCurveTo(14, 2, 26, -2 * fl); x.quadraticCurveTo(14, -12 * fl - 4, 0, 0); x.fill(); ell(x, 0, 1, 4, 5); x.fill(); x.restore();
      }
    }
    if (d.gulls) {
      x.strokeStyle = 'rgba(40,50,70,0.8)'; x.lineWidth = 3;
      for (var gl = 0; gl < 5; gl += 1) { var gx = ((gl * 311 + t * (40 + gl * 7)) % (W + 200)) - 100, gy = top + 160 + (gl * 97) % 220, f2 = Math.sin(t * 6 + gl) * 8; x.beginPath(); x.moveTo(gx - 18, gy - f2); x.quadraticCurveTo(gx - 8, gy - 10, gx, gy); x.quadraticCurveTo(gx + 8, gy - 10, gx + 18, gy - f2); x.stroke(); }
    }
    if (d.key === 'sunset' || d.key === 'beach') {   // mây trôi
      for (var cl = 0; cl < 5; cl += 1) {
        var cx = ((cl * 420 - t * 14) % (W + 600) + W + 600) % (W + 600) - 300, cy = top + 120 + (cl * 83) % 220;
        x.fillStyle = d.key === 'sunset' ? 'rgba(255,170,150,0.55)' : 'rgba(255,255,255,0.85)';
        ell(x, cx, cy, 110, 28); x.fill(); ell(x, cx + 60, cy - 18, 70, 32); x.fill(); ell(x, cx - 60, cy - 8, 60, 24); x.fill();
      }
    }
    if (d.key === 'neon') {   // đèn rọi quét
      x.globalCompositeOperation = 'lighter';
      for (var sl = 0; sl < 3; sl += 1) { var an2 = -Math.PI / 2 + Math.sin(t * 0.5 + sl * 2) * 0.6, ox = W * (0.2 + sl * 0.3), oy = bottom - 120; x.beginPath(); x.moveTo(ox, oy); x.lineTo(ox + Math.cos(an2 - 0.05) * 900, oy + Math.sin(an2 - 0.05) * 900); x.lineTo(ox + Math.cos(an2 + 0.05) * 900, oy + Math.sin(an2 + 0.05) * 900); x.closePath(); x.fillStyle = lin(x, ox, oy, ox + Math.cos(an2) * 900, oy + Math.sin(an2) * 900, [0, 'rgba(200,160,255,0.22)', 1, 'rgba(200,160,255,0)']); x.fill(); }
      x.globalCompositeOperation = 'source-over';
    }
    if (d.key === 'volcano') {   // khói núi lửa
      for (var sm = 0; sm < 6; sm += 1) { var k = ((t * 0.08 + sm / 6) % 1); ell(x, W * 0.3 + Math.sin(sm) * 40 + k * 120, bottom - 360 - k * 300, 60 + k * 120, 40 + k * 80); x.fillStyle = 'rgba(40,20,18,' + (0.5 * (1 - k)) + ')'; x.fill(); }
    }
    x.restore();
  };
  // hạt trước cảnh (đom đóm, than hồng, tuyết, sương) — vẽ đè lên lớp giữa
  A.frontFx = function (x, b, t, W, top, bottom, a) {
    var d = b.def; x.save(); x.globalAlpha = a;
    if (d.embers) { x.globalCompositeOperation = 'lighter'; for (var i = 0; i < 40; i += 1) { var k = ((t * 0.12 + i * 0.137) % 1), ex = (i * 97.3 + Math.sin(t + i) * 30) % W, ey = bottom - k * (bottom - top); x.fillStyle = 'rgba(255,' + Math.round(140 + 80 * (1 - k)) + ',40,' + (1 - k) + ')'; ell(x, ex, ey, 3, 3); x.fill(); } }
    if (d.snow) { x.fillStyle = 'rgba(255,255,255,0.85)'; for (var j = 0; j < 70; j += 1) { var sx = ((j * 61.7 + Math.sin(t * 0.8 + j) * 30 + t * 20) % W + W) % W, sy = top + ((j * 131.3 + t * 70) % (bottom - top)); ell(x, sx, sy, 2.4, 2.4); x.fill(); } }
    if (d.fog) { for (var f = 0; f < 6; f += 1) { var fx = ((f * 260 + t * 20) % (W + 500)) - 250; x.fillStyle = rad(x, fx, bottom - 160, 10, 260, [0, 'rgba(200,180,230,0.22)', 1, 'rgba(200,180,230,0)']); ell(x, fx, bottom - 160, 260, 70); x.fill(); } }
    if (d.key === 'grave') { x.globalCompositeOperation = 'lighter'; for (var ff = 0; ff < 18; ff += 1) { var fx2 = (ff * 157 + Math.sin(t * 0.7 + ff) * 60) % W, fy2 = bottom - 260 + Math.sin(t * 1.3 + ff * 2) * 80; x.fillStyle = rad(x, fx2, fy2, 0, 12, [0, 'rgba(200,255,120,' + (0.5 + 0.5 * Math.sin(t * 4 + ff)) + ')', 1, 'rgba(200,255,120,0)']); ell(x, fx2, fy2, 12, 12); x.fill(); } }
    x.restore();
  };

  // ======================================================== TẦNG ĐẤT ==
  var dirt = null;
  A.dirt = function () {
    if (dirt) return dirt;
    var W2 = 1080, H2 = 900, c = mk(W2, H2), x = c.getContext('2d'), R = rng(77);
    x.fillStyle = lin(x, 0, 0, 0, H2, [0, '#7a5232', 0.12, '#5e3c22', 0.4, '#45291a', 0.75, '#2e1a10', 1, '#1a0e08']); x.fillRect(0, 0, W2, H2);
    // vân đất (lớp)
    for (var l = 0; l < 5; l += 1) { var ly = 90 + l * 150; x.beginPath(); x.moveTo(0, ly); for (var X0 = 0; X0 <= W2; X0 += 40) x.lineTo(X0, ly + Math.sin(X0 / 90 + l) * 12 + Math.sin(X0 / 37) * 4); x.lineWidth = 6; x.strokeStyle = 'rgba(20,10,4,0.25)'; x.stroke(); x.lineWidth = 2; x.strokeStyle = 'rgba(160,110,70,0.15)'; x.translate(0, 4); x.stroke(); x.translate(0, -4); }
    // sỏi đá
    for (var i = 0; i < 140; i += 1) { var px = R() * W2, py = 20 + R() * (H2 - 40), r = 3 + R() * 10; ell(x, px, py, r * 1.3, r, R()); x.fillStyle = rad(x, px, py, 1, r * 1.3, [0, 'rgba(170,140,110,0.7)', 1, 'rgba(70,50,36,0.7)'], px - r * 0.4, py - r * 0.4); x.fill(); }
    // rễ cây
    x.strokeStyle = 'rgba(40,24,12,0.6)'; x.lineCap = 'round';
    for (var k = 0; k < 9; k += 1) { var sx = R() * W2, sy = 0; x.lineWidth = 5; x.beginPath(); x.moveTo(sx, sy); for (var j = 0; j < 6; j += 1) { sx += (R() - 0.5) * 40; sy += 14 + R() * 20; x.lineTo(sx, sy); x.lineWidth *= 0.8; } x.stroke(); }
    // xương + đầu lâu chôn
    function bone(bx, by, ang) { x.save(); x.translate(bx, by); x.rotate(ang); x.fillStyle = '#e8dcc0'; rr(x, -22, -4, 44, 8, 4); x.fill(); ell(x, -22, -4, 6, 6); x.fill(); ell(x, -22, 4, 6, 6); x.fill(); ell(x, 22, -4, 6, 6); x.fill(); ell(x, 22, 4, 6, 6); x.fill(); x.restore(); }
    for (var b = 0; b < 7; b += 1) bone(80 + b * 150 + R() * 60, 200 + R() * 560, R() * 3);
    for (var sk = 0; sk < 3; sk += 1) { var kx = 150 + sk * 340 + R() * 80, ky = 320 + R() * 420; ell(x, kx, ky, 26, 24); x.fillStyle = '#e8dcc0'; x.fill(); rr(x, kx - 14, ky + 10, 28, 18, 5); x.fill(); x.fillStyle = '#2a1a10'; ell(x, kx - 9, ky - 2, 7, 8); x.fill(); ell(x, kx + 9, ky - 2, 7, 8); x.fill(); poly(x, [kx - 3, ky + 10, kx, ky + 4, kx + 3, ky + 10]); x.fill(); }
    // quan tài + rương báu
    x.save(); x.translate(560, 560); x.rotate(-0.08); poly(x, [-70, -26, -50, -40, 70, -34, 80, 0, 70, 34, -50, 40, -70, 26]); x.fillStyle = lin(x, 0, -40, 0, 40, [0, '#6a3a1e', 1, '#3a1e0e']); x.fill(); x.lineWidth = 3; x.strokeStyle = '#1a0c04'; x.stroke(); x.fillStyle = '#c8a050'; x.fillRect(-20, -6, 40, 6); x.fillRect(-3, -22, 6, 38); x.restore();
    x.save(); x.translate(900, 700); rr(x, -40, -24, 80, 48, 6); x.fillStyle = lin(x, 0, -24, 0, 24, [0, '#8a4a1a', 1, '#4a2208']); x.fill(); x.fillStyle = '#e8b830'; x.fillRect(-40, -6, 80, 6); x.fillRect(-6, -10, 12, 14); x.restore();
    A.glow(x, 900, 690, 60, 'rgba(255,210,80,A)', 0.4);
    // tinh thể phát sáng
    var cry = [[250, 640, '#6af0ff'], [740, 330, '#d06aff'], [1000, 480, '#6aff9a']];
    cry.forEach(function (q) { A.glow(x, q[0], q[1], 60, q[2].replace('#', 'rgba(') && 'rgba(200,240,255,A)', 0.35); for (var m = 0; m < 4; m += 1) { var an = -Math.PI / 2 + (m - 1.5) * 0.4; x.save(); x.translate(q[0], q[1]); x.rotate(an + Math.PI / 2); poly(x, [-7, 0, 0, -30 - m * 6, 7, 0, 0, 8]); x.fillStyle = q[2]; x.globalAlpha = 0.85; x.fill(); x.restore(); } });
    dirt = c;
    return c;
  };
}());
