/* =========================================================================
   Zombie Về Đích — seasurf.js: tô MẶT NƯỚC sóng Vua Biển Cả cho giống nước biển thật (ảnh chụp ngày / đêm).
   Hình dạng sóng ở seashape.js (ngọn sóng vỡ thật: mặt trước lõm, mép cuộn thành ống, màn nước đổ, vỡ dần dọc ngọn); world3d.js
   dựng lưới + truyền: đoạn mặt cắt vSeg (<0 nước tràn · 0..1 mặt trước · 1..2 trong ống · 2..3 mũi mép · 3..4 màn nước ·
   4..5 lưng · 5 mặt biển), cung dọc mặt nước vArc, nhịp vỡ vStg = (P mép đổ, K nước trắng, cos / sin nhịp b), đỉnh ngọn vCt, sâu dưới đỉnh vDep,
   bóng mép ngọn vOcc, z thật vWz. File này chỉ lo phần tô:
   - Thân nước ĐẬM, trong như thuỷ tinh: màu do nước tự tán xạ (xanh ngọc đậm) × độ rọi bầu trời; tắt dần theo độ sâu dưới ngọn
     → chân sóng xanh biển gần đen, lên cao xanh ngọc; màn nước mỏng ở mép ngọn rực xanh ngọc khi ánh trời / nắng xuyên qua.
   - Ống sóng: mặt trước ngay dưới mép đang đổ tối hẳn (mép che ánh trời), mặt dưới mép gần đen.
   - Phản chiếu bầu trời HDR theo Fresnel (F0 = 0,02); tia phản xạ chúc xuống dưới chân trời thấy mặt đường tối phía trước.
   - Mặt sóng: sóng lăn ngang (song song ngọn) chạy LÊN mặt sóng + gợn gió nhiều cỡ (assets/tex/sea_nrm.jpg), méo theo nhiễu
     → không còn sọc dọc đều; màn nước đổ thì có thớ chảy xuống.
   - Bọt thật (ambientCG Foam001/002/003, CC0 — assets/tex/sea_foam.jpg): ren bọt trôi ngược lên mặt sóng (bị kéo vào mép);
     chỗ vừa vỡ: nước trắng phủ mép rồi ĐỔ ÀO XUỐNG mặt sóng thành lưỡi dài ngắn khác nhau, để lại ren bọt; chân sóng nước trắng
     sủi; nước tràn mỏng trên đường loang ra / rút về từng lưỡi theo nhịp sóng vỡ, mép có viền bọt, rút đi để lại vệt ướt.
   - Mặt biển sau ngọn: sóng lừng + gợn nhỏ, mũ trắng thưa, vệt bọt; mép phải mờ dần đều; viền vai sóng rách nham nhở.
   - Đêm: nước tối, chỉ ánh đèn thành phố / trăng phản chiếu; bọt xám xanh dịu, không tự phát sáng.
   world3d.js gọi: const ss = createSeaSurface({ THREE, tex, base, SZ, waveU, mat }) → ss.patch(shader) trong onBeforeCompile
   (sau phần đỉnh), ss.frame(biome) mỗi khung.
   ========================================================================= */
export function createSeaSurface(o) {
  const { THREE, tex, base, SZ, waveU, mat } = o;
  const f = (v) => v.toFixed(2);
  const nrmT = tex(base + 'assets/tex/sea_nrm.jpg', false);
  const foamT = tex(base + 'assets/tex/sea_foam.jpg', false);
  Object.assign(waveU, {
    uNrmT: { value: nrmT }, uFoamT: { value: foamT },
    uNight: { value: 0 }, uBack: { value: 0 },
    // màu tán xạ của nước biển (albedo đơn tán xạ, xanh ngọc ĐẬM) và hệ số tắt dần theo độ sâu (1/m): đỏ tắt nhanh, lục / lam đi xa
    uAlb: { value: new THREE.Vector3(0.004, 0.14, 0.125) },
    uKd: { value: new THREE.Vector3(2.8, 1.1, 0.9) },
    // tắt dần khi nhìn XUYÊN qua nước (1/m, gồm cả tán xạ ra ngoài): lục đi xa nhất → nước mỏng ngược sáng xanh lục / ngọc
    uSig: { value: new THREE.Vector3(3.2, 0.7, 1.0) },
    uDeep: { value: new THREE.Color(0.0012, 0.005, 0.007) },
    // theo cảnh: x = mặt biển xa hoà dần vào màu biển / chân trời của ảnh nền, y = thêm độ nhám mặt biển xa, z = độ sáng thân nước mặt sóng
    uPlat: { value: new THREE.Vector3(1, 0, 1) }
  });
  mat.color.setRGB(1, 1, 1); mat.roughness = 0.06; mat.metalness = 0; mat.envMapIntensity = 1;

  // --- điểm ảnh
  const FRAG_PARS = [
    'uniform sampler2D uNrmT; uniform sampler2D uFoamT; uniform float uTime; uniform float uSss; uniform float uNight; uniform float uBack; uniform float uCr; uniform float uLvl;',
    'uniform vec3 uKing; uniform vec3 uAlb; uniform vec3 uKd; uniform vec3 uSig; uniform vec3 uDeep; uniform vec3 uPlat;',
    'varying float vCrest; varying float vFold; varying float vShore; varying float vSh; varying vec2 vP;',
    'varying float vSeg; varying float vArc; varying vec4 vStg; varying float vCt; varying float vDep; varying float vOcc; varying float vWz; varying float vTipY;',
    'float sst(float a, float b, float x) { float t = clamp((x - a) / (b - a), 0.0, 1.0); return t * t * (3.0 - 2.0 * t); }',
    'vec2 rot2(vec2 p, float a) { float c = cos(a), s = sin(a); return vec2(c * p.x - s * p.y, s * p.x + c * p.y); }',
    // ngưỡng có khử răng cưa: nới theo độ biến thiên trên 1 điểm ảnh
    'float sAA(float a, float b, float v) { float w = fwidth(v); return sst(a - w, b + w, v); }',
    'const vec3 LUMW = vec3(0.2126, 0.7152, 0.0722);'
  ].join('\n');
  // lấy ánh sáng bầu trời HDR theo 1 hướng bất kỳ (thế giới) — đặt sau các hàm envmap của three
  const ENV_FN = [
    'vec3 seaEnv(vec3 dirW, float r) {',
    '#if defined( USE_ENVMAP ) && defined( ENVMAP_TYPE_CUBE_UV )',
    ' return textureCubeUV(envMap, envMapRotation * dirW, r).rgb * envMapIntensity;',
    '#else',
    ' return vec3(0.0);',
    '#endif',
    '}'
  ].join('\n');

  // Bọt = MẬT ĐỘ (mặt nạ mềm theo vùng) × CHI TIẾT ảnh bọt thật: thưa thành ren mảnh, dày thành mảng trắng đặc.
  const COLOR = [
    '#include <color_fragment>',
    'if (vShore < 0.004) discard;',
    'float z0 = vP.y, xL = vP.x, tS = uTime, seg = vSeg, Pp = vStg.x, Kk = vStg.y, bb = fract(atan(vStg.w, vStg.z) * 0.15915494);',   // nhịp vỡ 0..1
    'vec2 su = vec2(xL, vArc);',
    'float dist = length(vViewPosition);',
    'float fw = length(fwidth(su));',                                                // m / điểm ảnh (lọc chi tiết nhỏ hơn điểm ảnh)
    // đoạn mặt cắt
    'float mSheet = 1.0 - sst(-0.04, 0.0, seg);',                                     // nước tràn trên đường
    'float mFace = sst(-0.04, 0.0, seg) * (1.0 - sst(0.96, 1.0, seg));',              // mặt trước
    'float mIn = sst(0.96, 1.0, seg) * (1.0 - sst(1.96, 2.0, seg));',                 // mặt dưới mép (trong ống)
    'float mTip = sst(1.96, 2.0, seg) * (1.0 - sst(2.96, 3.0, seg));',                // mũi mép
    'float mOut = sst(2.96, 3.0, seg) * (1.0 - sst(3.96, 4.0, seg));',                // mặt trên mép = màn nước
    'float zSea = sst(4.4, 4.9, seg);',                                               // mặt biển sau ngọn
    'float mBody = 1.0 - mSheet - zSea;',                                             // thân con sóng (mặt trước → lưng)
    'float vF = clamp(seg, 0.0, 1.0);',                                               // 0 chân → 1 chỗ thẳng đứng dưới mép
    'float shd = sst(0.2, 0.9, vSh);',                                                // 1 thân sóng chính, 0 cuối vai sóng bên phải
    'float sgF = 0.28 * sin(tS * 0.71) + 0.14 * sin(tS * 0.31 + 1.0);',              // = seaSurge (seashape.js)
    // nhiễu to, chậm (đám bọt / chỗ nhiều chỗ ít) + méo toạ độ (ren bọt không thành sọc / ô đều)
    'vec3 nL = texture2D(uFoamT, vec2(xL * 0.045 + tS * 0.004, vArc * 0.04 + tS * 0.01)).rgb;',
    'vec2 wv = (texture2D(uFoamT, su * 0.031 + vec2(0.13, -tS * 0.012)).rg - 0.5) * 1.1;',
    // ren bọt trôi NGƯỢC LÊN mặt sóng (~0,4 m/s), 2 cỡ; cỡ nhỏ mờ dần khi nhỏ hơn điểm ảnh
    'vec3 fT1 = texture2D(uFoamT, (su + wv) * vec2(0.085, 0.17) + vec2(tS * 0.004, -tS * 0.07)).rgb;',   // ô bọt bị kéo dài dọc ngọn
    'vec3 fT2 = texture2D(uFoamT, rot2(su + wv * 0.6, -0.5) * 0.3 + vec2(-tS * 0.01, -tS * 0.07)).rgb;',
    'float lace = mix(0.5, fT2.g, 1.0 - sst(0.02, 0.06, fw)) * 0.5 + fT1.g * 0.45 + fT1.r * 0.25;',   // ren bọt dạng ô bong bóng (không vân đá)
    // nước trắng cuộn / sôi (đỉnh vỡ, chân sóng) — chảy xuống
    'vec2 uvA = su * vec2(0.14, 0.17) + wv * 0.03 + vec2(tS * 0.01, tS * 0.12);',
    'vec3 fa = texture2D(uFoamT, uvA).rgb;',
    'vec3 fb = texture2D(uFoamT, rot2(su, -0.4) * vec2(0.26, 0.3) + vec2(-tS * 0.02, tS * 0.2)).rgb;',
    'float churn = fa.r * 0.65 + fb.g * 0.35 + fb.b * 0.15;',
    // 1) đỉnh đã vỡ: khối nước trắng phủ cả mép / đỉnh / phần trên mặt sóng
    'float dCrest = Kk * ((mIn + mTip + mOut) * (1.0 - 0.8 * sst(0.35, 0.85, Pp)) + (1.0 - zSea) * sst(3.96, 4.0, seg) * (1.0 - sst(4.2, 4.45, seg)) + mFace * sst(0.78, 0.98, vF)) * (0.75 + 0.35 * churn);',
    // 2) nước trắng ĐỔ ÀO XUỐNG mặt sóng sau khi mép đập: mép dưới (lưỡi dài ngắn theo bề ngang) đi từ đỉnh xuống chân, sau lưỡi thưa dần thành ren
    'float nX = texture2D(uFoamT, vec2(xL * 0.055 + tS * 0.006, 0.31), 2.0).g * 0.8 + nL.b * 0.35;',
    'float avG = sst(0.45, 0.82, bb);',
    'float front = 1.0 - 1.2 * avG + (nX - 0.55) * 0.42 * sst(0.0, 0.15, avG) + (fb.r - 0.5) * 0.06;',
    'float dAv = mFace * step(0.445, bb) * sst(front - 0.015, front + 0.04, vF) * mix(1.0, 0.4 + 0.3 * fT1.g, sst(0.1, 0.6, vF - front) * sst(0.5, 0.8, bb)) * (1.0 - sst(0.86, 1.0, bb));',
    // 3) mũi mép / màn nước: viền trắng ở mũi (vỡ thành bụi), thớ bọt trong màn nước, gờ trắng đỉnh ngọn lúc dâng (gió thổi bụi)
    'float dLip = mTip * (0.45 + 0.5 * Pp) + mOut * (Pp * 0.85 * (1.0 - sst(3.0, 3.45 + 0.5 * Kk, seg)) + 0.3 * sst(3.75, 4.0, seg) * (0.5 + nL.g)) + mIn * 0.25;',
    // gờ ngọn lúc đang dâng: bụi trắng bị gió thổi tung thành từng đám dọc ngọn (không thành 1 vạch đều)
    'float nFe = texture2D(uFoamT, vec2(xL * 0.09 - tS * 0.05, 0.43 + tS * 0.01)).r;',
    'float dFeat = (1.0 - Kk) * (mTip + mOut * sst(3.55, 3.95, seg) + mFace * sst(0.88, 0.995, vF) * (1.0 - Pp)) * sst(0.3, 0.75, nFe) * (0.55 + 0.45 * fb.g);',
    // nước trắng đổ tới chân (0..1) → nước tràn dâng ra đường; ren bọt của lần vỡ trước bị kéo ngược lên mặt sóng
    'float swb = bb > 0.5 ? sst(0.7, 0.88, bb) : 1.0 - sst(0.0, 0.35, bb);',   // = seaSwash (seashape.js)
    // 4) ren bọt cũ trên mặt sóng (nhiều ở chân, thưa dần lên trên)
    'float dLace = mFace * ((0.17 + 0.26 * (1.0 - vF)) * (0.5 + 0.9 * nL.r) + 0.24 * swb * (0.4 + 0.8 * fT1.g) * (1.0 - sst(0.5, 0.95, vF)));',
    // 5) chân sóng: dải nước trắng sủi lổn nhổn (sóng vỡ trước dồn xuống), dày lên lúc nước trắng đổ tới chân
    'vec3 fc = texture2D(uFoamT, su * vec2(0.13, 0.17) + vec2(tS * 0.015, -tS * 0.06)).rgb;',
    'float footW = 0.08 + 0.07 * nL.b + 0.12 * swb + (fb.b - 0.5) * 0.05;',
    'float dFoot = mFace * (1.0 - sst(footW * 0.35, footW, vF)) * (0.6 + 0.45 * fc.r + 0.25 * swb);',
    // 6) nước tràn mỏng trên đường: loang ra từng lưỡi theo nhịp vỡ, mép cắt theo điểm ảnh + viền bọt, rút đi để lại vệt ướt
    'float footZ = ' + f(SZ.F) + ' + sgF, dz = vWz - footZ;',
    'float nE = texture2D(uFoamT, vec2(xL * 0.07 + 0.37, tS * 0.015)).g;',
    // lưỡi nước dài ngắn theo bề ngang (đường nhìn gần như là là mặt đường → lưỡi phải dài 1–4 m mới thấy rõ)
    'float reach = min(3.9, 0.9 + (0.6 + 2.3 * swb) * (0.55 + 0.45 * sin(xL * 0.75 + 0.7 * sin(xL * 0.29) - tS * 0.25)) + (nE - 0.5) * 1.1);',
    'float eD = reach - dz + (texture2D(uFoamT, vec2(xL * 0.6, vWz * 0.35) + vec2(tS * 0.03, -tS * 0.05)).r - 0.5) * 0.6;',   // > 0: trong vùng nước
    'float dSheet = mSheet * max((1.0 - sst(0.06, 0.38 + 0.25 * nL.g, eD)) * sst(-0.02, 0.04, eD) * (0.6 + 0.45 * fc.g), (1.0 - sst(0.0, 0.6 + 0.6 * nL.r + 0.6 * swb, dz)) * (0.55 + 0.5 * fc.b));',
    'dSheet = max(dSheet, mSheet * sst(0.0, 0.08, eD) * (0.18 + 0.3 * fT1.r + 0.15 * swb) * (1.0 - sst(1.6, 3.6, dz)));',
    // 7) mặt biển sau ngọn: mũ trắng thưa nơi sóng nhỏ gập + vệt bọt cũ
    'vec3 fg = texture2D(uFoamT, rot2(vP, 0.5) * 0.075 + vec2(tS * 0.006, tS * 0.02)).rgb;',
    'vec3 fh = texture2D(uFoamT, vP * vec2(0.03, 0.05) + vec2(0.0, tS * 0.012)).rgb;',
    'float capS = sst(0.5, 0.88, vFold * 0.85 + vCrest * 0.32 + (fg.r - 0.4) * 0.5) * (0.35 + 0.6 * fg.g);',
    'float trail = sst(0.62, 0.98, fh.g * 0.7 + fh.r * 0.45) * 0.3;',
    'float dSea = zSea * max(capS, trail) * (1.0 - sst(120.0, 420.0, dist) * 0.6);',
    // 8) vòng bọt quanh thân Vua Biển Cả
    'float dk = length(vP - uKing.xy); float dKing = uKing.z > 0.0 ? zSea * (1.0 - sst(uKing.z * 0.8, uKing.z * 1.7, dk)) * (0.45 + 0.5 * fg.g) : 0.0;',
    // mép phải mặt biển sau ngọn: mờ dần đều trên ~3,5 m theo x từng điểm ảnh (chỉ lượn chậm theo z), xong trước chỗ lưới hạ
    // xuống → không vách kính / bậc thang / răng cưa; viền bọt loang lổ ở dải đang mờ (nước vỗ bờ)
    'float wigP = sin(z0 * 0.37 + tS * 1.6) * 0.22 + sin(z0 * 0.13 - tS * 0.9) * 0.3;',
    'float nEd = texture2D(uFoamT, vec2(z0 * 0.021 + tS * 0.003, 0.53)).g;',
    'float dxE = xL - wigP + 0.9 + nEd * 0.9;',
    'float zBack = 1.0 - sst(' + f(SZ.B - 0.6) + ', ' + f(SZ.B - 0.1) + ', z0);',
    'float edgeA = 1.0 - zBack * sst(-3.6, 0.0, dxE);',
    'float dEdge = zBack * sst(-4.4, -2.2, dxE) * (0.3 + 0.5 * fg.g);',
    'float dens = clamp(max(max(max(dCrest, dAv), max(max(dLip, dFeat), dLace)), max(max(dFoot, dSheet), max(max(dSea, dKing), dEdge))), 0.0, 1.0);',
    // mật độ → độ phủ: thấp = ren mảnh theo ảnh bọt, cao = mảng đặc
    'float zFoam = sAA(1.0 - dens * 1.25, 1.0 - dens * 1.25 + 0.42, lace);',
    'zFoam *= sst(0.08, 0.26, dens);',
    // bọt khí lẫn trong nước dưới nước trắng / chân sóng → nước đục sáng hơn; thớ bọt khí trôi lên theo dòng nước
    'float aer = max(max(dFoot * 0.8, dAv * 0.55), dCrest * 0.5) * mBody;',
    'float marb = texture2D(uFoamT, vec2(xL * 0.12 + 0.13, vArc * 0.05 - tS * 0.033) + wv * 0.05).b;',
    // màu bọt: ngày trắng ngà, đêm xám xanh trung tính; khối nước trắng dày tự che bóng (lổn nhổn), dưới mép đang đổ thì tối
    'float occ = 1.0 - 0.62 * vOcc * sst(0.15, 0.5, Pp) - 0.45 * mIn * sst(0.1, 0.4, Pp);',
    'vec3 foamC = mix(vec3(0.86, 0.89, 0.9), vec3(0.15, 0.163, 0.18), uNight);',
    'float lump = clamp(fc.g * 0.35 + nL.r * 0.45 + fa.g * 0.3, 0.0, 1.0);',   // khối nước trắng: phồng to, bóng mềm (không vân đá)
    'vec3 foamA = foamC * mix(mix(0.72, 0.88, uNight), 1.0, lump) * mix(0.65, 1.0, sst(0.2, 0.9, dens)) * occ;',
    'diffuseColor.rgb = mix(uDeep, foamA, zFoam);',
    // độ trong: nước tràn trên đường trong (thấy mặt đường), đặc dần ở bọt; ngoài mép là vệt ướt mờ; mép phải mặt biển mờ dần
    'float aSheet = eD > 0.0 ? mix(0.62, 1.0, zFoam) * sst(0.0, 0.04, eD) + (1.0 - sst(0.0, 0.04, eD)) * 0.25 : 0.25 * sst(-1.2, 0.0, eD);',   // nước tràn: phủ bóng loáng phản chiếu trời; ngoài mép: vệt ướt
    'if (mSheet > 0.5 && eD < -1.2) discard;',
    'float aL = mix(1.0, aSheet, mSheet) * edgeA;',
    // viền trên vai sóng bên phải rách nham nhở: khoét từ đỉnh xuống theo nhiễu 2 chiều, sâu tới ~0,7 m (thân sóng chính giữ
    // nguyên đỉnh để vẫn che kín thân dưới Vua Biển Cả)
    'float ragD = 0.7 * (1.0 - sst(0.6, 0.92, vSh)) * (1.0 - zSea) * (1.0 - mSheet);',
    // (không rẽ nhánh: mẫu ảnh / fwidth trong nhánh không đều cho đạo hàm sai trên vài GPU)
    'float nR = texture2D(uFoamT, su * 0.21 + vec2(tS * 0.02, tS * 0.05)).r * 0.55 + texture2D(uFoamT, rot2(su, 0.9) * 0.5 + vec2(0.4 - tS * 0.03, tS * 0.09)).g * 0.6;',
    'aL *= mix(1.0, sAA(-0.04, 0.04, vDep / max(ragD, 0.01) - (nR - 0.12) * 1.3), step(0.01, ragD));',
    // đỉnh đã vỡ trắng: mép trên tơi ra thành bụi nước (không thành 1 đường kem phẳng)
    'float ragK = 0.42 * Kk * (1.0 - zSea) * (1.0 - mSheet);',
    'aL *= mix(1.0, sst(-0.06, 0.08, vDep / max(ragK, 0.01) - (nR * 0.95 - 0.15) * 1.15), step(0.01, ragK));',
    // mũi mép đang đổ: rách thành từng ngón nước / bụi (không thành mép trơn như tấm kính)
    'float ragT = (mTip + mOut * (1.0 - sst(3.0, 3.45, seg))) * sst(0.15, 0.5, Pp);',
    'aL *= 1.0 - ragT * (1.0 - sst(0.3, 0.62, nR * 0.85 + (seg - 2.0) * 0.35));',
    // chỗ mờ < 0,1 thì loại điểm ảnh theo mẫu phân tán (không ghi chiều sâu cho vùng gần như trong suốt) — trừ vệt ướt trên đường
    'if (aL < 0.1 && mSheet < 0.5) { float ign = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))); if (aL < ign * 0.1) discard; aL = 0.1; }',
    'diffuseColor.a *= aL;'
  ].join('\n');

  const ROUGH = [
    '#include <roughnessmap_fragment>',
    // mặt sóng / màn nước: bóng; mặt biển xa: gợn nhỏ hơn điểm ảnh → nhám dần (phản chiếu vỡ vụn như biển lăn tăn); bọt nhám
    'float rFace = 0.045 + 0.1 * sst(0.03, 0.2, fw);',
    'float rSea = 0.1 + uPlat.y + 0.4 * sst(0.04, 0.5, fw);',
    'roughnessFactor = mix(mix(mix(rFace, rSea, zSea), 0.1, mSheet), 0.96, zFoam);'
  ].join('\n');

  const NORMAL = [
    '#include <normal_fragment_maps>',
    'float gHt = 0.5; vec2 gRip = vec2(0.0); vec3 c1t = vec3(0.5);',
    '{ vec3 Nn = normal; vec3 xV = normalize((viewMatrix * vec4(1.0, 0.0, 0.0, 0.0)).xyz);',
    '  vec3 Tv = normalize(xV - dot(xV, Nn) * Nn); vec3 Bv = cross(Nn, Tv);',
    // mặt sóng: SÓNG LĂN NGANG (gờ song song ngọn, lượn theo bề ngang) chạy lên mặt sóng ~0,5 m/s + gợn gió 2 cỡ (méo theo nhiễu, không sọc dọc)
    '  float ph = vArc * 5.2 - tS * 2.7 + sin(xL * 0.43 + 1.0) * 1.4 + sin(xL * 1.17 - tS * 0.25) * 0.7 + wv.x * 0.8;',
    '  float band = sin(ph) * (0.55 + 0.45 * sin(xL * 0.29 + ph * 0.17 + nL.g * 2.0));',
    '  vec3 a1t = texture2D(uNrmT, (su + wv * 0.5) * vec2(0.24, 0.21) + vec2(0.0, -tS * 0.06)).rgb; vec2 a1 = a1t.rg * 2.0 - 1.0; gHt = a1t.b;',
    '  vec2 a2 = texture2D(uNrmT, rot2(su + wv * 0.3, 0.35) * 0.62 + vec2(0.37, -tS * 0.2)).rg * 2.0 - 1.0;',
    '  vec2 a3 = texture2D(uNrmT, rot2(su, -0.6) * 1.4 + vec2(tS * 0.05, -tS * 0.35)).rg * 2.0 - 1.0;',
    '  float l2 = 1.0 - sst(0.03, 0.09, fw), l3 = 1.0 - sst(0.015, 0.05, fw);',
    '  vec2 gF = vec2(a1.x, a1.y) * 0.45 + a2 * 0.4 * l2 + a3 * 0.3 * l3 + vec2(0.0, band * 0.3) * (1.0 - sst(0.05, 0.18, fw));',
    // màn nước đổ: thớ nước kéo dài theo dòng chảy xuống (chỉ ở màn nước)
    '  c1t = texture2D(uNrmT, vec2(xL * 0.55 + wv.x * 0.2, vArc * 0.12 + tS * 0.5)).rgb; vec2 c1 = c1t.rg * 2.0 - 1.0;',
    '  gF = mix(gF, vec2(c1.x * 0.9, c1.y * 0.3), (mOut + mTip) * 0.8);',
    // mặt biển sau ngọn: 3 cỡ gợn chạy về phía máy quay; cỡ nhỏ hơn điểm ảnh mờ dần (đã cộng vào độ nhám)
    '  vec2 s1 = texture2D(uNrmT, vP * vec2(0.035, -0.035) + vec2(tS * 0.004, tS * 0.014)).rg * 2.0 - 1.0;',
    '  vec2 s2 = texture2D(uNrmT, rot2(vP, 0.8) * 0.11 + vec2(-tS * 0.012, tS * 0.03)).rg * 2.0 - 1.0;',
    '  vec2 s3 = texture2D(uNrmT, rot2(vP, -0.4) * 0.33 + vec2(tS * 0.02, tS * 0.07)).rg * 2.0 - 1.0;',
    '  vec2 gS = s1 * 0.6 + s2 * 0.55 * (1.0 - sst(0.15, 0.7, fw)) + s3 * 0.4 * (1.0 - sst(0.04, 0.2, fw));',
    // nước tràn: gợn nhỏ chảy ra đường
    '  vec2 gW = (texture2D(uNrmT, vec2(xL, vWz) * 0.7 + vec2(0.0, -tS * 0.3)).rg * 2.0 - 1.0) * 0.5;',
    '  vec2 gg = mix(mix(gS, gF, 1.0 - zSea), gW, mSheet);',
    '  float str = 0.5 * (1.0 - zFoam * 0.85) * (1.0 - sst(0.3, 1.5, fw) * 0.5); gRip = gF * str;',
    '  normal = normalize(Nn - (Tv * gg.x + Bv * gg.y) * str);',
    // bọt có khối: pháp tuyến theo độ dốc ảnh bọt (2 mẫu lệch) → đỉnh cuộn bọt sáng, khe tối, đổi theo hướng nắng
    '  float hA = fa.r * 0.6 + fa.b * 0.4; float hU = dot(texture2D(uFoamT, uvA + vec2(0.006, 0.0)).rb, vec2(0.6, 0.4)); float hV = dot(texture2D(uFoamT, uvA + vec2(0.0, 0.006)).rb, vec2(0.6, 0.4));',
    '  vec2 fgr = vec2(hU - hA, hV - hA) * mix(2.6, 1.4, uNight) * zFoam * (1.0 - sst(0.05, 0.2, fw));',
    '  normal = normalize(normal - (Tv * fgr.x - Bv * fgr.y));',
    // mép dưới khối nước trắng đang đổ xuống phồng thành cuộn tròn: trên cuộn ngửa lên đón sáng, dưới cuộn khuất bóng
    '  float rl = vF - front - 0.05, roll = exp(-rl * rl * 260.0) * step(0.445, bb) * (1.0 - sst(0.86, 1.0, bb)) * mFace;',
    '  normal = normalize(normal - Bv * (-rl * 16.0 * roll)); }'
  ].join('\n');

  // F0 của nước = 0,02 (ior 1,33)
  const SPEC = '#include <lights_physical_fragment>\nmaterial.specularColor = mix(vec3(0.02), vec3(0.025), zFoam);';

  // tia phản xạ chúc xuống dưới chân trời → thấy mặt đường / nước tràn tối phía trước (≈ 0,15 × ánh trời), không phải nửa dưới ảnh HDR;
  // trong ống sóng / ngay dưới mép đang đổ: phản chiếu thấy mặt dưới mép (tối), không thấy trời
  const HORIZON = [
    '#include <lights_fragment_maps>',
    'vec3 skyUp = seaEnv(vec3(0.0, 1.0, 0.0), 1.0);',
    '#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )',
    '{ vec3 Rw = inverseTransformDirection(reflect(-geometryViewDir, geometryNormal), viewMatrix);',
    '  radiance = mix(mix(skyUp * 0.3, skyUp * vec3(0.02, 0.09, 0.1), mIn), radiance, sst(-0.25, 0.08, Rw.y)) * occ;',
    '  irradiance *= mix(1.0, occ, 0.8); iblIrradiance *= mix(1.0, occ, 0.8); }',
    '#endif'
  ].join('\n');

  // ánh sáng trong lòng nước (cộng sau phần chiếu sáng):
  //  (1) ánh trời + nắng rọi từ trên ngọn xuống, tán xạ ra mặt trước (gợn ngửa lên đón nhiều sáng hơn) — màu do NƯỚC quyết định
  //      (độ rọi lấy theo độ sáng, chỉ 12 % sắc trời), tắt dần theo độ sâu dưới ngọn → chân sẫm, lên cao xanh ngọc;
  //  (2) ánh trời / nắng phía sau xuyên qua phần nước mỏng (Beer–Lambert theo bề dày ngang): đỉnh ngọn, màn nước ở mép đang đổ;
  //  (3) bọt mỏng trong mờ hắt sáng khi ngược nắng. Ống sóng / dưới mép đang đổ: tối (occ).
  const TRANS = [
    '{ vec3 Vv = normalize(vViewPosition); vec3 dW = inverseTransformDirection(-Vv, viewMatrix);',
    '  float NoV = clamp(dot(normal, Vv), 0.0, 1.0); float Fr = 0.02 + 0.98 * pow(1.0 - NoV, 5.0);',
    '  float water = (1.0 - zFoam) * (1.0 - Fr) * uSss * mix(1.0, 1.4, uNight) * (1.0 - mSheet);',
    '  vec3 Esky = skyUp * 3.14159;',
    '  vec3 Ein = mix(vec3(dot(Esky, LUMW)), Esky, 0.12);',
    '  vec3 sunC = vec3(0.0); float cs = 0.0, sunUp = 0.0;',
    '#if NUM_DIR_LIGHTS > 0',
    '  sunC = directionalLights[0].color; vec3 sunW = inverseTransformDirection(directionalLights[0].direction, viewMatrix);',
    '  sunUp = max(sunW.y, 0.0); cs = dot(-Vv, directionalLights[0].direction);',
    '#endif',
    '  vec3 sunN = mix(vec3(dot(sunC, LUMW)), sunC, 0.4);',
    '  Ein += sunN * sunUp * 0.5;',
    // độ sâu cho tán xạ: mặt trước theo độ sâu dưới đỉnh; màn nước / mũi mép mỏng; mặt biển theo sóng nhỏ
    '  float mThin = mOut + mTip + 0.6 * mIn;',   // màn nước, mũi mép, nóc ống sóng: nước mỏng, ánh trời xuyên qua
    '  float dep = mix(mix(vDep * (0.68 + 0.6 * gHt), 0.3 + 0.5 * clamp(seg - 3.0, 0.0, 1.0), mThin), 0.35 + (1.0 - clamp(vCrest * 0.5 + 0.5, 0.0, 1.0)) * 1.6, zSea);',
    '  vec3 Lin = Ein * uAlb * exp(-uKd * dep) * mix(1.0, (0.78 + 0.44 * marb) * (1.0 + 1.2 * aer) * clamp(1.0 + gRip.y * 2.4 + gRip.x * 0.3, 0.45, 1.8), mBody) * occ;',
    '  Lin += vec3(0.0, 0.006, 0.009) * dot(Ein, LUMW) * (1.0 - zSea) * occ;',    // tán xạ nhiều lần: chân sóng xanh đậm, không đen kịt
    '  float th = mix(mix(vDep * 2.7 + 0.12, 0.16 + 0.45 * clamp(seg - 3.0, 0.0, 1.0), mThin), 7.0 - 4.0 * clamp(vCrest, 0.0, 1.0), zSea);',
    '  vec3 Tr = exp(-uSig * th);',
    '  float fwd = pow(max(cs, 0.0), 2.0) * 1.1 + 0.06;',
    '  float strk = mix(1.0, 0.55 + 0.9 * c1t.b, mThin);',   // thớ nước trong màn nước đổ
    '  vec3 Lt = (Ein * (0.04 + 0.07 * mThin) + sunN * fwd * (0.2 + 0.7 * uBack)) * Tr * occ * strk;',
    '  totalEmissiveRadiance += (Lin * mix(uPlat.z, 0.45, zSea) + Lt * mix(1.0, 0.35, zSea)) * water;',
    '  totalEmissiveRadiance += sunN * fwd * 0.35 * zFoam * (1.0 - sst(0.3, 1.0, dens)) * diffuseColor.rgb * uSss;',
    '  }',
    '#include <aomap_fragment>'
  ].join('\n');

  // mặt biển sau ngọn càng xa càng hoà vào tông biển / chân trời của ảnh nền (màu sương của cảnh = màu chân trời hướng nhìn)
  // → mặt biển dâng lên đọc như cùng một biển với ảnh nền, không thành 2 biển khác màu
  const HAZE = [
    '#ifdef USE_FOG',
    'gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, zSea * uPlat.x * sst(45.0, 150.0, dist) * (1.0 - zFoam * 0.5));',
    '#endif',
    '#include <fog_fragment>'
  ].join('\n');

  function patch(sh) {
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\n' + FRAG_PARS)
      .replace('#include <lights_physical_pars_fragment>', '#include <lights_physical_pars_fragment>\n' + ENV_FN)
      .replace('#include <color_fragment>', COLOR)
      .replace('#include <roughnessmap_fragment>', ROUGH)
      .replace('#include <normal_fragment_maps>', NORMAL)
      .replace('#include <lights_physical_fragment>', SPEC)
      .replace('#include <lights_fragment_maps>', HORIZON)
      .replace('#include <aomap_fragment>', TRANS)
      .replace('#include <fog_fragment>', HAZE);
  }
  // theo cảnh: đêm / nắng sau sóng (ngược sáng) / tông mặt biển
  const TONE = { nightcity: [0.4, 0.02, 1], sunset: [0.45, 0.06, 1], beach: [0.4, 0, 1], oldtown: [0.2, 0.02, 1], cityday: [0.3, 0, 1], field: [0.3, 0.04, 1] };
  let lastKey = '';
  function frame(b) {
    if (b.key === lastKey) return; lastKey = b.key;
    const U = waveU, d = b.sun.dir, l = Math.hypot(d[0], d[1], d[2]) || 1;
    const sm = (a, c, x) => { const t = Math.min(1, Math.max(0, (x - a) / (c - a))); return t * t * (3 - 2 * t); };
    U.uNight.value = b.night ? 1 : 0;
    U.uBack.value = b.night ? 0 : sm(0.2, 0.6, -d[2] / l) * sm(0.0, 0.15, d[1] / l);
    U.uPlat.value.fromArray(TONE[b.key] || [0.3, 0, 1]);
  }
  return { patch, frame };
}
