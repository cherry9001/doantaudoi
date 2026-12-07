/* =========================================================================
   Zombie Về Đích — art2.js: bộ hình bản 2 (đè lên art.js): zombie kiểu hoạt hình vườn-nhà (da xám xanh, vest nâu, cà vạt đỏ,
   hàm trễ, mắt to nhỏ; biến thể nón giao thông / xô sắt / mũ bóng bầu dục / cờ) — tự vẽ, không chép hình game khác.
   Vẽ kiểu tranh vector bóng: viền nâu đậm, đổ khối bằng dải màu, điểm sáng.
   ========================================================================= */
(function () {
  'use strict';
  var A = window.ZVD_ART, U = A.util, TAU = Math.PI * 2;
  var rr = U.rr, ell = U.ell, poly = U.poly, lin = U.lin, rad = U.rad, shade = U.shade;
  var OL = '#2a1d14';   // viền nâu đậm

  function stroke(x, w, c) { x.lineJoin = 'round'; x.lineCap = 'round'; x.lineWidth = w || 2.6; x.strokeStyle = c || OL; x.stroke(); }
  function fillS(x, f, w, c) { x.fillStyle = f; x.fill(); stroke(x, w, c); }
  // chi 2 khúc có viền: điểm đầu, khớp, điểm cuối
  function limb2(x, ax, ay, bx, by, cx, cy, w0, w1, col, col2) {
    x.lineCap = 'round'; x.lineJoin = 'round';
    x.beginPath(); x.moveTo(ax, ay); x.lineTo(bx, by); x.lineTo(cx, cy);
    x.lineWidth = w0 + 5; x.strokeStyle = OL; x.stroke();
    x.lineWidth = w0; x.strokeStyle = col; x.stroke();
    if (col2) { x.beginPath(); x.moveTo(ax - 1, ay - w0 * 0.25); x.lineTo(bx - 1, by - w0 * 0.25); x.lineWidth = w0 * 0.3; x.strokeStyle = col2; x.stroke(); }
  }

  // ============================================================ ZOMBIE ==
  var SKIN = [['#b9c9ad', '#93a78a', '#6d8266'], ['#aec4b0', '#88a08c', '#627a68'], ['#c2cca6', '#9aa782', '#727e5c'], ['#a9bfb6', '#839c93', '#5d766e']];
  A.ZSKIN = SKIN;
  // đầu zombie (gốc = cổ), hướng phải. jaw 0..1 độ há hàm
  function zHead(x, v, t, jaw) {
    var sk = SKIN[(v.skin | 0) % SKIN.length];
    jaw = jaw === undefined ? 0.5 : jaw;
    // tai sau
    ell(x, -22, -34, 8, 11, -0.2); fillS(x, sk[1], 2.4);
    ell(x, -22, -34, 3.5, 5.5, -0.2); x.fillStyle = sk[2]; x.fill();
    // hàm dưới (há)
    var jy = 4 + jaw * 9;
    x.beginPath(); x.moveTo(-6, -14); x.quadraticCurveTo(4, -2 + jy, 26, jy - 4); x.quadraticCurveTo(38, jy - 8, 36, -12); x.lineTo(20, -14); x.closePath();
    x.fillStyle = lin(x, 0, -14, 0, jy, [0, sk[1], 1, sk[2]]); x.fill(); stroke(x, 2.6);
    // lòng miệng
    x.beginPath(); x.moveTo(8, -16); x.quadraticCurveTo(22, -8 + jaw * 6, 34, -14); x.quadraticCurveTo(22, -20, 8, -16); x.closePath(); x.fillStyle = '#3a1418'; x.fill();
    // răng dưới
    x.fillStyle = '#f2ecd2'; rr(x, 22, -15 + jaw * 3, 5, 6, 1.5); x.fill(); stroke(x, 1.2);
    // sọ
    x.beginPath();
    x.moveTo(-14, -14); x.bezierCurveTo(-34, -24, -32, -66, -6, -74); x.bezierCurveTo(18, -82, 40, -64, 40, -40);
    x.bezierCurveTo(41, -30, 38, -20, 34, -16); x.quadraticCurveTo(20, -20, 8, -17); x.quadraticCurveTo(-4, -14, -14, -14); x.closePath();
    x.fillStyle = rad(x, 4, -46, 4, 50, [0, sk[0], 0.62, sk[1], 1, sk[2]], -6, -60); x.fill(); stroke(x, 2.8);
    // nếp nhăn trán + vết khâu
    x.strokeStyle = 'rgba(60,70,50,0.55)'; x.lineWidth = 1.4;
    x.beginPath(); x.moveTo(-2, -62); x.quadraticCurveTo(10, -66, 22, -62); x.moveTo(0, -56); x.quadraticCurveTo(10, -59, 18, -56); x.stroke();
    // tóc lưa thưa
    x.strokeStyle = '#1a1410'; x.lineWidth = 1.8;
    x.beginPath(); x.moveTo(-4, -74); x.quadraticCurveTo(-10, -92, -2, -96); x.moveTo(2, -76); x.quadraticCurveTo(4, -94, 12, -95); x.moveTo(-10, -71); x.quadraticCurveTo(-20, -84, -16, -90); x.stroke();
    // quầng mắt tím
    ell(x, 14, -44, 12, 11); x.fillStyle = 'rgba(110,90,120,0.45)'; x.fill();
    ell(x, 32, -41, 8, 8); x.fillStyle = 'rgba(110,90,120,0.45)'; x.fill();
    // mắt to + mắt nhỏ, con ngươi nhìn lệch
    ell(x, 14, -45, 9.5 * (v.eyeA || 1), 10 * (v.eyeA || 1)); x.fillStyle = rad(x, 14, -45, 1, 10, [0, '#ffffff', 1, '#dcdccc'], 11, -48); x.fill(); stroke(x, 2);
    ell(x, 32, -42, 6 * (v.eyeB || 1), 6.4 * (v.eyeB || 1)); x.fillStyle = rad(x, 32, -42, 1, 7, [0, '#ffffff', 1, '#dcdccc'], 30, -44); x.fill(); stroke(x, 2);
    var lk = v.look || 0;
    ell(x, 16 + lk, -43, 2.4, 2.6); x.fillStyle = '#16100c'; x.fill();
    ell(x, 33 - lk * 0.5, -41, 1.8, 2); x.fill();
    // mũi
    x.beginPath(); x.moveTo(38, -38); x.quadraticCurveTo(44, -32, 38, -28); stroke(x, 2.2);
    // răng trên vẩu
    x.fillStyle = '#f2ecd2'; rr(x, 28, -18, 5, 7, 1.5); x.fill(); stroke(x, 1.2);
    // nước dãi
    if (v.drool) { x.strokeStyle = 'rgba(190,230,240,0.85)'; x.lineWidth = 2; x.beginPath(); x.moveTo(34, -12 + jaw * 4); x.quadraticCurveTo(36, -2 + jaw * 6, 34, 4 + jaw * 6); x.stroke(); }
    // mũ / đồ đội
    zHat(x, v, t);
  }
  function zHat(x, v, t) {
    switch (v.hat) {
      case 'cone':   // nón giao thông
        x.save(); x.translate(4, -70); x.rotate(-0.12);
        x.beginPath(); x.moveTo(-26, 4); x.lineTo(-4, -64); x.quadraticCurveTo(0, -70, 4, -64); x.lineTo(26, 4); x.closePath();
        x.fillStyle = lin(x, -26, 0, 26, 0, [0, '#ff9a3a', 0.45, '#f57a10', 1, '#c4500a']); x.fill(); stroke(x, 2.6);
        x.fillStyle = '#fff4e4'; poly(x, [-17, -24, 17, -24, 13, -36, -13, -36]); x.fill(); poly(x, [-10, -46, 10, -46, 7, -54, -7, -54]); x.fill();
        ell(x, 0, 4, 30, 7); x.fillStyle = '#d8620c'; x.fill(); stroke(x, 2.4);
        x.restore(); break;
      case 'bucket':   // xô sắt
        x.save(); x.translate(6, -66); x.rotate(-0.08);
        x.beginPath(); x.moveTo(-28, 6); x.lineTo(-22, -40); x.lineTo(22, -40); x.lineTo(28, 6); x.closePath();
        x.fillStyle = lin(x, -28, 0, 28, 0, [0, '#8c949e', 0.3, '#d8dee6', 0.5, '#aab2bc', 1, '#5e6670']); x.fill(); stroke(x, 2.6);
        ell(x, 0, -40, 22, 5); x.fillStyle = '#6e7680'; x.fill(); stroke(x, 2);
        x.strokeStyle = 'rgba(60,64,70,0.6)'; x.lineWidth = 1.6; x.beginPath(); x.moveTo(-25, -12); x.lineTo(25, -12); x.stroke();
        x.fillStyle = 'rgba(255,255,255,0.55)'; poly(x, [-14, -34, -9, -34, -12, 0, -17, 0]); x.fill();
        x.beginPath(); x.arc(8, -22, 5, 0, Math.PI); stroke(x, 1.4, 'rgba(60,64,70,0.7)');
        x.restore(); break;
      case 'football':   // mũ bóng bầu dục đỏ
        x.save(); x.translate(6, -46);
        x.beginPath(); x.ellipse(0, 0, 40, 36, 0, Math.PI * 0.9, TAU * 1.03); x.closePath();
        x.fillStyle = rad(x, 0, 0, 3, 42, [0, '#ff6a5a', 0.55, '#d81e1e', 1, '#7a0a0a'], -12, -18); x.fill(); stroke(x, 2.8);
        x.fillStyle = '#ffffff'; x.fillRect(-4, -36, 8, 30);
        x.strokeStyle = '#dcdcdc'; x.lineWidth = 3.6; x.beginPath(); x.moveTo(30, -2); x.quadraticCurveTo(48, 6, 44, 26); x.moveTo(32, 10); x.lineTo(46, 12); x.stroke();
        x.restore(); break;
      case 'police':
        x.save(); x.translate(-2, -70); x.rotate(-0.15);
        rr(x, -26, -20, 50, 22, 6); x.fillStyle = lin(x, 0, -20, 0, 2, [0, '#3a4a9a', 1, '#1c2660']); x.fill(); stroke(x, 2.4);
        ell(x, 22, 2, 18, 5, 0.15); x.fillStyle = '#0c0e18'; x.fill();
        ell(x, -2, -9, 4.5, 5); x.fillStyle = '#f2c94c'; x.fill(); stroke(x, 1.2);
        x.restore(); break;
      case 'cap':
        x.save(); x.translate(0, -70); x.rotate(-0.12);
        x.beginPath(); x.ellipse(0, 0, 28, 20, 0, Math.PI, TAU); x.closePath(); x.fillStyle = lin(x, 0, -20, 0, 0, [0, shade(v.hatCol || '#e23a3a', 0.2), 1, v.hatCol || '#e23a3a']); x.fill(); stroke(x, 2.4);
        ell(x, 26, 1, 18, 4.5, 0.08); x.fillStyle = shade(v.hatCol || '#e23a3a', -0.3); x.fill(); stroke(x, 2);
        x.restore(); break;
      case 'bowler': case 'safari':
        x.save(); x.translate(2, -70); x.rotate(-0.1);
        ell(x, 0, 2, v.hat === 'safari' ? 36 : 30, 7); x.fillStyle = v.hat === 'safari' ? '#c4a466' : '#2b2522'; x.fill(); stroke(x, 2.2);
        x.beginPath(); x.ellipse(0, 0, 20, 18, 0, Math.PI, TAU); x.closePath(); x.fillStyle = v.hat === 'safari' ? lin(x, 0, -18, 0, 0, [0, '#e2c88e', 1, '#b8975a']) : lin(x, 0, -18, 0, 0, [0, '#4a423c', 1, '#26201c']); x.fill(); stroke(x, 2.2);
        x.fillStyle = v.hat === 'safari' ? '#7a5a2e' : '#7a2e2e'; x.fillRect(-19, -6, 38, 5);
        x.restore(); break;
      case 'ninja':
        x.save(); x.translate(4, -40);
        x.fillStyle = '#c8202a'; rr(x, -32, -26, 70, 9, 3); x.fill(); stroke(x, 1.6);
        x.strokeStyle = '#c8202a'; x.lineWidth = 5; x.beginPath(); x.moveTo(-32, -22); x.quadraticCurveTo(-50, -20, -60, -8 + Math.sin(t * 12) * 4); x.moveTo(-32, -20); x.quadraticCurveTo(-46, -12, -52, 2 + Math.sin(t * 12 + 1) * 4); x.stroke();
        x.restore(); break;
      default: break;
    }
  }
  A.zHead = function (x, v, t) { x.save(); x.translate(-4, 36); x.scale(0.8, 0.8); zHead(x, v, t, 0.4); x.restore(); };
  // ZOMBIE chạy (gốc = giữa 2 chân trên mặt đất), cao ~175 đơn vị
  // bản 2D dự phòng dùng zombie đầu xanh mắt lồi của art.js (giống nhân vật 3D); kiểu cũ giữ tên zombiePvz
  A.zombiePvz = function (x, px, py, s, ph, v, t, opt) {
    opt = opt || {};
    var a = ph * TAU, sw = Math.sin(a) * (opt.idle ? 0.15 : 1), bob = -Math.abs(Math.cos(a)) * 5 * (opt.idle ? 0.3 : 1);
    var sk = SKIN[(v.skin | 0) % SKIN.length];
    var coat = v.coat || '#7a5230', pants = v.pants || '#5a4632', shirt = v.shirt || '#f2efe6', tie = v.tie || '#c8161e';
    x.save(); x.translate(px, py); x.scale(s * (opt.flip ? -1 : 1), s);
    if (!opt.noShadow) { x.fillStyle = 'rgba(0,0,0,0.25)'; ell(x, 6, 2, 36, 6.5); x.fill(); }
    if (opt.rot) x.rotate(opt.rot);
    var hipY = -64 + bob;
    // chân sau
    var kx = -8 + sw * 14, ky = hipY + 28, fx = -12 + sw * 26, fy = -8 + Math.max(0, sw) * -8;
    limb2(x, -4, hipY, kx, ky, fx, fy, 13, 0, shade(pants, -0.18));
    ell(x, fx + 7, fy + 4, 13, 7); x.fillStyle = '#3a2a1e'; x.fill(); stroke(x, 2.2);
    // tay sau
    var hb = Math.sin(a + 1.2) * 4;
    limb2(x, -2, hipY - 42, 18, hipY - 34 + hb * 0.5, 42, hipY - 40 + hb, 11, 0, shade(coat, -0.25));
    ell(x, 46, hipY - 40 + hb, 7, 6); x.fillStyle = sk[2]; x.fill(); stroke(x, 2);
    // thân: áo vest gù về trước
    x.save(); x.translate(0, hipY); x.rotate(0.16 + Math.sin(a) * 0.02);
    x.beginPath(); x.moveTo(-20, 4); x.lineTo(-22, -40); x.quadraticCurveTo(-16, -56, 2, -56); x.quadraticCurveTo(22, -56, 24, -40); x.lineTo(22, 4); x.closePath();
    x.fillStyle = lin(x, -22, 0, 24, 0, [0, shade(coat, -0.25), 0.5, coat, 1, shade(coat, 0.12)]); x.fill(); stroke(x, 2.8);
    // áo sơ mi + cà vạt
    poly(x, [6, -54, 22, -50, 18, -10, 10, -12]); x.fillStyle = shirt; x.fill(); stroke(x, 1.8);
    poly(x, [12, -50, 17, -50, 18, -18, 14, -12, 11, -18]); x.fillStyle = tie; x.fill(); stroke(x, 1.6);
    // ve áo
    poly(x, [4, -55, 12, -40, 6, -30]); x.fillStyle = shade(coat, -0.15); x.fill(); stroke(x, 1.6);
    // vết rách
    x.fillStyle = sk[1]; poly(x, [-14, -14, -8, -22, -6, -12]); x.fill(); stroke(x, 1.2);
    x.restore();
    // chân trước
    var kx2 = 6 - sw * 14, ky2 = hipY + 28, fx2 = 6 - sw * 26, fy2 = -8 + Math.max(0, -sw) * -8;
    limb2(x, 6, hipY, kx2, ky2, fx2, fy2, 13, 0, pants, shade(pants, 0.15));
    ell(x, fx2 + 7, fy2 + 4, 13, 7); x.fillStyle = '#4a3626'; x.fill(); stroke(x, 2.2);
    // đầu
    x.save(); x.translate(18, hipY - 50); x.rotate(0.12 + Math.sin(a * 0.5) * 0.05); x.scale(1.14, 1.14);
    zHead(x, v, t, 0.35 + Math.abs(Math.sin(t * 3 + (v.seed || 0))) * 0.5);
    x.restore();
    // tay trước với ra (zombie)
    var hf = Math.sin(a) * 5;
    limb2(x, 10, hipY - 44, 34, hipY - 36 + hf * 0.5, 60, hipY - 44 + hf, 11, 0, coat, shade(coat, 0.15));
    // bàn tay xám xanh + ngón
    x.save(); x.translate(64, hipY - 44 + hf);
    ell(x, 0, 0, 8, 7); x.fillStyle = sk[1]; x.fill(); stroke(x, 2);
    x.lineCap = 'round'; x.strokeStyle = OL; x.lineWidth = 5.5; x.beginPath(); x.moveTo(4, -3); x.lineTo(13, -5); x.moveTo(5, 1); x.lineTo(14, 1); x.moveTo(4, 4); x.lineTo(12, 7); x.stroke();
    x.strokeStyle = sk[1]; x.lineWidth = 3; x.stroke();
    x.restore();
    // cờ (zombie cầm cờ)
    if (v.flag) {
      x.save(); x.translate(44, hipY - 40 + hb);
      x.lineWidth = 4; x.strokeStyle = '#6a4a2a'; x.beginPath(); x.moveTo(2, 14); x.lineTo(-10, -150); x.stroke();
      x.beginPath(); x.moveTo(-10, -150); x.quadraticCurveTo(-36, -156 + Math.sin(t * 6) * 5, -62, -146); x.lineTo(-58, -112); x.quadraticCurveTo(-34, -118 + Math.sin(t * 6 + 1) * 5, -9, -114); x.closePath();
      x.fillStyle = lin(x, -60, 0, -10, 0, [0, '#9a1010', 1, '#e02a2a']); x.fill(); stroke(x, 2);
      x.font = "900 24px 'ZvdLilita', sans-serif"; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; x.fillText('Z', -34, -132);
      x.restore();
    }
    if (opt.balloon) {   // bóng bay buộc vào tay
      x.strokeStyle = 'rgba(40,30,20,0.8)'; x.lineWidth = 1.4; x.beginPath(); x.moveTo(46, hipY - 40); x.quadraticCurveTo(40, -170, 34, -200); x.stroke();
      ell(x, 34, -222, 19, 24); x.fillStyle = rad(x, 34, -222, 2, 26, [0, shade(opt.balloon, 0.45), 1, opt.balloon], 26, -232); x.fill(); stroke(x, 2);
    }
    x.restore();
  };
  A.zombieHeadIcon = function (x, v, t) { zHead(x, v, t, 0.4); };

  // ============================================================ XE CỘ v2 ==
  // bánh xe: lốp có gai, mâm nan, ốc giữa, bóng đổ
  function wheel2(x, cx, cy, r, ang, rim, rim2) {
    ell(x, cx, cy, r, r); x.fillStyle = rad(x, cx, cy, r * 0.5, r, [0, '#3a3a40', 0.85, '#202024', 1, '#121214'], cx - r * 0.2, cy - r * 0.3); x.fill(); stroke(x, 2.6);
    x.save(); x.translate(cx, cy); x.rotate(ang);
    x.strokeStyle = 'rgba(80,80,90,0.9)'; x.lineWidth = 2.2;
    for (var i = 0; i < 14; i += 1) { var a = i / 14 * TAU; x.beginPath(); x.moveTo(Math.cos(a) * r * 0.82, Math.sin(a) * r * 0.82); x.lineTo(Math.cos(a) * r * 0.98, Math.sin(a) * r * 0.98); x.stroke(); }
    ell(x, 0, 0, r * 0.6, r * 0.6); x.fillStyle = rad(x, 0, 0, 1, r * 0.6, [0, rim2 || '#f4f6f8', 0.6, rim || '#b8bec6', 1, shade(rim || '#b8bec6', -0.35)], -r * 0.2, -r * 0.2); x.fill(); stroke(x, 1.8);
    x.fillStyle = shade(rim || '#b8bec6', -0.45);
    for (var k = 0; k < 6; k += 1) { var b = k / 6 * TAU; ell(x, Math.cos(b) * r * 0.36, Math.sin(b) * r * 0.36, r * 0.1, r * 0.1); x.fill(); }
    ell(x, 0, 0, r * 0.16, r * 0.16); x.fillStyle = '#e8eaee'; x.fill(); stroke(x, 1.2);
    x.restore();
    x.fillStyle = 'rgba(255,255,255,0.18)'; x.beginPath(); x.arc(cx, cy, r * 0.9, Math.PI * 1.1, Math.PI * 1.6); x.lineWidth = r * 0.12; x.strokeStyle = 'rgba(255,255,255,0.2)'; x.stroke();
  }
  A.wheel2 = wheel2;
  function gloss(x, X0, Y0, w, h, a) { x.fillStyle = lin(x, 0, Y0, 0, Y0 + h, [0, 'rgba(255,255,255,' + (a || 0.35) + ')', 1, 'rgba(255,255,255,0)']); rr(x, X0, Y0, w, h, h / 2); x.fill(); }
  function rivets(x, X0, Y0, n, dx, col) { x.fillStyle = col || 'rgba(0,0,0,0.35)'; for (var i = 0; i < n; i += 1) { ell(x, X0 + i * dx, Y0, 2.2, 2.2); x.fill(); } }
  function recycle(x, cx, cy, r) {
    ell(x, cx, cy, r, r); x.fillStyle = rad(x, cx, cy, 1, r, [0, '#ffffff', 1, '#dfe6df'], cx - r * 0.3, cy - r * 0.3); x.fill(); stroke(x, 2.4);
    x.save(); x.translate(cx, cy); x.fillStyle = '#2f9a3a';
    for (var i = 0; i < 3; i += 1) { x.save(); x.rotate(i * TAU / 3 - Math.PI / 2); x.beginPath(); x.moveTo(-r * 0.12, r * 0.32); x.lineTo(r * 0.5, -r * 0.05); x.lineTo(r * 0.3, -r * 0.3); x.lineTo(r * 0.62, -r * 0.34); x.lineTo(r * 0.56, r * 0.0); x.lineTo(r * 0.06, r * 0.5); x.closePath(); x.fill(); x.restore(); }
    x.restore();
  }
  // XE RÁC v2 (hướng phải) — thân xanh bóng, cabin trắng, kính phản chiếu, gương, ống xả
  A.truck = function (x, px, py, s, ang, opt) {
    opt = opt || {};
    x.save(); x.translate(px, py); x.scale(s * (opt.flip ? -1 : 1), s);
    x.fillStyle = 'rgba(0,0,0,0.3)'; ell(x, 0, 2, 200, 13); x.fill();
    // gầm + bình dầu
    rr(x, -184, -64, 360, 26, 7); x.fillStyle = '#26262a'; x.fill(); stroke(x, 2.6);
    rr(x, 20, -60, 54, 22, 8); x.fillStyle = lin(x, 0, -60, 0, -38, [0, '#e8ecf0', 1, '#8a9098']); x.fill(); stroke(x, 2);
    // thùng ép rác
    x.beginPath(); x.moveTo(-190, -62); x.lineTo(-190, -158); x.quadraticCurveTo(-190, -176, -170, -178); x.lineTo(56, -178); x.quadraticCurveTo(74, -178, 74, -160); x.lineTo(74, -62); x.closePath();
    x.fillStyle = lin(x, 0, -178, 0, -62, [0, '#6fd86a', 0.12, '#4cc24c', 0.55, '#2e9e36', 1, '#1f7428']); x.fill(); stroke(x, 3.2);
    gloss(x, -182, -172, 248, 22, 0.4);
    // gân thùng
    x.strokeStyle = 'rgba(14,60,20,0.55)'; x.lineWidth = 3;
    for (var i = 0; i < 6; i += 1) { var lx = -160 + i * 42; x.beginPath(); x.moveTo(lx, -168); x.lineTo(lx, -72); x.stroke(); }
    x.strokeStyle = 'rgba(255,255,255,0.18)'; x.lineWidth = 2;
    for (var i2 = 0; i2 < 6; i2 += 1) { var lx2 = -157 + i2 * 42; x.beginPath(); x.moveTo(lx2, -168); x.lineTo(lx2, -72); x.stroke(); }
    // sọc phản quang vàng đen
    x.save(); rr(x, -188, -86, 260, 14, 3); x.clip(); x.fillStyle = '#f2c230'; x.fillRect(-190, -86, 264, 14);
    x.fillStyle = '#1c1c1c'; for (var k = 0; k < 18; k += 1) poly(x, [-190 + k * 16, -72, -182 + k * 16, -86, -175 + k * 16, -86, -183 + k * 16, -72]);
    x.restore(); rr(x, -188, -86, 260, 14, 3); stroke(x, 2);
    recycle(x, -128, -128, 30);
    // biểu tượng thùng rác
    ell(x, -38, -128, 30, 30); x.fillStyle = rad(x, -38, -128, 1, 30, [0, '#ffffff', 1, '#dfe6df'], -46, -136); x.fill(); stroke(x, 2.4);
    x.fillStyle = '#2f9a3a'; rr(x, -50, -136, 24, 26, 3); x.fill(); x.fillRect(-54, -142, 32, 5); x.fillRect(-42, -147, 8, 5);
    x.fillStyle = '#e8f4e8'; for (var b = 0; b < 3; b += 1) x.fillRect(-46 + b * 7, -131, 3, 18);
    // phễu sau + tay ép
    x.beginPath(); x.moveTo(-190, -160); x.lineTo(-214, -146); x.lineTo(-216, -70); x.lineTo(-190, -62); x.closePath();
    x.fillStyle = lin(x, -216, 0, -190, 0, [0, '#1f7428', 1, '#2e9e36']); x.fill(); stroke(x, 3);
    rr(x, -222, -118, 10, 30, 3); x.fillStyle = '#e83a2a'; x.fill(); stroke(x, 1.8);
    // cabin trắng
    x.beginPath(); x.moveTo(78, -62); x.lineTo(78, -164); x.quadraticCurveTo(80, -176, 94, -176); x.lineTo(138, -176); x.quadraticCurveTo(156, -174, 164, -146); x.lineTo(178, -104); x.quadraticCurveTo(186, -88, 186, -70); x.lineTo(186, -62); x.closePath();
    x.fillStyle = lin(x, 78, 0, 186, 0, [0, '#dfe3e6', 0.5, '#ffffff', 1, '#e6eaec']); x.fill(); stroke(x, 3.2);
    gloss(x, 84, -172, 60, 12, 0.6);
    // kính lái phản chiếu
    poly(x, [96, -162, 136, -162, 156, -112, 96, -112]); x.fillStyle = lin(x, 96, -162, 156, -112, [0, '#d8f2ff', 0.45, '#7cc6ee', 1, '#3a86c0']); x.fill(); stroke(x, 2.4);
    x.fillStyle = 'rgba(255,255,255,0.65)'; poly(x, [104, -158, 118, -158, 104, -130]); x.fill(); poly(x, [124, -158, 130, -158, 112, -120, 106, -120]); x.fill();
    if (opt.zombie) { x.save(); x.beginPath(); poly(x, [96, -162, 136, -162, 156, -112, 96, -112]); x.clip(); x.translate(122, -118); x.scale(0.42, 0.42); A.zombieHeadIcon(x, opt.zombie, opt.t || 0); x.restore(); }
    // cửa + tay nắm + gương
    x.strokeStyle = 'rgba(40,40,40,0.55)'; x.lineWidth = 2; x.beginPath(); x.moveTo(92, -106); x.lineTo(92, -66); x.moveTo(150, -106); x.lineTo(150, -66); x.stroke();
    rr(x, 120, -96, 18, 5, 2); x.fillStyle = '#7a8088'; x.fill();
    rr(x, 160, -150, 8, 26, 3); x.fillStyle = '#2a2a2e'; x.fill(); stroke(x, 1.6);
    // dải xanh cabin + đèn + cản
    x.fillStyle = '#2aa04a'; x.fillRect(80, -84, 104, 9);
    ell(x, 180, -84, 7, 9); x.fillStyle = rad(x, 180, -84, 1, 10, [0, '#ffffff', 0.5, '#fff3a0', 1, '#e8b020']); x.fill(); stroke(x, 1.8);
    rr(x, 160, -66, 36, 14, 5); x.fillStyle = lin(x, 0, -66, 0, -52, [0, '#f0f2f4', 1, '#8a9098']); x.fill(); stroke(x, 2);
    // ống xả + đèn hiệu
    rr(x, 72, -206, 10, 46, 3); x.fillStyle = lin(x, 72, 0, 82, 0, [0, '#c8ccd2', 1, '#6a7078']); x.fill(); stroke(x, 1.8);
    var bl = ((opt.t || 0) % 0.5) < 0.25;
    rr(x, 110, -188, 20, 12, 4); x.fillStyle = bl ? '#ffb020' : '#c86010'; x.fill(); stroke(x, 1.8);
    if (bl) { x.save(); x.globalCompositeOperation = 'lighter'; x.fillStyle = rad(x, 120, -182, 1, 40, [0, 'rgba(255,180,40,0.6)', 1, 'rgba(255,140,0,0)']); ell(x, 120, -182, 40, 30); x.fill(); x.restore(); }
    wheel2(x, -140, -32, 30, ang); wheel2(x, -74, -32, 30, ang); wheel2(x, 134, -32, 30, ang);
    x.restore();
  };
  // TÀU HOẢ v2 (đầu máy bên TRÁI) — nồi hơi đen bóng viền đồng, buồng lái đỏ, đèn pha sáng, toa gỗ
  A.train = function (x, px, py, s, ang, opt) {
    opt = opt || {};
    x.save(); x.translate(px, py); x.scale(s * (opt.flip ? -1 : 1), s);
    x.fillStyle = 'rgba(0,0,0,0.3)'; ell(x, 60, 2, 340, 13); x.fill();
    // 2 toa gỗ
    for (var w = 0; w < 2; w += 1) {
      var wx = 150 + w * 172;
      rr(x, wx - 4, -64, 168, 14, 3); x.fillStyle = '#2a2420'; x.fill(); stroke(x, 2);
      rr(x, wx, -134, 160, 72, 6); x.fillStyle = lin(x, 0, -134, 0, -62, [0, '#c8702a', 0.5, '#a8501a', 1, '#7a3410']); x.fill(); stroke(x, 2.8);
      x.strokeStyle = 'rgba(60,24,6,0.6)'; x.lineWidth = 2.4;
      for (var k = 1; k < 4; k += 1) { x.beginPath(); x.moveTo(wx + 4, -134 + k * 18); x.lineTo(wx + 156, -134 + k * 18); x.stroke(); }
      x.strokeStyle = '#3a2a1e'; x.lineWidth = 5; x.beginPath(); x.moveTo(wx + 8, -128); x.lineTo(wx + 152, -68); x.moveTo(wx + 152, -128); x.lineTo(wx + 8, -68); x.stroke();
      rr(x, wx - 6, -146, 172, 14, 5); x.fillStyle = '#3a2418'; x.fill(); stroke(x, 2.4);
      gloss(x, wx + 4, -144, 150, 6, 0.25);
      wheel2(x, wx + 36, -30, 20, ang * 1.5, '#c8402a', '#ff8a6a'); wheel2(x, wx + 124, -30, 20, ang * 1.5, '#c8402a', '#ff8a6a');
      x.strokeStyle = OL; x.lineWidth = 6; x.beginPath(); x.moveTo(wx - 14, -58); x.lineTo(wx, -58); x.stroke();
    }
    // toa than
    rr(x, 40, -118, 100, 60, 6); x.fillStyle = lin(x, 0, -118, 0, -58, [0, '#4a3c34', 1, '#241c18']); x.fill(); stroke(x, 2.8);
    ell(x, 66, -120, 20, 10); x.fillStyle = '#121010'; x.fill(); ell(x, 100, -122, 24, 11); x.fill();
    x.fillStyle = 'rgba(160,160,170,0.6)'; ell(x, 60, -124, 5, 3); x.fill(); ell(x, 104, -127, 6, 3); x.fill();
    wheel2(x, 64, -30, 20, ang * 1.5, '#c8402a', '#ff8a6a'); wheel2(x, 118, -30, 20, ang * 1.5, '#c8402a', '#ff8a6a');
    // buồng lái đỏ
    rr(x, -64, -176, 100, 120, 6); x.fillStyle = lin(x, -64, 0, 36, 0, [0, '#8a1a12', 0.5, '#c8301e', 1, '#a82418']); x.fill(); stroke(x, 3);
    rr(x, -74, -194, 120, 22, 6); x.fillStyle = lin(x, 0, -194, 0, -172, [0, '#4a3a32', 1, '#1e1814']); x.fill(); stroke(x, 2.6);
    rr(x, -48, -158, 48, 44, 6); x.fillStyle = lin(x, -48, -158, 0, -114, [0, '#fff6c0', 1, '#f2b440']); x.fill(); stroke(x, 2.4);
    x.fillStyle = 'rgba(255,255,255,0.55)'; poly(x, [-42, -152, -30, -152, -42, -128]); x.fill();
    rivets(x, -56, -66, 8, 12, 'rgba(255,220,180,0.6)');
    // nồi hơi đen bóng
    rr(x, -248, -136, 196, 76, 34); x.fillStyle = lin(x, 0, -136, 0, -60, [0, '#6a6a74', 0.18, '#3a3a42', 0.6, '#16161a', 1, '#0a0a0c']); x.fill(); stroke(x, 3.2);
    gloss(x, -236, -132, 170, 12, 0.35);
    x.fillStyle = lin(x, 0, -136, 0, -60, [0, '#ffe08a', 0.5, '#d9a52a', 1, '#8a5a0a']);
    for (var bnd = 0; bnd < 3; bnd += 1) { rr(x, -214 + bnd * 54, -136, 8, 76, 2); x.fill(); }
    // mặt trước nồi hơi + đèn pha
    ell(x, -250, -98, 14, 38); x.fillStyle = lin(x, -264, 0, -236, 0, [0, '#2a2a30', 1, '#4a4a52']); x.fill(); stroke(x, 3);
    ell(x, -252, -98, 7, 16); x.fillStyle = '#d9a52a'; x.fill(); stroke(x, 1.6);
    rr(x, -244, -172, 26, 24, 5); x.fillStyle = '#2a2a30'; x.fill(); stroke(x, 2);
    ell(x, -244, -160, 9, 9); x.fillStyle = rad(x, -244, -160, 1, 10, [0, '#ffffff', 0.5, '#fff6a0', 1, '#e8b020']); x.fill(); stroke(x, 1.6);
    x.save(); x.globalCompositeOperation = 'lighter'; x.fillStyle = rad(x, -260, -160, 2, 120, [0, 'rgba(255,240,170,0.55)', 1, 'rgba(255,220,120,0)']); poly(x, [-250, -168, -420, -210, -420, -110, -250, -152]); x.fill(); x.restore();
    // ống khói + vòm cát đồng
    poly(x, [-216, -136, -210, -186, -228, -214, -164, -214, -182, -186, -176, -136]); x.fillStyle = lin(x, -228, 0, -164, 0, [0, '#16161a', 0.4, '#4a4a52', 1, '#16161a']); x.fill(); stroke(x, 3);
    rr(x, -232, -224, 72, 14, 5); x.fillStyle = '#2a2a30'; x.fill(); stroke(x, 2.4);
    x.beginPath(); x.ellipse(-120, -136, 22, 20, 0, Math.PI, TAU); x.closePath(); x.fillStyle = rad(x, -126, -146, 1, 24, [0, '#fff0a8', 0.5, '#e0b23a', 1, '#8a5a0a']); x.fill(); stroke(x, 2.4);
    // khung đỏ + mũi gạt bò
    rr(x, -256, -62, 312, 16, 4); x.fillStyle = lin(x, 0, -62, 0, -46, [0, '#d83a2a', 1, '#8a1a12']); x.fill(); stroke(x, 2.4);
    poly(x, [-258, -62, -300, -10, -258, -10]); x.fillStyle = lin(x, -300, 0, -258, 0, [0, '#8a1a12', 1, '#d83a2a']); x.fill(); stroke(x, 2.6);
    x.strokeStyle = OL; x.lineWidth = 2.2; for (var g = 0; g < 4; g += 1) { x.beginPath(); x.moveTo(-262, -54 + g * 11); x.lineTo(-292 + g * 7, -14); x.stroke(); }
    // bánh dẫn động + tay biên + xi lanh
    rr(x, -232, -58, 40, 20, 4); x.fillStyle = lin(x, 0, -58, 0, -38, [0, '#8a8a92', 1, '#3a3a40']); x.fill(); stroke(x, 2);
    var wx2 = [-196, -132, -68];
    wheel2(x, -240, -24, 17, ang * 1.6, '#c8402a', '#ff8a6a');
    for (var q = 0; q < 3; q += 1) wheel2(x, wx2[q], -34, 32, ang, '#d8402e', '#ff9a7a');
    var ox = Math.cos(ang) * 15, oy = Math.sin(ang) * 15;
    x.lineCap = 'round'; x.strokeStyle = OL; x.lineWidth = 10; x.beginPath(); x.moveTo(wx2[0] + ox, -34 + oy); x.lineTo(wx2[2] + ox, -34 + oy); x.moveTo(-212, -48); x.lineTo(wx2[0] + ox, -34 + oy); x.stroke();
    x.strokeStyle = '#d8dce2'; x.lineWidth = 5; x.stroke();
    // hơi nước xì ở xi lanh
    if (opt.t !== undefined) { x.fillStyle = 'rgba(240,240,245,0.55)'; for (var st = 0; st < 3; st += 1) { var k2 = ((opt.t * 1.6) + st / 3) % 1; ell(x, -240 - k2 * 60, -40 - k2 * 10, 10 + k2 * 18, 7 + k2 * 10); x.fill(); } }
    x.restore();
  };
  // XE TĂNG v2 (hướng phải) — rằn ri, xích có mắt, nắp tháp có zombie chỉ huy
  A.tank = function (x, px, py, s, ang, opt) {
    opt = opt || {};
    x.save(); x.translate(px, py); x.scale(s * (opt.flip ? -1 : 1), s);
    x.fillStyle = 'rgba(0,0,0,0.3)'; ell(x, 0, 2, 150, 11); x.fill();
    // xích
    rr(x, -134, -50, 268, 50, 25); x.fillStyle = lin(x, 0, -50, 0, 0, [0, '#4a4a40', 1, '#1e1e1a']); x.fill(); stroke(x, 3);
    x.save(); rr(x, -134, -50, 268, 50, 25); x.clip();
    x.fillStyle = 'rgba(120,120,110,0.6)'; var off = ((ang * 16) % 16 + 16) % 16;
    for (var i = -2; i < 20; i += 1) { x.fillRect(-140 + i * 16 + off, -50, 6, 6); x.fillRect(-140 + i * 16 - off, -6, 6, 6); }
    x.restore();
    for (var w = 0; w < 6; w += 1) wheel2(x, -100 + w * 40, -24, 17, ang * 1.4, '#7a8a5a', '#a8b880');
    // thân rằn ri
    x.beginPath(); x.moveTo(-128, -48); x.lineTo(-108, -90); x.lineTo(118, -90); x.lineTo(142, -54); x.lineTo(130, -44); x.lineTo(-120, -44); x.closePath();
    x.fillStyle = lin(x, 0, -90, 0, -44, [0, '#8aa858', 1, '#4f6a30']); x.fill(); stroke(x, 3);
    x.save(); x.clip();
    var cam = [['#5a7036', -90, -80, 40, 14], ['#a8b878', -30, -70, 34, 10], ['#3e5226', 30, -82, 46, 12], ['#5a7036', 80, -64, 30, 12], ['#3e5226', -60, -56, 30, 10]];
    cam.forEach(function (c) { ell(x, c[1], c[2], c[3], c[4], 0.2); x.fillStyle = c[0]; x.fill(); });
    x.restore();
    rivets(x, -96, -50, 12, 18, 'rgba(0,0,0,0.4)');
    gloss(x, -100, -88, 200, 8, 0.25);
    // tháp pháo
    x.beginPath(); x.moveTo(-62, -90); x.quadraticCurveTo(-60, -134, -10, -138); x.lineTo(34, -138); x.quadraticCurveTo(70, -134, 74, -90); x.closePath();
    x.fillStyle = lin(x, 0, -138, 0, -90, [0, '#9cba66', 1, '#5a7838']); x.fill(); stroke(x, 3);
    x.save(); x.clip(); ell(x, -20, -110, 26, 10, 0.2); x.fillStyle = '#3e5226'; x.fill(); ell(x, 40, -120, 20, 8); x.fillStyle = '#a8b878'; x.fill(); x.restore();
    gloss(x, -50, -134, 100, 10, 0.3);
    // nòng pháo
    rr(x, 66, -124, 126, 18, 6); x.fillStyle = lin(x, 0, -124, 0, -106, [0, '#8aa858', 1, '#3e5226']); x.fill(); stroke(x, 2.8);
    rr(x, 182, -130, 26, 30, 5); x.fillStyle = lin(x, 0, -130, 0, -100, [0, '#6a8442', 1, '#2e3e1c']); x.fill(); stroke(x, 2.6);
    // ngôi sao
    x.save(); x.translate(6, -112); x.fillStyle = '#f4f2e6'; x.beginPath();
    for (var k = 0; k < 10; k += 1) { var r = k % 2 ? 6 : 14, a = -Math.PI / 2 + k * Math.PI / 5; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
    x.closePath(); x.fill(); x.restore();
    // zombie chỉ huy
    if (opt.zombie) { x.save(); x.translate(-30, -150); x.scale(0.56, 0.56); A.zombieHeadIcon(x, opt.zombie, opt.t || 0); x.restore(); }
    ell(x, -28, -138, 26, 7); x.fillStyle = '#4a6030'; x.fill(); stroke(x, 2.4);
    x.restore();
  };

  // XE CON chắn đường v2: police / taxi / van / bus — thân bóng, kính phản chiếu, đèn
  A.car = function (x, px, py, s, kind, ang, opt) {
    opt = opt || {};
    x.save(); x.translate(px, py); x.scale(s * (opt.flip ? -1 : 1), s); if (opt.rot) x.rotate(opt.rot);
    if (!opt.rot) { x.fillStyle = 'rgba(0,0,0,0.28)'; ell(x, 0, 2, kind === 'bus' ? 160 : 110, 10); x.fill(); }
    var body = kind === 'taxi' ? '#f6c42c' : kind === 'van' ? '#eef0f2' : kind === 'bus' ? '#e03a2a' : '#f4f6f8';
    var g3 = function (y0, y1) { return lin(x, 0, y0, 0, y1, [0, shade(body, 0.35), 0.25, shade(body, 0.08), 0.75, body, 1, shade(body, -0.3)]); };
    if (kind === 'bus') {
      rr(x, -158, -158, 316, 126, 18); x.fillStyle = g3(-158, -32); x.fill(); stroke(x, 3);
      gloss(x, -150, -152, 300, 14, 0.5);
      for (var i = 0; i < 6; i += 1) { rr(x, -142 + i * 48, -142, 40, 42, 6); x.fillStyle = lin(x, 0, -142, 0, -100, [0, '#e2f6ff', 1, '#5aa8d8']); x.fill(); stroke(x, 2); x.fillStyle = 'rgba(255,255,255,0.55)'; poly(x, [-136 + i * 48, -138, -126 + i * 48, -138, -136 + i * 48, -116]); x.fill(); }
      x.fillStyle = '#ffffff'; x.fillRect(-156, -90, 312, 8); x.fillStyle = '#f2c230'; x.fillRect(-156, -64, 312, 6);
      ell(x, 150, -60, 6, 8); x.fillStyle = '#fff6b0'; x.fill();
      wheel2(x, -100, -30, 26, ang); wheel2(x, 100, -30, 26, ang);
    } else {
      if (kind === 'van') { rr(x, -110, -140, 222, 108, 16); }
      else { x.beginPath(); x.moveTo(-110, -34); x.lineTo(-110, -72); x.quadraticCurveTo(-106, -82, -88, -84); x.lineTo(-58, -86); x.lineTo(-32, -118); x.quadraticCurveTo(-24, -126, -10, -126); x.lineTo(42, -126); x.quadraticCurveTo(56, -126, 64, -114); x.lineTo(86, -88); x.quadraticCurveTo(112, -84, 114, -68); x.lineTo(114, -34); x.closePath(); }
      x.fillStyle = g3(-126, -34); x.fill(); stroke(x, 3);
      gloss(x, -100, kind === 'van' ? -134 : -82, 200, 10, 0.55);
      if (kind === 'van') { rr(x, 50, -130, 52, 40, 7); x.fillStyle = lin(x, 0, -130, 0, -90, [0, '#e2f6ff', 1, '#5aa8d8']); x.fill(); stroke(x, 2); x.fillStyle = '#2a7ad8'; x.fillRect(-106, -82, 214, 10); }
      else {
        poly(x, [-50, -88, -28, -116, 4, -116, 4, -88]); x.fillStyle = lin(x, 0, -116, 0, -88, [0, '#e2f6ff', 1, '#5aa8d8']); x.fill(); stroke(x, 2);
        poly(x, [12, -88, 12, -116, 42, -116, 60, -88]); x.fillStyle = lin(x, 0, -116, 0, -88, [0, '#e2f6ff', 1, '#5aa8d8']); x.fill(); stroke(x, 2);
        x.fillStyle = 'rgba(255,255,255,0.6)'; poly(x, [-40, -90, -26, -112, -18, -112, -32, -90]); x.fill();
      }
      if (kind === 'police') {
        x.fillStyle = '#1d3f8a'; x.fillRect(-108, -70, 220, 14);
        x.font = "900 13px 'ZvdLilita', sans-serif"; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; x.fillText('POLICE', 0, -63);
        var on = ((opt.t || 0) % 0.4) < 0.2;
        rr(x, -18, -138, 36, 12, 4); x.fillStyle = '#2a2a30'; x.fill(); rr(x, -16, -138, 15, 10, 3); x.fillStyle = on ? '#ff3030' : '#7a1010'; x.fill(); rr(x, 1, -138, 15, 10, 3); x.fillStyle = on ? '#1a3a8a' : '#3a7aff'; x.fill();
        x.save(); x.globalCompositeOperation = 'lighter'; x.fillStyle = rad(x, on ? -8 : 8, -134, 1, 50, [0, on ? 'rgba(255,60,60,0.6)' : 'rgba(60,120,255,0.6)', 1, 'rgba(0,0,0,0)']); ell(x, on ? -8 : 8, -134, 50, 30); x.fill(); x.restore();
      }
      if (kind === 'taxi') { rr(x, -16, -142, 32, 16, 4); x.fillStyle = '#fff'; x.fill(); stroke(x, 1.6); x.font = "900 11px 'ZvdLilita', sans-serif"; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#222'; x.fillText('TAXI', 0, -134); x.fillStyle = '#1c1c1c'; for (var c = 0; c < 7; c += 1) x.fillRect(-106 + c * 32, -60, 16, 8); }
      ell(x, 108, -62, 6, 8); x.fillStyle = rad(x, 108, -62, 1, 8, [0, '#ffffff', 1, '#ffd84a']); x.fill(); stroke(x, 1.4);
      rr(x, -114, -48, 18, 10, 3); x.fillStyle = '#d82a2a'; x.fill();
      rr(x, 96, -46, 22, 10, 4); x.fillStyle = lin(x, 0, -46, 0, -36, [0, '#f0f2f4', 1, '#8a9098']); x.fill();
      wheel2(x, -66, -30, 24, ang); wheel2(x, 70, -30, 24, ang);
    }
    x.restore();
  };
}());
