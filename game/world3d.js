/* =========================================================================
   Zombie Về Đích — world3d.js: cảnh 3D thật (three.js r170) thay cho hình vẽ phẳng.
   - Mô hình thật có chất liệu (Sketchfab CC-BY / Poly Haven CC0 — nguồn ở assets/NGUON.txt), đổ bóng, phản chiếu bầu trời HDR.
   - Phông nền = dải ảnh 360° thật quanh đường chân trời (Poly Haven, CC0), trôi chậm theo quãng đường.
   - Máy quay khớp ĐÚNG phép chiếu 2D của game.js trên mặt đường (z = 0): điểm logic (x px, y px) ↔ (x/PX m, (GROUND−y)/PX m),
     nên mọi nhãn / hiệu ứng 2D của game.js vẫn trùng chỗ với nhân vật 3D.
   game.js gọi: createWorld3D({ canvas, base }) → world.frame(trạng thái) mỗi khung; world.project(...) / world.anchors để vẽ 2D lên trên.
   ========================================================================= */
import * as THREE from 'three';
import { GLTFLoader } from './lib/GLTFLoader.js';
import { RGBELoader } from './lib/RGBELoader.js';
import * as SkeletonUtils from './lib/SkeletonUtils.js';
import { mergeVertices, mergeGeometries } from './lib/BufferGeometryUtils.js';
import { createToon } from './toon.js';
import { createThunderFx } from './thunderfx.js';   // [thần sấm v2] điện bò quanh người + mắt sáng + búa ánh điện
import { createSeaSurface } from './seasurf.js';   // [seasurf] tô mặt nước sóng biển như thật
import { createSeaSpray, envSH } from './seaspray.js';   // [nước tung toé] hệ hạt GPU của biển Vua Biển Cả
import { shapeGLSL, shapeJS } from './seashape.js';   // [sóng thật] hình ngọn sóng vỡ: 1 nguồn GLSL cho mặt nước + nước tung toé
import { createPhotoClouds } from './clouds-photo.js';   // [mây ảnh thật] mây dưới chân Thần Sấm
import { createHeroSharp } from './herosharp.js';   // [rõ nét] 2 vị thần rõ nét: làm nét trong ảnh vân, đèn chính / viền riêng

const W = 1080, H = 1920;
const PX = 55;            // px logic / 1 mét
const F = 3000;           // tiêu cự máy quay (px khung 1080×1920)
const CAM_H = 6;          // độ cao máy quay (m)
const TAU = Math.PI * 2;
const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, k) => a + (b - a) * k;
function hash(i, s) { let h = (i * 374761393 + s * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }

// 6 cảnh: dải trời ảnh thật + HDR chiếu sáng + đất / đồ ven đường + ánh sáng
export const BIOMES = [
  { key: 'nightcity', name: 'Thượng Hải đêm', yaw: 0.585, night: true, farZ: -26, river: { col: 0x0a1424, rough: 0.05 }, wet: true, fillI: 1.7, exposure: 1.3, env: 1.1, sun: { dir: [-0.35, 1, 0.55], color: 0xa8b8ff, int: 0.55 },
    near: 'concrete_pavement', far: 'concrete_pavement', farTint: 0x9a9aa6, lampOn: true,
    props: [['lamp1', 4], ['bench', 2], ['trashcan', 1], ['tree1', 2], ['hydrant', 1], ['barrier', 1], [null, 2]], nearP: [['bench', 2], ['trashcan', 1], ['hydrant', 1], [null, 4]] },
  { key: 'sunset', name: 'Hoàng hôn bờ biển', yaw: 0.655, night: false, farZ: -24, river: { col: 0x1a2a3a, rough: 0.08 }, fillI: 0.9, exposure: 1.05, env: 0.9, sun: { dir: [0.9, 0.32, -0.75], color: 0xffa05a, int: 2.6 },
    near: 'concrete_pavement', far: 'concrete_pavement', farTint: 0xd8b8a8, lampOn: false,
    props: [['lamp1', 3], ['bench', 2], ['boulder', 2], ['tree2', 2], [null, 2]], nearP: [['boulder', 2], ['bench', 1], [null, 4]] },
  { key: 'beach', name: 'Bãi biển', yaw: 0.015, night: false, farZ: -40, river: { col: 0x0e5a78, rough: 0.07 }, fillI: 0.5, exposure: 1.0, env: 1.0, sun: { dir: [0.4, 1, 0.5], color: 0xfff1d8, int: 3.0 },
    near: 'coast_sand_01', far: 'coast_sand_01', farTint: 0xffffff, lampOn: false,
    props: [['tree1', 2], ['tree2', 2], ['boulder', 2], ['barrels', 1], ['tyre', 1], ['crate', 1], [null, 3]], nearP: [['boulder', 2], ['crate', 1], ['tyre', 1], [null, 4]] },
  { key: 'oldtown', name: 'Phố cổ đêm', yaw: 0.32, night: true, farZ: -60, wet: true, fillI: 1.5, exposure: 1.25, env: 1.15, sun: { dir: [0.3, 1, 0.6], color: 0xffc890, int: 0.5 },
    near: 'cobblestone_floor_01', far: 'cobblestone_floor_01', farTint: 0xb0a090, lampOn: true,
    props: [['lamp2', 4], ['bench', 2], ['barrels', 1], ['trashcan', 1], [null, 2]], nearP: [['barrels', 1], ['bench', 1], ['trashcan', 1], [null, 4]] },
  { key: 'cityday', name: 'Berlin ban ngày', yaw: 0.76, night: false, farZ: -70, fillI: 0.5, exposure: 1.0, env: 1.0, sun: { dir: [-0.6, 1, 0.7], color: 0xfff2e0, int: 2.8 },
    near: 'concrete_pavement', far: 'concrete_pavement', farTint: 0xcfcfd4, lampOn: false,
    props: [['lamp1', 3], ['tree3', 3], ['hydrant', 1], ['ubox', 1], ['trashcan', 1], ['bench', 1], [null, 2]], nearP: [['hydrant', 1], ['bench', 1], ['trashcan', 1], [null, 4]] },
  { key: 'field', name: 'Đồng quê bình minh', yaw: 0.6, night: false, farZ: -70, fillI: 0.8, exposure: 1.0, env: 0.95, sun: { dir: [0.8, 0.35, -0.7], color: 0xffcf8a, int: 2.4 },
    near: 'leafy_grass', far: 'leafy_grass', farTint: 0xd8d8b8, lampOn: false,
    props: [['tree3', 3], ['tree4', 2], ['fence', 2], ['boulder', 1], ['tyre', 1], [null, 2]], nearP: [['boulder', 1], ['tyre', 1], [null, 4]] }
];

export async function createWorld3D(opts) {
  const base = opts.base || './';
  const A3 = base + 'assets/3d/';
  const canvas = opts.canvas;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: false });
  renderer.localClippingEnabled = true;   // [xe có người] cắt phần chân người ngồi lòi xuống gầm xe
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  let rk = 1;
  function resize(k) { rk = clamp(k || 1, 0.5, 1.5); renderer.setPixelRatio(1); renderer.setSize(Math.round(W * rk), Math.round(H * rk), false); bgMat.uniforms.pr.value = rk; }

  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(2 * Math.atan(H / F) * 180 / Math.PI, W / H, 0.5, 3000);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const gltf = new GLTFLoader();
  const texL = new THREE.TextureLoader();
  const hdrL = new RGBELoader();

  // ------------------------------------------------------------ phông nền --
  const bgMat = new THREE.ShaderMaterial({
    uniforms: { map: { value: null }, cx: { value: 540 }, cy: { value: 800 }, sc: { value: 1 }, uoff: { value: 0 }, hRow: { value: 819 }, texW: { value: 8192 }, texH: { value: 1183 }, pr: { value: 1 }, bright: { value: 1 }, flash: { value: 0 } },
    vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0.99999, 1.0); }',
    fragmentShader: `uniform sampler2D map; uniform float cx, cy, sc, uoff, hRow, texW, texH, pr, bright, flash;
      void main(){
        vec2 p = gl_FragCoord.xy / pr; float ys = ${H.toFixed(1)} - p.y;
        float col = (p.x - cx) * sc + uoff; float row = hRow + (ys - cy) * sc;
        vec4 c = texture2D(map, vec2(col / texW, 1.0 - clamp(row, 1.0, texH - 1.0) / texH));
        gl_FragColor = vec4(c.rgb * bright + vec3(0.55, 0.62, 0.85) * flash, 1.0);
        #include <colorspace_fragment>
      }`,
    depthTest: false, depthWrite: false, toneMapped: false
  });
  const bgQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), bgMat);
  bgQuad.frustumCulled = false; bgQuad.renderOrder = -1000;
  scene.add(bgQuad);

  // ------------------------------------------------------------- ánh sáng --
  const sun = new THREE.DirectionalLight(0xffffff, 2.5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const sc = sun.shadow.camera; sc.left = -26; sc.right = 26; sc.top = 18; sc.bottom = -14; sc.near = 1; sc.far = 140;
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
  scene.add(sun, sun.target);
  const fill = new THREE.DirectionalLight(0xdfe8ff, 0.6); scene.add(fill, fill.target);
  const PL = [];   // bể đèn điểm cố định (đổi số đèn là phải dịch lại shader → giữ cố định)
  for (let i = 0; i < 6; i += 1) { const l = new THREE.PointLight(0xffc880, 0, 18, 1.6); scene.add(l); PL.push(l); }
  const lampL = PL.slice(0, 4), boltL = PL[4], fireL = PL[5];
  boltL.color.set(0xb8ccff); boltL.distance = 60; fireL.color.set(0xff8030); fireL.distance = 26;

  // -------------------------------------------------------------- tải --
  const texCache = {};
  function tex(url, srgb, rep) {
    const key = url + (srgb ? 's' : 'l');
    if (texCache[key]) return texCache[key];
    const t = texL.load(url); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.wrapS = t.wrapT = rep === false ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping; t.anisotropy = 8;
    texCache[key] = t; return t;
  }
  function groundMat(name, tint) {
    const p = base + 'assets/tex/' + name;
    const m = new THREE.MeshStandardMaterial({ map: tex(p + '_diff.webp', true), normalMap: tex(p + '_nor.webp', false), roughnessMap: tex(p + '_arm.webp', false), aoMap: tex(p + '_arm.webp', false), roughness: 1, metalness: 0 });
    if (tint !== undefined) m.color.set(tint);
    return m;
  }
  async function glb(name) { const g = await gltf.loadAsync(A3 + name + '.glb'); return g; }

  // gỡ dịch chuyển gốc (root motion) khỏi clip: zombie / người chạy tại chỗ, logic tự đặt vị trí
  function stripRoot(clip, root) {
    let rb = null; root.traverse(n => { if (!rb && n.isBone && !(n.parent && n.parent.isBone)) rb = n; });
    if (!rb) return clip;
    for (const tr of clip.tracks) {
      if (tr.name === rb.name + '.position' && tr.values.length >= 3) {
        const v = tr.values, x0 = v[0], z0 = v[2];
        for (let i = 0; i < v.length; i += 3) { v[i] = x0; v[i + 2] = z0; }
      }
    }
    return clip;
  }
  // mẫu nhân vật: đo chiều cao tư thế chuẩn, chân chạm y = 0, mặt quay +X
  async function charTpl(name, clipPick, height) {
    const g = await glb(name);
    const clip = stripRoot((clipPick ? g.animations.find(a => clipPick.test(a.name)) : null) || g.animations[0], g.scene);
    const s = g.scene; s.updateMatrixWorld(true);
    const mixer = new THREE.AnimationMixer(s); if (clip) { mixer.clipAction(clip).play(); mixer.setTime(clip.duration * 0.25); }
    s.updateMatrixWorld(true);
    const bb = new THREE.Box3().setFromObject(s, true);
    mixer.stopAllAction(); mixer.uncacheRoot(s);
    s.traverse(n => { if (n.isMesh) { n.castShadow = true; n.receiveShadow = false; n.frustumCulled = false; const m = n.material; if (m) { m.envMapIntensity = 1; if (m.transparent && m.opacity > 0.98) m.transparent = false; } } });
    return { scene: s, clip, k: height / Math.max(0.01, bb.max.y - bb.min.y), off: new THREE.Vector3(-(bb.min.x + bb.max.x) / 2, -bb.min.y, -(bb.min.z + bb.max.z) / 2) };
  }
  function charInst(T) {
    const o = SkeletonUtils.clone(T.scene);
    const inner = new THREE.Group(); inner.add(o); o.position.copy(T.off);
    inner.scale.setScalar(T.k); inner.rotation.y = Math.PI / 2;
    const wrap = new THREE.Group(); wrap.add(inner);
    const mixer = new THREE.AnimationMixer(o); let act = null;
    if (T.clip) { act = mixer.clipAction(T.clip); act.play(); act.time = Math.random() * T.clip.duration; }
    let head = null; o.traverse(n => { if (!head && n.isBone && /head$/i.test(n.name.replace(/[^a-z]/gi, ''))) head = n; });
    return { wrap, inner, o, mixer, act, head, T };
  }
  // mẫu vật tĩnh: chuẩn hoá chiều dài / cao, đáy chạm y = 0
  function staticTpl(g, opts) {
    const s = g.scene; s.updateMatrixWorld(true);
    const holder = new THREE.Group(); const rot = new THREE.Group(); rot.add(s); holder.add(rot);
    if (opts.rotY) rot.rotation.y = opts.rotY;
    if (opts.mirror) rot.scale.x = -1;
    holder.updateMatrixWorld(true);
    const bb = new THREE.Box3().setFromObject(rot, true), sz = bb.getSize(new THREE.Vector3());
    const k = opts.len ? opts.len / Math.max(sz.x, 0.001) : opts.height ? opts.height / Math.max(sz.y, 0.001) : (opts.scale || 1);
    rot.scale.multiplyScalar(k);
    holder.updateMatrixWorld(true);
    const b2 = new THREE.Box3().setFromObject(rot, true);
    rot.position.set(-(b2.min.x + b2.max.x) / 2, -b2.min.y, -(b2.min.z + b2.max.z) / 2);
    s.traverse(n => { if (n.isMesh) { n.castShadow = opts.cast !== false; n.receiveShadow = !!opts.receive; const m = n.material; if (m && m.transparent && m.opacity > 0.98 && !m.alphaMap) m.transparent = false; } });
    return { holder, size: b2.getSize(new THREE.Vector3()), anims: g.animations };
  }
  function clone(T) { const c = T.holder.clone(true); return c; }

  // tải song song mọi mô hình
  const want = {
    p_girl: () => charTpl('p_girl', null, 1.9), p_man: () => charTpl('p_man', null, 2.02),
    truck: () => glb('truck'), train: () => glb('train'), tank: () => glb('tank'), police: () => glb('police'), taxi: () => glb('taxi'), covcar: () => glb('covcar'),
    heli: () => glb('gunship'), seaking: () => glb('seaking'), thundergod: () => glb('thundergod'), crate: () => glb('crate'), house: () => glb('house'),
    lamp1: () => glb('lamp1'), lamp2: () => glb('lamp2'), barrier: () => glb('barrier'), hydrant: () => glb('hydrant'), trashcan: () => glb('trashcan'), ubox: () => glb('ubox'),
    boulder: () => glb('boulder'), fence: () => glb('fence'), tyre: () => glb('tyre'), barrels: () => glb('barrels'), bench: () => glb('bench')
  };
  const R = {};
  await Promise.all(Object.entries(want).map(async ([k, f]) => { try { R[k] = await f(); } catch (e) { console.warn('3D tải lỗi', k, e); } }));
  const ZT = [], HT = [R.p_girl, R.p_man].filter(Boolean);   // zombie: nhân vật hoạt hình tự dựng (makeToonZombie)
  const VT = {
    truck: R.truck && staticTpl(R.truck, { rotY: Math.PI / 2, len: 7.4 }),
    tank: R.tank && staticTpl(R.tank, { rotY: Math.PI / 2, len: 5.7 }),
    train: R.train && staticTpl(R.train, { rotY: -Math.PI / 2, len: 13.8 }),
    house: R.house && staticTpl(R.house, { height: 8.6, rotY: 0.55 }),
    police: R.police && staticTpl(R.police, { len: 5.0 }),
    taxi: R.taxi && staticTpl(R.taxi, { rotY: Math.PI / 2, len: 4.7 }),
    covcar: R.covcar && staticTpl(R.covcar, { rotY: Math.PI / 2, len: 4.6 }),
    heli: R.heli && staticTpl(R.heli, { rotY: -Math.PI / 2, len: 10.5 }),   // trực thăng chiến đấu Mi-24 (dài cả cánh quạt)
    crate: R.crate && staticTpl(R.crate, { len: 1.25 }),
  };
  // 2 vị thần là nhân vật có xương + cử động (không phải tượng): cao tính theo THÂN người (đinh ba / búa giơ lên cao hơn)
  //  · Vua Biển Cả: thân 2,31 m (tới đỉnh vương miện bản v3; v4 vương miện thấp hơn, đỉnh 2,20 m — giữ 2,31 để cỡ trên màn như cũ), cả đinh ba 3,35 m,
  //    mặt +Z, đinh ba tay phải (−X); clip idle / strike / summon
  //  · Thần Sấm: thân 1,80 m, mặt +Z, búa tay phải (−X), áo choàng đỏ; clip Idle / Summon (giơ búa lên trời) / Strike
  function heroTpl(g, o) {
    if (!g) return null;
    const s = g.scene; s.updateMatrixWorld(true);
    s.traverse(n => {
      if (!n.isMesh) return;
      n.frustumCulled = false; n.castShadow = false; n.receiveShadow = false;
      const m = n.material; if (m && m.transparent && m.map && /hair/i.test(m.name || '')) { m.transparent = false; m.alphaTest = 0.5; m.depthWrite = true; }
    });
    const clips = {}; g.animations.forEach(a => { clips[a.name.toLowerCase()] = a; });
    return Object.assign({ scene: s, clips, k: o.height / o.body }, o);
  }
  VT.seaking = heroTpl(R.seaking, { height: 15.7, body: 2.31, full: 3.35, rotY: 0.32, wl: 1.28 });   // v3 (thân thật): mặt nước ngang rốn (1,28 m thân), nửa người trên cao như bản cũ
  VT.thundergod = heroTpl(R.thundergod, { height: 11, body: 2.2, full: 2.98, rotY: -0.38, wl: 1.2 });   // [thần sấm v5] thân 2,2 m (đỉnh tóc), hông 1,2 m: phần nổi trên mây vẫn ~5 m như cũ
  // [thần sấm v5] tròng mắt tự phát sáng xanh băng (ảnh emissive chỉ có tròng mắt, nằm trong chất liệu mặt TG_Head; dùng chung mọi bản sao)
  if (VT.thundergod) VT.thundergod.scene.traverse(n => { if (n.isMesh && n.material && n.material.name === 'TG_Head' && n.material.emissiveMap) n.material.emissiveIntensity = 2.4; });
  // [Vua Biển Cả v3] mặt / da vua đọc rõ ở mọi cảnh (ngược nắng, đêm): da hắt ánh trời mạnh hơn + nâng sáng nhẹ theo chính màu da;
  // tóc / râu nâng ít hơn (không thành khối đen) — chỉ vật liệu của vua, không thêm đèn, mỗi loại 1 chương trình shader
  const KF = { env: { value: 1.5 }, lift: { value: 0.07 } };
  if (VT.seaking) VT.seaking.scene.traverse(n => {
    const m = n.isMesh && n.material; if (!m || m.userData.kf) return;
    const kf = /^SK_(Head|Hands|Body)$/.test(m.name) ? 1 : /^SK_(Hair|Beard|BeardHair)$/.test(m.name) ? 0.55 : 0; if (!kf) return;
    m.userData.kf = 1; m.customProgramCacheKey = () => 'zvd-king-' + kf;
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uKEnv = KF.env; sh.uniforms.uKLift = KF.lift;
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uKEnv; uniform float uKLift;')
        .replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\niblIrradiance *= mix(1.0, uKEnv, ' + kf.toFixed(2) + ');')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * uKLift * ' + kf.toFixed(2) + ';');
    };
  });
  // [rõ nét] 2 vị thần rõ nét hơn: lọc dị hướng + LOD bias nhẹ, làm nét NGAY TRONG ẢNH VÂN (mặt / tóc / râu mạnh, giáp nhẹ),
  // đèn chính / đèn viền riêng theo cảnh, vân nổi giáp đậm hơn (chỉ vật liệu của 2 vị thần, không thêm đèn / lượt vẽ vào cảnh)
  const heroSharp = createHeroSharp(THREE, renderer);
  // Vua Biển Cả: mặt / tóc làm nét mạnh, giáp vảy nhẹ; râu (lớp vỏ ảnh nhiễu 256 px lặp lại) nhẹ; tóc + râu GIỮ cắt alpha như cũ —
  // alpha-to-coverage trên tóc dày của vua làm mép sợi lấp lánh khi vua chuyển động (đo 24 khung: p99 1,9× → 1,6×)
  // [Vua Biển Cả v4] cởi trần: SK_Body = da + hình xăm + giáp vảy tay / vai (vẽ chung ảnh vân thân, mặc định); SK_Armor = thắt lưng vảy vàng
  // (vảy nhỏ, nằm sát mặt nước) làm nét nhẹ hơn mặc định cho khỏi lấp lánh khi vua nhấp nhô
  if (VT.seaking) heroSharp.patch(VT.seaking.scene, 'king', { SK_Head: { lod: -0.1, sh: 1.4 }, SK_Hands: { lod: -0.2, sh: 0.6 }, SK_Hair: { lod: -0.2, sh: 1.4, a2c: false }, SK_Beard: { lod: 0, sh: 0.6, a2c: false }, SK_Armor: { lod: -0.2, sh: 0.45 } });
  // Thần Sấm: mặt (TG_Head) / tóc làm nét mạnh; thân (da tay + giáp ngực chung TG_Body), giáp vai, búa nhẹ; râu vừa   [thần sấm v5]
  // áo choàng giữ ảnh vân + ánh kim như cũ (chỉ nhận đèn riêng): viền vàng mảnh ở mép áo choàng mà làm nét / chọn tầng mịn hơn /
  // giảm độ nhám thì tối đi thành 1 đường sẫm dọc mép bóng
  const HS_GOD = { '*': { lod: -0.15, sh: 0.35 }, TG_Body: { lod: -0.1, sh: 0.5 }, TG_Cape: { lod: 0, sh: 0, met: 0 }, TG_Head: { lod: -0.1, sh: 1.4 }, TG_Hair: { lod: -0.2, sh: 1.2 }, TG_Beard: { lod: 0, sh: 0.6 } };   // [thần sấm v5] tên vật liệu mới (giáp + da tay chung TG_Body)
  if (VT.thundergod) heroSharp.patch(VT.thundergod.scene, 'god', HS_GOD);
  try { window.__zvdHS = heroSharp; } catch (e) { /* móc cho công cụ kiểm thử (bật / tắt từng phần, đo) */ }
  // [xe có người] xe trên đường = sedan cảnh sát (kính trong, ghế, cửa rời) + bản xe dân sơn màu; 4 cửa gắn bản lề để bật mở
  function carDoors(T) {
    const h = T.holder; h.updateMatrixWorld(true);
    [['FL', 1], ['RL', 1], ['FR', -1], ['RR', -1]].forEach(([k, side]) => {
      const re = new RegExp('^(Door_' + k + '_|Door_Glass_' + k + '_|Doorcard_' + k + '_)'), parts = [];
      h.traverse(n => { if (n.isMesh && re.test(n.name)) parts.push(n); });
      if (!parts.length) return;
      const bb = new THREE.Box3(); parts.forEach(n => bb.expandByObject(n));
      const pv = new THREE.Group(); pv.name = 'door_' + k; pv.userData.side = side; h.add(pv);
      pv.position.set(bb.min.x, (bb.min.y + bb.max.y) / 2, side > 0 ? bb.max.z : bb.min.z); pv.updateMatrixWorld(true);
      parts.forEach(n => pv.attach(n));
    });
  }
  if (VT.police) {
    carDoors(VT.police);
    const ch = VT.police.holder.clone(true);
    ch.traverse(n => { if (/^(Lightbar|pusher|Sidemirror_left_Searchlight)/.test(n.name)) n.visible = false; if (n.isMesh && n.material && n.material.name === 'Bodycolor') n.userData.paint = true; });
    VT.civ = { holder: ch, size: VT.police.size, anims: [] };
  }
  const PAINT = [0xb3121b, 0x1d3f8f, 0xe9e7e1, 0x18191b, 0x8c9198, 0xe2b315, 0x2d6a3a, 0x6b2a7a].map(c => new THREE.MeshPhysicalMaterial({ color: c, metalness: 0.45, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.07 }));
  const CAR_SEAT = [[0.04, 0.36], [0.04, -0.36], [0.76, 0.36], [0.76, -0.36]];   // giống game.js (m, mũi xe −x)
  // người ngồi trong xe: nhân vật người thường, đứng hạ thấp cho đầu ngang ghế ngồi, phần chân dưới sàn xe bị cắt (mặt phẳng cắt theo xe)
  function makeOccupant(md, plane) {
    const T = HT[md % HT.length], c = charInst(T);
    c.o.traverse(n => { if (n.isMesh) { n.material = n.material.clone(); n.material.clippingPlanes = [plane]; n.frustumCulled = false; } });
    if (c.act && T.clip) { c.act.time = T.clip.duration * 0.27; c.mixer.update(0); }   // dừng ở nhịp tay thả gần thân
    return c;
  }
  function heroInst(T) {
    const o = SkeletonUtils.clone(T.scene);
    const inner = new THREE.Group(); inner.add(o); inner.scale.setScalar(T.k); inner.rotation.y = T.rotY || 0;
    const obj = new THREE.Group(); obj.add(inner);
    const mixer = new THREE.AnimationMixer(o), act = {};
    for (const k in T.clips) act[k] = mixer.clipAction(T.clips[k]);
    return { obj, o, mixer, act, cur: null, el: 0 };
  }
  // đổi động tác (hoà 0,3 s); once = chạy 1 lần rồi đứng ở khung cuối
  function heroPlay(h, name, once, force) {
    const a = h.act[name]; if (!a || (h.cur === name && !force)) return;
    a.reset(); a.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, Infinity); a.clampWhenFinished = !!once; a.enabled = true; a.setEffectiveWeight(1); a.play();
    const prev = h.cur && h.cur !== name ? h.act[h.cur] : null; if (prev) prev.crossFadeTo(a, 0.3, false);
    h.cur = name; h.el = 0;
  }
  const PT = {
    lamp1: R.lamp1 && staticTpl(R.lamp1, { scale: 1.15, rotY: 0 }), lamp2: R.lamp2 && staticTpl(R.lamp2, { scale: 1.6 }),
    barrier: R.barrier && staticTpl(R.barrier, { scale: 1.2 }), hydrant: R.hydrant && staticTpl(R.hydrant, { scale: 1.1 }),
    trashcan: R.trashcan && staticTpl(R.trashcan, { scale: 1 }), ubox: R.ubox && staticTpl(R.ubox, { scale: 1.3 }),
    boulder: R.boulder && staticTpl(R.boulder, { scale: 1.6 }), fence: R.fence && staticTpl(R.fence, { scale: 1 }),
    tyre: R.tyre && staticTpl(R.tyre, { scale: 1.2 }), barrels: R.barrels && staticTpl(R.barrels, { scale: 0.9 }),
    bench: R.bench && staticTpl(R.bench, { scale: 1.3 }), crate: R.crate && staticTpl(R.crate, { scale: 1.6 })
  };
  // xe rác không có ảnh: đổi sang sơn xe có lớp bóng (clearcoat) phản chiếu bầu trời
  if (VT.truck) VT.truck.holder.traverse(n => { if (n.isMesh && n.material) { const o = n.material; const c = o.color.clone(); const lum = c.r + c.g + c.b; n.material = new THREE.MeshPhysicalMaterial({ color: c, metalness: lum < 0.2 ? 0.2 : 0.05, roughness: lum < 0.2 ? 0.55 : 0.32, clearcoat: lum < 0.2 ? 0 : 0.8, clearcoatRoughness: 0.12, envMapIntensity: 1.15, side: o.side }); } });
  // cây chụp sẵn (ảnh tách nền) → tấm luôn hướng máy quay (máy quay nhìn ngang nên trông như cây 3D)
  const IMP = { tree1: ['island_tree_01', 5.6], tree2: ['island_tree_02', 4.6], tree3: ['jacaranda_tree', 12], tree4: ['tree_small_02', 5.2] };
  const impMat = {};
  function impostor(key) {
    const [file, h] = IMP[key];
    if (!impMat[key]) {
      const t = tex(base + 'assets/imp/' + file + '.webp', true, false);
      impMat[key] = new THREE.MeshStandardMaterial({ map: t, alphaTest: 0.45, transparent: false, roughness: 0.9, metalness: 0, side: THREE.DoubleSide });
      impMat[key].userData.h = h;
    }
    const m = impMat[key], t = m.map, asp = t.image && t.image.width ? t.image.width / t.image.height : 1;
    const g = new THREE.PlaneGeometry(h * asp, h); g.translate(0, h / 2 - 0.05, 0);
    // [cây nhường thần] mỗi cây 1 bản vật liệu có độ mờ riêng: cây đứng che Vua Biển Cả / Thần Sấm thì tan dần (hạt lốm đốm) rồi ẩn
    const mi = m.clone(), fade = { value: 1 }; mi.userData.fade = fade; mi.customProgramCacheKey = () => 'zvd-imp-fade';
    mi.onBeforeCompile = (sh) => { sh.uniforms.uFade = fade; sh.fragmentShader = 'uniform float uFade;\n' + sh.fragmentShader.replace('#include <alphatest_fragment>', '#include <alphatest_fragment>\nif (uFade < 0.999 && fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) > uFade) discard;'); };
    const mesh = new THREE.Mesh(g, mi); mesh.castShadow = false;
    const holder = new THREE.Group(); holder.add(mesh); holder.userData.fade = fade; holder.userData.th = h;
    holder.userData.asp = () => { const a2 = t.image && t.image.width ? t.image.width / t.image.height : 1; if (Math.abs(a2 - asp) > 0.01) { mesh.geometry.dispose(); const g2 = new THREE.PlaneGeometry(h * a2, h); g2.translate(0, h / 2 - 0.05, 0); mesh.geometry = g2; } };
    return holder;
  }

  // ---------------------------------------------------------------- mặt đất --
  const ground = new THREE.Group(); scene.add(ground);
  function strip(mat, z0, z1, y, repM) {
    const len = 240, g = new THREE.PlaneGeometry(len, z1 - z0); g.rotateX(-Math.PI / 2); g.translate(0, y, (z0 + z1) / 2);
    const m = new THREE.Mesh(g, mat); m.receiveShadow = true;
    m.userData = { repM, len, depth: z1 - z0 };
    ground.add(m); return m;
  }
  const asphalt = groundMat('asphalt_02', 0x8a8a8e);
  const road = strip(asphalt, -3.6, 3.6, 0, 4);
  const sidewalkMat = groundMat('concrete_pavement', 0xc8c8c8);
  const swFar = strip(sidewalkMat, -7.2, -3.6, 0.16, 3);
  const swNear = strip(sidewalkMat.clone(), 3.6, 7.5, 0.16, 3);
  // vỉa hè: gờ bê tông
  const curbMat = groundMat('concrete_pavement', 0xb0b0b4);
  function curb(z) { const g = new THREE.BoxGeometry(240, 0.18, 0.28); g.translate(0, 0.07, z); const m = new THREE.Mesh(g, curbMat); m.receiveShadow = true; m.castShadow = true; ground.add(m); return m; }
  curb(-3.6); curb(3.6);
  let farMat = groundMat('concrete_pavement'), nearMat = groundMat('concrete_pavement');
  const farG = strip(farMat, -60, -7.2, 0.15, 5);
  const nearG = strip(nearMat, 7.5, 60, 0.15, 5);
  // mép xa mờ dần vào ảnh nền
  const fadeC = document.createElement('canvas'); fadeC.width = 4; fadeC.height = 256;
  { const x = fadeC.getContext('2d'), gr = x.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#000'); gr.addColorStop(0.55, '#fff'); gr.addColorStop(1, '#fff'); x.fillStyle = gr; x.fillRect(0, 0, 4, 256); }
  const fadeT = new THREE.CanvasTexture(fadeC); fadeT.wrapS = THREE.RepeatWrapping;
  farMat.alphaMap = fadeT; farMat.transparent = true; farMat.depthWrite = true;
  // vạch kẻ đường: đôi vàng + vạch trắng đứt
  function lineTex(dash) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 32; const x = c.getContext('2d');
    x.clearRect(0, 0, 256, 32);
    if (dash) { x.fillStyle = '#f2f2ee'; x.fillRect(0, 8, 150, 16); } else { x.fillStyle = '#f2c22a'; x.fillRect(0, 2, 256, 10); x.fillRect(0, 20, 256, 10); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; return t;
  }
  function lineStrip(z, w, dash, rep) {
    const t = lineTex(dash); const m = new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.7, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
    const g = new THREE.PlaneGeometry(240, w); g.rotateX(-Math.PI / 2); g.translate(0, 0.012, z);
    const mesh = new THREE.Mesh(g, m); mesh.receiveShadow = true; mesh.userData = { repM: rep, len: 240, depth: w }; ground.add(mesh); return mesh;
  }
  const yel = lineStrip(2.35, 0.36, false, 4);
  const dashL = lineStrip(-1.2, 0.2, true, 6);
  const strips = [road, swFar, swNear, farG, nearG, yel, dashL];


  // -------------------------------------------------------------- đồ ven đường --
  const propsG = new THREE.Group(); scene.add(propsG);
  const propPool = {}; const propLive = new Map();   // slot → { key, obj }
  // [không nhô lên] tan lốm đốm (rồi ẩn) cho 1 vật ven đường: mỗi vật 1 bản vật liệu riêng dùng chung 1 biến độ mờ
  function fadeable(o) {
    const fade = { value: 1 };
    o.traverse(n => {
      if (!n.isMesh || !n.material) return;
      n.material = [].concat(n.material).map(m0 => {
        const m = m0.clone(), base = m0.customProgramCacheKey ? m0.customProgramCacheKey() : '';
        m.customProgramCacheKey = () => base + '|zvd-fade';
        m.onBeforeCompile = (sh) => { sh.uniforms.uFade = fade; sh.fragmentShader = 'uniform float uFade;\n' + sh.fragmentShader.replace('#include <alphatest_fragment>', '#include <alphatest_fragment>\nif (uFade < 0.999 && fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) > uFade) discard;'); };
        return m;
      });
      if (n.material.length === 1) n.material = n.material[0];
    });
    o.userData.fade = fade; return o;
  }
  function getProp(key) {
    const pool = propPool[key] || (propPool[key] = []);
    if (pool.length) return pool.pop();
    let o;
    if (IMP[key]) o = impostor(key);
    else if (PT[key]) o = fadeable(clone(PT[key]));
    else return null;
    o.userData.key = key; propsG.add(o); return o;
  }
  function freeProp(o) { o.visible = false; (propPool[o.userData.key] || (propPool[o.userData.key] = [])).push(o); }
  const SLOT = 6.5;
  function slotType(i, biome, near) {
    const b = BIOMES[biome], list = near ? (b.nearP || [[null, 1]]) : b.props, h = hash(i, biome * 7 + (near ? 11 : 3));
    let tot = 0; for (const p of list) tot += p[1];
    let r = h * tot; for (const p of list) { if ((r -= p[1]) <= 0) return p[0]; }
    return null;
  }

  // -------------------------------------------------------------- nhân vật / xe / vật --
  const live = new Map();     // đối tượng logic → { kind, inst }
  const LANES = [0.25, -0.9, 1.35, -2.0, 2.4];   // làn sâu của đàn zombie (đám đông chen ngang mặt đường)
  const dyn = new THREE.Group(); scene.add(dyn);
  const pools = {};
  function poolGet(kind, make) { const p = pools[kind] || (pools[kind] = []); const o = p.pop() || make(); o.wrap ? (o.wrap.visible = true) : (o.visible = true); return o; }
  function poolPut(kind, o) { (pools[kind] || (pools[kind] = [])).push(o); if (o.wrap) o.wrap.visible = false; else o.visible = false; }
  // zombie hoạt hình tự dựng bằng mã (toon.js): đầu xanh to chúi trước, mắt lồi to có mí, răng, áo quần màu, chạy lom khom
  const { makeToonZombie, dressToon, toonPose } = createToon(THREE, { mergeGeometries, mergeVertices, clamp, TAU });
  function makeHuman(model) { const T = HT[model % HT.length]; const c = charInst(T); dyn.add(c.wrap); c.model = model % HT.length; return c; }
  function makeVehicle(type) { const T = VT[type]; if (!T) return null; const o = clone(T); o.userData.vt = type; if (T.anims && T.anims.length && type === 'train') { o.userData.mix = new THREE.AnimationMixer(o); o.userData.mix.clipAction(T.anims[0]).play(); } o.traverse(n => { if (n.isSkinnedMesh) n.frustumCulled = false; }); dyn.add(o); return o; }

  // xu vàng thật (kim loại) — InstancedMesh
  const coinGeo = new THREE.CylinderGeometry(0.26, 0.26, 0.06, 28); coinGeo.rotateX(Math.PI / 2);
  const coinMat = new THREE.MeshStandardMaterial({ color: 0xffc23a, metalness: 1, roughness: 0.22, envMapIntensity: 1.6, emissive: 0x3a2400 });
  const coins = new THREE.InstancedMesh(coinGeo, coinMat, 260); coins.castShadow = true; coins.count = 0; scene.add(coins);
  const tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), tmpE = new THREE.Euler(), tmpV = new THREE.Vector3(), tmpS = new THREE.Vector3(1, 1, 1);

  // ------------------------------------------------------------- vật liệu hiệu ứng --
  function radTex(stops, sz) {
    const c = document.createElement('canvas'); c.width = c.height = sz || 128; const x = c.getContext('2d'), r = c.width / 2;
    const g = x.createRadialGradient(r, r, 0, r, r, r); stops.forEach(s => g.addColorStop(s[0], s[1])); x.fillStyle = g; x.fillRect(0, 0, c.width, c.width);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  const glowT = radTex([[0, 'rgba(255,255,255,1)'], [0.25, 'rgba(255,255,255,0.55)'], [1, 'rgba(255,255,255,0)']]);
  function noiseCanvas(sz, oct, seed, fn) {
    const c = document.createElement('canvas'); c.width = c.height = sz; const x = c.getContext('2d'), id = x.createImageData(sz, sz);
    const rnd2 = (i, j, s) => { let h = (i * 73856093) ^ (j * 19349663) ^ (s * 83492791); h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
    function vnoise(px, py, f, s) { const x0 = Math.floor(px * f), y0 = Math.floor(py * f), fx = px * f - x0, fy = py * f - y0; const wr = (v) => ((v % f) + f) % f;
      const a = rnd2(wr(x0), wr(y0), s), b = rnd2(wr(x0 + 1), wr(y0), s), c2 = rnd2(wr(x0), wr(y0 + 1), s), d = rnd2(wr(x0 + 1), wr(y0 + 1), s);
      const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy); return (a * (1 - ux) + b * ux) * (1 - uy) + (c2 * (1 - ux) + d * ux) * uy; }
    for (let j = 0; j < sz; j += 1) for (let i = 0; i < sz; i += 1) {
      let v = 0, amp = 0.5, f = 4; for (let o = 0; o < oct; o += 1) { v += vnoise(i / sz, j / sz, f, seed + o) * amp; amp *= 0.5; f *= 2; }
      const px = fn(v, i / sz, j / sz), k = (j * sz + i) * 4; id.data[k] = px[0]; id.data[k + 1] = px[1]; id.data[k + 2] = px[2]; id.data[k + 3] = px[3];
    }
    x.putImageData(id, 0, 0); return c;
  }
  // mây giông: đám mờ có vân
  const cloudT = new THREE.CanvasTexture(noiseCanvas(192, 6, 11, (v, u, w) => { const d = Math.hypot(u - 0.5, (w - 0.5) * 1.15) * 2; const a = clamp((v * 1.5 - 0.42) * (1 - d * d) * 2.2, 0, 1); const g = 70 + v * 150 + (0.5 - w) * 60; return [g, g, g + 12, a * 255]; }));
  // mây tích trắng bông (Thần Sấm đứng trên mây): nhiều khối tròn chồng nhau — khối thấp vẽ trước, khối cao vẽ sau; mỗi khối
  // sáng ở phía trên-trái, xám xanh nhạt ở mép dưới nên thành chùm mây gồ ghề có khối; đáy tan dần để các hàng mây chồng liền nhau
  function cumulusTex(seed, body) {
    const S = 256, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d');
    let r = seed >>> 0; const rn = () => { r = (r * 1664525 + 1013904223) >>> 0; return r / 4294967296; };
    const bl = [];
    for (let i = 0; i < (body ? 22 : 18); i += 1) {
      const u = 0.12 + 0.76 * rn(), hump = Math.sin(u * Math.PI);
      const R = S * (body ? 0.1 + 0.08 * rn() : (0.07 + 0.12 * hump) * (0.7 + 0.5 * rn()));
      const cy = body ? S * (0.4 + 0.24 * rn()) : S * 0.66 - (S * 0.03 + R * (0.3 + 1.1 * rn())) * (0.35 + hump);
      bl.push([u * S, cy, R]);
    }
    if (!body) for (let i = 0; i < 26; i += 1) { const k = bl[Math.floor(rn() * bl.length)], a = -Math.PI * (0.1 + 0.8 * rn()); bl.push([k[0] + Math.cos(a) * k[2] * 0.85, k[1] + Math.sin(a) * k[2] * 0.85, k[2] * (0.25 + 0.2 * rn())]); }
    bl.sort((p, q) => (q[1] + q[2]) - (p[1] + p[2]));
    x.filter = 'blur(6px)'; x.fillStyle = 'rgba(255,255,255,0.8)';
    for (const [cx, cy, R] of bl) { x.beginPath(); x.arc(cx, cy, R * 1.02, 0, TAU); x.fill(); }
    x.filter = 'none';
    for (const [cx, cy, R] of bl) { const g = x.createRadialGradient(cx, cy, R * 0.72, cx, cy, R); g.addColorStop(0, '#fff'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, R, 0, TAU); x.fill(); }
    x.globalCompositeOperation = 'source-atop';
    const vg = x.createLinearGradient(0, S * 0.12, 0, S * 0.8); vg.addColorStop(0, '#ffffff'); vg.addColorStop(0.45, '#f5f7fa'); vg.addColorStop(1, '#c6cfdd');
    x.fillStyle = vg; x.fillRect(0, 0, S, S);
    for (const [cx, cy, R] of bl) {
      if (R < S * 0.05) continue;
      const sh = x.createRadialGradient(cx + R * 0.12, cy + R * 0.6, 0, cx + R * 0.12, cy + R * 0.6, R * 0.85); sh.addColorStop(0, 'rgba(140,156,184,0.2)'); sh.addColorStop(1, 'rgba(140,156,184,0)');
      x.fillStyle = sh; x.beginPath(); x.arc(cx + R * 0.12, cy + R * 0.6, R * 0.85, 0, TAU); x.fill();
      const hl = x.createRadialGradient(cx - R * 0.3, cy - R * 0.42, 0, cx - R * 0.3, cy - R * 0.42, R * 0.95); hl.addColorStop(0, 'rgba(255,255,255,0.7)'); hl.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = hl; x.beginPath(); x.arc(cx - R * 0.3, cy - R * 0.42, R * 0.95, 0, TAU); x.fill();
    }
    x.globalCompositeOperation = 'destination-in';
    const fb = x.createLinearGradient(0, 0, 0, S); fb.addColorStop(0, '#000'); fb.addColorStop(body ? 0.7 : 0.64, '#000'); fb.addColorStop(body ? 0.9 : 0.8, 'rgba(0,0,0,0)');
    x.fillStyle = fb; x.fillRect(0, 0, S, S);
    const fs = x.createLinearGradient(0, 0, S, 0), sf = body ? 0.24 : 0.08; fs.addColorStop(0, 'rgba(0,0,0,0)'); fs.addColorStop(sf, '#000'); fs.addColorStop(1 - sf, '#000'); fs.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = fs; x.fillRect(0, 0, S, S);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  const cumTop = [11, 23, 37, 51].map(k => cumulusTex(k, false)), cumBody = [61, 73, 89].map(k => cumulusTex(k, true));
  cloudT.colorSpace = THREE.SRGBColorSpace;
  // nước: bản đồ pháp tuyến lặp (tạo từ nhiễu)
  const waterN = (() => {
    const h = noiseCanvas(256, 5, 5, (v) => [v * 255, v * 255, v * 255, 255]), x = h.getContext('2d').getImageData(0, 0, 256, 256).data;
    const c = document.createElement('canvas'); c.width = c.height = 256; const y = c.getContext('2d'), id = y.createImageData(256, 256);
    const at = (i, j) => x[(((j + 256) % 256) * 256 + ((i + 256) % 256)) * 4] / 255;
    for (let j = 0; j < 256; j += 1) for (let i = 0; i < 256; i += 1) { const dx = (at(i + 1, j) - at(i - 1, j)) * 3, dy = (at(i, j + 1) - at(i, j - 1)) * 3; const n = [-dx, -dy, 1], l = Math.hypot(n[0], n[1], n[2]); const k = (j * 256 + i) * 4; id.data[k] = (n[0] / l * 0.5 + 0.5) * 255; id.data[k + 1] = (n[1] / l * 0.5 + 0.5) * 255; id.data[k + 2] = (n[2] / l * 0.5 + 0.5) * 255; id.data[k + 3] = 255; }
    y.putImageData(id, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
  })();
  // sông / biển xa: mặt nước phản chiếu bầu trời HDR, kéo tới chân trời
  const farN = waterN.clone(); farN.repeat.set(10, 12); farN.needsUpdate = true;
  const farWaterMat = new THREE.MeshStandardMaterial({ color: 0x0a1424, roughness: 0.05, metalness: 0.2, normalMap: farN, normalScale: new THREE.Vector2(0.35, 0.35), envMapIntensity: 1.25 });
  const fwg = new THREE.PlaneGeometry(900, 700); fwg.rotateX(-Math.PI / 2); fwg.translate(0, -0.35, -350);
  const farWater = new THREE.Mesh(fwg, farWaterMat); farWater.receiveShadow = false; scene.add(farWater); farWater.visible = false;
  // tường kè ven sông
  const kerb = new THREE.Mesh(new THREE.BoxGeometry(240, 0.9, 0.6), groundMat('concrete_pavement', 0x9a9aa0)); kerb.position.y = 0.2; kerb.castShadow = true; scene.add(kerb); kerb.visible = false;
  // dung nham (thiên thạch): vết nứt sáng
  const lavaT = new THREE.CanvasTexture(noiseCanvas(256, 6, 21, (v) => { const k = clamp(1 - Math.abs(v - 0.5) * 12, 0, 1); return [255 * k, 150 * k * k + 30 * k, 20 * k * k, 255]; }));
  lavaT.colorSpace = THREE.SRGBColorSpace; lavaT.wrapS = lavaT.wrapT = THREE.RepeatWrapping;
  const rockT = new THREE.CanvasTexture(noiseCanvas(256, 6, 31, (v) => { const g = 30 + v * 70; return [g * 1.1, g * 0.85, g * 0.7, 255]; }));
  rockT.colorSpace = THREE.SRGBColorSpace; rockT.wrapS = rockT.wrapT = THREE.RepeatWrapping;
  // bụi lốc xoáy
  const dustT = new THREE.CanvasTexture(noiseCanvas(256, 5, 41, (v, u, w) => { const s = Math.sin(u * TAU * 3 + v * 6) * 0.5 + 0.5; const a = clamp((v * 1.3 - 0.35) * (0.6 + s * 0.6), 0, 1); const g = 150 + v * 80; return [g, g * 0.95, g * 0.88, a * 255]; }));
  dustT.colorSpace = THREE.SRGBColorSpace; dustT.wrapS = dustT.wrapT = THREE.RepeatWrapping;

  function additive(color, opacity, map) { return new THREE.MeshBasicMaterial({ color, map: map || glowT, transparent: true, opacity: opacity === undefined ? 1 : opacity, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }); }
  const quadG = new THREE.PlaneGeometry(1, 1);
  function glowQuad(color, opacity) { const m = new THREE.Mesh(quadG, additive(color, opacity)); m.renderOrder = 10; m.frustumCulled = false; return m; }

  // ---------------------------------------------------------- thiên thạch --
  function makeMeteor() {
    // thân: tảng đá quét 3D thật (Poly Haven) + vân nham thạch phát sáng; dự phòng: khối cầu nhiễu (đã gộp đỉnh → bóng mịn)
    let rock;
    if (PT.boulder) {
      rock = new THREE.Group(); const b = clone(PT.boulder); rock.add(b);
      const k = 2 / Math.max(PT.boulder.size.x, PT.boulder.size.y, PT.boulder.size.z); b.scale.multiplyScalar(k); b.position.y = -PT.boulder.size.y * k / 2;
      b.traverse(n => { if (n.isMesh) { n.material = n.material.clone(); n.material.emissive = new THREE.Color(0xff6a10); n.material.emissiveMap = lavaT; n.material.emissiveIntensity = 3.4; n.material.color.multiplyScalar(0.3); n.material.roughness = 0.9; n.castShadow = true; rock.userData.mat = n.material; } });
    } else {
      let g = new THREE.IcosahedronGeometry(1, 5); g.deleteAttribute('normal'); g.deleteAttribute('uv'); g = mergeVertices(g); const p = g.attributes.position;
      for (let i = 0; i < p.count; i += 1) { tmpV.fromBufferAttribute(p, i); const n = 0.85 + 0.15 * (Math.sin(tmpV.x * 4.1 + tmpV.y * 2.3) * Math.cos(tmpV.z * 3.7) * 0.5 + 0.5); tmpV.multiplyScalar(n); p.setXYZ(i, tmpV.x, tmpV.y, tmpV.z); }
      g.computeVertexNormals();
      rock = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: rockT, roughness: 0.95, metalness: 0, emissiveMap: lavaT, emissive: 0xff7a1a, emissiveIntensity: 2.2 }));
      rock.castShadow = true; rock.userData.mat = rock.material;
    }
    const grp = new THREE.Group(); grp.add(rock);
    const fire = [];
    for (let i = 0; i < 30; i += 1) { const q = glowQuad(i % 3 ? 0xff6a18 : 0xffc850, 0.6); q.material.map = i % 2 ? cloudT : glowT; grp.add(q); fire.push(q); }
    const smoke = [];
    for (let i = 0; i < 14; i += 1) { const m = new THREE.Mesh(quadG, new THREE.MeshBasicMaterial({ map: cloudT, transparent: true, depthWrite: false, color: 0x3a3430, opacity: 0.5 })); m.renderOrder = 4; grp.add(m); smoke.push(m); }
    const halo = glowQuad(0xff8a30, 0.7); grp.add(halo);
    grp.userData = { rock, fire, smoke, halo };
    return grp;
  }
  // ---------------------------------------------------------- lốc xoáy --
  function makeTornado() {
    const grp = new THREE.Group(), rings = [];
    for (let i = 0; i < 9; i += 1) {
      const k = i / 8, r0 = 0.35 + k * k * 3.4, r1 = 0.35 + ((i + 1) / 8) ** 2 * 3.4;
      const g = new THREE.CylinderGeometry(r1, r0, 0.95, 40, 1, true); g.translate(0, i * 0.85 + 0.45, 0);
      const t = dustT.clone(); t.needsUpdate = true; t.repeat.set(2, 1);
      const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: t, transparent: true, opacity: 0.78, depthWrite: false, side: THREE.DoubleSide, roughness: 1, color: 0x7a7066 }));
      m.renderOrder = 5; grp.add(m); rings.push(m);
    }
    const puffs = [];
    for (let i = 0; i < 46; i += 1) { const m = new THREE.Mesh(quadG, new THREE.MeshStandardMaterial({ map: cloudT, transparent: true, depthWrite: false, color: 0x8a8076, roughness: 1, opacity: 0.7 })); m.renderOrder = 6; grp.add(m); puffs.push({ m, k: i / 46, a: Math.random() * TAU, s: rnd(0.8, 1.6) }); }
    grp.userData.puffs = puffs;
    const debris = [];
    for (let i = 0; i < 10; i += 1) { const d = i % 3 === 0 && PT.tyre ? clone(PT.tyre) : i % 3 === 1 && PT.crate ? clone(PT.crate) : new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.06, 0.6), new THREE.MeshStandardMaterial({ color: 0x8a6a4a, roughness: 0.9 })); d.scale.multiplyScalar(0.55); grp.add(d); debris.push(d); }
    grp.userData.rings = rings; grp.userData.debris = debris;
    return grp;
  }

  // ---------------------------------------------------------- biển của Vua Biển Cả --
  const sea = new THREE.Group(); scene.add(sea); sea.visible = false;
  // thân tượng ở mực nước (36–50% chiều cao): đo mép phải + bán kính thân để ngọn sóng phía trước che kín nửa người dưới
  // thân Vua Biển Cả ở mực nước: mép phải + bán kính thân để ngọn sóng phía trước che kín nửa người dưới
  const kingR = VT.seaking ? 0.62 * VT.seaking.k : 2.6, kingRad = VT.seaking ? 0.5 * VT.seaking.k : 3;
  // Mặt cắt theo chiều sâu (z): trước chân sóng là nước tràn mỏng trên đường; sau đó MỘT NGỌN SÓNG LỚN như sóng vỡ thật
  // [sóng thật] (seashape.js): mặt trước lõm, thẳng đứng ở trên, mép ngọn cuộn tới thành ống sóng rồi màn nước đổ xuống, vỡ dần
  // dọc ngọn (chỗ đang dâng, chỗ đang đổ, chỗ đã vỡ trắng), cả con sóng dồn tới / lùi lại chậm; sau ngọn là mặt biển có sóng
  // Gerstner chạy về phía máy quay. Ngọn sóng kéo sang phải quá mép biển tới uXEnd (che thân tượng) rồi thấp dần thành vai sóng.
  // Lưới: hàng z0 là THAM SỐ dọc mặt cắt (không phải z thật): F..L1 mặt trước · L1..L2 vòng mép · L2..B lưng sóng.
  const SZ = { F: -2.5, C: -8, B: -10.5, L1: -7.4, L2: -9.4 };   // chân mặt sóng · chỗ thẳng đứng dưới mép · hết lưng sóng · vòng mép
  const FLOOD = -0.35;                         // (giữ uniform uFlood cho tương thích; chân sóng giờ là nước tràn mỏng trên đường)
  const waveU = { uTime: { value: 0 }, uAmp: { value: 1 }, uLvl: { value: 1 }, uFlood: { value: FLOOD }, uCr: { value: 1 }, uXEnd: { value: 2 }, uLip: { value: 1 },
    uKing: { value: new THREE.Vector3(0, 0, -1) }, uSss: { value: 1 } };   // [seasurf] bỏ uFoam / uDet (mặt nước không còn đọc) · [sóng thật] uLip = sức đổ của mép ngọn
  // hướng x,z (chạy về phía máy quay) · độ dốc · bước sóng (m) — tổng độ dốc < 1 để ngọn sóng không cuộn ngược
  const WAVES = [[0.32, 1.0, 0.27, 21.0], [-0.3, 1.0, 0.2, 12.5], [0.72, 0.7, 0.15, 7.6], [-0.62, 0.78, 0.12, 4.8], [0.15, 1.0, 0.09, 3.0]];
  // [sóng thật] bản JS của hình sóng (GIỐNG HỆT bản GLSL trong seashape.js) — để đặt lốc xoáy đúng mặt nước
  const SHP = shapeJS(SZ, waveU);
  const crestTop = SHP.crestTop, seaH = SHP.seaH;   // crestTop(x, t) · seaH(x, z0, t) = độ cao mặt nước ở hàng z0
  // chỉ để đo khi mở game với ?seadbg (công cụ chụp trong bộ dựng): __sea.t = giữ đứng nhịp sóng — chạy thường không lộ gì ra ngoài
  const SEA_DBG = typeof location !== 'undefined' && /seadbg/.test(location.search) ? (window.__sea = { t: null, waveU, SHP }) : null;
  const waterMat = new THREE.MeshStandardMaterial({ color: 0x0b3c50, roughness: 0.07, metalness: 0, envMapIntensity: 0.9, transparent: true, opacity: 1 });
  const seaSurf = createSeaSurface({ THREE, tex, base, SZ, waveU, mat: waterMat });   // [seasurf] thêm uniform + đặt chất liệu nước
  waterMat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, waveU);
    const f = (v) => v.toFixed(2);
    const glsl = [
      'uniform float uTime; uniform float uAmp; uniform float uLvl; uniform float uFlood; uniform float uCr; uniform float uXEnd; uniform float uLip;',
      'varying float vCrest; varying float vFold; varying float vShore; varying float vSh; varying vec2 vP;',
      // [sóng thật] đoạn mặt cắt · cung dọc mặt nước · (mép đổ, nước trắng, cos / sin nhịp vỡ — nội suy qua chỗ nhịp quay vòng 1 → 0 không sai) · đỉnh ngọn · sâu dưới đỉnh · bóng mép ngọn · z thật · mũi mép
      'varying float vSeg; varying float vArc; varying vec4 vStg; varying float vCt; varying float vDep; varying float vOcc; varying float vWz; varying float vTipY;',
      'vec3 gerst(vec4 w, vec2 p, float am, inout vec3 tg, inout vec3 bn) { float st = w.z * am; float k = 6.2831853 / w.w; float c = sqrt(9.8 / k); vec2 d = normalize(w.xy);',
      ' float f = k * (dot(d, p) - c * uTime * 0.8); float a = st / k; float s = sin(f), co = cos(f);',
      ' tg += vec3(-d.x * d.x * st * s, d.x * st * co, -d.x * d.y * st * s); bn += vec3(-d.x * d.y * st * s, d.y * st * co, -d.y * d.y * st * s);',
      ' return vec3(d.x * a * co, a * s, d.y * a * co); }',
      shapeGLSL(SZ)   // [sóng thật] sst / wigF / seaB / seaStage / crestTop / seaAt / seaPos / seaH / seaTip … (dùng chung với seaspray.js)
    ].join('\n');
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + glsl)
      .replace('#include <beginnormal_vertex>', [
        'vec2 p0 = position.xz; float z0 = p0.y;',
        // chỗ có nước thật: thân chính (trái) · vai sóng (phải, tới uXEnd) — nước tràn trên đường cắt mép theo điểm ảnh (seasurf)
        'float sIn = sst(0.0, -1.2, p0.x - wigF(z0)) * (1.0 - sst(' + f(SZ.F + 4.2) + ', ' + f(SZ.F + 4.6) + ', z0)); float mR = sst(uXEnd + 4.5, uXEnd - 0.5, p0.x) * sst(' + f(SZ.B - 3.5) + ', ' + f(SZ.B - 2.5) + ', z0) * (1.0 - sst(' + f(SZ.F + 4.2) + ', ' + f(SZ.F + 4.6) + ', z0)); float here = max(sIn, mR);',
        // chỗ không có nước (dưới mặt đường trước nước tràn, ngoài vai sóng): không tính hình sóng — điểm ảnh bị loại
        'vec4 aux = vec4(0.0); vec4 Q = vec4(-0.35, z0, -1.0, 0.0); vec3 dPx = vec3(1.0, 0.0, 0.0), dPq = vec3(0.0, 0.0, 1.0); vec2 tip = vec2(-9.0, 0.0);',
        'if (here > 0.0) {',
        // pháp tuyến: sai phân 1 phía trên đúng mặt cong (kể cả chỗ mép ngọn cuộn ngược); phần theo x tính 1 lần
        ' SeaX X0 = seaX(p0.x); vec4 axx; Q = seaAtX(X0, p0.x, z0, aux);',
        ' vec2 Pz = seaAtX(X0, p0.x, z0 + 0.02, axx).xy; vec2 Px = seaAtX(seaX(p0.x + 0.05), p0.x + 0.05, z0, axx).xy;',
        ' dPx = vec3(1.0, (Px.x - Q.x) * 20.0, (Px.y - Q.y) * 20.0); dPq = vec3(0.0, (Pz.x - Q.x) * 50.0, (Pz.y - Q.y) * 50.0);',
        ' if (Q.z < 2.0 && aux.x > 0.01) tip = seaTip(p0.x);',
        '}',
        // sóng nhỏ (Gerstner): mạnh ở mặt biển sau ngọn, rất nhẹ ở nửa dưới mặt trước, không có ở vòng mép / nước tràn; dịu dần về phía máy quay
        'float seg = Q.z;',
        'float am = uAmp * here * (sst(4.2, 5.0, seg) * mix(1.0, 0.5, sst(14.0, 34.0, z0)) + 0.1 * sst(-0.05, 0.1, seg) * (1.0 - sst(0.35, 0.7, seg)));',
        'vec3 gtg = vec3(0.0); vec3 gbn = vec3(0.0); vec3 gd = vec3(0.0);',
        WAVES.map(w => 'gd += gerst(vec4(' + w.map(v => v.toFixed(3)).join(', ') + '), p0, am, gtg, gbn);').join('\n'),
        'vec3 objectNormal = normalize(cross(dPq + gbn, dPx + gtg));',
        '#ifdef USE_TANGENT\n vec3 objectTangent = vec3(tangent.xyz);\n#endif',
        // mép ngọn: chỗ mặt trước nằm dưới mép đang đổ (bóng ống sóng) — tối dần từ ngay dưới mũi mép xuống ~2 m
        'float yv = Q.x + gd.y;',
        'vOcc = aux.x * (1.0 - sst(1.0, 2.0, seg)) * sst(tip.x + 0.25, tip.x - 0.35, yv) * (1.0 - sst(0.3, 2.6, tip.x - yv)) * here;',
        'vSh = max(sIn, sst(uXEnd + 4.5, uXEnd - 0.5, p0.x)); vCrest = gd.y / max(0.05, uAmp * 1.6); vFold = 1.0 - ((1.0 + gtg.x) * (1.0 + gbn.z) - gtg.z * gbn.x); vShore = here; vP = p0;',
        'vSeg = seg; vArc = Q.w; vStg = vec4(aux.xy, cos(6.2831853 * aux.z), sin(6.2831853 * aux.z)); vCt = aux.w; vDep = max(0.0, aux.w - yv); vWz = Q.y + gd.z; vTipY = tip.x;'
      ].join('\n'))
      .replace('#include <begin_vertex>', 'vec3 transformed = vec3(position.x + gd.x, Q.x + gd.y, Q.y + gd.z);');
    seaSurf.patch(sh);   // [seasurf] màu / bọt / gợn / xuyên sáng như nước thật (seasurf.js)
  };
  waterMat.customProgramCacheKey = () => 'zvd-sea-v7';   // [sóng thật]
  // lưới: hàng dày dần về phía máy quay (cách đều theo log khoảng cách) + dày quanh ngọn sóng; bề ngang theo khung nhìn;
  // 108 cột đều 0,12 m quanh mép (−4 … +9 m: dốc mép + vai sóng), 60 cột thưa dần sang trái
  // [sóng thật] hàng tham số: nước tràn 0,2 m · mặt trước 0,14 m · vòng mép ngọn 0,05 m (ống sóng / màn nước đủ mịn) · lưng sóng 0,14 m
  const waterG = (() => {
    const zs = [];
    for (let j = 0; j < 240; j += 1) zs.push(46 - 1.5 * Math.pow(650 / 1.5, j / 239));
    for (let z = SZ.F + 4.6; z > SZ.F + 0.01; z -= 0.2) zs.push(z);
    for (let z = SZ.F; z > SZ.L1 + 0.01; z -= 0.14) zs.push(z);
    for (let z = SZ.L1; z > SZ.L2 + 0.01; z -= 0.05) zs.push(z);
    for (let z = SZ.L2; z > -12.5; z -= 0.14) zs.push(z);
    for (let z = -12.5; z > -75; z -= 0.3 + (-12.5 - z) * 0.022) zs.push(z);   // [seasurf] mặt biển sau ngọn dày hàng hơn: sóng xa không thành bậc thang
    zs.push(SZ.L2);
    zs.sort((a, b) => b - a);
    const Z = zs.filter((z, i) => i === 0 || zs[i - 1] - z > 0.03);
    const NX = 168, NZ = Z.length, pos = new Float32Array(NX * NZ * 3), idx = [];
    for (let j = 0; j < NZ; j += 1) {
      const z = Z[j], w = (46 - z) * 0.26 + 4;
      for (let i = 0; i < NX; i += 1) {
        const x = i < 108 ? 9.0 - i * 0.12 : -3.96 - Math.max(0.5, w - 4) * Math.pow((i - 107) / 60, 1.6);
        const k = (j * NX + i) * 3; pos[k] = x; pos[k + 1] = 0; pos[k + 2] = z;
      }
    }
    for (let j = 0; j < NZ - 1; j += 1) for (let i = 0; i < NX - 1; i += 1) { const a = j * NX + i, b = a + 1, c = a + NX, e = c + 1; idx.push(a, c, b, b, c, e); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    return g;
  })();
  const water = new THREE.Mesh(waterG, waterMat); water.receiveShadow = true; water.frustumCulled = false; sea.add(water);
  // [nước tung toé] bụi gió, nổ nước dọc ngọn, bọt đổ, vai sóng sập, chân sóng hắt ra đường, nước sục quanh vua (seaspray.js)
  const seaSpray = createSeaSpray(THREE, { base, waveU, SZ, sea, cam, renderer, sun, fill, lights: [...lampL, boltL] });
  // MỖI QUÀ 1 TƯỢNG THẦN (tối đa 4 mỗi loại): tượng thứ 2, 3, 4 đứng lùi ra sau, lệch sang 2 bên; tượng gắn theo đúng quà
  // (id) nên khi tượng trước hết giờ chìm xuống, tượng sau trượt dần lên chỗ trống chứ không nhảy
  // [gộp đàn] nhiều vị cùng loại GỘP LÀM 1: vị sau trồi lên cạnh nhóm rồi lao vào đúng chỗ vị đầu và nhập vào (chỉ thấy 1 vị), cùng động tác
  const KING_SLOT = [[0, 0, 1], [0, 0, 1], [0, 0, 1], [0, 0, 1]];   // lệch x, z (m) · cỡ
  const GOD_SLOT = [[0, 0, 1], [0, 0, 1], [0, 0, 1], [0, 0, 1]];
  // [lao từ rìa] Vua Biển Cả xuất hiện từ RÌA TRÁI màn, Thần Sấm từ RÌA PHẢI màn rồi lao vào chỗ (vị sau lao vào nhập vào vị đang đứng)
  const _er = new THREE.Vector3();
  function edgeX(side, z) { _er.set(side, 0, 0.5).unproject(cam).sub(cam.position); return cam.position.x + _er.x * (z - cam.position.z) / _er.z; }   // x (m) của mép màn ở độ sâu z
  let kJoinNext = false, gJoinNext = false;   // có vị vừa lao tới nhập vào → khung sau cả nhóm cùng ra chiêu
  // vị đang hiện: vị còn đứng vững nhất (k lớn nhất) — vị đầu hết giờ chìm thì vị đã nhập sẵn hiện ra đúng chỗ, đúng dáng (không giật)
  function shownId(list) { let b = null; for (const u of list) if (!b || u.k > b.k + 1e-3) b = u; return b ? b.id : null; }
  // vị đứng cạnh làm y hệt vị đầu nhóm: cùng động tác, cùng nhịp (chép thời điểm hoạt ảnh của vị đầu mỗi khung)
  function heroSync(h, L, dt) {
    if (!L || !L.cur) return;
    if (h.cur !== L.cur) { const la = L.act[L.cur]; heroPlay(h, L.cur, !!la && la.loop === THREE.LoopOnce, true); }
    const a = h.act[h.cur], b = L.act[L.cur]; if (a && b) a.time = Math.max(0, b.time - dt); h.el = L.el;
  }
  // đầu đinh ba phát sáng + tia điện
  function makeTipFx() {
    const g = new THREE.Group(), g0 = glowQuad(0x9af4ff, 0.9); g0.scale.setScalar(3.6); g.add(g0);
    for (let i = 0; i < 4; i += 1) { const pts = []; let x = 0, y = 0; for (let k = 0; k < 6; k += 1) { pts.push(new THREE.Vector3(x, y, 0)); x += rnd(-0.5, 0.5); y += rnd(0.15, 0.45); } g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.03, 4), additive(0xe0fbff, 0.95))); }
    g.children.forEach(c2 => { c2.renderOrder = 12; c2.frustumCulled = false; }); g.visible = false; return g;
  }
  // [Vua Biển Cả v3] nước nhỏ giọt từ tay / râu / tóc / đinh ba: chảy nhiều lúc trồi lên + 3,5 s đầu (đếm riêng từ lúc tới), sau đó chỉ rỉ ít
  // (mỗi vua 1 đám điểm 64 giọt; chỉ cập nhật toạ độ, không dựng lại hình)
  const DRIP_N = 64, DRIP_SEG = [['SK_upperarm_l', 'SK_lowerarm_l', -0.45], ['SK_lowerarm_l', 'SK_hand_l', -0.4], ['SK_lowerarm_l', 'SK_hand_l', -0.4], ['SK_upperarm_r', 'SK_lowerarm_r', -0.45], ['SK_lowerarm_r', 'SK_hand_r', -0.35], ['SK_head', 'SK_head', -1.1], ['SK_head', 'SK_head', -1.1], ['SK_spine_03', 'SK_spine_03', -0.2], ['SK_Trident', 'SK_Trident', 0]];   // đoạn xương (đầu, cuối, lệch xuống m)
  const dripMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: false,
    uniforms: { uScale: { value: 1 }, uCol: { value: new THREE.Color(0xe4f8ff) } },
    vertexShader: 'attribute float aS; attribute float aA; varying float vA; uniform float uScale; void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = aS * uScale / -mv.z; vA = aA; }',
    fragmentShader: 'varying float vA; uniform vec3 uCol; void main() { vec2 p = gl_PointCoord * 2.0 - 1.0; float d = length(vec2(p.x * 2.8, p.y + 0.3 * p.y * p.y)); float a = smoothstep(1.0, 0.5, d) * vA; if (a < 0.02) discard; float hl = smoothstep(0.5, 0.0, length(p - vec2(-0.12, 0.25)) * 2.0); gl_FragColor = vec4(uCol * (0.75 + 0.5 * hl), a); }'
  });
  function makeDrips(o) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(DRIP_N * 3), 3));
    g.setAttribute('aS', new THREE.BufferAttribute(new Float32Array(DRIP_N), 1));
    g.setAttribute('aA', new THREE.BufferAttribute(new Float32Array(DRIP_N), 1));
    const pts = new THREE.Points(g, dripMat); pts.frustumCulled = false; pts.renderOrder = 11; pts.visible = false;
    const bones = DRIP_SEG.map(([a, b, dy]) => ({ a: o.getObjectByName(a), b: o.getObjectByName(b), dy })).filter(q => q.a && q.b);
    return { pts, bones, d: Array.from({ length: DRIP_N }, () => ({ x: 0, y: -99, z: 0, v: 0, a: 0, s: 0 })) };
  }
  const _dv = new THREE.Vector3(), _dv2 = new THREE.Vector3();
  function stepDrips(D, dt, lvl, rate, sc) {
    if (!D.bones.length) return;
    const P = D.pts.geometry.attributes.position, S = D.pts.geometry.attributes.aS, A = D.pts.geometry.attributes.aA;
    D.d.forEach((q, i) => {
      if (q.y < lvl - 0.1 || q.a <= 0) {                                   // rơi tới mặt nước / chưa có → sinh giọt mới (theo nhịp rate)
        q.a = 0;
        if (Math.random() < rate * dt * 3.5) {
          const sg = D.bones[(Math.random() * D.bones.length) | 0];
          if (sg.a.name === 'SK_Trident') sg.a.localToWorld(_dv.set(rnd(-18, 18), rnd(-30, 95), 0));
          else { sg.a.getWorldPosition(_dv); sg.b.getWorldPosition(_dv2); _dv.lerp(_dv2, Math.random()); }
          q.x = _dv.x + rnd(-0.3, 0.3) * sc; q.y = _dv.y + (sg.dy + rnd(-0.2, 0.2)) * sc; q.z = _dv.z + rnd(-0.1, 0.4) * sc;
          q.v = rnd(0, 2); q.a = rnd(0.55, 0.85); q.s = rnd(0.24, 0.42) * sc;
        }
      } else { q.v += 13 * dt; q.y -= q.v * dt; q.a -= dt * 0.25; }
      P.setXYZ(i, q.x, q.a > 0 ? q.y : -99, q.z); S.setX(i, q.s * (1 + q.v * 0.06)); A.setX(i, Math.max(0, q.a));
    });
    P.needsUpdate = true; S.needsUpdate = true; A.needsUpdate = true;
  }
  function makeKing() {
    if (!VT.seaking) return null;
    const hero = heroInst(VT.seaking); sea.add(hero.obj);
    hero.tri = hero.o.getObjectByName('SK_Trident');
    const aura = glowQuad(0x4ad0ff, 0.35); aura.renderOrder = -5; sea.add(aura);
    const fx = makeTipFx(); sea.add(fx);
    const drip = makeDrips(hero.o); sea.add(drip.pts);   // [v3] nước nhỏ giọt
    return { obj: hero.obj, hero, aura, fx, drip, x: null, z: null, sc: 1, age: 0 };
  }
  const kingMap = new Map(), kingFree = [];
  let kPulse = 0, gPulse = 0, heroBox = [], heroBoxPrev = [], fadeZ = [], fadeZPrev = [];   // fadeZ: [không nhô lên] vùng làm vật ven đường tan đi (m)   // [gộp đàn] loé sáng lúc 1 vị nhập vào · [cây nhường thần] chỗ các thần đang chiếm (m)

  // --------------------------------------------------- Thần Sấm đứng trên mây trắng --
  const storm = new THREE.Group(); scene.add(storm); storm.visible = false;
  // [mây ảnh thật] mảnh mây cắt từ ảnh chụp (clouds-photo.js), tải song song + dựng sẵn shader / ảnh lúc nạp (không chặn dựng cảnh): chưa xong / lỗi thì dùng mây bông vẽ canvas bên dưới
  let PC = null; createPhotoClouds(THREE, { base, parent: storm, renderer, cam, scene, sun }).then(pc => { PC = pc; }, e => console.warn('mây ảnh lỗi → mây vẽ', e));
  // dải mây dưới chân mỗi thần: hàng trước-trên (đỉnh gồ ghề che hông), 2 hàng trước-dưới (thân mây che chân tới mặt đất),
  // hàng sau (thần đứng giữa mây)
  const CROWS = [[0, 6, 4.2, 5.6], [1, 4, 5, 6.5], [2, 4, 5, 6.5], [3, 4, 4.5, 6]];   // hàng · số cụm · cỡ nhỏ / lớn (m)
  function makeCloudBank() {
    if (PC) return [];   // [mây ảnh thật] đã có dải mây ảnh thật → không dựng mây bông vẽ canvas
    const arr = [];
    CROWS.forEach(([row, n, s0, s1]) => {
      for (let i = 0; i < n; i += 1) {
        const top = row === 0 || row >= 3, map = top ? cumTop[(i + row) % cumTop.length] : cumBody[(i + row) % cumBody.length];
        const m = new THREE.Mesh(quadG, new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false, fog: false, side: THREE.DoubleSide }));
        m.renderOrder = row === 3 ? 3 : 4; m.frustumCulled = false; storm.add(m);
        const span = row === 0 ? 3.2 : 2.8, ox = n > 1 ? -span + (2 * span) * i / (n - 1) + rnd(-0.35, 0.35) : 0;
        arr.push({ m, row, ox, s: rnd(s0, s1), fl: Math.random() < 0.5, sp: rnd(0.08, 0.2), ph: Math.random() * TAU });
      }
    });
    return arr;
  }
  function makeGod() {
    const g = { obj: null, aura: null, bolt: null, clouds: makeCloudBank(), x: null, z: null, sc: 1 };
    if (VT.thundergod) {
      g.hero = heroInst(VT.thundergod); g.obj = g.hero.obj; storm.add(g.obj);
      g.hero.top = g.hero.o.getObjectByName('HammerTop'); g.hero.head = g.hero.o.getObjectByName('HammerHead');
      g.aura = glowQuad(0x9fb8ff, 0.16); storm.add(g.aura);
      g.bolt = glowQuad(0xd8e4ff, 0.9); g.bolt.renderOrder = 21; storm.add(g.bolt);   // điện sáng quanh đầu búa
      g.fx = thunderFx.make(g.hero.o); storm.add(g.fx.group);   // [thần sấm v2] điện bò quanh tay / búa + mắt sáng
      heroSharp.patch(g.hero.o, 'god', HS_GOD);   // [rõ nét] búa (vật liệu chép riêng cho mỗi thần) cũng được làm nét như giáp
    }
    return g;
  }
  const godMap = new Map(), godFree = [];
  const thunderFx = createThunderFx(THREE, glowT);   // [thần sấm v2]
  // màu mây theo ánh sáng cảnh (tuyến tính): ngày trắng, hoàng hôn / bình minh ấm nhẹ, đêm trắng ánh trăng — mây luôn trắng
  const CLOUD_TINT = { sunset: [1, 0.9, 0.83], field: [1, 0.95, 0.88], nightcity: [0.74, 0.78, 0.88], oldtown: [0.8, 0.77, 0.74] };
  const bolts = [];   // tia sét đang hiện: { mesh, t0 }
  function boltMesh(from, to, seed) {
    const pts = [from.clone()]; let r = seed;
    const rn = () => { r = (r * 1664525 + 1013904223) >>> 0; return r / 4294967296; };
    const n = 10;
    for (let i = 1; i < n; i += 1) { const k = i / n; pts.push(new THREE.Vector3(from.x + (to.x - from.x) * k + (rn() - 0.5) * 2.4, from.y + (to.y - from.y) * k + (rn() - 0.5) * 0.8, from.z + (to.z - from.z) * k + (rn() - 0.5) * 1.2)); }
    pts.push(to.clone());
    const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.1);
    const grp = new THREE.Group();
    grp.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 60, 0.07, 5), additive(0xffffff, 1)));
    grp.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 60, 0.32, 6), additive(0x7a9cff, 0.45)));
    // nhánh
    for (let b = 2; b < n - 2; b += 3) {
      const p0 = pts[b], q = [p0.clone()]; for (let s = 1; s < 4; s += 1) q.push(new THREE.Vector3(p0.x + (rn() - 0.3) * 1.6 * s, p0.y - rn() * 1.2 * s, p0.z + (rn() - 0.5) * s));
      grp.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(q), 20, 0.04, 4), additive(0xdfe8ff, 0.8)));
    }
    const fl = glowQuad(0xc8d8ff, 1); fl.scale.setScalar(9); fl.position.copy(to); grp.add(fl);
    grp.children.forEach(c => { c.frustumCulled = false; c.renderOrder = 20; });
    return grp;
  }

  // ---------------------------------------------------------- cổng đích + nhà zombie --
  const finish = new THREE.Group(); scene.add(finish); finish.visible = false;
  {
    const metal = new THREE.MeshStandardMaterial({ color: 0xd8dce2, metalness: 1, roughness: 0.25 });
    for (const z of [-4.2, 4.2]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 6.4, 16), metal); p.position.set(0, 3.2, z); p.castShadow = true; finish.add(p); }
    const c = document.createElement('canvas'); c.width = 1024; c.height = 160; const x = c.getContext('2d');
    for (let i = 0; i < 32; i += 1) for (let j = 0; j < 5; j += 1) { x.fillStyle = (i + j) % 2 ? '#111' : '#f4f4f4'; x.fillRect(i * 32, j * 32, 32, 32); }
    x.fillStyle = 'rgba(0,0,0,0.55)'; x.fillRect(300, 30, 424, 100); x.font = '900 86px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#ffe24a'; x.fillText('FINISH', 512, 84);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const ban = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.2, 8.6), [metal, metal, metal, metal, new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 }), new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 })]);
    ban.rotation.y = Math.PI / 2; ban.position.set(0, 5.9, 0); ban.castShadow = true; finish.add(ban);
  }
  const house = new THREE.Group(); scene.add(house); house.visible = false;
  if (VT.house) { const hh = clone(VT.house); hh.traverse(n => { if (n.isMesh) { n.receiveShadow = true; if (/glass/i.test(n.material.name || '')) { n.material = n.material.clone(); n.material.emissive = new THREE.Color(0xffc060); n.material.emissiveIntensity = 1.6; } } }); house.add(hh); }

  // ---------------------------------------------------------- cảnh (bầu trời / HDR) --
  const skyCache = {};
  function loadBiome(i) {
    const b = BIOMES[i]; if (skyCache[b.key]) return skyCache[b.key].p;
    const ent = { ready: false };
    ent.p = (async () => {
      const [band, hdr] = await Promise.all([
        new Promise((res, rej) => texL.load(base + 'assets/sky/' + b.key + '.jpg', res, undefined, rej)),
        new Promise((res, rej) => hdrL.load(base + 'assets/sky/' + b.key + '.hdr', res, undefined, rej))
      ]);
      band.colorSpace = THREE.SRGBColorSpace; band.wrapS = THREE.RepeatWrapping; band.wrapT = THREE.ClampToEdgeWrapping; band.minFilter = THREE.LinearMipmapLinearFilter; band.anisotropy = 4;
      hdr.mapping = THREE.EquirectangularReflectionMapping;
      const env = pmrem.fromEquirectangular(hdr).texture; const sh = envSH(THREE, hdr); hdr.dispose();   // [nước tung toé] ánh trời cho hạt
      // màu sương = màu trung bình dải trời quanh chân trời ở hướng nhìn
      const img = band.image, c = document.createElement('canvas'); c.width = 64; c.height = 8; const x = c.getContext('2d');
      const col0 = Math.round(b.yaw * img.width) - 600;
      x.drawImage(img, Math.max(0, col0), 1120, 1200, 140, 0, 0, 64, 8);
      const d = x.getImageData(0, 0, 64, 8).data; let r = 0, g = 0, bl = 0; for (let k = 0; k < d.length; k += 4) { r += d[k]; g += d[k + 1]; bl += d[k + 2]; } const n = d.length / 4;
      Object.assign(ent, { band, env, sh, fog: new THREE.Color(r / n / 255, g / n / 255, bl / n / 255), ready: true });
      return ent;
    })();
    skyCache[b.key] = ent; return ent.p;
  }
  let cur = -1;
  function applyBiome(i) {
    const b = BIOMES[i], e = skyCache[b.key]; if (!e || !e.ready) return false;
    cur = i;
    bgMat.uniforms.map.value = e.band; bgMat.uniforms.texW.value = e.band.image.width; bgMat.uniforms.texH.value = e.band.image.height;
    scene.environment = e.env; scene.environmentIntensity = b.env;
    scene.environmentRotation.set(0, (opts.envSign === undefined ? 1 : opts.envSign) * (b.yaw - 0.25) * TAU, 0);
    seaSpray.setEnv(e.sh, scene.environmentRotation.y, b.night);   // [nước tung toé]
    renderer.toneMappingExposure = b.exposure;
    sun.color.set(b.sun.color); sun.intensity = b.sun.int;
    const fz = b.farZ || -70;
    scene.fog = new THREE.Fog(e.fog.clone().convertSRGBToLinear(), b.river ? 160 : 80, b.river ? 1400 : 260);
    const fm = groundMat(b.far, b.farTint), nm = groundMat(b.near);
    if (fz > -100) { fm.alphaMap = fadeT; fm.transparent = true; }
    if (b.wet) for (const m of [fm, nm, swNear.material, swFar.material, asphalt]) { m.roughnessMap = null; m.roughness = 0.34; m.envMapIntensity = 0.55; m.color.set(m === asphalt ? 0x2e2e34 : 0x3c3a42); }
    else for (const m of [swNear.material, swFar.material, asphalt]) { if (!m.roughnessMap) { m.roughnessMap = m.aoMap; m.roughness = 1; m.envMapIntensity = 1; } }
    kerb.visible = !!b.river; kerb.position.z = (b.farZ || -70) + 0.3;
    farG.material = fm; nearG.material = nm;
    farWater.visible = !!b.river; if (b.river) { farWaterMat.color.set(b.river.col); farWaterMat.roughness = b.river.rough; farWater.position.z = fz - 0.5; }
    farG.geometry.dispose(); const gf = new THREE.PlaneGeometry(240, -7.2 - fz); gf.rotateX(-Math.PI / 2); gf.translate(0, 0.15, (fz - 7.2) / 2); farG.geometry = gf; farG.userData.depth = -7.2 - fz;
    fill.intensity = b.fillI || 0.6; fill.color.set(b.night ? 0xc8d4ff : 0xfff4e8);
    // vật ven đường: bỏ hết, sinh lại theo cảnh mới
    for (const [s, p] of propLive) if (p.obj) freeProp(p.obj);
    propLive.clear();
    return true;
  }

  // -------------------------------------------------------------- khung hình --
  let lastT = 0, flash = 0, curState = null;
  const anchors = { seaHand: null, thunderHand: null, house: null, finish: null, giantEye: null, hit: 0 };   // hit: số lần thần lao tới va vào chỗ (game.js rung màn)
  // nòng súng / ống tên lửa trực thăng (tỉ lệ theo kích thước mô hình, gốc = giữa đáy; mũi hướng −x)
  const HELI_GUN = [-0.44, 0.22, 0], HELI_POD = [-0.08, 0.3, 0.32];
  const v3 = new THREE.Vector3();
  function project(X, Y, Z) { v3.set(X, Y, Z).project(cam); return { x: (v3.x + 1) / 2 * W, y: (1 - v3.y) / 2 * H }; }

  function frame(st) {
    curState = st; heroBoxPrev = heroBox; heroBox = []; fadeZPrev = fadeZ; fadeZ = [];   // [cây nhường thần] cây dùng chỗ thần của khung trước (cây vẽ trước thần)
    const t = st.t, dt = clamp(t - lastT, 0, 0.1); lastT = t;
    if (cur !== st.biome) { if (skyCache[BIOMES[st.biome].key] && skyCache[BIOMES[st.biome].key].ready) applyBiome(st.biome); else loadBiome(st.biome); }
    if (cur < 0) return false;
    const b = BIOMES[cur];
    const CZ = st.CZ, k = PX * CZ, D = F / k, camX = st.hordeC / PX;
    const SY0 = st.PIV_Y + st.DROP + (st.GROUND_PX - st.PIV_Y) * CZ;
    const cx = st.hordeC, cy = SY0 - CAM_H * k;
    const shx = st.shake ? (Math.random() - 0.5) * st.shake / k : 0, shy = st.shake ? (Math.random() - 0.5) * st.shake * 0.6 / k : 0;
    cam.position.set(camX + shx, CAM_H + shy, D); cam.rotation.set(0, 0, 0);
    const svx = st.shake ? (Math.random() - 0.5) * st.shake : 0, svy = st.shake ? (Math.random() - 0.5) * st.shake * 0.6 : 0;   // [va là rung] rung cả khung hình (trời + cảnh xa cũng rung, như máy quay bị va)
    cam.setViewOffset(2 * W, 2 * H, W - cx + svx, H - cy + svy, W, H); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const scrollM = st.scroll / PX;
    // phông nền
    bgMat.uniforms.cx.value = cx; bgMat.uniforms.cy.value = cy;
    const bsc = 1.05 * Math.pow(1.25 / CZ, 0.35);
    bgMat.uniforms.sc.value = bsc; bgMat.uniforms.hRow.value = 52 * 8192 / 360;
    bgMat.uniforms.uoff.value = b.yaw * bgMat.uniforms.texW.value + scrollM * 9;
    flash = Math.max(0, flash - dt * 4.5);
    bgMat.uniforms.flash.value = flash * 0.35; bgMat.uniforms.bright.value = 1 - st.storm * 0.45;
    if (farWater.visible) { farWater.position.x = camX; kerb.position.x = camX; farWaterMat.normalMap.offset.set(t * 0.01 + scrollM * 0.002, t * 0.02); }
    // nắng + bóng đổ theo máy quay
    const sd = b.sun.dir; sun.target.position.set(camX + 4, 0, 0); sun.position.set(camX + 4 + sd[0] * 40, sd[1] * 40, sd[2] * 40);
    fill.target.position.set(camX, 1, 0); fill.position.set(camX - 6, 10, 30);
    sun.intensity = b.sun.int * (1 - st.storm * 0.6);
    scene.environmentIntensity = b.env * (1 - st.storm * 0.35) + flash * 0.8;
    // mặt đất cuộn theo quãng đường
    for (const m of strips) {
      const u = m.userData; m.position.x = camX;
      const mats = Array.isArray(m.material) ? m.material : [m.material];
      for (const mt of mats) for (const key of ['map', 'normalMap', 'roughnessMap', 'aoMap']) {
        const tx = mt[key]; if (!tx) continue;
        tx.repeat.set(u.len / u.repM, Math.max(1, u.depth / u.repM));
        tx.offset.x = ((camX - u.len / 2 + scrollM) / u.repM) % 1;
      }
    }
    // đồ ven đường: ô cố định theo quãng đường (sinh / thu theo cửa sổ nhìn)
    const x0 = camX - 26 / Math.max(CZ, 0.6) + scrollM, x1 = camX + 26 / Math.max(CZ, 0.6) + scrollM;
    const i0 = Math.floor(x0 / SLOT), i1 = Math.ceil(x1 / SLOT);
    for (const [s, p] of propLive) if ((s >> 1) < i0 - 1 || (s >> 1) > i1 + 1) { if (p.obj) freeProp(p.obj); propLive.delete(s); }
    const lampsVis = [];
    for (let ii = i0 * 2; ii <= i1 * 2 + 1; ii += 1) {
      const i = ii >> 1, near = ii & 1;
      const slotKey = ii;
      let p = propLive.get(slotKey);
      if (!p) {
        const key = slotType(i, cur, near); if (!key) { propLive.set(slotKey, { obj: null }); continue; }
        const o = getProp(key); if (!o) { propLive.set(slotKey, { obj: null }); continue; }
        o.visible = true; o.userData.jit = hash(i, 91 + near) * 2.4 - 1.2 + (near ? SLOT / 2 : 0);
        o.userData.zz = near ? 10 + hash(i, 29) * 1.6 : IMP[key] ? -9.5 - hash(i, 17) * 6 : key === 'fence' ? -8.6 : -5.1 - hash(i, 23) * 1.4;
        o.rotation.y = key === 'lamp1' || key === 'lamp2' ? Math.PI / 2 : key === 'bench' ? (near ? Math.PI : 0) : IMP[key] ? 0 : (hash(i, 5) - 0.5) * 0.8;
        if (o.userData.asp) o.userData.asp();
        if (o.userData.fade) o.userData.fade.value = 1;
        p = { obj: o }; propLive.set(slotKey, p);
      }
      if (!p.obj) continue;
      const o = p.obj; o.position.set(i * SLOT + o.userData.jit - scrollM, 0.16, o.userData.zz);
      if (o.userData.fade) {   // [cây nhường thần] cây đứng trước thần và chồng lên chỗ thần trên màn → tan đi; thần đi rồi thì hiện lại
        let cover = false; const hw = o.userData.th ? o.userData.th * 0.45 : 1.2, tz = o.position.z, ox0 = o.position.x;
        // [không nhô lên] ghế / cột đèn / cột điện / cây… trong vùng sóng biển, dải mây Thần Sấm hay chỗ xe / chiêu đang chạy qua → tan đi
        for (const fz of fadeZPrev) if ((tz < 0 ? fz.far : fz.near) && ox0 + hw > fz.x0 && ox0 - hw < fz.x1) { cover = true; break; }
        if (o.userData.th) for (const hb of heroBoxPrev) {
          if (cover) break;
          if (tz <= hb.z - 0.3) continue;   // cây đứng sau thần thì không che
          const a0 = project(o.position.x - hw, o.userData.th, tz), a1 = project(o.position.x + hw, 0, tz), b0 = project(hb.x0, hb.y0, hb.z), b1 = project(hb.x1, hb.y0, hb.z);
          if (a1.x > b0.x && a0.x < b1.x && a0.y < b0.y) { cover = true; break; }
        }
        const f = o.userData.fade; f.value = clamp(f.value + (cover ? -dt * 2.5 : dt * 1.5), 0, 1); o.visible = f.value > 0.01;
      }
      if (b.lampOn && (o.userData.key === 'lamp1' || o.userData.key === 'lamp2')) lampsVis.push(o);
    }
    lampsVis.sort((a, c) => Math.abs(a.position.x - camX) - Math.abs(c.position.x - camX));
    for (let i = 0; i < lampL.length; i += 1) {
      const l = lampL[i], o = lampsVis[i];
      if (o) { l.position.set(o.position.x, o.userData.key === 'lamp1' ? 4.2 : 2.6, o.position.z + 1.2); l.intensity = 38; l.color.set(0xffc27a); } else l.intensity = 0;
    }
    // ---- đàn zombie
    const used = new Set();
    const walkRate = clamp(Math.abs(st.visV || 0) / PX / 1.25, 0.45, 3.4);
    anchors.giantEye = null;
    for (const z of st.horde) {
      let c = live.get(z);
      if (!c) { c = poolGet('zt', () => { const n = makeToonZombie(); dyn.add(n.wrap); return n; }); live.set(z, c); c.dv = null; }
      if (c.dv !== z.v) { dressToon(c, z.v); c.dv = z.v; }   // đổi đồ khi con này mặc đồ người vừa bị cắn
      used.add(z);
      const big = z.big ? 2.3 : 1, lane = LANES[(z.lane | 0) % LANES.length];
      c.wrap.position.set(z.x / PX, ((z.hopH || 0) + (z.lift || 0)) / PX, lane + (z.big ? -1.2 : 0));
      c.wrap.scale.setScalar(z.sc / 0.82 * big);
      c.mixer.update(dt * walkRate * (z.idle ? 0.3 : 1) * (z.rate || 1));
      if (z.big && c.head) { c.head.getWorldPosition(v3); anchors.giantEye = project(v3.x + 0.18 * big, v3.y + 0.06 * big, v3.z + 0.1); }
      // bóng bay buộc tay (sức mạnh BÓNG BAY)
      if (z.balloon) {
        if (!c.balloon) {
          const g = new THREE.Group(), col = new THREE.Color(z.balloon);
          const ball = new THREE.Mesh(new THREE.SphereGeometry(0.42, 24, 18), new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 1.4 }));
          ball.scale.set(1, 1.18, 1); ball.position.y = 2.15; ball.castShadow = true; g.add(ball);
          const knot = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.12, 8), ball.material); knot.position.y = 1.62; knot.rotation.x = Math.PI; g.add(knot);
          const str = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 1.0, 4), new THREE.MeshBasicMaterial({ color: 0xeeeeee })); str.position.y = 1.08; g.add(str);
          c.wrap.add(g); c.balloon = g;
        }
        c.balloon.visible = true; c.balloon.position.set(0.15, 1.05, 0); c.balloon.rotation.z = Math.sin(t * 2 + (z.v.seed || 0)) * 0.12;
        c.balloon.children[0].material.color.set(z.balloon);
      } else if (c.balloon) c.balloon.visible = false;
    }
    // ---- vật trên đường: người, xu, xe cản, hộp
    let ci = 0;
    for (const o of st.objs) {
      const X = (o.wx - st.scroll) / PX;
      if (o.k === 'coin') {
        if (ci < 260) { tmpE.set(0, t * 4 + o.ph, 0); tmpQ.setFromEuler(tmpE); tmpV.set(X, (o.h || 60) / PX + 0.25, 0.3); tmpM.compose(tmpV, tmpQ, tmpS); coins.setMatrixAt(ci, tmpM); ci += 1; }
        continue;
      }
      let c = live.get(o);
      if (o.k === 'human') {
        if (!c) { const md = (o.v && o.v.model) | 0; c = poolGet('h' + md % HT.length, () => makeHuman(md)); live.set(o, c); }
        c.wrap.position.set(X, 0.02 + (o.jy || 0), o.zz !== undefined ? o.zz : 0.6 + ((o.lane | 0) % 3 - 1) * 1.1); c.wrap.scale.setScalar((o.s || 1)); c.wrap.rotation.y = 0;   // người nhảy ra khỏi xe: cao / làn theo cung nhảy
        c.mixer.update(dt * (o.run ? 0.95 : 0.5));
      } else if (o.k === 'car') {
        const type = o.kind === 'civ' && VT.civ ? 'civ' : o.kind === 'taxi' ? 'taxi' : o.kind === 'van' ? 'covcar' : 'police';
        if (!c) { c = poolGet('v_' + type, () => makeVehicle(type)); if (!c) continue; live.set(o, c); }
        c.position.set(X, Math.max(0, -(o.hit ? o.y : 0) / PX), 0.2); c.rotation.set(0, o.flip ? Math.PI : 0, o.hit || o.hitAt ? -o.rot : 0);
        // [xe có người] sơn xe dân, cửa bật mở, người ngồi trong xe (ẩn khi đã nhảy ra)
        const U = c.userData;
        if (type === 'civ' && U.paint !== o.paint) { U.paint = o.paint; c.traverse(n => { if (n.userData.paint) n.material = PAINT[o.paint % PAINT.length]; }); }
        if (!U.doors) U.doors = ['FL', 'RL', 'FR', 'RR'].map(k => c.getObjectByName('door_' + k)).filter(Boolean);
        U.doors.forEach(d => { d.rotation.y = -d.userData.side * (o.doors || 0) * 1.15; });
        if (type === 'civ' || type === 'police') {
          if (!U.seat) { U.seat = [[], [], [], []]; U.clip = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0); }
          U.clip.constant = -(c.position.y + 0.3);
          for (let i = 0; i < 4; i += 1) {
            const oc = o.occ && !o.out ? o.occ[i] : null, md = oc ? (oc.v.model | 0) % HT.length : -1;
            U.seat[i].forEach((q, m) => { if (q) q.wrap.visible = m === md; });
            if (md < 0) continue;
            let q = U.seat[i][md];
            if (!q) { q = U.seat[i][md] = makeOccupant(md, U.clip); c.add(q.wrap); q.wrap.position.set(CAR_SEAT[i][0], md ? -0.44 : -0.34, CAR_SEAT[i][1]); q.wrap.rotation.y = Math.PI; q.wrap.scale.setScalar(0.85); }
            q.wrap.visible = true;
          }
        }
      } else if (o.k === 'crate') {
        if (!c) { c = poolGet('crate', () => { const g = new THREE.Group(); if (VT.crate) g.add(clone(VT.crate)); const ch = new THREE.Mesh(new THREE.SphereGeometry(1.4, 20, 10, 0, TAU, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xe8e2d4, roughness: 0.8, side: THREE.DoubleSide })); ch.position.y = 2.6; ch.name = 'chute'; g.add(ch); dyn.add(g); return g; }); live.set(o, c); }
        c.position.set(X, (o.h || 0) / PX, 0.2); const ch = c.getObjectByName('chute'); if (ch) ch.visible = !!(o.fall && o.h > 4);
      } else continue;
      used.add(o);
    }
    coins.count = ci; coins.instanceMatrix.needsUpdate = true;
    // ---- trực thăng
    if (st.heli) {
      let c = live.get(st.heli); if (!c && VT.heli) { c = poolGet('heli', () => { const o = makeVehicle('heli'); o.userData.mixer = new THREE.AnimationMixer(o); if (VT.heli.anims[0]) o.userData.mixer.clipAction(VT.heli.anims[0]).play(); return o; }); live.set(st.heli, c); }
      if (c) {
        const fire = st.heli.fire || 0, kick = st.heli.kick || 0, rk = st.heli.rkick || 0, U = c.userData;
        const tilt = 0.06 + fire * 0.12 + Math.sin(st.t * 2.3) * 0.015 - kick * 0.06 - rk * 0.09;   // bắn thì giật: lùi lại + ngóc mũi lên
        c.position.set(st.heli.x / PX + kick * 0.6 + rk * 0.5, (st.GROUND_PX - st.heli.y) / PX + 2 + Math.sin(st.t * 1.7) * 0.15 + (Math.random() - 0.5) * kick * 0.06, -1.5);
        c.rotation.set(0, 0, tilt);   // mũi hướng trái (bay tới đón đầu đàn zombie), chúi mũi xuống khi xả súng
        U.mixer.update(dt * 2.3);   // 2,3 vòng/giây: không bị "đứng hình" khi quay 30 khung/giây (5 cánh lặp mỗi 72°)
        if (!U.gun) { U.gun = c.getObjectByName('GunBarrels'); U.tur = c.getObjectByName('GunTurret'); U.mz = c.getObjectByName('Muzzle_Gun'); U.rk = [c.getObjectByName('Rocket_L1'), c.getObjectByName('Rocket_L2')]; }
        if (U.gun) U.gun.rotation.z += dt * 45 * fire;   // nòng xoay khi xả súng
        if (U.tur) U.tur.rotation.x = lerp(U.tur.rotation.x, clamp((st.heli.pitch || 0.5) - tilt, 0, 1.1), Math.min(1, dt * 8));   // tháp súng cúi theo chỗ bắn
        used.add(st.heli);
        c.updateMatrixWorld(true);
        const pt = (o, d) => { if (o) o.getWorldPosition(v3); else { v3.set(d[0] * VT.heli.size.x, d[1] * VT.heli.size.y, d[2] * VT.heli.size.z); c.localToWorld(v3); } return project(v3.x, v3.y, v3.z); };
        anchors.heliGun = pt(U.mz, HELI_GUN); anchors.heliPod = pt(U.rk[0], HELI_POD); anchors.heliPod2 = pt(U.rk[1], HELI_POD);
      }
    }
    if (!st.heli) { anchors.heliGun = null; anchors.heliPod = null; anchors.heliPod2 = null; }
    // ---- xe / chiêu của 2 phe
    let fireOn = false;
    // mỗi quà 1 xe: xe cùng loại thứ 2, 3, 4 đứng làn khác (trước / sau đường, lề) + lùi nhẹ → chồng lên nhau thành đống
    const LANE_Z = { tank: [2.0], truck: [-1.0, 5.0, -3.9, 7.9], train: [-0.6, 2.6, -3.8, 5.8], tornado: [-2.6, -0.2, -5.2, 2.0], meteor: [2.6, -0.6, 5.2, -3.2] }, LANE_X = [0, 1.2, 0.6, 1.8];
    // [gộp quà] xe rác / lốc xoáy / tàu hoả / thiên thạch tặng nhiều thì GỘP LÀM 1 như 2 vị thần: chiếc sau chạy từ rìa vào đúng chỗ chiếc
    // đang đứng rồi nhập vào (chỉ thấy 1 chiếc, nhãn số mét hiện x2, x3…); chiếc đang hiện = chiếc tới sớm nhất còn chạy
    const MERGE = { truck: 1, train: 1, tornado: 1, meteor: 1 }, mRep = {};
    for (const u of st.units) if (MERGE[u.type] && u.show !== false && !u.leaving && u.ent >= 1 && (!mRep[u.type] || u.id < mRep[u.type].id)) mRep[u.type] = u;
    for (const u of st.units) {
      if (u.show === false) continue;   // đang chờ lượt ngoài màn
      const ty = u.type; let c = live.get(u);
      const vipS = u.vip >= 2 ? 1.18 : u.vip ? 1.08 : 1, sl = MERGE[ty] ? 0 : Math.min(3, u.slot || 0), lz = LANE_Z[ty] ? (LANE_Z[ty][sl] !== undefined ? LANE_Z[ty][sl] : LANE_Z[ty][0]) : 0, lx = -u.side * LANE_X[sl];
      if (ty === 'truck' || ty === 'tank' || ty === 'train') {
        if (!c) { c = poolGet('v_' + ty, () => makeVehicle(ty)); if (!c) continue; live.set(u, c); }
        const w = u.w || 390, X = (u.side > 0 ? u.x - w / 2 : u.x + w / 2) / PX, ZD = { tank: 2.0, truck: -1.0, train: -0.6 };   // xe nhỏ đứng trước, xe to phía sau → chồng lên nhau mà vẫn thấy đủ
        c.position.set(X + lx, 0, sl ? lz : ZD[ty] || 0); c.scale.setScalar(vipS); c.rotation.set(0, 0, Math.sin(t * 18 + u.id) * 0.004);
        if (c.userData.mix) c.userData.mix.update(dt * (0.4 + Math.min(2.5, Math.abs(st.vel) / 60)));
      } else if (ty === 'meteor') {
        if (!c) { c = poolGet('meteor', makeMeteor); dyn.add(c); live.set(u, c); }
        const mr = 104 * vipS, px = u.ent < 1 && u.fx !== undefined ? u.fx : u.x + mr, py = u.ent < 1 && u.fy !== undefined ? u.fy : st.GROUND_PX - mr + 6;
        const r = mr / PX; c.position.set(px / PX + lx, (st.GROUND_PX - py) / PX, lz);
        const U = c.userData; U.rock.scale.setScalar(r); U.rock.rotation.set(t * 1.1, t * 0.6, -t * 1.7);
        U.rock.userData.mat.emissiveIntensity = 3.0 + Math.sin(t * 9) * 0.8;
        U.halo.scale.setScalar(r * 3.2); U.halo.position.set(r * 0.3, 0, -0.4); U.halo.material.opacity = 0.45;
        U.fire.forEach((q, i) => { const kk = ((t * 2.4 + i / U.fire.length) % 1); q.position.set(r * 0.5 + kk * r * 7, Math.sin(t * 12 + i) * r * 0.3 * kk + kk * r * 0.8, 0.2 + i * 0.01); q.scale.setScalar(r * (2.4 - kk * 1.5)); q.material.opacity = 0.7 * (1 - kk); q.quaternion.copy(cam.quaternion); });
        U.smoke.forEach((m, i) => { const kk = ((t * 0.9 + i / U.smoke.length) % 1); m.position.set(r * 1.5 + kk * r * 9, r * (0.6 + kk * 1.4), -0.3 - i * 0.02); m.scale.setScalar(r * (1.6 + kk * 3)); m.material.opacity = 0.5 * (1 - kk) * Math.min(1, kk * 6); m.quaternion.copy(cam.quaternion); });
        fireOn = true; fireL.position.set(px / PX - 1, (st.GROUND_PX - py) / PX + 1.5, 3); fireL.intensity = 140;
      } else if (ty === 'tornado') {
        if (!c) { c = poolGet('tornado', makeTornado); dyn.add(c); live.set(u, c); }
        const X = (u.x - 110) / PX, base0 = u.onSea ? Math.max(0, seaH(X - st.ocean.x / PX, -2.6, t)) : 0;   // nổi trên mặt nước
        c.position.set(X + lx, base0, lz); c.scale.setScalar(0.85 * vipS);
        const U = c.userData;
        U.rings.forEach((m, i) => { m.rotation.y = t * (2.4 + i * 0.35); m.position.x = Math.sin(t * 2.1 + i * 0.6) * 0.25 * i * 0.3; m.material.map.offset.y = -t * 0.4; });
        U.debris.forEach((d, i) => { const kk = (i * 0.11 + t * 0.13) % 1, a = t * 4 + i * 1.7, rr = 0.6 + kk * 3.4; d.position.set(Math.cos(a) * rr, 0.4 + kk * 7.5, Math.sin(a) * rr); d.rotation.set(a * 2, a, a * 0.5); });
        U.puffs.forEach((p) => { const kk = (p.k + t * 0.18) % 1, a = p.a + t * (3.2 - kk * 1.6), rr = 0.3 + kk * kk * 3.2; p.m.position.set(Math.cos(a) * rr + Math.sin(t * 2.1 + kk * 4) * 0.4, kk * 7.6, Math.sin(a) * rr); p.m.scale.setScalar(p.s * (0.7 + kk * 2.2)); p.m.material.opacity = 0.62 * Math.min(1, (1 - kk) * 4) * Math.min(1, kk * 8 + 0.3); p.m.quaternion.copy(cam.quaternion); });
      } else continue;
      if (MERGE[ty]) c.visible = u.leaving || u.ent < 1 || !mRep[ty] || mRep[ty] === u;   // [gộp quà] đã nhập vào chiếc đang đứng → ẩn
      used.add(u);
    }
    if (!fireOn) fireL.intensity = 0;
    // thu lại vật không còn dùng
    for (const [o, c] of live) {
      if (used.has(o)) continue;
      live.delete(o);
      const kind = c.wrap ? (c.toon ? 'zt' : c.T && ZT.includes(c.T) ? 'z' + ZT.indexOf(c.T) : 'h' + HT.indexOf(c.T)) : c.userData && c.userData.rock ? 'meteor' : c.userData && c.userData.rings ? 'tornado' : c.getObjectByName && c.getObjectByName('chute') ? 'crate' : c.userData && c.userData.mixer ? 'heli' : 'v_' + (c.userData.vt || '');
      if (kind === 'v_') { c.visible = false; dyn.remove(c); continue; }
      poolPut(kind, c);
    }
    // [không nhô lên] xe / chiêu đang chạy trên đường: vật ven đường (cả 2 lề) chồng lên chỗ xe → tan đi
    for (const u of st.units) {
      if (u.show === false || u.type === 'wave' || u.type === 'titan') continue;
      const c = live.get(u); if (!c || !c.position) continue;
      const hwU = (u.w || 260) / PX / 2 * (u.vip >= 2 ? 1.18 : u.vip ? 1.08 : 1);
      fadeZ.push({ x0: c.position.x - hwU - 0.6, x1: c.position.x + hwU + 0.6, near: true, far: true });
    }
    // ---- biển + Vua Biển Cả
    const oc = st.ocean; sea.visible = oc.a > 0.02;
    anchors.seaHand = null;
    if (sea.visible) {
      const lvl = 0.25 + Math.max(0, oc.rise) / PX * 1.35, ox = oc.x / PX;
      const kings = (oc.kings || []).filter(kg => kg.slot < KING_SLOT.length), ks0 = oc.vip >= 2 ? 1.12 : oc.vip ? 1.05 : 1;
      const gx = (oc.x - 95) / PX + 0.4, gz = -12.5, U = waveU;
      // ngọn sóng kéo sang phải đủ che thân phải của tượng xa mép nhất
      let xEnd = 0; kings.forEach(kg => { const sl = KING_SLOT[kg.slot], k2 = (kg.vip >= 2 ? 1.12 : kg.vip ? 1.05 : 1) * sl[2]; xEnd = Math.max(xEnd, gx + sl[0] + kingR * k2 + 1.2 - ox); });
      water.position.set(ox, 0, 0); waterMat.opacity = oc.a;
      if (SEA_DBG) { SEA_DBG.ox = ox; SEA_DBG.cam = cam; SEA_DBG.renderer = renderer; SEA_DBG.water = water; SEA_DBG.spray = seaSpray; }
      U.uTime.value = SEA_DBG && SEA_DBG.t !== null ? SEA_DBG.t : t; U.uLvl.value = lvl; U.uAmp.value = clamp(lvl / 2.2, 0.15, 1) * ks0; U.uFlood.value = FLOOD * clamp(oc.a * 1.5, 0, 1);
      U.uCr.value = (0.7 + 0.15 * lvl) * (oc.vip >= 2 ? 1.2 : oc.vip ? 1.1 : 1) * clamp(lvl / 1.5, 0, 1);
      fadeZ.push({ x0: -1e9, x1: ox + clamp(xEnd, 0, 4) + 5.5, near: false, far: true });   // [không nhô lên] lề bên kia trong vùng biển: ghế / cột đèn / cây không nhô khỏi mặt sóng
      U.uXEnd.value = clamp(xEnd, 0, 4); U.uLip.value = (oc.vip >= 2 ? 1.1 : oc.vip ? 1.05 : 1) * (0.93 + 0.09 * Math.sin(t * 0.23));   // [sóng thật] sức đổ của mép ngọn: từng đợt mạnh / nhẹ (VIP đổ mạnh hơn)
      U.uKing.value.set(gx - ox, gz, kings.length ? kingRad * ks0 : -1); U.uSss.value = BIOMES[cur].night ? 0.3 : 1; seaSurf.frame(BIOMES[cur]);   // [seasurf]
      // mỗi quà 1 Vua Biển Cả: đứng giữa biển sau ngọn sóng lớn, lộ nửa người trên (mặt nước ngang hông ~44% chiều cao);
      // mới tới thì trồi lên khỏi mặt biển, hết giờ thì chìm xuống
      const seen = new Set();
      KF.lift.value = b.night ? 0.06 : b.sun.dir[2] < 0 ? 0.15 : 0.07;   // [v3] nâng sáng mặt vua: cảnh ngược nắng nhiều hơn
      const kJoin = kJoinNext; kJoinNext = false;   // [gộp đàn] có vị vừa lao tới nhập vào nhóm
      let kLead = null; const kShow = shownId(kings); kPulse = Math.max(0, kPulse - dt * 1.6);
      kings.forEach((kg, ki) => {
        let p = kingMap.get(kg.id); if (!p) { p = kingFree.pop() || makeKing(); if (!p) return; p.x = null; kingMap.set(kg.id, p); }
        seen.add(kg.id);
        const sl = KING_SLOT[kg.slot], ks = (kg.vip >= 2 ? 1.12 : kg.vip ? 1.05 : 1) * sl[2], K = VT.seaking, Hs = K.full * K.k * ks;
        // mới tới: vị đầu trồi lên tại chỗ giơ cao đinh ba gọi sóng; vị sau trồi lên xa hơn 6 m rồi LAO vào đứng sát vai nhóm
        if (p.x === null) { p.x = Math.min(edgeX(-1, gz + sl[1]) - 4.5 * ks, gx + sl[0]); p.z = gz + sl[1]; p.sc = ks; if (!ki) heroPlay(p.hero, 'summon', true, true); p.age = 0; p.merged = !ki; p.home = false; p.full = false; p.lastK = -1; }   // [lao từ rìa] xuất hiện ngoài rìa trái (đứng sẵn, không trồi từ dưới lên)
        p.age += dt;   // [v3] thời gian từ lúc tới (nước nhỏ giọt)
        const hh = p.hero; hh.el += dt;
        if (!ki) {   // [gộp đàn] vị đầu nhóm cầm nhịp; có vị mới gộp vào thì cả nhóm cùng giơ đinh ba gọi sóng lại
          if (kJoin) heroPlay(hh, 'summon', true, true);
          else if (hh.cur === 'summon' && hh.el > 2.3) heroPlay(hh, 'idle');
          kLead = hh;
        } else heroSync(hh, kLead, dt);
        hh.mixer.update(dt);
        const kd = !p.home && p.age < 2 ? 4 : 1.5;   // [lao từ rìa] vừa tới thì lao nhanh vào chỗ
        p.x = lerp(p.x, gx + sl[0], Math.min(1, dt * kd)); p.z = lerp(p.z, gz + sl[1], Math.min(1, dt * kd)); p.sc = lerp(p.sc, ks, Math.min(1, dt * 1.5));
        if (!p.home && Math.abs(p.x - gx - sl[0]) < 0.7) { p.home = true; anchors.hit += 1; kPulse = 1; if (!p.merged) { p.merged = true; kJoinNext = true; } }   // lao tới nơi (vị sau: nhập vào vị đang đứng) → loé sáng + rung màn
        const show = kg.id === kShow || !p.merged;
        if (kg.k >= 0.999 || kg.k < p.lastK - 1e-4) p.full = true; p.lastK = kg.k;   // [lao từ rìa] lúc tới không trồi từ dưới lên: chỉ chìm khi hết giờ
        const gy = lvl - K.wl * K.k * ks + 0.4 + Math.sin(t * 1.8) * 0.12 - (1 - (p.full ? kg.k : 1)) * Hs * 0.5;   // [gộp đàn] cả nhóm nhấp nhô cùng nhịp
        p.obj.visible = show; p.obj.position.set(p.x, gy, p.z); p.obj.scale.setScalar(p.sc); p.obj.rotation.z = Math.sin(t * 1.1) * 0.012;
        p.obj.updateMatrixWorld(true);
        const tip = hh.tri ? hh.tri.localToWorld(new THREE.Vector3(0, 119, 0)) : new THREE.Vector3(p.x, gy + Hs, p.z);   // mũi đinh ba (đơn vị cm trong nút)
        p.fx.visible = show && kg.k > 0.5; p.fx.position.copy(tip); p.fx.children[0].material.opacity = 0.65 + Math.sin(t * 7 + kg.slot) * 0.25;
        p.fx.children.forEach((c2, i) => { if (i) { c2.visible = Math.random() < 0.7; c2.rotation.z = Math.random() * TAU; } });
        // [sau lưng trong] bỏ quầng sáng xanh thường trực sau lưng vua (làm mờ cả trời / biển phía sau) — chỉ loé ngắn lúc có vị lao vào nhập
        p.aura.visible = show && kPulse > 0.02; p.aura.position.set(p.x, lvl + 0.36 * Hs, p.z - 2.5); p.aura.scale.setScalar((Hs * 0.6) * (1 + 0.35 * kPulse)); p.aura.material.opacity = 0.45 * kPulse * kg.k;
        if (kg.id === kShow) { anchors.seaHand = project(tip.x, tip.y - 0.6, tip.z); heroBox.push({ x0: p.x - 4 * p.sc, x1: p.x + 9.5 * p.sc, y0: lvl, z: p.z }); }   // [gộp đàn] luồng VS từ đinh ba vị đang hiện · [cây nhường thần] chỗ vua chiếm
        seaSpray.king(kg.id, p.x - ox, p.z, 0.27 * K.k * p.sc, kg.k, kg.vip, gy + K.wl * K.k * p.sc, gy + Hs, Hs);   // [nước tung toé] thân vua: nước sục, cột nước, chừa mặt
        if (p.drip) { p.drip.pts.visible = show; stepDrips(p.drip, dt, lvl, kg.k < 0.98 || p.age < 3.5 ? 1 : 0.3, p.sc); }   // [v3] vừa trồi lên: nước chảy nhiều
      });
      seaSpray.update(t, dt, ox, oc.a, lvl, oc.vip, flash, scene.environmentIntensity);   // [nước tung toé]
      dripMat.uniforms.uScale.value = H * rk * cam.projectionMatrix.elements[5] / 2;   // [v3]
      for (const [id, p] of kingMap) if (!seen.has(id)) { p.obj.visible = false; p.aura.visible = false; p.fx.visible = false; if (p.drip) { p.drip.pts.visible = false; p.drip.d.forEach(q => { q.a = 0; }); } kingMap.delete(id); kingFree.push(p); }
    }
    // ---- Thần Sấm + mây giông + sét
    const th = st.thunder; storm.visible = th.a > 0.02;
    anchors.thunderHand = null;
    if (storm.visible) {
      const cloudTop = 4.6 + clamp(th.rise / 420, 0, 1) * 0.6;          // mặt mây: thần đứng trên đó, hông ngang mặt mây
      const gx0 = (th.x + 40) / PX, gz0 = -8.6, ct0 = CLOUD_TINT[BIOMES[cur].key] || [1, 1, 1], fl = flash * 0.35;
      const gods = (th.gods || []).filter(g => g.slot < GOD_SLOT.length), hands = [], heroBy = [], seen = new Set();
      fadeZ.push({ x0: gx0 - (st.ocean.a > 0.1 ? 6 : 11), x1: 1e9, near: false, far: true });   // [không nhô lên] lề bên kia trong dải mây Thần Sấm: ghế / cột đèn / cây không nhô khỏi mây
      if (PC) PC.begin();   // [mây ảnh thật]
      const gJoin = gJoinNext; gJoinNext = false;   // [gộp đàn] có vị vừa lao tới nhập vào nhóm
      const gcx = 0, gShow = shownId(gods); gPulse = Math.max(0, gPulse - dt * 1.6);   // [gộp đàn] cả nhóm nhập làm 1 ở đúng chỗ Thần Sấm
      let gLead = null;
      gods.forEach((g, gi) => {
        let p = godMap.get(g.id); if (!p) { p = godFree.pop() || makeGod(); p.x = null; if (!p.clouds) p.clouds = makeCloudBank(); godMap.set(g.id, p); }   // [mở nhanh] vị dựng sẵn: mây dựng lúc dùng
        seen.add(g.id);
        const sl = GOD_SLOT[g.slot], s = (g.vip >= 2 ? 1.12 : g.vip ? 1.05 : 1) * sl[2], TG = VT.thundergod, Ht = (TG ? TG.height : 10) * s;
        // mới tới: vị đầu trồi lên tại chỗ giơ búa lên trời gọi sét; vị sau trồi lên xa hơn 5,5 m rồi LAO vào đứng sát vai nhóm
        if (p.x === null) { p.x = Math.max(edgeX(1, gz0 + sl[1]) + 3.8 * s, gx0 + sl[0] - gcx); p.z = gz0 + sl[1]; p.sc = s; p.age = 0; p.merged = !gi; p.home = false; p.full = false; p.lastK = -1; if (p.hero && !gi) heroPlay(p.hero, 'summon', false, true); }   // [lao từ rìa] xuất hiện ngoài rìa phải (đứng sẵn, không trồi từ dưới lên)
        p.age = (p.age || 0) + dt;
        const gd = !p.home && p.age < 2 ? 4 : 1.5;   // [lao từ rìa] vừa tới thì lao nhanh vào chỗ
        p.x = lerp(p.x, gx0 + sl[0] - gcx, Math.min(1, dt * gd)); p.z = lerp(p.z, gz0 + sl[1], Math.min(1, dt * gd));
        if (!p.home && Math.abs(p.x - gx0 - sl[0] + gcx) < 0.6) { p.home = true; anchors.hit += 1; gPulse = 1; if (!p.merged) { p.merged = true; gJoinNext = true; } }   // lao tới nơi (vị sau: nhập vào vị đang đứng) → loé điện + rung màn
        const show = g.id === gShow || !p.merged; p.sc = lerp(p.sc, s, Math.min(1, dt * 1.5));
        if (g.k >= 0.999 || g.k < p.lastK - 1e-4) p.full = true; p.lastK = g.k; const gPos = p.full ? g.k : 1;   // [lao từ rìa] lúc tới không trồi từ dưới lên: chỉ chìm khi hết giờ
        const gx = p.x, gz = p.z, ca = th.a * clamp(gPos * 2, 0, 1);   // [lao từ rìa] mây che hông đặc ngay từ lúc thần lao vào
        if (PC && p.aura) p.aura.renderOrder = 3.35;   // [mây ảnh thật] hào quang vẽ sau tháp mây xa (3.3), trước bụi nước (3.4) + dải mây gần (3.95) → phần sau dải mây bị che
        if (PC) PC.bank(p, { id: g.id, slot: g.slot, gx, gz, top: cloudTop, sc: p.sc, ht: Ht, a: ca, k: gPos, t });   // [mây ảnh thật] (k = độ đứng của thần: lúc tới = 1 → lõi mây che hông ngay)
        // dải mây trắng riêng dưới chân thần này
        p.clouds.forEach((cl) => {
          const e = (cl.ox / 3.6) * (cl.ox / 3.6), sc = cl.s * (1 - 0.3 * e) * p.sc, h = sc * 0.8;
          const dx = Math.sin(t * cl.sp + cl.ph) * 0.35, dy = Math.sin(t * cl.sp * 1.3 + cl.ph) * 0.08;
          let y, z;
          if (cl.row === 0) { y = cloudTop + 0.9 - 0.28 * h - 0.7 * e; z = gz + 2.6; }          // đỉnh mây cao hơn hông thần ~0,9 m
          else if (cl.row === 1) { y = cloudTop - 1.4 - 0.4 * e; z = gz + 3.2; }          // chồng kín chân hàng trên (không hở khe)
          else if (cl.row === 2) { y = cloudTop - 3.6; z = gz + 3.8; }
          else { y = cloudTop + 0.5 - 0.28 * h - 0.5 * e; z = gz - 1.4; }
          cl.m.visible = true; cl.m.position.set(gx + cl.ox * p.sc + dx, y + dy, z);
          cl.m.scale.set(sc * (cl.fl ? -1 : 1), h, 1);
          cl.m.quaternion.copy(cam.quaternion);
          const k = cl.row === 1 || cl.row === 2 ? 0.93 : 1;
          cl.m.material.color.setRGB(ct0[0] * k + fl, ct0[1] * k + fl, ct0[2] * k + fl);
          cl.m.material.opacity = ca;
        });
        if (!p.obj) return;
        // mới tới thì trồi lên từ trong mây, hết giờ thì chìm xuống
        const gy = cloudTop - TG.wl * TG.k * s + Math.sin(t * 1.4) * 0.15 - (1 - gPos) * Ht * 0.55;   // hông ngang mặt mây ([gộp đàn] cả nhóm nhấp nhô cùng nhịp)
        p.obj.visible = show; p.obj.position.set(gx, gy, gz); p.obj.scale.setScalar(p.sc);
        p.aura.visible = show; p.aura.position.set(gx, cloudTop + 0.3 * Ht, gz - 1.5); p.aura.scale.setScalar(Ht * (1 + 0.35 * gPulse) + flash * 4); p.aura.material.opacity = (0.16 + 0.4 * gPulse) * g.k;
        // búa giơ lên trời: sét phóng từ đầu búa; mỗi tia sét thần vung búa (Strike) rồi lại giơ búa
        const hh = p.hero; hh.el += dt;
        if (!gi) {   // [gộp đàn] vị đầu nhóm cầm nhịp; có vị mới gộp vào thì cả nhóm cùng vung búa giáng xuống một lần
          if (gJoin && hh.cur === 'summon') heroPlay(hh, 'strike', true, true);
          else if (hh.cur === 'strike' && hh.el > 1.45) heroPlay(hh, 'summon');
          gLead = hh;
        } else heroSync(hh, gLead, dt);
        hh.mixer.update(dt); p.obj.updateMatrixWorld(true);
        const aim = (hh.top || p.obj).getWorldPosition(new THREE.Vector3());
        p.bolt.visible = show && g.k > 0.5; p.bolt.position.copy(aim); p.bolt.position.y += 0.45 * p.sc; p.bolt.scale.setScalar((1.6 + Math.random() * 0.9 + flash * 3) * p.sc); p.bolt.material.opacity = 0.42 + Math.random() * 0.3;   // [thần sấm v5] quầng điện nhỏ hơn, nằm trên đỉnh búa: đầu búa thép rèn vẫn rõ
        hands[g.slot] = aim; heroBy[g.slot] = hh;
        if (p.fx) { if (show) p.fx.update(t, cam, TG.k * p.sc, g.k * (hh.cur === 'strike' ? 1.4 : 0.75) + flash * 0.6 + gPulse, cloudTop + 0.8, hh.cur === 'strike' ? hh.el : -1); else p.fx.hide(); }   // [thần sấm v2] điện mạnh khi giáng sét (búa loé xanh), tắt dưới mặt mây
        if (g.id === gShow) { anchors.thunderHand = project(aim.x, aim.y, aim.z); heroBox.push({ x0: gx - 3.6 * p.sc, x1: gx + 3.6 * p.sc, y0: cloudTop + 0.6, z: gz }); }   // [cây nhường thần] chỗ thần chiếm
      });
      for (const [id, p] of godMap) if (!seen.has(id)) { if (p.obj) { p.obj.visible = false; p.aura.visible = false; p.bolt.visible = false; if (p.fx) p.fx.hide(); } p.clouds.forEach(cl => { cl.m.visible = false; }); godMap.delete(id); godFree.push(p); }   // [thần sấm v2] ẩn điện + mắt sáng khi thần biến mất
      // tia sét xuống đường, phóng từ tay đúng thần
      for (const s0 of th.strikes) {
        if (s0._m) continue;
        const aim = hands[s0.god || 0] || hands.find(Boolean); if (!aim) continue;   // [gộp đàn] mọi vị đứng cùng 1 chỗ → sét đều từ búa vị đang hiện
        const hb = gLead; if (hb && hb.cur === 'summon' && hb.el > 3) heroPlay(hb, 'strike', true, true);   // thỉnh thoảng vung búa giáng sét ([gộp đàn] vị đầu vung → cả nhóm vung cùng lúc)
        const from = new THREE.Vector3(aim.x, aim.y, aim.z + 0.4), to = new THREE.Vector3(s0.x / PX, 0.05, 0.4);
        if (PC) PC.zap(from, to, s0.god || 0);   // [mây ảnh thật] mây rực dọc đường tia sét + trong lòng mây của thần vừa giáng
        s0._m = boltMesh(from, to, s0.seed); scene.add(s0._m); bolts.push(s0); flash = 1;
        boltL.position.set(to.x, 3, 2);
      }
      if (PC) PC.end({ t, flash: flash * 0.45, storm: st.storm, biome: BIOMES[cur], top: cloudTop, sh: skyCache[BIOMES[cur].key].sh, a: th.a, gx0, gz0, vip: th.vip, sk: st.ocean.a });   // [mây ảnh thật] sau vòng tia sét: chớp cùng khung; + dải mây dài chung cho mọi thần (sk: có Vua Biển Cả thì đuôi trái rút về)
    }
    for (let i = bolts.length - 1; i >= 0; i -= 1) {
      const s0 = bolts[i], age = t - s0.t0;
      if (age > 0.35 || age < -1) { scene.remove(s0._m); s0._m.traverse(n => { if (n.geometry) n.geometry.dispose(); if (n.material) n.material.dispose(); }); bolts.splice(i, 1); continue; }
      s0._m.children.forEach(c2 => { c2.material.opacity = (c2.material.userData.o0 === undefined ? (c2.material.userData.o0 = c2.material.opacity) : c2.material.userData.o0) * (1 - age / 0.35); });
    }
    boltL.intensity = flash * 900;
    // ---- cổng đích + nhà zombie
    finish.visible = !!st.finish; if (st.finish) { finish.position.set(st.finish.x / PX, 0, 0); anchors.finish = project(st.finish.x / PX, 6.5, 0); }
    house.visible = !!st.house; if (st.house) { house.position.set(st.house.x / PX + (Math.random() - 0.5) * st.house.hit * 0.15, 0.16, -2.5); anchors.house = project(st.house.x / PX, 9.2, -2.5); }
    heroSharp.look(b.key, flash);   // [rõ nét] đèn riêng 2 vị thần theo cảnh (sau khi tia sét mới đã đặt flash)
    renderer.render(scene, cam);
    return true;
  }

  // ảnh nhỏ của mô hình (bảng quà / danh sách): chụp 1 lần, nền trong suốt
  const thumbR = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  thumbR.outputColorSpace = THREE.SRGBColorSpace; thumbR.toneMapping = THREE.ACESFilmicToneMapping; thumbR.setPixelRatio(1);
  const thumbEnv = pmrem.fromScene((() => { const s = new THREE.Scene(); s.background = new THREE.Color(0x9aa8bc); const l = new THREE.Mesh(new THREE.SphereGeometry(10, 16, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.BackSide })); l.scale.set(1, 0.4, 1); l.position.y = 8; s.add(l); return s; })(), 0.04).texture;
  const thumbCache = {};
  function thumb(type, w, h, opt) {
    const key = type + w + 'x' + h; if (thumbCache[key]) return thumbCache[key];
    const s = new THREE.Scene(); s.environment = thumbEnv;
    const d = new THREE.DirectionalLight(0xffffff, 2.4); d.position.set(3, 6, 8); s.add(d);
    let o = null;
    if (VT[type]) o = clone(VT[type]);
    else if (type === 'zhead') { const c = makeToonZombie(); dressToon(c, { seed: 0.137, skin: 0, eyeA: 1.12, eyeB: 0.95, model: 0, look: 0.3 }); (c.iconHide || [].concat((c.legs || []).map(L => L.th), c.arms || [], c.torso ? [c.torso] : [])).forEach(o => { if (o) o.removeFromParent(); }); o = c.wrap; o.rotation.y = -0.35; }
    else if (type === 'meteor') { o = makeMeteor(); o.userData.rock.scale.setScalar(1); o.userData.fire.forEach((q, i) => { const kk = i / 26; q.position.set(0.6 + kk * 4, kk * 0.4, 0); q.scale.setScalar(2.4 - kk * 1.6); q.material.opacity = 0.7 * (1 - kk); }); o.userData.halo.scale.setScalar(3.5); }
    else if (type === 'tornado') { o = makeTornado(); }
    else if ((type === 'wave' && VT.seaking) || (type === 'titan' && VT.thundergod)) {
      const h = heroInst(type === 'wave' ? VT.seaking : VT.thundergod); heroPlay(h, type === 'wave' ? 'idle' : 'summon'); h.mixer.update(0.4); o = h.obj;
      o.updateMatrixWorld(true); o.traverse(n => { if (n.isSkinnedMesh) n.skeleton.update(); });
    }
    if (!o) return null;
    s.add(o); o.updateMatrixWorld(true);
    const bb = new THREE.Box3().setFromObject(o, true), sz = bb.getSize(new THREE.Vector3()), ct = bb.getCenter(new THREE.Vector3());
    let fy = sz.y, fx = sz.x;
    if (type === 'zhead') { fy = sz.y * 0.95; fx = sz.x * 0.95; }   // chỉ còn cái đầu → lấy trọn
    if (type === 'wave' || type === 'titan') { const T = type === 'wave' ? VT.seaking : VT.thundergod, bh = T ? T.body * T.k : sz.y; ct.x = 0; ct.y = bh * 0.78; fy = bh * 0.5; fx = bh * 0.5; }   // khung nửa người trên
    const asp = w / h, half = Math.max(fy / 2, fx / 2 / asp) * 1.08;
    const camT = new THREE.OrthographicCamera(-half * asp, half * asp, half, -half, -100, 100);
    camT.position.set(ct.x, ct.y, ct.z + 20); camT.lookAt(ct);
    thumbR.setSize(w * 2, h * 2, false); thumbR.setClearColor(0, 0); thumbR.render(s, camT);
    const c = document.createElement('canvas'); c.width = w * 2; c.height = h * 2; c.getContext('2d').drawImage(thumbR.domElement, 0, 0);
    thumbCache[key] = c; return c;
  }

  resize(opts.k || 1);
  await loadBiome(opts.biome || 0);
  applyBiome(opts.biome || 0);
  seaSpray.warm(scene);   // [nước tung toé]
  // [mở nhanh] dựng sẵn 1 Vua Biển Cả + 1 Thần Sấm (+ mặt biển, 1 tia sét) lúc nạp: dịch shader + đưa ảnh lên GPU trước, cất vào kho chờ
  // như vị vừa chìm xuống → tặng quà là thần trồi lên ngay, không khựng (~0,4 s trên Mac, máy Windows yếu có thể 1–3 s)
  try {
    const k0 = makeKing(), g0 = makeGod(), b0 = boltMesh(new THREE.Vector3(0, 12, -9), new THREE.Vector3(0, 0, 0), 1); storm.add(b0);
    const sv = sea.visible, tv = storm.visible; sea.visible = true; storm.visible = true;
    if (k0) { k0.obj.visible = k0.aura.visible = k0.fx.visible = true; if (k0.drip) k0.drip.pts.visible = true; }
    if (g0.obj) { g0.obj.visible = g0.aura.visible = g0.bolt.visible = true; if (g0.fx) g0.fx.group.visible = true; }
    scene.updateMatrixWorld(true);
    if (renderer.compileAsync) await renderer.compileAsync(scene, cam); else renderer.compile(scene, cam);
    const tx = new Set();
    [k0 && k0.obj, g0.obj].forEach(o => o && o.traverse(n => { if (n.material) [].concat(n.material).forEach(m => { for (const key in m) if (m[key] && m[key].isTexture) tx.add(m[key]); }); }));
    tx.forEach(x => renderer.initTexture(x));
    sea.visible = sv; storm.visible = tv;
    storm.remove(b0); b0.traverse(n => { if (n.geometry) n.geometry.dispose(); });
    if (k0) { k0.obj.visible = k0.aura.visible = k0.fx.visible = false; if (k0.drip) k0.drip.pts.visible = false; kingFree.push(k0); }
    if (g0.obj) { g0.obj.visible = g0.aura.visible = g0.bolt.visible = false; if (g0.fx) g0.fx.hide(); }
    g0.clouds.forEach(cl => { storm.remove(cl.m); cl.m.material.dispose(); }); g0.clouds = null;   // mây dựng lúc dùng (mây ảnh thật có thể chưa tải xong)
    godFree.push(g0);
  } catch (e) { console.warn('dựng sẵn thần lỗi (bỏ qua)', e); }
  // [mở nhanh] ảnh nhỏ của từng loại xe / thần trên bảng số mét (vẽ bằng bộ vẽ riêng → dịch shader riêng, ~0,14 s mỗi thần) cũng dựng sẵn
  for (const ty of ['wave', 'titan', 'tank', 'truck', 'tornado', 'train', 'meteor']) for (const [tw, th] of [[48, 30], [68, 42]]) { try { thumb(ty, tw, th); } catch (e) { /* bỏ qua */ } }
  return {
    frame, resize, project: (xpx, ypx, zM, st) => project(xpx / PX, (st.GROUND_PX - ypx) / PX, zM || 0), anchors, thumb,
    preload: (i) => loadBiome(i), ready: (i) => !!(skyCache[BIOMES[i].key] && skyCache[BIOMES[i].key].ready),
    snapshot: (ctx) => { try { ctx.drawImage(renderer.domElement, 0, 0, W, H); } catch (e) { /* bỏ qua */ } },
    BIOMES, info: () => ({ calls: renderer.info.render.calls, tris: renderer.info.render.triangles, geo: renderer.info.memory.geometries, tex: renderer.info.memory.textures })
  };
}
