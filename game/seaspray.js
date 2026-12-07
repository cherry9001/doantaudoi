/* =========================================================================
   Zombie Về Đích — seaspray.js: NƯỚC TUNG TOÉ của biển Vua Biển Cả (thay 30 tấm "bụi nước" cũ).
   Hệ hạt GPU: mọi chuyển động tính trong vertex shader từ thời điểm sinh (không dựng lại hình mỗi khung), 2 lần vẽ:
     · "khối" (564 tấm): khối nước trắng cuộn, màn sương / bụi gió, bọt trắng, tấm nước bắn, đám giọt li ti — atlas tự sinh
       (tools/spray_atlas.py), có pháp tuyến giả + độ dày → chiếu sáng như vật thật (nắng, đèn phụ, trời HDR bỏ đĩa mặt trời,
       đèn đường, chớp): lõi dày xám nhẹ, mép mỏng sáng; ngược nắng chỉ viền sáng ấm, không ố vàng.
     · "giọt" (1360 hạt): đa số nhỏ hơn 1 điểm ảnh (lấm tấm), vài giọt to mờ gần chỗ nổ, kéo vệt theo vận tốc,
       mờ dần khi bay xa nguồn > ~2 m, chỉ lấp lánh khi ngược nắng.
   Nguồn phát (đặt đúng mặt nước nhờ CHUNG nguồn GLSL hình sóng với mặt nước — seashape.js, không còn bản sao riêng):
     0 bụi gió bay ngược khỏi cả dải ngọn · 1 bọt sôi trên mép ngọn · 2 nổ nước dọc ngọn (mỗi ~0,3 s một chỗ; bọt rơi xuống
     rồi trượt dọc mặt sóng) · 4 vai sóng sập (quanh uXEnd) · 5 chân sóng (chỉ chỗ có nước) · 6 cú tạt lớn hắt nước ra đường
     (nước rơi xuống đường thành vệt ướt sẫm, tan nhanh) · 7 nước sục quanh thân mỗi Vua Biển Cả · 8 cột nước 2 bên vua khi
     trồi lên / chìm xuống · 9 giọt bắn từ mặt sóng. Mọi hạt đi qua trước mặt / ngực vua đều mờ bớt (mặt vua luôn nhìn rõ).
   ========================================================================= */

import { shapeGLSL, SEA_T, SEA_S, SEA_FOOT } from './seashape.js';   // [sóng thật] hình sóng dùng chung với mặt nước

let LUT = null;   // bảng half-float → float (dựng 1 lần, dùng lại mỗi lần nạp cảnh)

// ---- hệ số cầu điều hoà (SH bậc 1) của ảnh HDR: ánh trời chiếu lên hạt theo hướng. BỎ đĩa mặt trời + quầng (đã có
// DirectionalLight làm nắng — cộng thêm sẽ thành 2 lần nắng, bụi nước ngả vàng / kaki khi ngược sáng)
export function envSH(THREE, tex) {
  try {
    const im = tex.image, W = im.width, H = im.height, d = im.data; if (!d || !W || !H) return null;
    const ch = Math.round(d.length / (W * H)), half = d instanceof Uint16Array;
    if (half && !LUT) { LUT = new Float32Array(65536); for (let i = 0; i < 65536; i += 1) LUT[i] = THREE.DataUtils.fromHalfFloat(i); }
    const v = half ? (k) => LUT[d[k]] : (k) => d[k];
    // lượt 1: phân bố độ sáng nửa trên (theo góc khối) → ngưỡng = 4 × mức 98% (cắt mặt trời + quầng chói)
    const NB = 160, hist = new Float64Array(NB); let tot = 0;
    for (let j = 0; j < H / 2; j += 2) {
      const ce = Math.cos((0.5 - (j + 0.5) / H) * Math.PI);
      for (let i = 0, k = j * W * ch; i < W; i += 2, k += 2 * ch) {
        const L = 0.2126 * v(k) + 0.7152 * v(k + 1) + 0.0722 * v(k + 2);
        hist[Math.max(0, Math.min(NB - 1, Math.floor((Math.log2(Math.max(L, 1e-6)) + 20) * 4)))] += ce; tot += ce;
      }
    }
    let acc = 0, p98 = 1; for (let b = 0; b < NB; b += 1) { acc += hist[b]; if (acc >= 0.98 * tot) { p98 = Math.pow(2, (b + 1) / 4 - 20); break; } }
    const cap = p98 * 4;
    const s0 = [0, 0, 0], sx = [0, 0, 0], sy = [0, 0, 0], sz = [0, 0, 0]; let ws = 0;
    const ca = new Float32Array(W), sa = new Float32Array(W);
    for (let i = 0; i < W; i += 1) { const a = ((i + 0.5) / W - 0.5) * 2 * Math.PI; ca[i] = Math.cos(a); sa[i] = Math.sin(a); }
    for (let j = 0; j < H; j += 1) {
      const el = (0.5 - (j + 0.5) / H) * Math.PI, ce = Math.cos(el), y = Math.sin(el);
      ws += ce * W; if (el < 0) continue;
      let r0 = 0, g0 = 0, b0 = 0, rx = 0, gx = 0, bx = 0, rz = 0, gz = 0, bz = 0;
      for (let i = 0, k = j * W * ch; i < W; i += 1, k += ch) {
        let r = v(k), g = v(k + 1), b = v(k + 2); const L = 0.2126 * r + 0.7152 * g + 0.0722 * b;
        if (L > cap) { const s = cap / L; r *= s; g *= s; b *= s; }
        r0 += r; g0 += g; b0 += b; rx += r * ca[i]; gx += g * ca[i]; bx += b * ca[i]; rz += r * sa[i]; gz += g * sa[i]; bz += b * sa[i];
      }
      const c0 = [r0, g0, b0], cx = [rx, gx, bx], cz = [rz, gz, bz];
      for (let c = 0; c < 3; c += 1) { s0[c] += c0[c] * ce; sy[c] += c0[c] * y * ce; sx[c] += cx[c] * ce * ce; sz[c] += cz[c] * ce * ce; }
    }
    // nửa dưới: nước biển phản chiếu bầu trời (đều, ánh xanh) — trung bình cả cầu cộng 0,5·Lb, theo trục y cộng −0,25·Lb
    for (let c = 0; c < 3; c += 1) { const Lb = 2 * s0[c] / ws * 0.15 * [0.7, 0.85, 1.0][c]; s0[c] += 0.5 * Lb * ws; sy[c] -= 0.25 * Lb * ws; }
    // E(n)/π = trung bình (a0) + A·n ; A = (2/3)·3·(trung bình có hướng) — chuẩn hoá theo tổng góc khối 4π
    const kk = 1 / ws, k1 = 3 * (2 / 3) * kk;
    return { a0: s0.map(q => q * kk), ax: sx.map(q => q * k1), ay: sy.map(q => q * k1), az: sz.map(q => q * k1), cap };
  } catch (e) { return null; }
}

export function createSeaSpray(THREE, o) {
  const { waveU, SZ } = o;
  const f = (v) => (Math.round(v * 1000) / 1000).toFixed(3);
  const tex = new THREE.TextureLoader().load(o.base + 'assets/fx/spray.webp');
  tex.colorSpace = THREE.NoColorSpace; tex.anisotropy = 4; tex.minFilter = THREE.LinearMipmapLinearFilter;

  // --------------------------------------------------- bảng hạt (thứ tự vẽ: xa → gần) --
  // mỗi hạt: aI = (lớp, kiểu, ô / vua, chu kỳ) · aR = (pha, ngẫu nhiên ×3)
  // Kiểu: 0 khối trắng cuộn · 1 sương · 2 bọt · 3 tấm nước bắn · 4 đám giọt li ti · 5 giọt (lần vẽ riêng)
  const LIFE = [1.7, 2.6, 1.5, 0.95, 1.25, 1.5];
  const PU = [], DR = [];
  const cont = (cls, sub, n, kslot) => { for (let i = 0; i < n; i += 1) (sub === 5 ? DR : PU).push([cls, sub, kslot || 0, LIFE[sub] * (1.2 + Math.random() * 0.5), Math.random(), Math.random(), Math.random(), Math.random()]); };
  const burst = (cls, slots, per, mix) => {
    for (let s = 0; s < slots; s += 1) {
      const P = Array.isArray(per) ? per[s % per.length] : per, ph = ((s / slots) + Math.random() * 0.35 / slots) % 1;
      for (const [sub, n] of mix) for (let i = 0; i < n; i += 1) (sub === 5 ? DR : PU).push([cls, sub, s, P, ph, Math.random(), Math.random(), Math.random()]);
    }
  };
  // vua (sau ngọn sóng) trước, rồi ngọn, rồi chân sóng / mặt đường
  for (let k = 0; k < 4; k += 1) for (const [sub, n] of [[1, 4], [0, 6], [3, 2], [4, 3], [2, 3], [5, 70]]) for (let i = 0; i < n; i += 1) (sub === 5 ? DR : PU).push([8, sub, k, 1, 0, Math.random(), Math.random(), Math.random()]);
  for (let k = 0; k < 4; k += 1) { cont(7, 1, 3, k); cont(7, 0, 4, k); cont(7, 2, 6, k); cont(7, 4, 2, k); cont(7, 5, 30, k); }
  cont(0, 1, 100); cont(0, 0, 36); cont(0, 4, 24); cont(0, 5, 180);
  cont(1, 0, 48);   // [sóng thật] đỉnh đã vỡ trắng: khối nước trắng sôi dày hơn
  burst(2, 8, 2.4, [[1, 2], [0, 4], [4, 3], [2, 2], [5, 28]]);
  burst(4, 6, 2.4, [[1, 3], [0, 5], [3, 1], [4, 3], [2, 2], [5, 36]]);
  cont(9, 5, 80);
  cont(5, 1, 10); cont(5, 0, 14); cont(5, 4, 8); cont(5, 5, 80);
  burst(6, 2, [4.7, 6.1], [[1, 2], [3, 2], [0, 3], [4, 5], [2, 4], [5, 90]]);

  function geo(list) {
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    const a = new Float32Array(list.length * 4), b = new Float32Array(list.length * 4);
    list.forEach((p, i) => { a.set(p.slice(0, 4), i * 4); b.set(p.slice(4, 8), i * 4); });
    g.setAttribute('aI', new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute('aR', new THREE.InstancedBufferAttribute(b, 4));
    g.instanceCount = list.length;
    return g;
  }

  const V3 = () => new THREE.Vector3(), V4 = (w) => new THREE.Vector4(0, -12, 2, w);
  const U = {
    uMap: { value: tex }, uTime: waveU.uTime, uLvl: waveU.uLvl, uCr: waveU.uCr, uXEnd: waveU.uXEnd, uFlood: waveU.uFlood, uLip: waveU.uLip,
    uA: { value: 1 }, uI: { value: 1 }, uQ: { value: 1 }, uXL: { value: -14 }, uXR: { value: 6 }, uXLv: { value: 0 }, uXRv: { value: 0 },
    uWind: { value: new THREE.Vector3(-1.0, 0, -1.1) },
    uKing: { value: [0, 1, 2, 3].map(() => V4(0)) }, uKingH: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, 10, 14, 0)) },
    uKEv: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(-99, 0, 0, 0)) },
    uSunDir: { value: V3() }, uSunCol: { value: V3() }, uFillDir: { value: V3() }, uFillCol: { value: V3() },
    uA0: { value: V3().set(0.4, 0.45, 0.5) }, uAX: { value: V3() }, uAY: { value: V3() }, uAZ: { value: V3() },
    uPL: { value: [0, 1, 2, 3, 4].map(() => new THREE.Vector4(0, -100, 0, 1)) }, uPLc: { value: [0, 1, 2, 3, 4].map(() => V3()) },
    uRes: { value: new THREE.Vector2(1080, 1920) }, uFlash: { value: 0 },
    fogColor: { value: new THREE.Color() }, fogNear: { value: 1 }, fogFar: { value: 2000 }, fogDensity: { value: 0.00025 }
  };

  // ------------------------------------------------------------------ GLSL --
  const C = f(SZ.C), Fz = f(SZ.F), B = f(SZ.B);
  const common = `
  uniform float uTime, uLvl, uCr, uXEnd, uFlood, uLip, uA, uI, uQ, uXL, uXR, uXLv, uXRv, uFlash;
  uniform vec3 uWind, uSunDir, uSunCol, uFillDir, uFillCol, uA0, uAX, uAY, uAZ;
  uniform vec4 uKing[4]; uniform vec4 uKingH[4]; uniform vec4 uKEv[4]; uniform vec4 uPL[5]; uniform vec3 uPLc[5]; uniform vec2 uRes;
  attribute vec4 aI; attribute vec4 aR;
  vec4 hash42(vec2 p) { vec4 p4 = fract(vec4(p.xyxy) * vec4(0.1031, 0.1030, 0.0973, 0.1099)); p4 += dot(p4, p4.wzxy + 33.33); return fract((p4.xxyz + p4.yzzw) * p4.zywx); }
  // ---- [sóng thật] hình sóng: CHUNG 1 nguồn với mặt nước (seashape.js) — sst / wigF / seaB / seaStage / crestTop / seaAt / seaH / seaCrest / seaTip / surfH
  ${shapeGLSL(SZ)}
  float crestH(float x) { return seaCrest(x).x; }          // độ cao đỉnh ngọn thật (kể cả vai sóng)
  float crestZ(float x) { return seaCrest(x).y; }          // z thật của đỉnh ngọn (mép ngọn cuộn tới trước)
  float footZ() { return ${Fz} + seaSurge(); }            // z thật của chân sóng (dồn tới / lùi lại)
  // chỗ mép ngọn đập xuống (nhịp vỡ ≈ 0,48): mũi mép lúc đổ mạnh nhất — vị trí ổn định theo x (không trôi theo nhịp hiện tại)
  vec2 seaImpact(float x) {
    float ct = uLvl + uCr * 1.12 * (1.0 + 0.12 * sin(x * 0.29 + 0.7) + 0.07 * sin(x * 0.67 - 1.1) + 0.04 * sin(x * 1.43 + 2.3 - uTime * 0.2)), sg = seaSurge();
    float k = clamp((ct - ${f(SEA_FOOT)}) * 0.25, 0.3, 1.4), Pl = 0.9 * uLip * seaPk(x), r = k * (0.15 + 0.7 * Pl + 0.07), d = k * (0.25 + 0.075);
    float thT = SEA_PI + 2.2 * Pl + 0.15, cy = ct - r - d, cz = ${f(-SZ.C)} - sg - r;
    float m = seaM(x), s = sst(0.0, -1.2, x - wigF(${C}));
    vec2 P = vec2(cy - (r + d) * cos(thT), -(cz + (r + d) * sin(thT)));
    return vec2(mix(-0.35 + (P.x + 0.35) * m, P.x, s), mix(${f(SZ.L1)} + (P.y - ${f(SZ.L1)}) * m, P.y, s));
  }
  float groundY(float z) { return (z > -3.6 && z < 3.6) ? 0.0 : 0.16; }
  float surfY(vec3 p) { return max(surfH(p.x, p.z), groundY(p.z)); }
  // rơi có lực cản (k) + gia tốc không đổi (trọng lực + gió kéo)
  vec3 ballP(vec3 p0, vec3 v0, float k, vec3 acc, float t) { vec3 vT = acc / k; return p0 + vT * t + (v0 - vT) * (1.0 - exp(-k * t)) / k; }
  vec3 ballV(vec3 v0, float k, vec3 acc, float t) { vec3 vT = acc / k; return vT + (v0 - vT) * exp(-k * t); }
  float lifeOf(float sub) { return sub < 0.5 ? ${f(LIFE[0])} : sub < 1.5 ? ${f(LIFE[1])} : sub < 2.5 ? ${f(LIFE[2])} : sub < 3.5 ? ${f(LIFE[3])} : sub < 4.5 ? ${f(LIFE[4])} : ${f(LIFE[5])}; }
  float gP;   // chu kỳ của hạt: đời hạt không vượt quá (hết đời rồi mới sinh lại)
  struct S { vec3 p; vec3 v; vec3 p0; float size; float asp; float alpha; float erode; float cell; float rot; float align; float push; float thin; float anchor; float nk; float wet; float surf; };
  // một hạt của 1 cú nước bắn: gốc p0, cỡ bs, hướng hắt chính fw (xz), toả ngang sp, tầm hắt fz, sức bắn lên up
  void blast(float sub, vec3 p0, float bs, vec2 fw, float sp, float fz, float up, float sk, float age, vec4 r, vec4 r2, inout S s) {
    vec3 L = vec3(-fw.y, 0.0, fw.x), Fw = vec3(fw.x, 0.0, fw.y), g = vec3(0.0, -9.8, 0.0);
    float life = min(lifeOf(sub) * (0.8 + 0.4 * r2.w), gP * 0.97), a = age / life;
    s.p0 = p0;
    if (a >= 1.0 || age < 0.0) { s.alpha = 0.0; return; }
    if (sub < 0.5) {                       // khối nước trắng cuộn: bốc lên, nở to, tan dần thành sương
      vec3 v0 = (L * sp * 0.55 * (r.x * 2.0 - 1.0) + Fw * fz * (0.15 + 0.45 * r.z) + vec3(0.0, up * (0.5 + 0.5 * r.y), 0.0)) * bs;
      vec3 acc = g * 0.5 + uWind * 0.5;
      s.p = ballP(p0, v0, 1.5, acc, age); s.v = v0 + vec3(0.0, 0.5, 0.0);   // thớ nước hướng theo đà bắn ban đầu (không lật khi rơi)
      s.size = bs * sk * (0.6 + 0.45 * r.w) * (0.5 + 0.8 * sqrt(a)); s.asp = 0.9 + 0.25 * r2.z;
      s.alpha = 0.85 * sst(0.0, 0.07, age) * (1.0 - sst(0.35, 1.0, a)); s.erode = 0.04 + 0.62 * pow(a, 1.2);
      s.cell = floor(r2.x * 3.99); s.align = 1.0; s.push = 0.5 * s.size; s.thin = 0.2; s.nk = 1.0;
    } else if (sub < 1.5) {                // sương: nở to, trôi theo gió, bốc lên nhẹ, tan dần
      vec3 v0 = (L * sp * 0.6 * (r.x * 2.0 - 1.0) + Fw * fz * 0.3 * r.z + vec3(0.0, up * 0.3 * (0.4 + r.y), 0.0)) * bs;
      vec3 acc = uWind * 1.4 + vec3(0.0, 0.45, 0.0);
      s.p = ballP(p0, v0, 1.6, acc, age); s.v = ballV(v0, 1.6, acc, age);
      s.size = bs * sk * (0.4 + 1.0 * sqrt(a)) * (0.75 + 0.5 * r.w); s.asp = 1.0 + 0.35 * r2.z;
      s.alpha = 0.45 * sst(0.0, 0.12, a) * (1.0 - sst(0.3, 1.0, a)); s.erode = 0.02 + 0.3 * a;
      s.cell = 4.0 + floor(r2.x * 3.99); s.rot = r2.y * 6.2832 + age * (r2.z - 0.5) * 0.4; s.push = 0.6 * s.size; s.thin = 0.85; s.nk = 0.5;
    } else if (sub < 2.5) {                // bọt trắng: văng lên, lộn vòng, rơi xuống
      vec3 v0 = (L * sp * (r.x * 2.0 - 1.0) + Fw * fz * (0.25 + 0.6 * r.z) + vec3(0.0, up * (0.3 + 0.4 * r.y), 0.0)) * bs;
      vec3 acc = g + uWind * 0.4;
      s.p = ballP(p0, v0, 0.7, acc, age); s.v = ballV(v0, 0.7, acc, age);
      s.size = bs * sk * (0.2 + 0.14 * r.w) * (0.8 + 0.7 * a); s.asp = 1.1 + 0.3 * r2.z;
      s.alpha = 0.8 * sst(0.0, 0.06, age) * (1.0 - sst(0.4, 1.0, a)); s.erode = 0.04 + 0.55 * a;
      s.cell = 8.0 + floor(r2.x * 3.99); s.rot = r2.y * 6.2832 + age * (r2.z - 0.5) * 2.0; s.push = 0.6 * s.size; s.thin = 0.3; s.nk = 1.0;
    } else if (sub < 3.5) {                // tấm nước bắn lên: gốc cố định, vươn lên thành thùy rồi rách, tan
      float grow = 0.3 + 0.7 * (1.0 - exp(-6.0 * age));
      s.p = p0 + vec3(0.0, up * 0.04 * age, 0.0); s.v = vec3(0.0, up, 0.0);
      s.size = bs * sk * (0.5 + 0.3 * r.y) * grow * min(up / 6.0, 1.5); s.asp = 0.85 + 0.35 * r.x;
      s.alpha = 0.7 * sst(0.0, 0.05, age) * (1.0 - sst(0.3, 1.0, a)); s.erode = 0.04 + 0.6 * pow(a, 1.2);
      s.cell = 12.0 + floor(r.w * 1.99); s.rot = (r.z - 0.5) * 0.5 + fw.x * 0.3; s.anchor = 1.0; s.push = 0.3; s.thin = 0.55; s.nk = 0.7;
    } else if (sub < 4.5) {                // đám giọt li ti: bay theo đường đạn, toả rộng, thưa dần
      vec3 v0 = (L * sp * 1.2 * (r.x * 2.0 - 1.0) + Fw * fz * (0.1 + 0.8 * r.z) + vec3(0.0, up * (0.4 + 0.6 * r.y), 0.0)) * bs;
      vec3 acc = g * 0.8 + uWind * 0.5;
      s.p = ballP(p0, v0, 0.6, acc, age); s.v = ballV(v0, 0.6, acc, age);
      s.size = bs * sk * (0.3 + 0.2 * r.w) * (0.6 + 0.9 * a); s.asp = 1.0 + 0.3 * r2.z;
      s.alpha = 0.55 * sst(0.0, 0.05, age) * (1.0 - sst(0.35, 1.0, a)); s.erode = 0.02 + 0.45 * a;
      s.cell = 14.0 + floor(r2.x * 1.99); s.rot = r2.y * 6.2832; s.push = 0.4 * s.size; s.thin = 1.0; s.nk = 0.0;
    } else {                               // giọt: đa số < 1 điểm ảnh, vài giọt to mờ; mờ dần khi bay xa nguồn
      float sp2 = 0.65 + 0.6 * r.w;
      vec3 v0 = (L * sp * 1.4 * (r.x * 2.0 - 1.0) + Fw * fz * (r.z * 1.2 - 0.15) + vec3(0.0, up * (0.35 + 0.7 * r.y), 0.0)) * bs * sp2;
      vec3 acc = g + uWind * 0.35;
      s.p = ballP(p0, v0, 0.35, acc, age); s.v = ballV(v0, 0.35, acc, age);
      float big = pow(r2.x, 8.0);
      s.size = (0.0045 + 0.012 * r2.x * r2.x + 0.026 * big) * (0.85 + 0.25 * sk);
      s.alpha = mix(0.45, 0.28, big) * sst(0.0, 0.03, age) * (1.0 - sst(0.6, 1.0, a)) * (1.0 - sst(1.6, 2.6, length(s.p - p0)));
      s.push = 0.6;
    }
  }
  // mặt / ngực Vua Biển Cả: hạt nằm TRƯỚC vua mà chiếu lên thân vua thì mờ bớt (mặt chỉ bị che tối đa ~1/4)
  float kingVeil(vec3 p, vec3 cam) {
    float att = 1.0;
    for (int i = 0; i < 4; i++) {
      vec4 K = uKing[i], KH = uKingH[i];
      if (K.w < 0.01 || p.z < K.y + 0.3) continue;
      vec3 D = p - cam; float t = (K.y - cam.z) / min(D.z, -1e-3); vec3 Q = cam + D * t;
      float Hh = KH.z, top = KH.y, head = sst(top - 0.24 * Hh, top - 0.17 * Hh, Q.y);
      float hw = Hh * mix(0.15, 0.085, head);
      float m = (1.0 - sst(0.7, 1.2, abs(Q.x - K.x) / hw)) * sst(KH.x - 0.3, KH.x + 0.6, Q.y) * (1.0 - sst(top - 0.05, top + 0.5, Q.y));
      att *= 1.0 - m * mix(0.6, 0.9, head) * min(1.0, K.w);
    }
    return att;
  }
  bool sim(out S s, vec3 cam) {
    s.p = vec3(0.0); s.v = vec3(0.0); s.p0 = vec3(0.0); s.size = 0.0; s.asp = 1.0; s.alpha = 0.0; s.erode = 0.0; s.cell = 0.0; s.rot = 0.0; s.align = 0.0; s.push = 0.0; s.thin = 0.5; s.anchor = 0.0; s.nk = 1.0; s.wet = 0.0; s.surf = -99.0;
    float cls = aI.x, sub = aI.y, slot = aI.z, P = aI.w;
    if (fract(aR.y * 7.13 + aR.z * 3.1) > uQ) return false;     // máy yếu: bớt hạt
    float age, n;
    gP = P;
    if (cls > 7.5 && cls < 8.5) { vec4 E = uKEv[int(slot)]; age = uTime - E.x; n = E.x; gP = 99.0; if (E.y <= 0.0 || age < 0.0 || age > 4.0) return false; }
    else { float cyc = (uTime + aR.x * P) / P; n = floor(cyc); age = fract(cyc) * P; }
    bool isB = cls > 1.5 && cls < 2.5 || cls > 3.5 && cls < 4.5 || cls > 5.5 && cls < 6.5;
    vec4 hb = hash42(vec2(isB ? slot * 17.13 + cls * 101.7 : aR.y * 733.1 + cls * 11.3 + sub * 5.1, n + 0.37));
    vec4 r = hash42(vec2(aR.z * 919.3 + cls * 3.7 + sub, n + 0.5)), r2 = hash42(vec2(aR.w * 613.9 + sub * 7.0, n + 7.0));
    // khung nhìn LÚC SINH (biển trượt theo lối chơi → hạt đang bay đi theo nước, không dính vào màn hình)
    float xL = uXL - uXLv * age, xs = max(4.0, uXR - uXRv * age - xL);
    float I = uI, w = 1.0;
    bool slide = false;
    if (cls < 0.5) {                       // bụi gió dọc cả ngọn sóng: bay ngược ra sau, lên trên; 1/4 số giọt hắt tới trước
      float x = xL + xs * hb.x, t0 = uTime - age; vec2 cr = seaCrest(x); float ch = cr.x; vec3 St = seaStage(seaB(x));
      float gust = 0.5 + 0.5 * sin(x * 0.45 - t0 * 0.9 + sin(x * 0.17 + t0 * 0.4) * 2.5);   // gió giật thành từng cơn chạy dọc ngọn
      w = sst(0.35, 1.9, ch) * mix(0.3, 1.0, gust) * (0.45 + 0.55 * St.x + 0.4 * St.y);   // [sóng thật] ngọn dốc / mép đang đổ / vừa vỡ thì bụi nhiều
      bool fwd = sub > 4.5 && hb.y < 0.25;
      blast(sub, vec3(x, ch + 0.1, cr.y + 0.05), 0.85 + 0.35 * I, vec2(0.0, fwd ? 1.0 : -1.0), 1.0, fwd ? 1.8 : 3.2, sub > 4.5 ? 4.2 : sub > 0.5 && sub < 1.5 ? 7.0 : 4.6, 1.0, age, r, r2, s);
      if (sub > 0.5 && sub < 1.5) { s.alpha *= 1.5; s.size *= 1.3; s.thin = 0.95; } else if (sub < 0.5) { s.alpha *= 0.5; s.size *= 0.75; }
    } else if (cls < 1.5) {                // bọt sôi trên mép ngọn: khối trắng nhỏ trồi lên rồi đổ tới trước
      float x = xL + xs * hb.x; vec2 cr = seaCrest(x); vec3 St = seaStage(seaB(x)); w = sst(0.6, 2.0, cr.x) * (0.2 + 0.8 * St.y);   // [sóng thật] chỗ đã vỡ trắng
      blast(0.0, vec3(x, cr.x - 0.1, cr.y + 0.35), 0.5 + 0.25 * I, vec2(0.0, 1.0), 0.8, 0.9, 2.2, 0.8, age, r, r2, s);
      s.alpha *= 0.7;
    } else if (cls < 2.5) {                // nổ nước dọc ngọn: khối trắng bốc lên + sương + đám giọt; bọt rơi xuống rồi trượt dọc mặt sóng
      // [sóng thật] nổ đúng chỗ mép ngọn vừa đập xuống: điểm đó chạy sang phải theo nhịp vỡ (seashape.js) → chuỗi nổ chạy dọc ngọn
      float xi = ${f(SEA_S)} * ((uTime - age) * ${f(1 / SEA_T)} - 0.48);
      float x = xi - floor((xi - xL) * ${f(1 / SEA_S)}) * ${f(SEA_S)} + (hb.x - 0.5) * 2.4, ch = crestH(x); w = sst(0.5, 2.0, ch) * step(x, xL + xs + 1.0);
      float bs = (0.55 + 0.6 * hb.y) * (0.65 + 0.45 * I);
      vec2 ip = seaImpact(x); vec3 p0 = vec3(x, ip.x + 0.1, ip.y + 0.15);
      if (sub > 1.5 && sub < 2.5) {
        float life = min(2.1 * (0.8 + 0.4 * r2.w), gP * 0.97), a = age / life;
        if (a >= 1.0) return false;
        float lat = (r.x * 2.0 - 1.0) * 0.9 * bs;
        float z = min(p0.z + (0.6 + 0.8 * r.z) * bs * age + 1.4 * age * age, footZ() - 0.5);
        float xx = x + lat * age, hop = p0.y + (2.2 + 2.0 * r.y) * bs * age - 4.9 * age * age;
        s.size = bs * (0.16 + 0.1 * r.w) * (0.8 + 0.6 * a);
        float ys = surfH(xx, z);
        s.p = vec3(xx, max(ys + 0.3 * s.size, hop), z); s.v = vec3(lat, 0.0, 1.0); s.p0 = p0;
        s.asp = 1.3 + 0.3 * r2.z; s.alpha = 0.6 * sst(0.0, 0.06, age) * (1.0 - sst(0.3, 1.0, a)); s.erode = 0.06 + 0.65 * a;
        s.cell = 8.0 + floor(r2.x * 3.99); s.rot = r2.y * 6.2832 + age * (r2.z - 0.5) * 1.5; s.push = 1.2 * s.size + 0.3; s.thin = 0.5; s.nk = 0.7;
        slide = true;
      } else blast(sub, p0, bs, normalize(vec2((hb.z - 0.5) * 0.8, 1.0)), 1.1, 2.2 + 1.6 * hb.z, 6.8, 1.25, age, r, r2, s);
    } else if (cls < 4.5) {                // vai sóng sập bên phải: nổ nước nặng + sương dày + tấm nước
      float x = uXEnd + mix(-0.8, 3.0, hb.x), hh = crestH(x);
      w = sst(0.2, 1.2, hh);
      float bs = (0.8 + 0.55 * hb.z) * (0.7 + 0.4 * I);
      blast(sub, vec3(x, max(0.2, hh * mix(0.5, 1.0, hb.y)) - (sub > 2.5 && sub < 3.5 ? 0.5 : 0.0), crestZ(x) + 0.8), bs, normalize(vec2(0.35, 1.0)), 1.3, 2.4, 6.4, 1.2, age, r, r2, s);
    } else if (cls < 5.5) {                // chân sóng đập vào vỉa hè bên kia đường — chỉ chỗ thật sự có nước
      // [sóng thật] chân sóng thật (dồn tới / lùi lại) — mạnh lên khi nước trắng đổ tới chân
      float xr = min(xL + xs, uXEnd + 0.5), x = xL + (xr - xL) * hb.x, fz = footZ(), ht = surfH(x, fz - 0.7);
      w = sst(0.6, 2.0, crestH(x)) * sst(-0.15, 0.05, ht) * (0.45 + 0.55 * seaSwash(seaB(x)));
      blast(sub, vec3(x, max(0.12, ht), fz - 0.55 + 0.3 * hb.y), 0.7 + 0.4 * hb.z, vec2(0.0, 1.0), 1.0, 1.6, 3.8, 0.9, age, r, r2, s);
    } else if (cls < 6.5) {                // cú tạt lớn: hắt nước ào ra mặt đường
      float x = xL + 2.0 + (min(-1.0, uXEnd) - xL - 2.0) * hb.x; w = sst(0.6, 2.0, crestH(x)) * step(0.25, hb.w) * (0.3 + 0.7 * seaSwash(seaB(x)));   // [sóng thật] lúc nước trắng đổ tới chân
      blast(sub, vec3(x, sub > 2.5 && sub < 3.5 ? 0.0 : 0.3, footZ() - 1.3), (1.25 + 0.6 * hb.y) * (0.75 + 0.35 * I), normalize(vec2((hb.z - 0.5) * 0.6, 1.0)), 1.3, 3.6, 7.2, sub < 1.5 ? 0.85 : 1.3, age, r, r2, s);
      float gy = groundY(s.p.z), pen = gy - s.p.y;
      if (pen > 0.0 && (sub > 1.5 && sub < 2.5 || sub > 3.5 && sub < 4.5)) {   // rơi xuống đường: vệt ướt sẫm bẹt, tan nhanh (không thành cục bọt trắng)
        float tl = pen / max(-s.v.y, 1.0);
        s.p.y = gy + 0.02; s.size *= 0.55; s.asp *= 3.2; s.rot = 0.0; s.wet = 1.0; s.push = 0.05; s.erode = 0.1;
        s.alpha = 0.42 * (1.0 - sst(0.0, 0.8, tl)) * sst(0.0, 0.1, s.alpha);
      }
    } else if (cls < 7.5) {                // nước sục quanh thân Vua Biển Cả ở mặt nước
      vec4 K = uKing[int(slot)]; if (K.w < 0.01) return false; w = K.w;
      float th = hb.x * 6.2832; vec2 rd = vec2(cos(th), sin(th));
      blast(sub, vec3(K.x + rd.x * K.z, uLvl + 0.3, K.y + rd.y * K.z * 0.7), (0.8 + 0.4 * hb.y) * (0.7 + 0.4 * I), rd, 0.8, 1.2, sub > 4.5 ? 7.0 : 5.5, 1.3, age, r, r2, s);
      s.push = min(s.push, 0.4);
    } else if (cls < 8.5) {                // cột nước lớn 2 BÊN vua khi trồi lên / chìm xuống (không phun ngay trước mặt)
      vec4 K = uKing[int(slot)], E = uKEv[int(slot)], KH = uKingH[int(slot)];
      float th = hb.x < 0.5 ? mix(-0.6, 0.96, hb.x * 2.0) : mix(2.18, 3.74, hb.x * 2.0 - 1.0);   // chừa ±35° hướng máy quay
      vec2 rd = vec2(cos(th), sin(th)); float rad = max(K.z * 1.1, 0.15 * KH.z);
      age -= hb.y * 0.25;
      blast(sub, vec3(K.x + rd.x * rad, uLvl + 0.2, K.y + rd.y * rad * 0.6), E.y * (1.0 + 0.35 * hb.z), rd, 0.6, 1.6, 7.0 + 0.45 * KH.z, 2.0, age, r, r2, s);
      s.push = min(s.push, 0.5); if (sub > 0.5 && sub < 1.5) { s.size *= 0.6; s.alpha *= 0.6; }
    } else {                               // giọt bắn ra từ mặt sóng
      float x = xL + (xs - 1.5) * hb.x; w = sst(0.6, 2.2, crestH(x));
      float z = mix(crestZ(x) - 0.2, footZ() - 0.8, hb.y);   // [sóng thật] đúng mặt sóng thật (theo z thật)
      blast(5.0, vec3(x, surfH(x, z) + 0.1, z + 0.2), 0.45 + 0.3 * hb.z, vec2(0.0, 1.0), 0.8, 1.2, 2.6, 0.7, age, r, r2, s);
    }
    // chạm mặt nước / mặt đường thì mất (nước hoà vào sóng); khối / sương bay trong không khí thì không
    float sy = cls > 6.5 && cls < 8.5 ? uLvl : surfY(s.p);
    if (!slide && s.wet < 0.5) s.surf = sy;            // phần tấm thấp hơn mặt nước tại tâm hạt thì mờ dần (không lộ vết cắt thẳng)
    bool land = !slide && s.wet < 0.5 && sub > 1.5;
    if (land) s.alpha *= sst(-0.35, 0.1, s.p.y - sy);
    s.alpha *= w * uA * kingVeil(s.p, cam);
    return s.alpha > 0.002;
  }
  // ánh sáng tại tâm hạt (thế giới): đèn điểm (đèn đường, chớp)
  vec3 ptLight(vec3 wp) { vec3 c = vec3(0.0); for (int i = 0; i < 5; i++) { vec3 d = uPL[i].xyz - wp; float l = length(d); float fo = 1.0 / max(pow(l, 1.6), 2.5); fo *= pow(clamp(1.0 - pow(l / uPL[i].w, 4.0), 0.0, 1.0), 2.0); c += uPLc[i] * fo; } return min(c * 0.3, vec3(0.35)); }
  vec3 amb(vec3 n) { return max(uA0 + uAX * n.x + uAY * n.y + uAZ * n.z, uA0 * 0.2); }
  // tán xạ tới trước (ngược nắng) — kẹp ≤ 3 rồi chuẩn về 0..1 (không nhân nắng lên gấp 7 như trước)
  float fwdS(float c, float g) { return min((1.0 - g * g) / pow(1.0 + g * g - 2.0 * g * c, 1.5), 3.0) / 3.0; }
  `;
  const camLocal = 'vec3 camL = cameraPosition - modelMatrix[3].xyz;';

  // ---- khối (atlas có pháp tuyến giả + độ dày)
  const puffMat = new THREE.ShaderMaterial({
    uniforms: U, transparent: true, depthWrite: false, depthTest: true, fog: true,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
    vertexShader: common + `
    #include <fog_pars_vertex>
    varying vec2 vUv; varying float vA, vEr, vThin, vNk, vAng, vPh, vWet, vSurf; varying vec3 vPt;
    void main() {
      ${camLocal}
      S s; if (!sim(s, camL)) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
      vec4 wp = modelMatrix * vec4(s.p, 1.0); vec4 mv = viewMatrix * wp;
      float ang = s.rot;
      if (s.align > 0.5) { vec4 m2 = viewMatrix * (wp + vec4(s.v * 0.05, 0.0)); vec2 d = m2.xy / -m2.z - mv.xy / -mv.z; if (dot(d, d) > 1e-12) ang = atan(d.y, d.x) - 1.5708; }
      vec2 ex = vec2(cos(ang), sin(ang)), ey = vec2(-ex.y, ex.x);
      vec2 c = position.xy; if (s.anchor > 0.5) c.y += 1.0;
      vec3 off = vec3(ex * c.x * s.size * s.asp + ey * c.y * s.size, s.push);
      mv.xyz += off;
      gl_Position = projectionMatrix * mv;
      vec4 mvPosition = mv;
      #include <fog_vertex>
      float cl = s.cell; vec2 cuv = position.xy * 0.485 + 0.5;
      vUv = (vec2(mod(cl, 4.0), 3.0 - floor(cl / 4.0)) + cuv) * 0.25;
      vA = s.alpha; vEr = s.erode; vThin = s.thin; vNk = s.nk; vAng = ang; vWet = s.wet;
      vSurf = s.p.y + (vec4(off, 0.0) * viewMatrix).y - s.surf;   // độ cao điểm này của tấm so với mặt nước tại tâm hạt
      vPh = fwdS(dot(normalize(wp.xyz - cameraPosition), uSunDir), 0.6);
      vPt = ptLight(wp.xyz) + vec3(0.55, 0.62, 0.85) * uFlash;
    }`,
    fragmentShader: `
    uniform sampler2D uMap; uniform vec3 uSunDir, uSunCol, uFillDir, uFillCol, uA0, uAX, uAY, uAZ;
    varying vec2 vUv; varying float vA, vEr, vThin, vNk, vAng, vPh, vWet, vSurf; varying vec3 vPt;
    #include <fog_pars_fragment>
    float sst(float a, float b, float x) { float t = clamp((x - a) / (b - a), 0.0, 1.0); return t * t * (3.0 - 2.0 * t); }
    void main() {
      vec4 tx = texture2D(uMap, vUv, -0.6);   // nét hơn 1 nấc mipmap (giữ lấm tấm giọt)
      float a = vA * sst(vEr, vEr + 0.45, tx.a) * (0.6 + 0.4 * tx.a) * sst(-0.3, 0.3, vSurf);   // mép luôn mềm; chìm dần vào mặt nước
      if (a < 0.003) discard;
      vec3 n = normalize(vec3((tx.rg * 2.0 - 1.0) * vNk * 1.6, 1.0));
      vec2 ex = vec2(cos(vAng), sin(vAng)), ey = vec2(-ex.y, ex.x);
      vec3 Lv = (viewMatrix * vec4(uSunDir, 0.0)).xyz, Fv = (viewMatrix * vec4(uFillDir, 0.0)).xyz;
      vec3 Ls = vec3(dot(Lv.xy, ex), dot(Lv.xy, ey), Lv.z), Fs = vec3(dot(Fv.xy, ex), dot(Fv.xy, ey), Fv.z);
      vec3 nw = (vec4(ex * n.x + ey * n.y, n.z, 0.0) * viewMatrix).xyz;    // pháp tuyến trong thế giới (cho ánh trời)
      float T = tx.b, thin = clamp(vThin + (1.0 - T) * 0.4, 0.0, 1.0), self = T * (1.0 - thin);
      float wrap = clamp((dot(n, Ls) + 0.45) / 1.45, 0.0, 1.0);
      // nước trắng tán xạ nhiều lần: mặt khuất nắng vẫn sáng ~1/3; lõi dày tự che (xám nhẹ), mép mỏng ngược nắng sáng viền
      vec3 sun = uSunCol * ((0.42 + 0.78 * wrap) * mix(1.0, 0.74, self) + vPh * thin * 1.1);
      vec3 am = max(uA0 + uAX * nw.x + uAY * nw.y + uAZ * nw.z, uA0 * 0.25) * mix(1.25, 0.95, self);
      float dF = clamp((dot(n, Fs) + 0.4) / 1.4, 0.0, 1.0);
      vec3 col = vec3(0.93) * (sun + uFillCol * dF + am + vPt);
      col = mix(col, col * 0.06, vWet);                                     // nước ướt trên đường: sẫm, không trắng
      gl_FragColor = vec4(col, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      #include <fog_fragment>
      gl_FragColor = vec4(gl_FragColor.rgb * a, a);
    }`
  });

  // ---- giọt: vệt nhoè theo vận tốc trên màn hình; nhỏ hơn 1 điểm ảnh thì mờ theo diện tích phủ
  const dropMat = new THREE.ShaderMaterial({
    uniforms: U, transparent: true, depthWrite: false, depthTest: true, fog: true,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
    vertexShader: common + `
    #include <fog_pars_vertex>
    varying vec2 vQ; varying float vHL, vW, vA; varying vec3 vCol;
    void main() {
      ${camLocal}
      S s; if (!sim(s, camL)) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
      vec4 wp = modelMatrix * vec4(s.p, 1.0);
      vec4 m0 = viewMatrix * wp; m0.z += s.push;
      vec4 m1 = viewMatrix * (wp - vec4(s.v * 0.022, 0.0)); m1.z += s.push;     // ~1/45 s phơi sáng
      vec4 c0 = projectionMatrix * m0, c1 = projectionMatrix * m1;
      vec2 h = uRes * 0.5, p0 = c0.xy / c0.w * h, p1 = c1.xy / c1.w * h;
      vec2 d = p0 - p1; float len = length(d); vec2 dir = len > 0.01 ? d / len : vec2(0.0, 1.0), pr = vec2(-dir.y, dir.x);
      float wpx = s.size * projectionMatrix[1][1] * h.y / c0.w, wv = max(wpx, 0.6);
      float hl = len * 0.5 + wv;
      vec2 ctr = (p0 + p1) * 0.5, q = vec2(position.x * hl, position.y * wv);
      vec2 sp = ctr + dir * q.x + pr * q.y;
      gl_Position = vec4(sp / h * c0.w, c0.z, c0.w);
      vec4 mvPosition = m0;
      #include <fog_vertex>
      vQ = q; vHL = hl - wv; vW = wv;
      vA = s.alpha * pow(wpx / wv, 0.8) * mix(1.0, (2.0 * wv) / (len + 2.0 * wv), 0.6);
      vec3 V = normalize(wp.xyz - cameraPosition);
      float cs = dot(V, uSunDir), glint = fwdS(cs, 0.8) * sst(0.25, 0.75, cs);      // lấp lánh CHỈ khi ngược nắng
      vA *= 1.0 + 0.6 * glint;
      vCol = vec3(0.9) * (uSunCol * (0.3 + 1.3 * glint) + uFillCol * 0.4 + amb(vec3(0.0, 0.6, 0.8)) * 0.9 + ptLight(wp.xyz) + vec3(0.55, 0.62, 0.85) * uFlash);
    }`,
    fragmentShader: `
    varying vec2 vQ; varying float vHL, vW, vA; varying vec3 vCol;
    #include <fog_pars_fragment>
    void main() {
      vec2 q = vec2(max(abs(vQ.x) - vHL, 0.0), vQ.y);
      float r = length(q) / vW, a = (1.0 - smoothstep(0.2, 1.0, r)) * vA * (0.7 + 0.3 * clamp(vQ.x / max(vHL, 0.001) * 0.5 + 0.5, 0.0, 1.0));
      if (a < 0.004) discard;
      gl_FragColor = vec4(vCol, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      #include <fog_fragment>
      gl_FragColor = vec4(gl_FragColor.rgb * a, a);
    }`
  });

  const group = new THREE.Group();
  const puffs = new THREE.Mesh(geo(PU), puffMat), drops = new THREE.Mesh(geo(DR), dropMat);
  // thứ tự vẽ: sau mặt nước (0) + hàng mây SAU thần (3), trước hàng mây TRƯỚC thần (4) → mây trước che bụi nước, mây sau không đè lên;
  // giọt vẽ trước khối sương (sương phủ lên giọt ở sau)
  for (const m of [puffs, drops]) { m.frustumCulled = false; group.add(m); }
  drops.renderOrder = 3.4; puffs.renderOrder = 3.5;
  o.sea.add(group);
  // chỉ để đo / gỡ lỗi khi mở game với ?sprdbg (công cụ đo trong bộ dựng) — chạy thường không lộ gì ra ngoài
  if (typeof location !== 'undefined' && /sprdbg/.test(location.search)) window.__spray = { puffs, drops, U, get sl() { return sl; }, get count() { return [PU.length, DR.length]; } };

  // ------------------------------------------------------------ cập nhật --
  const tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3();
  const sl = [0, 1, 2, 3].map(() => ({ id: null, x: 0, z: -12, r: 2, k: 0, vip: 0, wl: 0, top: 10, H: 14, ev: -99, evS: 0, t0: 0, pend: false, big: 1, kmax: 0, sink: false, seen: -1 }));
  let shE = null, envRot = 0, xL = null, xR = null, lvlP = null, surge = 0, nightK = 1, frameN = 0, T = 0;
  let q = 1, qMax = o.quality || 1, dtA = 1 / 60, slow = 0, fast = 0;
  // đêm: bụi nước chỉ hắt ánh trăng / đèn phố (không sáng trắng như ban ngày)
  function setEnv(sh, ry, night) { shE = sh; envRot = ry || 0; nightK = night ? 0.62 : 1; }
  // mỗi khung, mỗi vua: id · x, z (toạ độ biển) · bán kính thân ở mặt nước · k (0 → 1 trồi lên) · vip · mặt nước ở thân, đỉnh đầu, chiều cao (m)
  function king(id, x, z, r, k, vip, wl, top, H) {
    let s = null;
    for (const c of sl) if (c.id === id) { s = c; break; }
    if (!s) {
      for (const c of sl) if (c.id === null && T - c.ev > 4) { s = c; break; }
      if (!s) for (const c of sl) if (c.id === null) { s = c; break; }
      if (!s) return;
      s.id = id; s.t0 = T; s.pend = true; s.big = k < 0.5 ? 1 : 0.5; s.kmax = k; s.sink = false;
    }
    s.seen = frameN; s.x = x; s.z = z; s.r = r; s.k = k; s.vip = vip; s.wl = wl; s.top = top; s.H = H;
  }
  function update(t, dt, ox, a, lvl, vip, flash, envI) {
    T = t;
    const cam = o.cam;
    group.position.set(ox, 0, 0);
    const rate = lvlP === null ? 0 : (lvl - lvlP) / Math.max(dt, 1e-3); lvlP = lvl; surge = Math.max(surge - dt * 0.8, clamp(rate * 0.35, 0, 0.9));
    U.uA.value = a; U.uI.value = clamp(lvl / 2.2, 0.35, 1.15) * (vip >= 2 ? 1.2 : vip ? 1.1 : 1) * (1 + surge);
    // máy yếu (khung hình chậm kéo dài) → bớt hạt; nhanh lại thì trả dần
    dtA += (dt - dtA) * 0.05;
    if (dtA > 1 / 45) { slow += dt; fast = 0; if (slow > 3 && q > 0.5) { q -= 0.25; slow = 0; } } else if (dtA < 1 / 56) { fast += dt; slow = 0; if (fast > 8 && q < qMax) { q = Math.min(qMax, q + 0.25); fast = 0; } }
    U.uQ.value = Math.min(q, qMax);
    // mép trái / phải khung nhìn ở độ sâu ngọn sóng (toạ độ biển) + tốc độ trôi (để hạt đang bay không dính vào màn hình)
    tmp.set(-1, 0, 0.5).unproject(cam).sub(cam.position);
    const xw = cam.position.x + tmp.x * (SZ.C - cam.position.z) / tmp.z - ox - 1.0;
    tmp.set(1, 0, 0.5).unproject(cam).sub(cam.position);
    const xr = Math.max(xw + 4, Math.min(waveU.uXEnd.value + 3.4, cam.position.x + tmp.x * (SZ.C - cam.position.z) / tmp.z - ox + 1.0));
    if (xL === null || dt <= 0) { xL = xw; xR = xr; U.uXLv.value = 0; U.uXRv.value = 0; }
    else {
      const k = Math.min(1, dt * 3), nl = xL + (xw - xL) * k, nr = xR + (xr - xR) * k;
      U.uXLv.value += ((nl - xL) / dt - U.uXLv.value) * Math.min(1, dt * 8); U.uXRv.value += ((nr - xR) / dt - U.uXRv.value) * Math.min(1, dt * 8);
      xL = nl; xR = nr;
    }
    U.uXL.value = xL; U.uXR.value = xR;
    // vua: giữ chỗ cố định theo id; mới trồi lên / bắt đầu chìm → cột nước lớn
    for (let i = 0; i < 4; i += 1) {
      const s = sl[i];
      if (s.id !== null && s.seen !== frameN) { s.id = null; s.sink = false; s.pend = false; s.k = 0; }
      if (s.id !== null) {
        // cột nước: lúc vua đã trồi và vào khung nhìn (biển trượt vào từ mép trái) — hoặc muộn nhất 1,4 s
        if (s.pend && ((s.k > 0.2 && s.x - s.r > xL - 1.0) || t - s.t0 > 1.4)) { s.pend = false; s.ev = t; s.evS = (s.vip >= 2 ? 1.25 : s.vip ? 1.12 : 1) * s.big; }
        if (s.k > s.kmax) s.kmax = s.k;
        if (s.kmax > 0.95 && s.k < 0.9 && !s.pend && t - s.ev > 1.5 && !s.sink) { s.sink = true; s.ev = t; s.evS = 0.8; }
      }
      U.uKing.value[i].set(s.x, s.z, s.r, s.id === null ? 0 : clamp(s.k * 1.4, 0, 1));
      U.uKingH.value[i].set(s.wl, s.top, s.H, 0);
      U.uKEv.value[i].set(s.ev, t - s.ev < 4.2 ? s.evS : 0, 0, 0);
    }
    frameN += 1;
    // ánh sáng: nắng, đèn phụ, trời HDR (xoay theo môi trường, bỏ đĩa mặt trời), đèn đường / chớp
    const sun = o.sun, fill = o.fill;
    U.uSunDir.value.copy(tmp.copy(sun.position).sub(sun.target.position).normalize());
    U.uSunCol.value.set(sun.color.r, sun.color.g, sun.color.b).multiplyScalar(sun.intensity / Math.PI);
    U.uFillDir.value.copy(tmp2.copy(fill.position).sub(fill.target.position).normalize());
    U.uFillCol.value.set(fill.color.r, fill.color.g, fill.color.b).multiplyScalar(fill.intensity / Math.PI);
    const ei = envI * nightK;
    if (shE) {
      U.uA0.value.fromArray(shE.a0).multiplyScalar(ei);
      // E(n) tra theo hướng R(−θ)·n → hệ số hướng trong thế giới = R(θ)·A
      const c = Math.cos(envRot), s = Math.sin(envRot);
      for (let ch = 0; ch < 3; ch += 1) { const ax = shE.ax[ch], az = shE.az[ch]; const wx = c * ax + s * az, wz = -s * ax + c * az; U.uAX.value.setComponent(ch, wx * ei); U.uAY.value.setComponent(ch, shE.ay[ch] * ei); U.uAZ.value.setComponent(ch, wz * ei); }
    }
    const L = o.lights;
    for (let i = 0; i < 5; i += 1) { const l = L[i]; if (!l) continue; l.getWorldPosition(tmp); U.uPL.value[i].set(tmp.x, tmp.y, tmp.z, l.distance || 1000); U.uPLc.value[i].set(l.color.r, l.color.g, l.color.b).multiplyScalar(l.intensity / Math.PI); }
    U.uFlash.value = flash || 0;
    o.renderer.getDrawingBufferSize(U.uRes.value);
  }
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  // dịch sẵn 2 shader lúc mở game (máy Windows dịch shader chậm → không khựng lúc sóng đầu tiên xuất hiện)
  function warm(scene) { try { const pr = o.renderer.compileAsync ? o.renderer.compileAsync(group, o.cam, scene) : null; if (pr && pr.catch) pr.catch(() => {}); } catch (e) { /* bỏ qua */ } }
  function setQuality(v) { qMax = clamp(v, 0.25, 1); q = Math.min(q, qMax); }
  return { update, king, setEnv, warm, setQuality, group, count: PU.length + DR.length, puffs: PU.length, drops: DR.length, U };
}
