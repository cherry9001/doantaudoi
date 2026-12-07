/* =========================================================================
   Zombie Về Đích — herosharp.js: 2 vị thần (Vua Biển Cả, Thần Sấm) rõ nét hơn trên màn 1080×1920.
   Đo trong game: mặt thần chỉ cao ~70–110 px, ảnh vân được lấy ở tầng mipmap 2–4 (1 điểm ảnh = 4–16 texel) → ảnh vân
   đã thừa độ phân giải, tăng ảnh vân không giúp gì. Cái làm mờ là:
     · lọc mipmap 3 tuyến làm nhoè thêm 1 tầng → làm nét NGAY TRONG ẢNH VÂN của thần: ngoại suy giữa 2 tầng mipmap
       c = t(L) + s·(t(L) − t(L+1)) trên màu (theo độ sáng cảm nhận), vân nổi và độ trong của sợi tóc / râu;
       s = 1,4 cho mặt / tóc (chỗ mắt nhìn); giáp nhẹ hơn (vảy vua 0,6; giáp, búa thần 0,35; lưới xích 0,2; râu vua 0,6; áo choàng 0)
       vì hoạ tiết dày trên giáp lấp lánh khi chuyển động. Lọc tuyến tính trên ảnh vân đã lọc trước: không đụng mép bóng,
       khử răng cưa MSAA, vật khác hay hiệu ứng phủ lên thần (số liệu từng vật liệu đặt ở world3d.js),
       + LOD bias âm nhẹ (giáp −0,15…−0,3; tóc −0,2; da −0,1) + lọc dị hướng tối đa,
     · ánh sáng phẳng (ánh trời + nâng sáng) không tạo khối → đèn chính + đèn viền RIÊNG cho 2 vị thần, tính trong shader
       của chính thần (không thêm đèn vào cảnh nên vật khác không đổi, không dịch lại shader cảnh),
     · giáp kim loại loang → vân nổi giáp ×1,3, độ nhám kim loại ×0,8–0,9 (phản chiếu gọn, chạm khắc rõ),
     · mép tóc Thần Sấm lởm chởm → alpha-to-coverage (khử răng cưa theo MSAA); tóc / râu vua giữ cắt alpha (tóc vua dày,
       alpha-to-coverage làm mép sợi lấp lánh khi chuyển động).
   Không có lượt vẽ thêm, không chép màn hình (bản 1 làm nét trên màn hình bị bỏ: mất khử răng cưa ở mép, viền tối, lấp lánh,
   làm nét lây sang vật đứng trước, và buộc giải MSAA cả khung): chỉ thêm 1 lần đọc ảnh vân cho màu / vân nổi trên điểm ảnh của thần.
   Giới hạn độ mạnh theo phép đo nhấp nháy 24 khung liên tiếp (sai phân bậc 2 theo thời gian / độ dốc ≤ 1,25×, p99 ≤ 2× so với tắt hết).
   Dùng: const hs = createHeroSharp(THREE, renderer);
         hs.patch(VT.seaking.scene, 'king', { tênVậtLiệu: { lod, sh, a2c } }); hs.patch(VT.thundergod.scene, 'god', {...});   // 1 lần
         hs.patch(bản sao thần, 'god', {...})   // vật liệu chép riêng sau đó (búa) — vật liệu đã vá thì bỏ qua
         mỗi khung, trước renderer.render: hs.look(biomeKey, flash)
   ========================================================================= */
export function createHeroSharp(THREE, renderer) {
  const maxA = Math.max(1, Math.min(16, renderer.capabilities.getMaxAnisotropy() || 1));
  const SC = THREE.ShaderChunk;
  const mk = () => ({
    uHB: { value: 1 },                                                        // hệ số chung cho LOD bias từng vật liệu (âm = tầng mipmap mịn hơn)
    uSh: { value: 1 },                                                        // hệ số chung độ làm nét ảnh vân
    uKeyDir: { value: new THREE.Vector3(-0.5, 0.45, 0.74).normalize() },        // đèn chính: trước-trái-trên (hệ máy quay)
    uKeyCol: { value: new THREE.Color(0, 0, 0) },
    uRimDir: { value: new THREE.Vector3(0.62, 0.42, -0.66).normalize() },       // đèn viền: sau-phải-trên
    uRimCol: { value: new THREE.Color(0, 0, 0) },
    uRimF: { value: 0 },                                                      // viền Fresnel (tách bóng khỏi nền)
    uNB: { value: 1.3 },                                                      // vân nổi giáp kim loại ×
    uKeyS: { value: 0.35 },                                                   // ánh bóng đèn riêng trên da / tóc / vải (kim loại = 1)
    uRimD: { value: 0.3 },                                                    // phần khuếch tán của đèn viền (tóc không bạc màu)
    uRoughK: { value: 1 },                                                    // hệ số độ nhám kim loại
    uAmb: { value: 1 }                                                        // ánh trời khuếch tán
  });
  const UU = { king: mk(), god: mk() };
  const alphaMats = [], done = new WeakSet(), mats = [];
  // đọc ảnh vân có làm nét: ngoại suy tầng L so với tầng L+1 (thô hơn 2×) — tăng đúng dải chi tiết mà màn hình còn thấy.
  // Màu làm theo căn bậc 2 (gần độ sáng cảm nhận, chi tiết tối cũng rõ), chênh lệch bị chặn ±0,16 (không loé ở mép đảo UV);
  // kênh alpha (sợi tóc / râu) làm nét tuyến tính.
  const FN = `
    vec4 hsCol( sampler2D t, vec2 uv, float b, float s ) {
      vec4 a = texture2D( t, uv, b );
      if ( s <= 0.0 ) return a;
      vec4 c = texture2D( t, uv, b + 1.0 );
      vec3 ga = sqrt( max( a.rgb, 0.0 ) ), gc = sqrt( max( c.rgb, 0.0 ) );
      vec3 g = max( ga + clamp( s * ( ga - gc ), -0.16, 0.16 ), 0.0 );
      return vec4( g * g, clamp( a.a + s * ( a.a - c.a ), 0.0, 1.0 ) );
    }
    vec4 hsNrm( sampler2D t, vec2 uv, float b, float s ) {
      vec4 a = texture2D( t, uv, b );
      if ( s <= 0.0 ) return a;
      return a + s * ( a - texture2D( t, uv, b + 1.0 ) );
    }`;
  function frag(src) {
    const HB = 'uHB * uHBk';
    let s = src.replace('#include <common>', '#include <common>\nuniform float uHBk, uHB, uShk, uSh, uMetK, uRimF, uRimD, uAmb, uRoughK, uNB, uKeyS; uniform vec3 uKeyDir, uKeyCol, uRimDir, uRimCol;' + FN);
    s = s.replace('#include <map_fragment>', SC.map_fragment.split('texture2D( map, vMapUv )').join('hsCol( map, vMapUv, ' + HB + ', uSh * uShk )'));
    s = s.replace('#include <normal_fragment_maps>', SC.normal_fragment_maps.split('texture2D( normalMap, vNormalMapUv )').join('hsNrm( normalMap, vNormalMapUv, ' + HB + ', 0.6 * uSh * uShk )'));
    for (const [chunk, call] of [['roughnessmap', 'texture2D( roughnessMap, vRoughnessMapUv )'], ['metalnessmap', 'texture2D( metalnessMap, vMetalnessMapUv )'], ['emissivemap', 'texture2D( emissiveMap, vEmissiveMapUv )']]) {
      s = s.replace('#include <' + chunk + '_fragment>', SC[chunk + '_fragment'].split(call).join(call.replace(' )', ', ' + HB + ' )')));
    }
    s = s.replace('#include <normal_fragment_begin>', 'roughnessFactor *= mix( 1.0, uRoughK, smoothstep( 0.4, 0.8, metalnessFactor ) * uMetK );\n#include <normal_fragment_begin>');   // kim loại bóng hơn: phản chiếu gọn, không loang
    s = s.split('mapN.xy *= normalScale;').join('mapN.xy *= normalScale * mix( 1.0, uNB, smoothstep( 0.3, 0.7, metalnessFactor ) * uMetK );');   // vân nổi đậm hơn chỉ trên giáp kim loại
    s = s.replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\niblIrradiance *= uAmb;');
    s = s.replace('#include <lights_fragment_begin>', `#include <lights_fragment_begin>
      {
        IncidentLight hk; hk.visible = true;
        float hm = smoothstep( 0.3, 0.7, metalnessFactor );
        hk.color = uKeyCol; hk.direction = uKeyDir;
        ReflectedLight hr = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
        RE_Direct( hk, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, hr );
        reflectedLight.directDiffuse += hr.directDiffuse; reflectedLight.directSpecular += hr.directSpecular * mix( uKeyS, 1.0, hm );   // đèn chính: da không bóng nhẫy
        hk.color = uRimCol; hk.direction = uRimDir; hr = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
        RE_Direct( hk, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, hr );
        reflectedLight.directSpecular += hr.directSpecular * mix( uKeyS, 1.0, hm ); reflectedLight.directDiffuse += hr.directDiffuse * uRimD;   // đèn viền: chủ yếu ánh bóng mép
        float hf = 1.0 - saturate( dot( geometryNormal, geometryViewDir ) );
        totalEmissiveRadiance += uRimCol * uRimF * hf * hf * hf * smoothstep( -0.05, 0.6, dot( geometryNormal, uRimDir ) ) * ( 0.12 + 0.6 * diffuseColor.rgb );
      }`);
    return s;
  }
  // vá vật liệu 1 vị thần (vật liệu dùng chung cho mọi bản sao): lọc dị hướng, làm nét ảnh vân, shader đèn riêng.
  // cfg[tên vật liệu] = { lod: LOD bias, sh: độ làm nét ảnh vân, a2c: false = không alpha-to-coverage, met: 0 = giữ độ nhám /
  // vân nổi kim loại như cũ }; cfg['*'] = mặc định
  // cho vật liệu không ghi riêng (thiếu → DEF)
  const DEF = { lod: -0.3, sh: 0.6, met: 1 };
  function patch(root, kind, cfg) {
    const U = UU[kind];
    if (root) root.traverse(n => {
      if (!n.isMesh || !n.material) return;
      (Array.isArray(n.material) ? n.material : [n.material]).forEach(m => {
        if (done.has(m)) return; done.add(m);
        for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap', 'aoMap']) if (m[k]) m[k].anisotropy = maxA;
        const c = Object.assign({}, DEF, cfg && cfg['*'], cfg && cfg[m.name]), mu = { uHBk: { value: c.lod }, uShk: { value: c.sh }, uMetK: { value: c.met } };
        if (m.alphaTest > 0 && c.a2c !== false) { alphaMats.push(m); m.alphaToCoverage = true; }   // tóc: mép sợi khử răng cưa theo MSAA (a2c: false = giữ cắt alpha)
        if (!m.isMeshStandardMaterial) return;
        mats.push({ name: m.name, kind, c, u: mu, m });   // cho công cụ kiểm thử (bật / tắt từng phần)
        const prev = m.onBeforeCompile, prevKey = m.customProgramCacheKey;
        m.onBeforeCompile = function (sh, r) {
          prev.call(this, sh, r);
          Object.assign(sh.uniforms, U);
          sh.uniforms.uHBk = mu.uHBk; sh.uniforms.uShk = mu.uShk; sh.uniforms.uMetK = mu.uMetK;
          sh.fragmentShader = frag(sh.fragmentShader);
        };
        m.customProgramCacheKey = function () { return prevKey.call(this) + '|zvd-hs2-' + kind; };
        m.needsUpdate = true;
      });
    });
  }
  // ánh sáng riêng theo cảnh (tuyến tính); đèn chính ấm theo màu nắng, đèn viền theo màu trời; kd = hướng đèn chính riêng
  const LOOK = {
    nightcity: { key: 0.7, keyC: 0xdfe6ff, kd: [-0.86, 0.38, 0.34], rim: 1.6, rimC: 0xa9c4ff, rimF: 0.22, amb: 1 },
    sunset: { key: 1.0, keyC: 0xffe2c8, rim: 1.6, rimC: 0xffb070, rimF: 0.20, amb: 1 },
    beach: { key: 0.7, keyC: 0xfff4e6, rim: 1.2, rimC: 0xd8ecff, rimF: 0.14, amb: 1 },
    oldtown: { key: 0.9, keyC: 0xffe6cc, rim: 1.5, rimC: 0xffc890, rimF: 0.20, amb: 1 },
    cityday: { key: 0.7, keyC: 0xfff4e6, rim: 1.2, rimC: 0xe0ecff, rimF: 0.14, amb: 1 },
    field: { key: 0.9, keyC: 0xffe6c4, rim: 1.4, rimC: 0xffd090, rimF: 0.18, amb: 1 }
  };
  const KD0 = [-0.5, 0.45, 0.74];
  const KIND = { king: { key: 1.3, rim: 1, rimF: 1, rough: 0.9, rimD: 0.3 }, god: { key: 1.2, rim: 1, rimF: 1, rough: 0.8, rimD: 0.3 } };
  const tc = new THREE.Color();
  function look(key, flash) {
    const L = LOOK[key] || LOOK.beach, kd = L.kd || KD0;
    for (const kind in UU) {
      const U = UU[kind], K = KIND[kind];
      U.uKeyDir.value.set(kd[0], kd[1], kd[2]).normalize();
      U.uKeyCol.value.setHex(L.keyC).multiplyScalar(L.key * K.key);
      U.uRimCol.value.copy(tc.setHex(L.rimC)).multiplyScalar(L.rim * K.rim + (flash || 0) * 1.5);
      U.uRimF.value = L.rimF * K.rimF; U.uAmb.value = L.amb; U.uRoughK.value = K.rough; U.uRimD.value = K.rimD;
    }
  }

  function setA2C(on) { for (const m of alphaMats) { if (m.alphaToCoverage !== !!on) { m.alphaToCoverage = !!on; m.needsUpdate = true; } } }
  function setNrm(on) { for (const k in UU) { const U = UU[k]; if (U.nb0 === undefined) U.nb0 = U.uNB.value; U.uNB.value = on ? U.nb0 : 1; } }
  return { patch, look, setNrm, setA2C, U: UU, LOOK, KIND, mats, R: renderer };   // U … R: móc cho công cụ kiểm thử
}
