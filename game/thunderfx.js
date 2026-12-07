/* =========================================================================
   Zombie Về Đích — thunderfx.js: điện bò quanh Thần Sấm + mắt phát sáng xanh băng.   [thần sấm v5]
   - Tia điện = dải băng hướng về máy quay, bẻ khúc ngẫu nhiên TRONG SHADER (24 lần/giây), không dựng lại hình mỗi khung:
     mỗi khung chỉ chép ~24 cặp toạ độ xương vào uniform. Mỗi dải có LÕI trắng mảnh + QUẦNG xanh mềm (1 lượt vẽ, cộng màu)
     nên nhìn như điện thật đang nổ lách tách chứ không phải nét vẽ.
   - Điện chạy dọc cánh tay giơ búa, nhảy giữa các góc đầu búa (cả 2 đầu tia đều có thể lệch theo khung búa), bò quanh nắm
     tay trái, ngực → vai.
   - Tia điện mờ dần dưới mặt mây (clipY) cho khỏi bò lên mặt mây.
   - Mắt: 2 đốm sáng xanh (trộn thường, CÓ kiểm tra chiều sâu) bám 2 nút TG_EyeL / TG_EyeR trước tròng mắt, tắt dần theo cường độ.
   - Búa: viền búa loé xanh khi vung búa giáng sét; lúc giơ búa chỉ hơi ánh xanh (búa thép rèn vẫn rõ chạm khắc).
   Dùng: const fx = createThunderFx(THREE, glowTexture); const g = fx.make(heroObject3D); scene.add(g.group);
         mỗi khung: g.update(t, camera, scaleWorld, intensity 0..1.5, clipY, strikeTime (giây, -1 = không vung)); ẩn: g.hide().
   ========================================================================= */
const NA = 24;          // số tia điện mỗi thần
const SEG = 12;         // số khúc mỗi tia

// tia: [xương đầu, xương cuối, biên độ bẻ khúc (theo độ dài), lệch đầu cuối (hệ toạ độ xương cuối), lệch đầu đầu (hệ xương đầu)]
const ARCS = [
  // cánh tay phải giơ búa: dọc tay + từ nắm tay lên đầu búa
  ['TG_hand_r', 'HammerHead', 0.22], ['HammerHead', 'HammerTop', 0.3], ['TG_lowerarm_r', 'TG_hand_r', 0.18],
  ['TG_upperarm_r', 'TG_lowerarm_r', 0.18], ['TG_spine_03', 'TG_upperarm_r', 0.22], ['TG_hand_r', 'TG_lowerarm_r', 0.26, [0.06, 0, 0.04]],
  ['TG_upperarm_r', 'TG_hand_r', 0.12], ['TG_lowerarm_r', 'TG_upperarm_r', 0.24, [0.05, 0, 0.05]],
  // đầu búa: tia nhảy giữa các góc + phóng lên trời
  ['HammerHead', 'HammerHead', 0.35, [0.3, 0.12, 0.08], [-0.3, -0.1, -0.06]], ['HammerHead', 'HammerHead', 0.35, [-0.32, 0.14, -0.07], [0.28, -0.12, 0.07]],
  ['HammerHead', 'HammerHead', 0.4, [0.36, 0.02, -0.1], [0.05, 0.16, 0.1]], ['HammerHead', 'HammerHead', 0.4, [-0.36, 0.0, 0.1], [-0.02, -0.16, -0.1]],
  ['HammerTop', 'HammerTop', 0.45, [0.12, 0.42, 0.06]], ['HammerTop', 'HammerTop', 0.45, [-0.16, 0.36, -0.05]], ['HammerTop', 'HammerTop', 0.5, [0.02, 0.55, 0.1]],
  ['HammerTop', 'TG_lowerarm_r', 0.2],
  // ngực → vai trái, cánh tay trái + nắm tay trái
  ['TG_spine_03', 'TG_upperarm_l', 0.22], ['TG_upperarm_l', 'TG_lowerarm_l', 0.18], ['TG_lowerarm_l', 'TG_hand_l', 0.18],
  ['TG_upperarm_l', 'TG_hand_l', 0.14], ['TG_hand_l', 'TG_hand_l', 0.45, [0.1, 0.16, 0.05], [-0.06, -0.04, 0.0]], ['TG_hand_l', 'TG_hand_l', 0.45, [-0.12, 0.12, -0.05], [0.05, -0.05, 0.02]],
  ['TG_spine_03', 'TG_lowerarm_l', 0.24], ['TG_spine_03', 'TG_spine_02', 0.3, [0.12, 0, 0.12], [-0.12, 0.05, 0.1]]
];

export function createThunderFx(THREE, glowTex) {
  // hình dùng chung: NA tia × (SEG+1) điểm × 2 mép
  const geo = new THREE.BufferGeometry();
  const nV = NA * (SEG + 1) * 2, arc = new Float32Array(nV), tt = new Float32Array(nV), side = new Float32Array(nV), idx = [];
  let v = 0;
  for (let a = 0; a < NA; a += 1) {
    for (let k = 0; k <= SEG; k += 1) for (const s of [-1, 1]) { arc[v] = a; tt[v] = k / SEG; side[v] = s; v += 1; }
    const b = a * (SEG + 1) * 2;
    for (let k = 0; k < SEG; k += 1) { const i = b + k * 2; idx.push(i, i + 1, i + 2, i + 1, i + 3, i + 2); }
  }
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(nV * 3), 3));
  geo.setAttribute('aArc', new THREE.BufferAttribute(arc, 1)); geo.setAttribute('aT', new THREE.BufferAttribute(tt, 1)); geo.setAttribute('aSide', new THREE.BufferAttribute(side, 1));
  geo.setIndex(idx);
  const vs = `
    uniform vec3 uA[${NA}]; uniform vec3 uB[${NA}]; uniform float uAmp[${NA}]; uniform float uTime, uWidth, uPull, uInt, uClip, uFade;
    attribute float aArc, aT, aSide; varying float vA, vE, vC;
    float h(float n) { return fract(sin(n) * 43758.5453); }
    void main() {
      int i = int(aArc + 0.5); vec3 A = uA[i], B = uB[i], d = B - A; float L = max(length(d), 1e-3);
      float st = floor(uTime * 24.0 + aArc * 3.7);
      vec3 up = abs(d.y / L) > 0.9 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0);
      vec3 p1 = normalize(cross(d, up)), p2 = normalize(cross(d, p1));
      float k = floor(aT * ${SEG}.0 + 0.5), env = sin(3.14159 * aT);
      float o1 = (h(k * 13.1 + st * 7.7 + aArc * 3.3) - 0.5) + 0.5 * (h(k * 5.7 + st * 1.3 + aArc) - 0.5);
      float o2 = (h(k * 9.3 + st * 3.1 + aArc * 1.7) - 0.5);
      vec3 P = A + d * aT + (p1 * o1 + p2 * o2) * uAmp[i] * L * env;
      vec4 mv = modelViewMatrix * vec4(P, 1.0);
      vec4 a2 = modelViewMatrix * vec4(A, 1.0), b2 = modelViewMatrix * vec4(B, 1.0);
      vec2 dir = b2.xy - a2.xy; dir = length(dir) > 1e-4 ? normalize(dir) : vec2(1.0, 0.0);
      mv.xy += vec2(-dir.y, dir.x) * aSide * uWidth * (0.6 + 0.4 * env);
      mv.z += uPull;
      gl_Position = projectionMatrix * mv;
      float on = step(0.42 - 0.3 * min(uInt, 1.0), h(st * 0.37 + aArc * 11.0));      // tia chớp tắt ngẫu nhiên, mạnh thì nhiều tia hơn
      vA = on * uInt * smoothstep(uClip - uFade, uClip + uFade, P.y); vE = aSide;      // mờ dần dưới mặt mây
      vC = 0.75 + 0.5 * h(st * 1.7 + aArc * 5.0);                                      // mỗi lần nổ sáng khác nhau
    }`;
  const fs = `
    uniform vec3 uCol; varying float vA, vE, vC;
    void main() {
      float d = abs(vE);
      float core = 1.0 - smoothstep(0.06, 0.26, d);            // lõi trắng mảnh
      float halo = pow(1.0 - d, 2.2);                           // quầng xanh mềm
      vec3 c = uCol * halo * 0.55 + vec3(0.92, 0.97, 1.0) * core * 1.15;
      gl_FragColor = vec4(c * vA * vC, 1.0);
    }`;

  function make(hero) {
    const bones = {}; hero.traverse(n => { bones[n.name] = n; });
    const B = name => bones[name] || bones[name.replace(/ /g, '_')];
    const V3 = (o) => (o ? new THREE.Vector3(o[0], o[1], o[2]) : null);
    const list = ARCS.map(([a, b, amp, offB, offA]) => ({ a: B(a), b: B(b), amp, offB: V3(offB), offA: V3(offA) })).filter(x => x.a && x.b);
    const uA = [], uB = [], uAmp = [];
    for (let i = 0; i < NA; i += 1) { uA.push(new THREE.Vector3()); uB.push(new THREE.Vector3()); uAmp.push(list[i] ? list[i].amp : 0); }
    const mat = new THREE.ShaderMaterial({
      uniforms: { uA: { value: uA }, uB: { value: uB }, uAmp: { value: uAmp }, uTime: { value: 0 }, uWidth: { value: 0.05 }, uPull: { value: 0.6 }, uInt: { value: 0 }, uClip: { value: -1e4 }, uFade: { value: 1 }, uCol: { value: new THREE.Color(0.38, 0.62, 1.0) } },
      vertexShader: vs, fragmentShader: fs, transparent: true, depthWrite: false, depthTest: true, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false
    });
    const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; mesh.renderOrder = 22;
    // tròng sáng xanh: trộn thường (không cộng màu) nên dưới nắng vẫn là 2 mắt XANH, không thành 2 đốm trắng
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x4f9dff, map: glowTex, transparent: true, opacity: 0.9, depthWrite: false, depthTest: true, toneMapped: false });
    const quad = new THREE.PlaneGeometry(1, 1);
    const eyes = [B('TG_EyeL'), B('TG_EyeR')].filter(Boolean).map(n => { const m = new THREE.Mesh(quad, eyeMat); m.frustumCulled = false; m.renderOrder = 23; m.userData.n = n; return m; });
    const group = new THREE.Group(); group.add(mesh); eyes.forEach(e => group.add(e)); group.visible = false;
    // búa: vật liệu riêng + viền sáng xanh (fresnel) khi giáng sét
    const rim = { value: 0 }; let ham = null; hero.traverse(n => { if (ham) return; if (n.name === 'Mjolnir') ham = n; });
    if (ham) ham.traverse(n => {
      if (!n.isMesh || !n.material) return;
      const m = n.material.clone(); m.customProgramCacheKey = () => 'mjolnir-rim';
      m.onBeforeCompile = sh => { sh.uniforms.uRim = rim;
        sh.fragmentShader = 'uniform float uRim;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>',
          '#include <emissivemap_fragment>\n  { float fr = 1.0 - abs(dot(normalize(normal), normalize(vViewPosition))); totalEmissiveRadiance += vec3(0.37, 0.69, 1.0) * uRim * (0.15 + 1.6 * fr * fr * fr); }'); };
      n.material = m;
    });
    const tmp = new THREE.Vector3(), tq = new THREE.Quaternion(), toCam = new THREE.Vector3();
    return {
      group,
      update(t, cam, sw, inten, clipY, strikeT) {
        group.visible = true;
        mat.uniforms.uTime.value = t; mat.uniforms.uInt.value = inten;
        mat.uniforms.uClip.value = clipY === undefined ? -1e4 : clipY; mat.uniforms.uFade.value = 0.06 * sw;
        const sp = strikeT >= 0 ? Math.exp(-(((strikeT - 0.7) / 0.28) ** 2)) : 0; rim.value = Math.min(1, inten) * 0.1 + 1.5 * sp;
        mat.uniforms.uWidth.value = 0.022 * sw * (1 + 0.5 * Math.min(1, inten)); mat.uniforms.uPull.value = 0.12 * sw;
        list.forEach((x, i) => {
          x.a.getWorldPosition(uA[i]); x.b.getWorldPosition(uB[i]);
          if (x.offB) { x.b.getWorldQuaternion(tq); tmp.copy(x.offB).multiplyScalar(sw * 0.55).applyQuaternion(tq); uB[i].add(tmp); }
          if (x.offA) { x.a.getWorldQuaternion(tq); tmp.copy(x.offA).multiplyScalar(sw * 0.55).applyQuaternion(tq); uA[i].add(tmp); }
        });
        // mắt sáng: đốm sáng bám nút mắt, kéo về phía máy quay một chút cho khỏi chìm vào mặt
        const pulse = 0.75 + 0.25 * Math.sin(t * 5.3) * Math.sin(t * 2.1 + 1);
        eyes.forEach(e => {
          e.userData.n.getWorldPosition(e.position); toCam.copy(cam.position).sub(e.position).normalize();
          e.position.addScaledVector(toCam, 0.03 * sw); e.quaternion.copy(cam.quaternion);
          e.scale.setScalar(sw * (0.02 + 0.006 * Math.min(1, inten)) * (0.9 + 0.2 * pulse));
        });
        eyeMat.opacity = Math.min(1, 0.55 + 0.3 * pulse * Math.max(0.6, Math.min(1, inten))) * Math.min(1, Math.max(0, inten) / 0.75);   // tắt dần cùng cường độ
      },
      hide() { group.visible = false; rim.value = 0; }
    };
  }
  return { make };
}
