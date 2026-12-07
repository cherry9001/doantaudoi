// Bản cuối — từ ứng viên A + góp ý giám khảo: đầu hạt đậu nằm ngang (sọ sau dài, thấp), mõm tù tròn, miệng ngắn phía trước
// + 4–5 răng thưa to; mắt gần nằm trong vành mí dày (xuyến da), mắt xa là vòm xám nhô khỏi sọ (không còn viền mảnh);
// lòng trắng xám mờ, tròng trầm + con ngươi to; da lục vàng: sáng trên đỉnh, ô-liu đậm phía dưới, đổ bóng kiểu CG (wrap,
// tối ở mép). Thân áo thun to, quần lửng phồng, chân trần xanh, tay gập khuỷu + bàn tay vuốt to, chạy sải dài hất gót.
// Tự dựng bằng mã (không dùng hình của game nào). Giao diện: createToon(THREE, U) → { makeToonZombie, dressToon, toonPose }
export function createToon(THREE, U) {
  const { mergeGeometries, mergeVertices, clamp, TAU } = U;
  const PI = Math.PI;
  // ------------------------------------------------------------------ SDF helpers (số thực, không cấp phát)
  const sdE = (x, y, z, cx, cy, cz, rx, ry, rz) => {
    const a = (x - cx) / rx, b = (y - cy) / ry, c = (z - cz) / rz;
    const k0 = Math.sqrt(a * a + b * b + c * c), k1 = Math.sqrt(a * a / (rx * rx) + b * b / (ry * ry) + c * c / (rz * rz));
    return k1 < 1e-9 ? -Math.min(rx, ry, rz) : k0 * (k0 - 1) / k1;
  };
  const sdS = (x, y, z, cx, cy, cz, r) => Math.sqrt((x - cx) ** 2 + (y - cy) ** 2 + (z - cz) ** 2) - r;
  const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
  const smax = (a, b, k) => -smin(-a, -b, k);
  const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  // ------------------------------------------------------------------ mắt (toạ độ đầu: +X trước, +Y lên, +Z bên phải = phía máy quay)
  const ER = 0.28;
  // [0] mắt xa (−Z): vòm xám nhô khỏi sọ, chìm ~38 % trong da; [1] mắt gần (+Z): nằm trong vành mí dày
  // khung mắt: trục nhìn ax, "lên" yf; hốc mắt mở quanh trục nt (ax chúc xuống TILT) → vành trên dày hơn vành dưới
  const TILT = 0.2, PHI0 = 1.0, PHIC = PHI0 + 0.12, PAD_R = ER * 1.2, PAD_IN = ER * 0.8;   // mép ụ hốc mắt nằm trong ống vành mí → không thành gờ thứ 2
  const EYES = [{ x: 0.33, y: 0.33, z: -0.2, ax: [0.6, 0.42, -0.68], far: 1 }, { x: 0.2, y: 0.24, z: 0.28, ax: [0.44, 0.24, 0.86], far: 0 }].map((e) => {
    const ax = new THREE.Vector3(e.ax[0], e.ax[1], e.ax[2]).normalize();
    const zf = new THREE.Vector3().crossVectors(ax, new THREE.Vector3(0, 1, 0)).normalize(), yf = new THREE.Vector3().crossVectors(zf, ax).normalize();
    const nt = ax.clone().multiplyScalar(Math.cos(TILT)).addScaledVector(yf, -Math.sin(TILT)).normalize();
    return { x: e.x, y: e.y, z: e.z, ax, yf, zf, nt, far: e.far };
  });
  const FAR_CAP = -ER * 0.24;   // da sọ quanh mắt xa phủ tới dưới tâm nhãn cầu một chút
  function padF(E, x, y, z) {
    const px = x - E.x, py = y - E.y, pz = z - E.z, pl = Math.sqrt(px * px + py * py + pz * pz) || 1e-6;
    if (E.far) return smax(pl - ER * 1.07, y - (E.y + FAR_CAP), 0.1);    // cổ da dày ôm chân vòm mắt xa
    const nt = E.nt, ang = Math.acos(clamp((px * nt.x + py * nt.y + pz * nt.z) / pl, -1, 1));
    return -smin(PAD_R - pl, -smin((PHIC - ang) * pl, pl - PAD_IN, 0.03), 0.035);
  }
  // miệng: ngắn, ~1/3 trước của hàm (từ đầu mõm tới dưới mép trước mắt), khoé hơi trễ
  const MOUTH_O = { x: 0.27 }, MSPAN = 0.86;
  const mouthY = (s) => -0.205 - 0.055 * s * s;
  function headF(x, y, z) {
    const az = Math.abs(z);
    let d = sdE(x, y, az, -0.2, 0.0, 0, 0.56, 0.45, 0.5);                   // sọ dài ra sau, tròn
    d = smin(d, sdE(x, y, az, -0.36, -0.15, 0, 0.4, 0.33, 0.43), 0.26);       // gáy trĩu xuống phía sau
    d = smin(d, sdE(x, y, az, 0.19, -0.17, 0, 0.46, 0.3, 0.46), 0.3);        // hàm / má rộng
    d = smin(d, sdE(x, y, az, 0.45, -0.19, 0, 0.3, 0.27, 0.34), 0.28);        // mõm tù tròn, thấp ngang miệng, nhô xa trước mắt
    d = smin(d, sdE(x, y, az, 0.14, 0.04, 0, 0.32, 0.28, 0.34), 0.3);        // trán trước 2 mắt dốc thẳng xuống mõm
    d = smin(d, padF(EYES[1], x, y, z), 0.12); d = smin(d, padF(EYES[0], x, y, z), 0.14);
    // rãnh miệng + môi trên trề nhẹ (chỉ phía trước)
    const ph = Math.atan2(az, x - MOUTH_O.x), m = sstep(MSPAN + 0.14, MSPAN - 0.06, ph) * sstep(0.0, 0.12, x - MOUTH_O.x + 0.2);
    if (m > 0) {
      const dy = y - mouthY(clamp(ph / MSPAN, -1, 1));
      d -= 0.018 * m * Math.exp(-(((dy - 0.05) / 0.04) ** 2));
      d += 0.016 * m * Math.exp(-((dy / 0.028) ** 2));
    }
    return d;
  }
  // tia từ tâm → mặt (tìm điểm đổi dấu rồi chia đôi)
  function rayHit(f, ox, oy, oz, dx, dy, dz, tMax) {
    let t0 = 0, t1 = 0, st = 0.02;
    for (let t = st; t <= tMax; t += st) { if (f(ox + dx * t, oy + dy * t, oz + dz * t) > 0) { t1 = t; t0 = t - st; break; } }
    if (!t1) return tMax;
    for (let i = 0; i < 22; i += 1) { const tm = (t0 + t1) / 2; if (f(ox + dx * tm, oy + dy * tm, oz + dz * tm) > 0) t1 = tm; else t0 = tm; }
    return (t0 + t1) / 2;
  }
  const grad = (f, x, y, z, out) => {
    const e = 0.0025;
    const gx = f(x + e, y, z) - f(x - e, y, z), gy = f(x, y + e, z) - f(x, y - e, z), gz = f(x, y, z + e) - f(x, y, z - e);
    const l = Math.hypot(gx, gy, gz) || 1; out[0] = gx / l; out[1] = gy / l; out[2] = gz / l; return out;
  };
  // trường che khuất (đầu + nhãn cầu + mí) cho AO nướng sẵn
  const occF = (x, y, z) => {
    let d = headF(x, y, z);
    for (let i = 0; i < 2; i += 1) { const E = EYES[i]; d = Math.min(d, sdS(x, y, z, E.x, E.y, E.z, ER * (E.far ? 1.0 : 1.08))); }
    return d;
  };
  // ------------------------------------------------------------------ hình học dùng chung (dựng 1 lần)
  let G = null;
  // màu đỉnh = độ sáng nướng sẵn; chỗ tối ngả vàng-ô-liu (ít xanh dương) như da CG trong ảnh mẫu
  function putShade(col, i, v) { col[i * 3] = v; col[i * 3 + 1] = Math.pow(v, 1.06); col[i * 3 + 2] = Math.pow(v, 1.55); }
  const skinTone = (y) => 0.36 + 0.64 * sstep(-0.46, 0.34, y);
  function addColor(g, fn) {
    if (!g.attributes.normal) g.computeVertexNormals();
    const p = g.attributes.position, nr = g.attributes.normal, n = p.count, c = new Float32Array(n * 3);
    for (let i = 0; i < n; i += 1) putShade(c, i, fn ? fn(p.getX(i), p.getY(i), p.getZ(i), nr.getX(i), nr.getY(i), nr.getZ(i)) : 1);
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g;
  }
  const q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), tv = new THREE.Vector3();
  // ống thuôn bo 2 đầu từ a → b
  function limb(a, b, ra, rb, rs = 14, hs = 5) {
    tv.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const L = tv.length(); tv.normalize();
    const pts = [];
    for (let i = 0; i <= hs; i += 1) { const t = -PI / 2 + i / hs * PI / 2; pts.push(new THREE.Vector2(Math.max(1e-4, ra * Math.cos(t)), ra * Math.sin(t))); }
    for (let i = 1; i <= hs; i += 1) { const t = i / hs * PI / 2; pts.push(new THREE.Vector2(Math.max(1e-4, rb * Math.cos(t)), L + rb * Math.sin(t))); }
    const g = new THREE.LatheGeometry(pts, rs); g.deleteAttribute('uv');
    q.setFromUnitVectors(Y, tv); g.applyQuaternion(q); g.translate(a[0], a[1], a[2]);
    return g;
  }
  function ell(rx, ry, rz, x, y, z, ws = 18, hs = 12) { const g = new THREE.SphereGeometry(1, ws, hs); g.deleteAttribute('uv'); g.scale(rx, ry, rz); g.translate(x, y, z); return g; }
  function mirrorZ(src) {
    const g = src.clone(); g.scale(1, 1, -1);
    const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; }
    g.computeVertexNormals(); return g;
  }
  function buildHead() {
    let g = new THREE.IcosahedronGeometry(1, 24); g.deleteAttribute('normal'); g.deleteAttribute('uv'); g = mergeVertices(g);
    const p = g.attributes.position, n = p.count, nor = new Float32Array(n * 3), col = new Float32Array(n * 3), gr = [0, 0, 0];
    const ox = 0.02, oy = -0.06, oz = 0;
    for (let i = 0; i < n; i += 1) {
      let dx = p.getX(i), dy = p.getY(i), dz = p.getZ(i); const l = Math.hypot(dx, dy, dz); dx /= l; dy /= l; dz /= l;
      const t = rayHit(headF, ox, oy, oz, dx, dy, dz, 1.5);
      const x = ox + dx * t, y = oy + dy * t, z = oz + dz * t; p.setXYZ(i, x, y, z);
      grad(headF, x, y, z, gr); nor[i * 3] = gr[0]; nor[i * 3 + 1] = gr[1]; nor[i * 3 + 2] = gr[2];
      // AO kiểu SDF: 5 mẫu dọc pháp tuyến
      let occ = 0, w = 1;
      for (let k = 1; k <= 5; k += 1) { const h = 0.035 * k; occ += w * (h - occF(x + gr[0] * h, y + gr[1] * h, z + gr[2] * h)); w *= 0.55; }
      let ao = clamp(1 - 2.4 * occ, 0.3, 1);
      // nếp tối sát viền nhãn cầu (mắt nằm trong hốc, không dán lên mặt)
      { const E = EYES[0], dd = sdS(x, y, z, E.x, E.y, E.z, ER); ao *= 1 - 0.35 * sstep(0.06, 0.0, dd); }   // mắt gần: nếp tối nằm ở vành mí
      // rãnh miệng tối hơn
      const az = Math.abs(z), ph = Math.atan2(az, x - MOUTH_O.x), s = clamp(ph / MSPAN, -1, 1);
      const mm = sstep(MSPAN + 0.1, MSPAN - 0.08, ph) * sstep(0.0, 0.12, x - MOUTH_O.x + 0.2) * Math.exp(-(((y - mouthY(s)) / 0.03) ** 2));
      ao *= 1 - 0.5 * mm;
      // trên đỉnh sáng, dưới cằm / gáy tối ô-liu như ảnh mẫu
      const v = ao * skinTone(y) * (0.86 + 0.14 * sstep(-0.3, 0.6, gr[1]));
      putShade(col, i, v);
    }
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.computeBoundingSphere();
    return g;
  }
  // điểm trên mặt đầu
  function surfPt(ox, oy, oz, dx, dy, dz, out, nout) {
    const l = Math.hypot(dx, dy, dz); dx /= l; dy /= l; dz /= l;
    const t = rayHit(headF, ox, oy, oz, dx, dy, dz, 1.2); out.set(ox + dx * t, oy + dy * t, oz + dz * t);
    const gr = grad(headF, out.x, out.y, out.z, [0, 0, 0]); nout.set(gr[0], gr[1], gr[2]); return out;
  }
  // ống thuôn chạy theo danh sách điểm, bán kính rad(t)
  function taperTube(pts, rad, rs) {
    const n = pts.length, pos = [], idx = [], T = new THREE.Vector3(), N = new THREE.Vector3(), B = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
    for (let i = 0; i < n; i += 1) {
      T.subVectors(pts[Math.min(i + 1, n - 1)], pts[Math.max(i - 1, 0)]).normalize();
      N.crossVectors(T, up).normalize(); B.crossVectors(N, T).normalize();
      const k = rad(i / (n - 1));
      for (let j = 0; j < rs; j += 1) { const an = j / rs * TAU, c = Math.cos(an) * k, s = Math.sin(an) * k; pos.push(pts[i].x + N.x * c + B.x * s, pts[i].y + N.y * c + B.y * s, pts[i].z + N.z * c + B.z * s); }
    }
    for (let i = 0; i < n - 1; i += 1) for (let j = 0; j < rs; j += 1) { const a = i * rs + j, b = i * rs + (j + 1) % rs, c = a + rs, d = b + rs; idx.push(a, b, c, b, d, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  function buildMouth() {
    const pts = [], P = new THREE.Vector3(), N = new THREE.Vector3(), NS = [];
    for (let i = 0; i <= 24; i += 1) {
      const s = -1 + i / 12, ph = s * MSPAN, ym = mouthY(s);
      surfPt(MOUTH_O.x, ym, 0, Math.cos(ph), 0, Math.sin(ph), P, N);
      pts.push(P.clone().addScaledVector(N, -0.008)); NS.push(N.clone());
    }
    const tube = taperTube(pts, (t) => 0.016 * (0.25 + 0.75 * sstep(0, 0.3, t) * sstep(1, 0.7, t)), 7);
    // lỗ mũi nhỏ trên đầu mõm
    const nos = [];
    for (const sd of [-1, 1]) {
      surfPt(0.46, -0.13, 0, 1, 0.05, 0.36 * sd, P, N);
      const e = new THREE.SphereGeometry(1, 10, 8); e.deleteAttribute('uv'); e.scale(0.013, 0.017, 0.01);
      const m = new THREE.Matrix4().lookAt(new THREE.Vector3(), N, new THREE.Vector3(0, 1, 0)); e.applyMatrix4(m);
      e.translate(P.x - N.x * 0.005, P.y - N.y * 0.005, P.z - N.z * 0.005); nos.push(e);
    }
    const dark = mergeGeometries([tube, ...nos]);
    // răng: 4 cái to, thưa, không đều, lệch nhau, treo dưới môi trên — nhiều ở phía máy quay
    const curve = new THREE.CatmullRomCurve3(pts), teeth = [];
    [[-0.3, 0.052, 0.056, 0.12], [0.08, 0.062, 0.07, -0.1], [0.36, 0.054, 0.058, 0.08], [0.7, 0.058, 0.066, -0.14]].forEach(([s, w, h, rz]) => {
      const u = (s + 1) / 2, Pc = curve.getPointAt(u), T = curve.getTangentAt(u).normalize(), k = Math.round(u * 24), Nn = NS[k];
      const up = new THREE.Vector3().crossVectors(Nn, T).normalize(); if (up.y < 0) up.negate();
      const T2 = new THREE.Vector3().crossVectors(up, Nn).normalize();
      const b = new THREE.BoxGeometry(w, h, 0.034, 1, 2, 1); b.deleteAttribute('uv');
      { const bp = b.attributes.position; for (let j = 0; j < bp.count; j += 1) { const yy = bp.getY(j); if (yy < 0) bp.setX(j, bp.getX(j) * 0.8); } }   // chân răng to, mũi hơi nhọn
      b.rotateZ(rz); b.translate(0, -h * 0.42, 0);
      b.applyMatrix4(new THREE.Matrix4().makeBasis(T2, up, Nn)); b.translate(Pc.x + Nn.x * 0.012, Pc.y + Nn.y * 0.012, Pc.z + Nn.z * 0.012);
      b.computeVertexNormals(); teeth.push(b);
    });
    return { dark, teeth: mergeGeometries(teeth) };
  }
  // vành mí mắt gần (bán kính nhãn cầu = 1, trục nhìn +X, lên +Y): xuyến da dày ôm mép nhãn cầu, dày hơn phía trên, nếp tối chỗ gặp nhãn cầu
  function buildSocket() {
    const NP = 56, NR = 10, NS = 7, NC = NR + NS + 1;
    const pos = new Float32Array(NP * NC * 3), col = new Float32Array(NP * NC * 3);
    let k = 0;
    for (let i = 0; i < NP; i += 1) {
      const psi = i / NP * TAU, up = Math.max(0, Math.cos(psi)), up2 = up * up;
      const rho = 0.14 + 0.06 * up2;
      const rc = 1.0 + rho, thc = PHI0 + rho / rc;
      const cu0 = Math.cos(thc), cu1 = Math.sin(thc), ct0 = Math.sin(thc), ct1 = -Math.cos(thc);
      const Cx = rc * cu0, Cy = rc * cu1;
      const put = (ax, rd, shade) => { pos[k * 3] = ax; pos[k * 3 + 1] = rd * Math.cos(psi); pos[k * 3 + 2] = rd * Math.sin(psi); putShade(col, k, shade); k += 1; };
      for (let j = 0; j <= NR; j += 1) {
        const b = -PI / 2 + j / NR * PI, sb = Math.sin(b), cb = Math.cos(b);
        // j = 0: chỗ mí gặp nhãn cầu → tối (nếp); mép trên của xuyến sáng
        put(Cx + rho * (cu0 * sb + ct0 * cb), Cy + rho * (cu1 * sb + ct1 * cb), 0.3 + 0.7 * sstep(-1, 0.1, sb));
      }
      for (let j = 1; j <= NS; j += 1) { const u = j / NS, th = thc + 0.4 * u, re = PAD_R / ER - 0.012, r = re + (1 + 2 * rho - re) * (1 - u) * (1 - u); put(r * Math.cos(th), r * Math.sin(th), 1); }   // dốc ngoài tiếp tuyến với ụ hốc mắt → không thành gờ
    }
    const idx = [];
    for (let i = 0; i < NP; i += 1) for (let j = 0; j < NC - 1; j += 1) {
      const a = i * NC + j, b = ((i + 1) % NP) * NC + j, c = a + 1, d = b + 1;
      idx.push(a, c, b, c, d, b);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setIndex(idx); g.computeVertexNormals(); g.rotateZ(-TILT);
    // nhân thêm bóng đỉnh-đáy + AO của đầu (đổi sang toạ độ đầu) để vành mí cùng tông với da quanh mắt
    const E = EYES[1], m = new THREE.Matrix4().makeBasis(E.ax, E.yf, E.zf).scale(new THREE.Vector3(ER, ER, ER)).setPosition(E.x, E.y, E.z), v = new THREE.Vector3();
    for (let i = 0; i < g.attributes.position.count; i += 1) { v.fromBufferAttribute(g.attributes.position, i).applyMatrix4(m); col[i * 3] *= skinTone(v.y); col[i * 3 + 1] *= Math.pow(skinTone(v.y), 1.06); col[i * 3 + 2] *= Math.pow(skinTone(v.y), 1.55); }
    return g;
  }
  // tay phải (+Z ngoài): bắp tay chúc xuống → khuỷu → cẳng tay hơi ngóc lên → bàn tay vuốt to 4 ngón quặp + ngón cái phía trong
  function buildArm() {
    const parts = [limb([0, 0, 0], [0.2, -0.075, 0.02], 0.122, 0.106, 14, 4), limb([0.2, -0.075, 0.02], [0.4, -0.04, 0.0], 0.106, 0.088, 14, 4)];
    const Wr = [0.42, -0.04, 0], hand = [ell(0.095, 0.058, 0.098, 0.475, -0.045, 0, 16, 10)];
    const FZ = [-0.07, -0.024, 0.024, 0.07], FL = [0.85, 1.0, 0.98, 0.82];
    FZ.forEach((z, i) => {
      const L = FL[i], k0 = [0.53, -0.04, z], k1 = [0.53 + 0.07 * L, -0.05, z * 1.25], k2 = [0.53 + 0.1 * L, -0.105 * L - 0.02, z * 1.35];
      hand.push(limb(k0, k1, 0.036, 0.034, 8, 3), limb(k1, k2, 0.034, 0.027, 8, 3));
    });
    hand.push(limb([0.45, -0.05, -0.07], [0.51, -0.075, -0.12], 0.036, 0.032, 8, 3), limb([0.51, -0.075, -0.12], [0.55, -0.11, -0.128], 0.032, 0.026, 8, 3));
    hand.forEach((g) => { g.translate(-Wr[0], -Wr[1], -Wr[2]); g.scale(1.38, 1.38, 1.38); g.translate(Wr[0], Wr[1], Wr[2]); parts.push(g); });
    const g = mergeGeometries(parts);
    // tay nằm trong bóng đầu → tối hơn da đầu; mặt dưới tối, mu bàn tay sáng
    return addColor(g, (x, y, z, nx, ny) => (0.66 + 0.12 * sstep(0.05, 0.5, x)) * (0.78 + 0.22 * sstep(-0.6, 0.6, ny)));
  }
  function buildAll() {
    const g = {};
    g.head = buildHead();
    const mo = buildMouth(); g.dark = mo.dark; g.teeth = mo.teeth;
    g.eye = new THREE.SphereGeometry(1, 36, 26);
    g.socket = buildSocket();
    // thân: áo thun to bè (lathe, mặt cắt elip) — cổ áo khuất dưới đầu
    const prof = [[0.001, -0.09], [0.26, -0.09], [0.32, -0.05], [0.345, 0.05], [0.355, 0.17], [0.335, 0.28], [0.28, 0.36], [0.17, 0.42], [0.001, 0.44]].map(([r, y]) => new THREE.Vector2(r, y));
    const torso = new THREE.LatheGeometry(prof, 26); torso.deleteAttribute('uv'); torso.scale(1.08, 1, 1.2);
    g.torso = addColor(torso, (x, y, z, nx, ny) => (0.62 + 0.38 * sstep(-0.1, 0.25, y)) * (1 - 0.3 * sstep(0.3, 0.44, y)) * (0.85 + 0.15 * Math.max(0, nx)));
    TOON_IRIS.forEach((hx) => eyeTex(hx));   // vẽ sẵn mọi màu tròng → về sau đổi đồ không giật
    g.sleeve = addColor(limb([-0.06, 0.005, 0], [0.13, -0.05, 0.012], 0.138, 0.124, 16, 4), (x, y, z, nx, ny) => 0.7 + 0.3 * sstep(-0.5, 0.6, ny));
    g.armR = buildArm(); g.armL = mirrorZ(g.armR);
    g.pelvis = addColor(ell(0.3, 0.18, 0.34, 0, 0.0, 0, 20, 12), (x, y) => 0.6 + 0.4 * sstep(-0.15, 0.12, y));
    // quần lửng phồng tới gối (miệng ống hơi loe)
    const tp = [[0.001, 0.1], [0.11, 0.095], [0.168, 0.05], [0.184, -0.08], [0.186, -0.2], [0.18, -L1 - 0.03], [0.168, -L1 - 0.085], [0.13, -L1 - 0.075], [0.001, -L1 - 0.06]].map(([r, y]) => new THREE.Vector2(r, y));
    const th = new THREE.LatheGeometry(tp, 16); th.deleteAttribute('uv');
    g.thigh = addColor(th, (x, y, z, nx, ny) => (0.62 + 0.38 * sstep(-L1 - 0.06, 0.02, y)) * (0.85 + 0.15 * Math.max(0, ny)) * (1 - 0.55 * sstep(-L1 - 0.05, -L1 - 0.075, y)));   // miệng ống quần tối (trong bóng)
    // ống chân (trần: xanh mảnh; mặc quần dài thì phóng to quanh trục)
    g.shin = addColor(limb([0, 0.02, 0], [0, -L2 + 0.02, 0], 0.098, 0.082, 12, 4), (x, y) => 0.36 + 0.12 * sstep(-L2, -0.05, y));
    // bàn chân trần to, dày
    const foot = mergeGeometries([ell(FOOT_E[0][2], FOOT_E[0][3], 0.1, FOOT_E[0][0], FOOT_E[0][1], 0, 18, 10), ell(FOOT_E[1][2], FOOT_E[1][3], 0.09, FOOT_E[1][0], FOOT_E[1][1], 0, 12, 8), ell(FOOT_E[2][2], FOOT_E[2][3], 0.1, FOOT_E[2][0], FOOT_E[2][1], 0, 12, 8)]);
    g.foot = addColor(foot, (x, y, z, nx, ny) => 0.56 + 0.22 * sstep(-0.11, -0.01, y) * (0.6 + 0.4 * Math.max(0, ny)));
    return g;
  }
  // ------------------------------------------------------------------ đổ bóng da kiểu CG: wrap diffuse + bóng mềm ở đường chuyển + tối ở mép
  const LIGHT_PATCH = THREE.ShaderChunk.lights_physical_pars_fragment.replace(
    'reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );',
    `{ float nlw = dot( geometryNormal, directLight.direction );
       float wr = saturate( ( nlw + uWrap ) / ( 1.0 + uWrap ) );
       vec3 dl = directLight.color * ( wr + ( wr - saturate( nlw ) ) * uSss );
       reflectedLight.directDiffuse += dl * BRDF_Lambert( material.diffuseColor ); }`);
  const SHADOW_PATCH = THREE.ShaderChunk.lights_fragment_begin.replace(
    'directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;',
    `{ float shF = ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
       directLight.color *= mix( 1.0, shF, smoothstep( -0.08, 0.3, dot( geometryNormal, directLight.direction ) ) ); }`);
  function cgPatch(mat, key, wrap, sss, rim) {
    mat.customProgramCacheKey = () => key;
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uWrap = { value: wrap }; sh.uniforms.uSss = { value: sss }; sh.uniforms.uRim = { value: rim };
      sh.fragmentShader = 'uniform float uWrap;\nuniform vec3 uSss;\nuniform float uRim;\n' + sh.fragmentShader
        .replace('#include <lights_physical_pars_fragment>', LIGHT_PATCH)
        .replace('#include <lights_fragment_begin>', SHADOW_PATCH)
        .replace('#include <opaque_fragment>', `{ float fr = 1.0 - saturate( dot( normal, normalize( vViewPosition ) ) );
            outgoingLight *= 1.0 + uRim * fr * fr * fr; }
          #include <opaque_fragment>`);
    };
    return mat;
  }
  // ------------------------------------------------------------------ mắt: vẽ tròng / con ngươi / lòng trắng theo góc tới trục +X
  const EW = 640, EH = 320; let eyeGrid = null; const eyeTexCache = {};
  function eyeTex(hex) {
    if (eyeTexCache[hex]) return eyeTexCache[hex];
    if (!eyeGrid) {
      eyeGrid = { ang: new Float32Array(EW * EH), psi: new Float32Array(EW * EH), dy: new Float32Array(EW * EH), hl: new Float32Array(EW * EH) };
      const H0 = new THREE.Vector3(0.95, 0.26, 0.17).normalize();
      for (let j = 0; j < EH; j += 1) {
        const th = (j + 0.5) / EH * PI, st = Math.sin(th), ct = Math.cos(th);
        for (let i = 0; i < EW; i += 1) {
          const ph = (i + 0.5) / EW * TAU, dx = -Math.cos(ph) * st, dy = ct, dz = Math.sin(ph) * st, o = j * EW + i;
          eyeGrid.ang[o] = Math.acos(clamp(dx, -1, 1)); eyeGrid.psi[o] = Math.atan2(dy, dz); eyeGrid.dy[o] = dy;
          eyeGrid.hl[o] = dx * H0.x + dy * H0.y + dz * H0.z;
        }
      }
    }
    const c = document.createElement('canvas'); c.width = EW; c.height = EH; const x = c.getContext('2d');
    const img = x.createImageData(EW, EH), D = img.data;
    const ir = parseInt(hex.slice(1, 3), 16), ig = parseInt(hex.slice(3, 5), 16), ib = parseInt(hex.slice(5, 7), 16);
    const IR = 0.47, PR = 0.265, AA = 0.014;
    for (let o = 0; o < EW * EH; o += 1) {
      const a = eyeGrid.ang[o], ps = eyeGrid.psi[o], dy = eyeGrid.dy[o];
      // lòng trắng xám mờ, tối dần ra mép + phía trên (bóng mí)
      const sh = 0.92 - 0.4 * sstep(0.5, 1.45, a) - 0.12 * sstep(0.15, 0.85, dy);
      let r = 194 * sh, g = 194 * sh, b = 187 * sh;
      if (a < IR + AA) {
        const t = a / IR, str = 1 + 0.1 * Math.sin(ps * 29) * Math.sin(ps * 7 + 1.3) * sstep(0.35, 0.9, t);
        const k = (0.7 + 0.42 * t) * str;
        let cr = ir * k, cg = ig * k, cb = ib * k;
        const ring = sstep(0.76, 0.97, t); cr = cr * (1 - ring) + 22 * ring; cg = cg * (1 - ring) + 24 * ring; cb = cb * (1 - ring) + 28 * ring;
        const pu = 1 - sstep(PR - AA, PR + AA, a); cr = cr * (1 - pu) + 10 * pu; cg = cg * (1 - pu) + 9 * pu; cb = cb * (1 - pu) + 10 * pu;
        const e = 1 - sstep(IR - AA, IR + AA, a); r = r * (1 - e) + cr * e; g = g * (1 - e) + cg * e; b = b * (1 - e) + cb * e;
      }
      const hlv = sstep(0.9965, 0.999, eyeGrid.hl[o]) * 0.7; r += (240 - r) * hlv; g += (240 - g) * hlv; b += (240 - b) * hlv;
      const p = o * 4; D[p] = r; D[p + 1] = g; D[p + 2] = b; D[p + 3] = 255;
    }
    x.putImageData(img, 0, 0);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    return (eyeTexCache[hex] = t);
  }
  function mkEyeMat() {
    const m = new THREE.MeshPhysicalMaterial({ map: eyeTex(TOON_IRIS[0]), roughness: 0.45, specularIntensity: 0.28, clearcoat: 0.12, clearcoatRoughness: 0.3, envMapIntensity: 0.55 });
    // nhãn cầu tối dần ra mép (khối cầu xám rõ như ảnh mẫu), không phụ thuộc hướng đèn
    m.customProgramCacheKey = () => 'toonF-eye';
    m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', `outgoingLight *= mix( 0.5, 1.0, pow( saturate( dot( normal, normalize( vViewPosition ) ) ), 0.6 ) );
      #include <opaque_fragment>`); };
    return m;
  }
  // ------------------------------------------------------------------ bảng màu (theo ảnh mẫu)
  const TOON_SKIN = [0x82ab34, 0x7aa42e, 0x8ab23a, 0x76a02c];
  const TOON_IRIS = ['#4a3222', '#5e7f9a', '#33241a', '#6e6a36', '#86b0c4', '#5a3a26', '#3e7a72', '#9a4c6a'];   // nâu trầm nhiều nhất như ảnh mẫu
  const TOON_SHIRT = [0x1c2342, 0x16161b, 0xa82624, 0xc49a26, 0x7a3a1e, 0x1a2038, 0x2c2048, 0x22392a, 0x1b1b22, 0x2a3350];   // xanh than / đen nhiều nhất
  const TOON_PANTS = [0x5e5646, 0x6a604c, 0x3e2e22, 0x4a4238, 0x2e2c30, 0x54483a], PINK = [0xc4417e, 0xb0336c];
  const toonDark = new THREE.MeshStandardMaterial({ color: 0x22160a, roughness: 0.75 }), toonTooth = new THREE.MeshStandardMaterial({ color: 0xece6cc, roughness: 0.5 });
  const L1 = 0.3, L2 = 0.265, HIPJ = 0.03, HIP0 = 0.62;
  const FOOT_E = [[0.06, -0.045, 0.16, 0.068], [-0.04, -0.045, 0.09, 0.06], [0.17, -0.06, 0.07, 0.05]];   // elip bàn chân (khớp hình học foot)
  const SHOULDER = [0.12, 0.31, 0.31], HEADP = [0.1, 0.78, 0];
  const mkSkin = () => cgPatch(new THREE.MeshPhysicalMaterial({ color: TOON_SKIN[0], vertexColors: true, roughness: 0.56, specularIntensity: 0.22, clearcoat: 0.05, clearcoatRoughness: 0.5, envMapIntensity: 0.55 }), 'toonF-skin', 0.28, new THREE.Vector3(0.22, 0.14, 0.0), -0.32);
  const mkCloth = (c) => cgPatch(new THREE.MeshPhysicalMaterial({ color: c, vertexColors: true, roughness: 0.84, sheen: 0.6, sheenRoughness: 0.6, sheenColor: new THREE.Color(0x667080), envMapIntensity: 0.65 }), 'toonF-cloth', 0.3, new THREE.Vector3(0.05, 0.03, 0.02), -0.15);
  function makeToonZombie() {
    if (!G) G = buildAll();
    const wrap = new THREE.Group(), body = new THREE.Group(); wrap.add(body); body.rotation.y = -0.5;
    const skin = mkSkin(), shirt = mkCloth(TOON_SHIRT[0]), pants = mkCloth(TOON_PANTS[0]);
    const eyeMats = [mkEyeMat(), mkEyeMat()]; eyeMats[0].color.setHex(0xcfcfc6);
    const M = (geo, mat, parent, cast) => { const m = new THREE.Mesh(geo, mat); m.castShadow = cast !== false; parent.add(m); return m; };
    const hips = new THREE.Group(); hips.position.y = 0.55; body.add(hips);
    const pelvis = M(G.pelvis, pants, hips);
    const spine = new THREE.Group(); spine.position.set(0, 0.03, 0); hips.add(spine);
    const torso = M(G.torso, shirt, spine);
    const headG = new THREE.Group(); headG.position.set(HEADP[0], HEADP[1], HEADP[2]); spine.add(headG);
    M(G.head, skin, headG);
    M(G.dark, toonDark, headG, false); M(G.teeth, toonTooth, headG, false);
    const eyeF = [], eyes = [];
    let socket = null;
    for (let s = 0; s < 2; s += 1) {
      const f = new THREE.Group(), E = EYES[s]; f.position.set(E.x, E.y, E.z);
      f.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(E.ax, E.yf, E.zf));
      headG.add(f); eyeF.push(f);
      const e = M(G.eye, eyeMats[s], f, false); e.scale.setScalar(ER); eyes.push(e);
      if (!E.far) { socket = M(G.socket, skin, f); socket.scale.setScalar(ER); }
    }
    const eyeC = new THREE.Object3D(); eyeC.position.set(0.4, 0.3, 0.06); headG.add(eyeC);
    const arms = [], sleeves = [];
    for (let s = 0; s < 2; s += 1) {
      const a = new THREE.Group(); a.position.set(SHOULDER[0], SHOULDER[1], s ? SHOULDER[2] : -SHOULDER[2]); spine.add(a);
      M(s ? G.armR : G.armL, skin, a); sleeves.push(M(G.sleeve, shirt, a)); arms.push(a);
    }
    const legs = [];
    for (let s = 0; s < 2; s += 1) {
      const th = new THREE.Group(); th.position.set(0, -HIPJ, s ? 0.155 : -0.155); hips.add(th); M(G.thigh, pants, th);
      const kn = new THREE.Group(); kn.position.y = -L1; th.add(kn); const shin = M(G.shin, skin, kn);
      const an = new THREE.Group(); an.position.y = -L2; kn.add(an); M(G.foot, skin, an);
      legs.push({ th, kn, an, shin });
    }
    const c = { wrap, toon: true, body, hips, spine, torso, pelvis, headG, eyeF, eyes, socket, arms, legs, skin, shirt, pants, eyeMats, head: eyeC, ph: Math.random() * TAU, sway: Math.random() * TAU };
    c.iconHide = [torso, pelvis, ...arms, ...legs.map((L) => L.th)];
    c.mixer = { update: (d) => { c.ph += d * TAU * 0.95; toonPose(c); } };
    toonPose(c);
    return c;
  }
  function dressToon(c, v) {
    v = v || {};
    const h = Math.floor((v.seed || 0) * 1000), model = v.model | 0;
    const rnd = (k) => { let x = Math.imul(h * 31 + k * 977 + 12516, 0x9e3779b1); x ^= x >>> 15; x = Math.imul(x, 0x85ebca6b); x ^= x >>> 13; return (x >>> 0) / 4294967296; };
    const pick = (arr, k) => arr[Math.floor(rnd(k) * arr.length) % arr.length];
    c.skin.color.setHex(TOON_SKIN[((v.skin | 0) % TOON_SKIN.length + TOON_SKIN.length) % TOON_SKIN.length]).offsetHSL(((h % 9) - 4) * 0.003, 0, ((h % 5) - 2) * 0.01);
    const girl = model === 1 && rnd(1) < 0.7;
    c.shirt.color.setHex(girl && rnd(2) < 0.4 ? 0xa82624 : pick(TOON_SHIRT, 3));   // nữ: hay áo đỏ + quần hồng
    c.pants.color.setHex(girl ? pick(PINK, 4) : pick(TOON_PANTS, 7));
    // quần dài (nữ / thỉnh thoảng) che ống chân, còn lại quần lửng + ống chân trần xanh
    const longP = girl || rnd(5) < 0.2;
    c.legs.forEach((L) => { L.shin.material = longP ? c.pants : c.skin; L.shin.scale.set(longP ? 1.72 : 1, 1, longP ? 1.72 : 1); });
    const i0 = Math.floor(rnd(6) * TOON_IRIS.length) % TOON_IRIS.length, i1 = rnd(7) < 0.2 ? (i0 + 3) % TOON_IRIS.length : i0;
    c.eyeMats[0].map = eyeTex(TOON_IRIS[i1]); c.eyeMats[1].map = eyeTex(TOON_IRIS[i0]);   // vật liệu luôn có map → chỉ đổi tấm, không dựng lại shader
    const ea = 0.96 + (clamp(v.eyeA || 1, 0.85, 1.2) - 0.85) * 0.34, eb = 0.94 + (clamp(v.eyeB || 1, 0.85, 1.2) - 0.85) * 0.4;
    c.eyeF[1].scale.setScalar(ea); c.eyeF[0].scale.setScalar(eb);
    // nhìn: tròng hướng về phía trước mặt / máy quay, lệch theo "look"; 2 mắt hơi lác
    const lk = clamp(v.look || 0, -1.2, 1.2);
    c.eyes[1].rotation.set(0, 0.12 + lk * 0.12, 0.04 + 0.05 * Math.sin(h));
    c.eyes[0].rotation.set(0, -0.55 + lk * 0.1, 0.1 + 0.05 * Math.sin(h + 1));
    c.socket.rotation.set((h % 5) * 0.025, 0, -(h % 3) * 0.03);
    c.headG.scale.setScalar(0.97 + (h % 7) * 0.01);
    c.torso.scale.set(1, 1, model === 1 ? 0.93 : 1);
  }
  // ------------------------------------------------------------------ dáng chạy: sải dài, gót hất cao phía sau, gù người, tay đánh so le (không cấp phát)
  function toonPose(c) {
    const p = c.ph;
    let minY = 9;
    for (let i = 0; i < 2; i += 1) {
      const L = c.legs[i], qq = p + (i ? PI : 0), sq = Math.sin(qq), cq = Math.cos(qq);
      const a = 0.05 + (sq > 0 ? 0.8 : 1.1) * sq;                                                 // đùi đánh trước (+) vừa phải, ra sau (−) xa
      const sw = Math.max(0, Math.cos(qq + 0.6)), b = -(0.15 + 1.9 * Math.pow(sw, 1.3) + 0.35 * Math.pow(Math.max(0, -cq), 2));   // gối gập, gót hất cao khi chân sau thu lên
      const ff = -0.55 * sstep(0, 1, Math.cos(qq + 0.25));                                        // mũi chân chúc khi nhấc
      L.th.rotation.z = a; L.kn.rotation.z = b; L.an.rotation.z = ff - a - b;
      const ky = -HIPJ - L1 * Math.cos(a), ay = ky - L2 * Math.cos(a + b);
      const sf = Math.sin(ff), cf = Math.cos(ff);
      for (let k = 0; k < 3; k += 1) { const e = FOOT_E[k], y = ay + e[0] * sf + e[1] * cf - Math.sqrt((e[2] * sf) ** 2 + (e[3] * cf) ** 2); if (y < minY) minY = y; }   // điểm thấp nhất của elip đã xoay
    }
    c.hips.position.y = smax(-minY, HIP0, 0.08) + 0.015 * Math.max(0, Math.sin(2 * p - 0.6));   // chân trụ chạm đất; lúc 2 chân dang ra thì bay (không tụt hông)
    c.hips.rotation.y = Math.sin(p) * 0.07;
    c.spine.rotation.set(Math.sin(p) * 0.03, -Math.sin(p) * 0.12, -0.42 + Math.sin(p * 2 + 0.4) * 0.04);
    c.headG.rotation.set(Math.sin(p + c.sway) * 0.04, Math.sin(p) * 0.06, 0.22 + Math.sin(p * 2 - 0.8) * 0.045);
    for (let i = 0; i < 2; i += 1) {
      const a = c.arms[i], qq = p + (i ? 0 : PI), sq = Math.sin(qq);
      a.rotation.set((i ? -1 : 1) * 0.08, (i ? 1 : -1) * (0.08 + 0.06 * sq), 0.36 + 0.17 * sq);
    }
  }
  return { makeToonZombie, dressToon, toonPose };
}
