/* =========================================================================
   Zombie Về Đích — seashape.js: [sóng thật] HÌNH DẠNG ngọn sóng lớn của Vua Biển Cả.
   MỘT nguồn GLSL dùng chung cho mặt nước (world3d.js) và nước tung toé (seaspray.js) → 2 nơi không thể lệch nhau;
   bản JS chép tay (crestTop / seaPos / seaH) để đặt lốc xoáy trên mặt nước — tests/shapecheck.mjs dịch bản GLSL sang JS
   và so với bản chép tay ở hàng nghìn điểm (phải khớp tới 1e-4).

   Ngọn sóng như sóng vỡ thật, không phải bức tường đứng yên:
   - Mặt cắt theo lưới (hàng z0): nước tràn mỏng trên đường → mặt trước LÕM (thoải ở chân, thẳng đứng ở trên) → MÉP NGỌN cuộn
     tới trước thành ống sóng (mặt dưới mép · mũi mép · mặt trên mép = màn nước đổ xuống) → lưng sóng → mặt biển sau ngọn.
   - Ngọn VỠ DẦN dọc chiều dài (điểm vỡ chạy sang phải ~2 m/s, mỗi đoạn ngọn ~6,5 s một nhịp, lệch nhịp theo nhiễu):
     dâng dốc dần → mép ngọn đổ tới, màn nước rơi xuống → đập xuống thành nước trắng, ngọn hạ thấp → nước trắng tan, dâng lại.
     Cùng lúc chỗ thì đang dâng, chỗ đang đổ, chỗ đã vỡ trắng.
   - Cả con sóng dồn tới / lùi lại chậm (±0,4 m, cao thấp ±4 %).
   Hàm (GLSL, dùng uniform uTime, uLvl, uCr, uXEnd, uLip):
     seaB(x) nhịp vỡ 0..1 · seaStage(b) = (P mép đổ, K nước trắng, Hf hệ số cao) · crestTop(x) độ cao đỉnh ngọn (thân chính)
     seaAt(x, z0, out aux) = (y, z thật, đoạn, cung) · seaPos(x, z0) = (y, z) · seaH(p) = y tại hàng z0
     seaCrest(x) = (y, z) đỉnh ngọn thật · seaTip(x) = (y, z) mũi mép · surfH(x, z) mặt nước theo z THẬT (va chạm hạt)
   Đoạn: <0 nước tràn trên đường · 0..1 mặt trước (chân → chỗ thẳng đứng) · 1..2 mặt dưới mép (trong ống) · 2..3 mũi mép ·
     3..4 mặt trên mép (màn nước) · 4..5 lưng sóng · 5 mặt biển sau ngọn.
   ========================================================================= */
const f = (v) => { const s = (Math.round(v * 1e6) / 1e6).toString(); return s.includes('.') || s.includes('e') ? s : s + '.0'; };

// nhịp vỡ: mỗi đoạn ngọn 6 s; 2 điểm vỡ cách nhau 10 m dọc ngọn → điểm vỡ chạy sang phải ~1,7 m/s (khung nhìn luôn có chỗ đang vỡ)
export const SEA_T = 6.0, SEA_S = 10.0;
export const SEA_SHEET = 0.025;   // mặt nước tràn mỏng trên đường (m)
export const SEA_FOOT = 0.19;     // mực nước trắng dồn ở chân sóng (m) — cao hơn vỉa hè bên kia đường (0,16) để chân sóng phủ kín vỉa hè

export function shapeGLSL(SZ) {
  const FT = SEA_FOOT, F = SZ.F, C = SZ.C, B = SZ.B, L1 = SZ.L1, L2 = SZ.L2;
  return `
const float SEA_PI = 3.14159265;
float sst(float a, float b, float x) { float t = clamp((x - a) / (b - a), 0.0, 1.0); return t * t * (3.0 - 2.0 * t); }
float wigF(float z) { return sin(z * 0.37 + uTime * 1.6) * 0.22 + sin(z * 0.13 - uTime * 0.9) * 0.3; }
// cả con sóng dồn tới / lùi lại chậm (m, + = về phía máy quay)
float seaSurge() { return 0.28 * sin(uTime * 0.71) + 0.14 * sin(uTime * 0.31 + 1.0); }
// nhịp vỡ của đoạn ngọn tại x (0 → 1 rồi lặp): điểm vỡ chạy sang phải, lệch nhịp theo nhiễu (chỗ vỡ sớm, chỗ vỡ muộn)
float seaB(float x) {
  float n = 0.5 * sin(x * 0.37 + 1.3) + 0.32 * sin(x * 0.83 - 0.4 + uTime * 0.07) + 0.18 * sin(x * 1.91 + 2.0);
  return fract(uTime * ${f(1 / SEA_T)} - x * ${f(1 / SEA_S)} + n * 0.09);
}
// (P mép ngọn đổ tới 0..1, K đã vỡ thành nước trắng 0..1, Hf hệ số cao ngọn) — tuần hoàn: b = 0 và b = 1 giống hệt nhau
vec3 seaStage(float b) {
  float P = sst(0.12, 0.42, b) * (1.0 - sst(0.5, 0.66, b));
  float K = sst(0.42, 0.54, b) * (1.0 - sst(0.84, 1.0, b));
  float Hf = 0.9 + 0.14 * sst(0.0, 0.42, b) - 0.14 * sst(0.5, 0.72, b);
  return vec3(P, K, Hf);
}
float crestTopS(float x, vec3 St) {
  float lump = 0.12 * sin(x * 0.29 + 0.7) + 0.07 * sin(x * 0.67 - 1.1) + 0.04 * sin(x * 1.43 + 2.3 - uTime * 0.2);   // ngọn cao thấp không đều
  float boil = St.y * (0.08 * sin(x * 3.3 + uTime * 4.1) + 0.05 * sin(x * 7.1 - uTime * 5.3) + 0.03 * sin(x * 4.7 + uTime * 6.9));   // nước trắng sôi trên đỉnh vỡ
  // [ngọn nhọn] đầu ngọn nhô lên thành những mũi nhọn cao thấp khác nhau (răng cưa tam giác mũ 3–5 → mũi sắc), trôi chậm dọc ngọn
  float t1 = 1.0 - abs(2.0 * fract(x * 0.17 + 0.31 + uTime * 0.021) - 1.0), t2 = 1.0 - abs(2.0 * fract(x * 0.39 + 0.77 - uTime * 0.034) - 1.0);
  float spk = (0.85 + 0.3 * sin(x * 0.23 + 1.7)) * pow(t1, 4.0) + 0.42 * pow(t2, 6.0);
  return uLvl + uCr * (1.12 * St.z * (1.0 + 0.04 * sin(uTime * 0.71 + 0.5)) * (1.0 + lump) + boil + spk * (1.0 - 0.5 * St.y));
}
float crestTop(float x) { return crestTopS(x, seaStage(seaB(x))); }
// sức đổ của mép theo bề ngang: đoạn đổ ụp thành ống, đoạn chỉ tràn trắng xuống mặt sóng
float seaPk(float x) { return 0.6 + 0.4 * sin(x * 0.41 + 2.0 + uTime * 0.05); }   // trôi chậm (~2 phút) → không lặp một kiểu
// [đầu sóng cong] mép ngọn LUÔN cong tới trước (như sóng thật sắp đổ), lúc đổ thì cuộn mạnh hơn thành ống
float seaPl(float x, vec3 St) { return max(St.x * seaPk(x), 0.55 + 0.15 * sin(x * 0.31 + 0.9 + uTime * 0.11)) * uLip; }
// nước trắng đổ tới chân → nước tràn dâng ra đường (0..1), rút dần khi đoạn ngọn dâng lại (seasurf.js dùng đúng công thức này)
float seaSwash(float b) { return b > 0.5 ? sst(0.7, 0.88, b) : 1.0 - sst(0.0, 0.35, b); }
// mặt nạ vai sóng bên phải (1 thân chính → 0 hết vai), mép gồ ghề
float seaM(float x) {
  float m = sst(uXEnd + 4.5, uXEnd - 0.5, x);
  return m + m * (1.0 - m) * (0.45 * sin(x * 1.3 - uTime * 0.8 + 0.5) + 0.25 * sin(x * 3.1 + uTime * 1.7));
}
// mặt cắt ngọn sóng cho hàng lưới z0, chân ở mức yb, đỉnh ct, nhịp S → (y, z thật, đoạn, cung từ chân)
vec4 seaProf(float x, float z0, float yb, float ct, vec3 St) {
  float sg = seaSurge(), hF = ${f(-F)} - sg, hT = ${f(-C)} - sg;
  float k = clamp((ct - yb) * 0.25, 0.3, 1.4), Pl = seaPl(x, St);
  float r = k * (0.15 + 0.7 * Pl + 0.28 * St.y);                 // bán kính ống sóng
  float d = k * (0.13 + 0.12 * St.x + 0.3 * St.y);                // bề dày mép
  // góc tiếp tuyến ở mũi mép (π: mép vừa nhú; > 3π/2: màn nước rơi xuống) — mép đổ tới không đều theo bề ngang
  float thT = SEA_PI + Pl * (2.2 + 0.25 * sin(x * 2.3 + uTime * 0.6) + 0.14 * sin(x * 5.3 - uTime * 1.1)) + 0.6 * St.y;
  float yT = ct - r - d, cz = hT - r, A = hT - hF, Bv = max(yT - yb, 0.05), gm = 1.0 + 0.45 * St.x;
  float fl = 0.785 * (A + Bv);                                  // độ dài mặt trước (xấp xỉ)
  if (z0 >= ${f(L1)}) {                                         // mặt trước: lõm, dốc dần, thẳng đứng ở trên
    float th = clamp((${f(F)} - z0) * ${f(1 / (F - L1))}, 0.0, 1.0) * SEA_PI * 0.5, sn = sin(th), cv = pow(1.0 - cos(th), gm);
    return vec4(yb + Bv * cv, -(hF + A * sn), th * ${f(2 / Math.PI)}, 0.785 * (A * sn + Bv * cv));
  }
  float L1 = r * (thT - SEA_PI * 0.5), L2 = SEA_PI * d * 0.5, L3 = (r + d) * (thT - SEA_PI), Lt = L1 + L2 + L3;
  if (z0 >= ${f(L2)}) {                                         // vòng mép: mặt dưới (trong ống) → mũi → mặt trên (màn nước)
    float s = (${f(L1)} - z0) * ${f(1 / (L1 - L2))} * Lt;
    vec2 e = vec2(sin(thT), -cos(thT)), tg = vec2(cos(thT), sin(thT)), P; float sgm;
    if (s < L1) { float a = SEA_PI * 0.5 + s / max(r, 1e-4); P = vec2(cz, yT) + r * vec2(sin(a), -cos(a)); sgm = 1.0 + s / max(L1, 1e-4); }
    else if (s < L1 + L2) { float be = (s - L1) / (0.5 * d); P = vec2(cz, yT) + (r + 0.5 * d) * e - 0.5 * d * (cos(be) * e - sin(be) * tg); sgm = 2.0 + (s - L1) / L2; }
    else { float a = thT - (s - L1 - L2) / (r + d); P = vec2(cz, yT) + (r + d) * vec2(sin(a), -cos(a)); sgm = 3.0 + (s - L1 - L2) / max(L3, 1e-4); }
    return vec4(P.y, -P.x, sgm, fl + s);
  }
  float v = clamp((${f(L2)} - z0) * ${f(1 / (L2 - B))}, 0.0, 1.0);   // lưng sóng → mặt biển (khuất sau ngọn)
  return vec4(uLvl + (ct - uLvl) * pow(1.0 - v, 1.8), -mix(cz, ${f(-B)}, v), 4.0 + v, fl + Lt + v * (${f(-B)} - cz));
}
// toàn bộ mặt nước tại điểm lưới (x, z0): thân chính (trái) / vai sóng thấp dần (phải) / nước tràn / mặt biển sau ngọn
// aux = (P, K, b, đỉnh ngọn đã trộn vai sóng)
// phần chỉ phụ thuộc x (tính 1 lần, dùng lại cho nhiều hàng z0)
struct SeaX { float b; vec3 St; float ct; float m; };
SeaX seaX(float x) { SeaX X; X.b = seaB(x); X.St = seaStage(X.b); X.ct = crestTopS(x, X.St); X.m = seaM(x); return X; }
vec4 seaAtX(SeaX X, float x, float z0, out vec4 aux) {
  vec3 St = X.St; float ct = X.ct, m = X.m;
  float s = sst(0.0, -1.2, x - wigF(z0)), sg = seaSurge();
  aux = vec4(St.x, St.y, X.b, mix(-0.35 + (ct + 0.35) * m, ct, s));
  if (z0 >= ${f(F)}) {                                          // nước tràn mỏng trên đường trước chân sóng (mép cắt theo điểm ảnh)
    float ys = mix(${f(FT)}, ${f(SEA_SHEET)}, sst(${f(F)}, ${f(F + 0.7)}, z0)) + 0.012 * sin(x * 1.9 + z0 * 2.3 - uTime * 2.1);   // bậc nước trắng ở chân → lớp nước mỏng
    float yM = mix(ys, -0.35, sst(${f(F + 4.0)}, ${f(F + 4.8)}, z0));
    return vec4(mix(-0.35 + (yM + 0.35) * m, yM, s), z0 + sg, ${f(F)} - z0, z0 - ${f(F)});
  }
  if (z0 < ${f(B)}) {                                           // mặt biển sau ngọn; mép phải (sau vai sóng) thấp dần xuống dưới đất
    float yR = -0.35 + (uLvl + 0.35) * (1.0 - sst(${f(B)}, ${f(B - 3)}, z0));
    return vec4(mix(-0.35 + (yR + 0.35) * m, uLvl, s), z0, 5.0, 20.0 + (${f(B)} - z0));
  }
  vec4 M = seaProf(x, z0, ${f(FT)}, ct, St);
  vec4 R = M; R.x = -0.35 + (R.x + 0.35) * m; R.y = z0 + (R.y - z0) * m;   // vai sóng: cùng mặt cắt, thấp dần theo m (chân chìm dần xuống đường)
  return mix(R, M, s);
}
vec4 seaAt(float x, float z0, out vec4 aux) { return seaAtX(seaX(x), x, z0, aux); }
vec2 seaPos(float x, float z0) { vec4 a; return seaAt(x, z0, a).xy; }
float seaH(vec2 p) { vec4 a; return seaAt(p.x, p.y, a).x; }
// đỉnh ngọn thật (y, z) và mũi mép (y, z) tại x — nguồn phát nước tung toé đặt đúng mặt nước
vec2 seaCrest(float x) { return seaPos(x, ${f(L2)}); }
vec2 seaTip(float x) {
  vec3 St = seaStage(seaB(x)); float ct = crestTopS(x, St), sg = seaSurge();
  float k = clamp((ct - ${f(FT)}) * 0.25, 0.3, 1.4), Pl = seaPl(x, St);
  float r = k * (0.15 + 0.7 * Pl + 0.28 * St.y), d = k * (0.13 + 0.12 * St.x + 0.3 * St.y);
  float thT = SEA_PI + Pl * (2.2 + 0.25 * sin(x * 2.3 + uTime * 0.6) + 0.14 * sin(x * 5.3 - uTime * 1.1)) + 0.6 * St.y;
  float cy = ct - r - d, cz = ${f(-C)} - sg - r;
  float m = seaM(x), s = sst(0.0, -1.2, x - wigF(${f(C)}));
  vec2 P = vec2(cy - (r + d) * cos(thT), -(cz + (r + d) * sin(thT)));
  return vec2(mix(-0.35 + (P.x + 0.35) * m, P.x, s), mix(${f(L1)} + (P.y - ${f(L1)}) * m, P.y, s));
}
// mặt nước theo z THẬT (bao ngoài, gần đúng): nước tràn · mặt trước · đỉnh / lưng sóng · mặt biển — chỉ để hạt bay chạm nước
float surfH(float x, float z) {
  vec3 St = seaStage(seaB(x)); float ct = crestTopS(x, St), m = seaM(x), s = sst(0.0, -1.2, x - wigF(z)), sg = seaSurge();
  float k = clamp((ct - ${f(FT)}) * 0.25, 0.3, 1.4), Pl = seaPl(x, St);
  float r = k * (0.15 + 0.7 * Pl + 0.28 * St.y), d = k * (0.13 + 0.12 * St.x + 0.3 * St.y);
  float hF = ${f(-F)} - sg, hT = ${f(-C)} - sg, h = -z, y;
  if (h <= hF) y = mix(mix(${f(FT)}, ${f(SEA_SHEET)}, sst(hF, hF - 0.7, h)), -0.35, sst(${f(-F - 4.0)}, ${f(-F - 4.8)}, h + sg));
  else if (h <= hT - r) { float sn = clamp((h - hF) / (hT - hF), 0.0, 1.0); y = ${f(FT)} + (ct - r - d - ${f(FT)}) * pow(1.0 - sqrt(1.0 - sn * sn), 1.0 + 0.45 * St.x); y = max(y, ct - (hT - r - h) * 1.2); }
  else if (h <= ${f(-B)}) y = uLvl + (ct - uLvl) * pow(1.0 - clamp((h - hT + r) / (${f(-B)} - hT + r), 0.0, 1.0), 1.8);
  else y = uLvl;
  return mix(-0.35 + (y + 0.35) * m, y, s);
}
`;
}

// ---- bản JS chép tay (GIỐNG HỆT shapeGLSL; tests/shapecheck.mjs kiểm) — U = waveU (uLvl, uCr, uXEnd, uLip), t = giờ
export function shapeJS(SZ, U) {
  const F = SZ.F, C = SZ.C, B = SZ.B, L1z = SZ.L1, L2z = SZ.L2, PI = 3.14159265, SH = SEA_SHEET, FT = SEA_FOOT;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const sst = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const mix = (a, b, k) => a + (b - a) * k, fract = (v) => v - Math.floor(v);
  const { sin, cos, pow } = Math;
  const wigF = (z, t) => sin(z * 0.37 + t * 1.6) * 0.22 + sin(z * 0.13 - t * 0.9) * 0.3;
  const seaSurge = (t) => 0.28 * sin(t * 0.71) + 0.14 * sin(t * 0.31 + 1.0);
  function seaB(x, t) {
    const n = 0.5 * sin(x * 0.37 + 1.3) + 0.32 * sin(x * 0.83 - 0.4 + t * 0.07) + 0.18 * sin(x * 1.91 + 2.0);
    return fract(t * (1 / SEA_T) - x * (1 / SEA_S) + n * 0.09);
  }
  function seaStage(b) {
    return [sst(0.12, 0.42, b) * (1 - sst(0.5, 0.66, b)), sst(0.42, 0.54, b) * (1 - sst(0.84, 1.0, b)), 0.9 + 0.14 * sst(0.0, 0.42, b) - 0.14 * sst(0.5, 0.72, b)];
  }
  function crestTopS(x, S, t) {
    const lump = 0.12 * sin(x * 0.29 + 0.7) + 0.07 * sin(x * 0.67 - 1.1) + 0.04 * sin(x * 1.43 + 2.3 - t * 0.2);
    const boil = S[1] * (0.08 * sin(x * 3.3 + t * 4.1) + 0.05 * sin(x * 7.1 - t * 5.3) + 0.03 * sin(x * 4.7 + t * 6.9));
    const t1 = 1 - Math.abs(2 * fract(x * 0.17 + 0.31 + t * 0.021) - 1), t2 = 1 - Math.abs(2 * fract(x * 0.39 + 0.77 - t * 0.034) - 1);   // [ngọn nhọn] giống bản GLSL
    const spk = (0.85 + 0.3 * sin(x * 0.23 + 1.7)) * pow(t1, 4) + 0.42 * pow(t2, 6);
    return U.uLvl.value + U.uCr.value * (1.12 * S[2] * (1 + 0.04 * sin(t * 0.71 + 0.5)) * (1 + lump) + boil + spk * (1 - 0.5 * S[1]));
  }
  const crestTop = (x, t) => crestTopS(x, seaStage(seaB(x, t)), t);
  const seaPk = (x, t) => 0.6 + 0.4 * sin(x * 0.41 + 2.0 + t * 0.05);
  const seaPl = (x, S, t) => Math.max(S[0] * seaPk(x, t), 0.55 + 0.15 * sin(x * 0.31 + 0.9 + t * 0.11)) * U.uLip.value;   // [đầu sóng cong] giống bản GLSL
  function seaM(x, t) { const m = sst(U.uXEnd.value + 4.5, U.uXEnd.value - 0.5, x); return m + m * (1 - m) * (0.45 * sin(x * 1.3 - t * 0.8 + 0.5) + 0.25 * sin(x * 3.1 + t * 1.7)); }
  function seaProf(x, z0, yb, ct, S, t) {
    const sg = seaSurge(t), hF = -F - sg, hT = -C - sg;
    const k = clamp((ct - yb) * 0.25, 0.3, 1.4), Pl = seaPl(x, S, t);
    const r = k * (0.15 + 0.7 * Pl + 0.28 * S[1]), d = k * (0.13 + 0.12 * S[0] + 0.3 * S[1]);
    const thT = PI + Pl * (2.2 + 0.25 * sin(x * 2.3 + t * 0.6) + 0.14 * sin(x * 5.3 - t * 1.1)) + 0.6 * S[1];
    const yT = ct - r - d, cz = hT - r, A = hT - hF, Bv = Math.max(yT - yb, 0.05), gm = 1 + 0.45 * S[0];
    const fl = 0.785 * (A + Bv);
    if (z0 >= L1z) { const th = clamp((F - z0) * (1 / (F - L1z)), 0, 1) * PI * 0.5, sn = sin(th), cv = pow(1 - cos(th), gm); return [yb + Bv * cv, -(hF + A * sn), th * (2 / Math.PI), 0.785 * (A * sn + Bv * cv)]; }
    const L1 = r * (thT - PI * 0.5), L2 = PI * d * 0.5, L3 = (r + d) * (thT - PI), Lt = L1 + L2 + L3;
    if (z0 >= L2z) {
      const s = (L1z - z0) * (1 / (L1z - L2z)) * Lt, e = [sin(thT), -cos(thT)], tg = [cos(thT), sin(thT)];
      let P, sgm;
      if (s < L1) { const a = PI * 0.5 + s / Math.max(r, 1e-4); P = [cz + r * sin(a), yT - r * cos(a)]; sgm = 1 + s / Math.max(L1, 1e-4); }
      else if (s < L1 + L2) { const be = (s - L1) / (0.5 * d), q = r + 0.5 * d; P = [cz + q * e[0] - 0.5 * d * (cos(be) * e[0] - sin(be) * tg[0]), yT + q * e[1] - 0.5 * d * (cos(be) * e[1] - sin(be) * tg[1])]; sgm = 2 + (s - L1) / L2; }
      else { const a = thT - (s - L1 - L2) / (r + d); P = [cz + (r + d) * sin(a), yT - (r + d) * cos(a)]; sgm = 3 + (s - L1 - L2) / Math.max(L3, 1e-4); }
      return [P[1], -P[0], sgm, fl + s];
    }
    const v = clamp((L2z - z0) * (1 / (L2z - B)), 0, 1);
    return [U.uLvl.value + (ct - U.uLvl.value) * pow(1 - v, 1.8), -mix(cz, -B, v), 4 + v, fl + Lt + v * (-B - cz)];
  }
  // (y, z thật, đoạn, cung) tại điểm lưới (x, z0)
  function seaAt(x, z0, t) {
    const b = seaB(x, t), S = seaStage(b), ct = crestTopS(x, S, t), m = seaM(x, t);
    const s = sst(0, -1.2, x - wigF(z0, t)), sg = seaSurge(t);
    if (z0 >= F) {
      const ys = mix(FT, SH, sst(F, F + 0.7, z0)) + 0.012 * sin(x * 1.9 + z0 * 2.3 - t * 2.1), yM = mix(ys, -0.35, sst(F + 4.0, F + 4.8, z0));
      return [mix(-0.35 + (yM + 0.35) * m, yM, s), z0 + sg, F - z0, z0 - F];
    }
    if (z0 < B) { const yR = -0.35 + (U.uLvl.value + 0.35) * (1 - sst(B, B - 3, z0)); return [mix(-0.35 + (yR + 0.35) * m, U.uLvl.value, s), z0, 5, 20 + (B - z0)]; }
    const M = seaProf(x, z0, FT, ct, S, t), R = [-0.35 + (M[0] + 0.35) * m, z0 + (M[1] - z0) * m, M[2], M[3]];
    return R.map((v, i) => mix(v, M[i], s));
  }
  const seaPos = (x, z0, t) => { const a = seaAt(x, z0, t); return [a[0], a[1]]; };
  const seaH = (x, z0, t) => seaAt(x, z0, t)[0];
  return { crestTop, seaAt, seaPos, seaH, seaB, seaStage };
}
