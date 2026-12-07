/* =========================================================================
   Zombie Về Đích — clouds-photo.js: DẢI MÂY DÀI ẢNH THẬT dưới chân Thần Sấm (thay mây bông vẽ canvas).
   - Mây cắt từ ảnh chụp thật (Wikimedia Commons CC0 / PD / CC BY — assets/NGUON.txt): tách trời xanh bằng GrabCut + matting
     màu đã biết, gỡ màu trời ở mép (không viền xanh), lưu độ sáng + alpha → atlas xám 2048×4592 (assets/tex/clouds_atlas.webp):
     · 3 DẢI MÂY DÀI nguyên vẹn (S1–S3, cả bề ngang ảnh gốc: mây tích nối dài thành dải, đỉnh súp lơ cao thấp khác nhau,
       dưới viền là thân mây đặc) — từ 2 ảnh dải mây tích tháp Gåseberg + 1 ảnh dải mây tích dài Torreblanca;
     · 4 đám mây nguyên (M1–M4, dùng ruột làm lõi che thân thần) + 11 đỉnh mây (C1–C11) + 4 đụn nhỏ (P1–P4).
   - [băng mây dài] Mọi thần (1–4) đứng trong CÙNG 1 dải mây dài liền mạch (không còn mỗi thần 1 cụm):
     · thềm trước: dải mây thấp nối từ chỗ thần ngoài cùng bên trái sang phải, chạy khỏi mép phải màn; đỉnh lượn sóng ngang hông thần
       (ghép 3 cửa sổ cắt từ 3 dải ảnh, 2 đầu mỗi đoạn gặm theo chính đụn mây của ảnh + nhiễu → chỗ nối không thấy, đầu trái dải
       thu tròn thành đầu đám mây thật);
     · chân dải: đụn mây sát đất loe ra trước, tan thành sương chỗ chạm mặt đường;
     · tường mây phía sau MỌI thần: tháp mây cao thấp khác nhau, càng sang phải càng lùi sâu (xa dần, mờ dần theo không khí)
       → dải mây nối dài ra xa khỏi mép phải màn;
     · mây vụn lơ lửng trên dải (xa sau, bên phải); mỗi thần thêm 1 lõi đặc ngay trước thân (hông → đất, che kín từ hông xuống)
       + 1 đụn trồi trước eo; tháp mây sau thần ô 1 bắt đầu NẤP sau thân thần (đầu tháp không bao giờ lộ thành cột mờ).
     · Nhiều thần / VIP: đầu trái dải dời sang trái đủ che thần đứng xa nhất, tường mây sau nhô thêm tháp, dải cao hơn chút.
     · Thần tới lần đầu: cả dải trồi lên + MỌC dần (theo ngưỡng độ dày: ruột dày hiện trước, mép mỏng sau — không mờ đều cả tấm,
       không thấy các lớp chồng xuyên nhau); mỗi thần mới: lõi đặc ngay khi thần bắt đầu trồi, lõi + đụn eo trồi theo g.k.
     · Hết thần (mọi thần cùng rời đi): cả dải CHÌM theo thần chìm ít nhất (đỉnh dải luôn trên hông mọi thần), lớp trước thần + lõi
       giữ đặc tới khi bão gần tắt (th.a ≈ 0,1) → từ lúc rời đi tới lúc thần biến mất không khung nào lộ thần từ hông xuống;
       tháp mây sau + mây vụn tan sớm hơn (từ mép vào). Dải trượt theo thần (neo lerp y như world3d dời thần), không trượt trước.
     · Đuôi trái: Vua Biển Cả tới (st.ocean.a > 0, ngay khung đầu) là đuôi rút về + tan trong 0,3 s, trước khi sóng kịp dâng.
   - Tô lại ánh sáng theo cảnh trong shader: phần nắng = màu mặt trời, phần râm = màu trời (pha ánh trời HDR của chính cảnh);
     ngược sáng (hoàng hôn, bình minh) mép mỏng rực viền vàng; đêm phố = mây giông xám xanh, nửa dưới rực ánh đèn phố (Thượng Hải
     hồng tím, phố cổ vàng cam) theo chính đụn mây — cả mép mỏng (không viền tối), đỉnh mịn (bớt tăng chi tiết trên cao); đuôi +
     chân dải sát mặt đường ban đêm = sương ánh đèn: đáy tan mềm, hơi trong (không thành đống đất / bồ hóng); theo đèn nắng / ánh trời / phơi sáng THẬT của cảnh mỗi khung (tối theo cơn giông, sáng theo chớp);
     cảnh mới chưa có bảng LIGHT tự suy ra từ đèn nắng + SH. Mây xa pha dần màu trời (không khí).
   - Chớp sét: sáng trong lòng mây của ĐÚNG thần vừa giáng (đèn điểm trong lõi dải mây đó) + rực dọc đường tia;
     vai sáng mềm → không bao giờ thành mảng trắng phẳng cháy sáng.
   - Cuồn cuộn: méo UV theo nhiễu trôi lên chậm + từng mảnh phồng / xẹp nhẹ, trôi ngang chậm — tính trong shader, không dựng lại hình.
   - Nạp xong thì đẩy ảnh lên GPU + dựng sẵn shader (compileAsync) TRƯỚC khi dùng → quà Thần Sấm đầu tiên không khựng thêm.
   - Nhẹ GPU: điểm ngoài khối mây (alpha mip thô = 0) bỏ ngay trước mọi lần đọc nhiễu; gặm mép / sương chân chỉ tính ở vùng cần.
     Đạo hàm UV / mức mip tính 1 lần ở đầu shader, mọi lần đọc ảnh trong nhánh dùng textureLod / textureGrad → đúng trên mọi GPU
     (cả ANGLE D3D11 trên Windows của streamer).
   - 2 InstancedMesh (≤ 34 mảnh) = 2 lượt vẽ cho cả dải + 4 thần (mảnh xa renderOrder 3.3: trước bụi nước biển 3.4 / 3.5;
     mảnh gần 3.95: sau bụi nước, trước khói thiên thạch 4; hào quang thần 3.35 do world3d đặt — dòng [mây ảnh thật]);
     sắp xa → gần trên CPU mỗi khung (mảng cấp sẵn, không cấp phát).
   world3d.js gọi: createPhotoClouds(THREE, { base, parent, renderer, cam, scene, sun }) → Promise<{ begin(), bank(p, o), end(o), zap(from, to, slot) }>
   (tải atlas song song, chưa xong thì thần dùng mây vẽ cũ; xong thì bank() tự gỡ mây cũ của thần đó, makeCloudBank() không dựng nữa).
   bank() chỉ ghi nhận thần (chỗ đứng, cỡ, chiều cao o.ht, g.k, đang rời đi?); mọi mảnh dựng trong end() (biết th.a + độ chìm chung).
   ========================================================================= */

// mảnh trong atlas: u0, v0, u1, v1 (toạ độ GL, v từ dưới lên), tỉ lệ rộng/cao ô, hướng nắng trong ảnh gốc (L / R / F = chính diện),
// ct / cb = mép trên / dưới phần ĐẶC (phần chiều cao ô, tính từ trên); gx / gt = (mây nguyên) chỗ thung lũng viền + điểm thấp nhất
const PARTS = {
  M1: [0.00000, 0.86063, 0.50000, 1.00000, 1.6000, 'F', 0.361, 0.986, 0.370, 0.302],
  M2: [0.50000, 0.86063, 1.00000, 1.00000, 1.6000, 'F', 0.184, 0.986, 0.400, 0.161],
  M3: [0.00000, 0.72125, 0.50000, 0.86063, 1.6000, 'L', 0.212, 0.986, 0.400, 0.183],
  M4: [0.50000, 0.72125, 1.00000, 0.86063, 1.6000, 'F', 0.300, 0.986, 0.598, 0.442],
  C1: [0.00000, 0.65854, 0.28125, 0.72125, 2.0000, 'F', 0.331, 0.794, 0.500, 0.321],
  C2: [0.28125, 0.65854, 0.56250, 0.72125, 2.0000, 'F', 0.414, 0.760, 0.500, 0.375],
  C3: [0.56250, 0.65854, 0.84375, 0.72125, 2.0000, 'R', 0.229, 0.663, 0.500, 0.205],
  P1: [0.84375, 0.65854, 1.00000, 0.72125, 1.1111, 'R', 0.288, 0.684, 0.500, 0.276],
  C4: [0.00000, 0.59582, 0.28125, 0.65854, 2.0000, 'R', 0.240, 0.715, 0.500, 0.271],
  C5: [0.28125, 0.59582, 0.56250, 0.65854, 2.0000, 'L', 0.267, 0.649, 0.500, 0.208],
  C6: [0.56250, 0.59582, 0.84375, 0.65854, 2.0000, 'R', 0.226, 0.681, 0.500, 0.276],
  P2: [0.84375, 0.59582, 1.00000, 0.65854, 1.1111, 'L', 0.068, 0.753, 0.500, 0.080],
  C7: [0.00000, 0.53310, 0.28125, 0.59582, 2.0000, 'F', 0.330, 0.729, 0.500, 0.323],
  C8: [0.28125, 0.53310, 0.56250, 0.59582, 2.0000, 'F', 0.299, 0.753, 0.500, 0.358],
  C9: [0.56250, 0.53310, 0.84375, 0.59582, 2.0000, 'F', 0.538, 0.795, 0.500, 1.000],
  P3: [0.84375, 0.53310, 1.00000, 0.59582, 1.1111, 'L', 0.364, 0.465, 0.500, 0.410],
  C10: [0.00000, 0.47038, 0.28125, 0.53310, 2.0000, 'F', 0.160, 0.705, 0.500, 0.149],
  C11: [0.28125, 0.47038, 0.56250, 0.53310, 2.0000, 'F', 0.199, 0.757, 0.500, 0.198],
  P4: [0.56250, 0.47038, 0.71875, 0.53310, 1.1111, 'F', 0.431, 0.729, 0.500, 0.490],
  S1: [0.00000, 0.27526, 1.00000, 0.47038, 2.2857, 'R', 0.425, 0.994, 0.500, 0.301],
  S2: [0.00000, 0.13589, 1.00000, 0.27526, 3.2000, 'R', 0.308, 0.992, 0.500, 0.339],
  S3: [0.00000, 0.00000, 1.00000, 0.13589, 3.2821, 'F', 0.160, 0.804, 0.500, 0.253],
};
// [băng mây dài] đường viền trên của 3 dải dài: 33 mẫu đều theo bề ngang (phần chiều cao ô, tính từ trên; 2 đầu = mép tan)
const PROF = {
  S1: [1.000, 0.513, 0.510, 0.503, 0.518, 0.527, 0.523, 0.481, 0.425, 0.482, 0.456, 0.485, 0.490, 0.365, 0.356, 0.279, 0.250, 0.305, 0.260, 0.176, 0.084, 0.030, 0.031, 0.086, 0.106, 0.096, 0.124, 0.103, 0.158, 0.214, 0.234, 0.145, 1.000],
  S2: [1.000, 0.908, 0.883, 0.830, 0.831, 0.838, 0.566, 0.328, 0.256, 0.269, 0.270, 0.338, 0.306, 0.300, 0.361, 0.459, 0.436, 0.419, 0.177, 0.173, 0.119, 0.100, 0.047, 0.042, 0.109, 0.111, 0.120, 0.303, 0.464, 0.411, 0.464, 0.431, 1.000],
  S3: [1.000, 0.298, 0.324, 0.304, 0.282, 0.272, 0.349, 0.218, 0.188, 0.139, 0.127, 0.075, 0.144, 0.176, 0.131, 0.099, 0.136, 0.048, 0.054, 0.037, 0.069, 0.115, 0.196, 0.264, 0.274, 0.311, 0.311, 0.274, 0.285, 0.312, 0.353, 0.351, 1.000],
};
// độ sáng giữa (trung vị, sRGB) của từng mảnh — đêm: mảnh cắt từ ảnh mây sáng trắng được hạ về cùng mức mây giông của bộ ảnh Gåseberg
// (mọi mảnh cùng 1 khối mây giông sẫm, không mảnh nào nhạt lạc tông)
const MED = { M1: 0.404, M2: 0.557, M3: 0.729, M4: 0.835, C1: 0.812, C2: 0.820, C3: 0.627, P1: 0.714, C4: 0.620, C5: 0.549, C6: 0.506,
  P2: 0.659, C7: 0.831, C8: 0.824, C9: 0.831, P3: 0.639, C10: 0.847, C11: 0.855, P4: 0.831, S1: 0.400, S2: 0.424, S3: 0.816 };
const GAIN = {};
for (const k in MED) GAIN[k] = Math.min(1, Math.pow(0.22 / Math.pow((MED[k] + 0.055) / 1.055, 2.4), 0.6));
// mỗi thần (m, cỡ thần = 1): [vai trò, lệch x, độ cao viền (m so với mặt mây), lệch z so với thần, rộng]
//  · core = lõi đặc 1,7 m trước thân thần (trước cả tay / bụng nhô ra; đỉnh cao hơn hông 0,3 m → dưới mặt đất), khuất sau tầng đỉnh: lấp mọi khe hở → che kín từ hông xuống
//  · swell = 1 đụn súp lơ trước eo thần (sau tầng đỉnh), trồi lên cùng thần mới tới → thần đứng TRONG mây, không đứng sau 1 bức tường
const KIT = [
  ['core', 0, 0.3, 1.7, 5.6],
  ['swell', 0.9, 0.45, 1.85, 5.2]
];
// 4 bộ mảnh của thần (lõi = ruột đám mây nguyên; đụn trồi không trùng nhau giữa các thần, không trùng mảnh của dải chung)
const SETS = [
  ['M1', 'C2'],
  ['M2', 'C7'],
  ['M3', 'C8'],
  ['M4', 'C10']
];
// [băng mây dài] dải chung. x = mép trái (m so với chỗ thần ô 1) hoặc 'L' = tính từ đầu trái dải (ox), đầu trái dời theo các thần đang có;
// 'E' = tính từ đầu đuôi trái (khi không có Vua Biển Cả); 'G' = mép trái nấp ngay sau thân thần ô 1 (chiếu theo máy quay về độ sâu mảnh);
// len = dài (m); dz = lệch z so với hàng thần ô 1; ty = độ cao viền trên TRUNG BÌNH trong cửa sổ (m so với mặt mây); top = độ cao
// điểm CAO NHẤT của viền; y = độ cao đỉnh viền tuyệt đối (m so với mặt đất, đụn chân dải); u / v = cửa sổ cắt trong dải ảnh
// (v tính từ trên); fl = lật; eL / eR = phần bề ngang tan 2 đầu (gặm theo đụn); sy = giãn dọc; hz = mờ xa (pha màu trời);
// n = cần ≥ n thần; vip = chỉ khi có thần VIP; a = độ hiện tối đa; sb = đáy tan mềm (từ, tới — phần chiều cao, tính từ dưới)
const BAND = [
  // tường mây sau mọi thần: tháp súp lơ cao thấp khác nhau, càng sang phải càng lùi sâu → dải nối dài ra xa khỏi mép phải
  // (lật khác các tầng trước dùng cùng dải ảnh → không lặp cùng 1 đỉnh mây 2 lần)
  { r: 'wall', p: 'S3', u: [0.16, 0.74], v: [0, 1], x: 14.5, len: 17, dz: -30, top: 3.0, fl: 1, eL: 0.14, eR: 0.06, hz: 0.12, sy: 1.15 },
  { r: 'wall', p: 'S1', u: [0.44, 1.0], v: [0, 1], x: 5.2, len: 13.5, dz: -19, top: 3.4, fl: -1, eL: 0.16, eR: 0.06, hz: 0.08, sy: 1.05 },
  // x 'G' = đầu trái nấp ngay sau thân thần ô 1 (chiếu theo máy quay) → đầu tháp này không bao giờ lộ; gặm gọn (eL nhỏ)
  { r: 'wall', p: 'S2', u: [0.15, 0.86], v: [0, 1], x: 'G', ox: -0.5, len: 13, dz: -16, top: 2.9, fl: -1, eL: 0.07, eR: 0.12, hz: 0.06, sy: 1.3 },
  { r: 'wall', p: 'M2', u: [0.08, 0.92], v: [0, 1], x: 2.0, len: 8.5, dz: -19.5, top: 3.9, fl: 1, eL: 0.16, eR: 0.16, hz: 0.08, n: 2, sb: [0.0, 0.3] },
  { r: 'wall', p: 'M4', u: [0.1, 0.9], v: [0, 1], x: 9.0, len: 7.5, dz: -24, top: 4.3, fl: -1, eL: 0.16, eR: 0.16, hz: 0.1, vip: 1, sb: [0.0, 0.3] },
  // mây vụn lơ lửng trên dải (xa sau, bên phải — không sát dáng thần)
  { r: 'wisp', p: 'P3', x: 8.6, len: 2.6, dz: -9, y: 3.1, fl: 1, a: 0.85, sb: [0.0, 0.25] },
  { r: 'wisp', p: 'P4', x: 12.5, len: 3.2, dz: -22, y: 4.6, fl: -1, a: 0.8, sb: [0.0, 0.25] },
  // thân dải: khối mây đặc liền sau mọi tầng (từ ngang hông xuống tận đất) → không chỗ nào nhìn xuyên qua dải
  { r: 'body', p: 'S3', u: [0.04, 0.96], v: [0.24, 1.0], x: 'L', ox: 2.4, len: 18.5, dz: 1.2, yt: -0.3, fl: 1, eL: 0.1, eR: 0.03 },
  // đuôi trái: khi bên trái không có Vua Biển Cả, dải mây thấp dần kéo dài sang trái gần tới mép màn (đầu đuôi thu tròn tự nhiên);
  // Vua Biển Cả tới thì đuôi rút về + mờ đi (không che phía biển). 3 tầng thấp dần, tầng dưới lấn ra xa hơn → đầu dải dốc xuống như thật
  { r: 'tail', p: 'S3', u: [0.0, 0.27], v: [0.1, 0.9], x: 'E', ox: 0.3, len: 6.8, dz: 2.6, ty: -0.7, fl: 1, eL: 0.42, eR: 0.2 },
  { r: 'tail', p: 'C11', x: 'E', ox: -0.5, len: 5.0, dz: 3.4, y: 2.05, fl: -1 },
  { r: 'tail', p: 'C6', x: 'E', ox: 3.4, len: 5.2, dz: 3.5, y: 1.85, fl: 1 },
  { r: 'tail', p: 'C1', x: 'E', ox: -1.1, len: 4.4, dz: 4.3, y: 0.95, fl: 1 },
  // tầng đỉnh (ngay trước thần): chuỗi đỉnh súp lơ sáng nắng nối liền, viền lượn sóng ngang hông thần, chạy khỏi mép phải
  { r: 'crest', p: 'S2', u: [0.86, 1.0], v: [0.38, 0.9], x: 'L', ox: 0.8, len: 4.6, dz: 2.1, ty: 0.38, fl: -1, eL: 0.3, eR: 0.2, sb: [0.0, 0.2] },
  { r: 'crest', p: 'S1', u: [0.02, 0.44], v: [0.33, 0.86], x: -0.8, len: 9.6, dz: 2.05, ty: 0.36, fl: 1, eL: 0.14, eR: 0.12, sb: [0.0, 0.16] },
  { r: 'crest', p: 'S3', u: [0.68, 1.0], v: [0.16, 0.86], x: 7.4, len: 7.0, dz: 2.0, ty: 0.55, fl: -1, eL: 0.16, eR: 0.08, sb: [0.0, 0.16] },
  // tầng trước (thấp hơn, đứng trước): cụm đỉnh súp lơ cao thấp khác nhau phủ lên chân tầng đỉnh
  { r: 'front', p: 'S2', u: [0.17, 0.47], v: [0.2, 0.78], x: 'L', ox: 0.4, len: 6.6, dz: 2.7, ty: -0.65, fl: 1, eL: 0.26, eR: 0.2, sb: [0.0, 0.2] },
  { r: 'front', p: 'M4', u: [0.04, 0.96], v: [0.0, 0.7], x: 3.4, len: 7.4, dz: 2.8, ty: -1.15, fl: -1, eL: 0.2, eR: 0.2, sb: [0.0, 0.2] },
  { r: 'front', p: 'C4', x: 0.2, len: 4.6, dz: 3.1, ty: -1.75, fl: 1 },
  { r: 'front', p: 'S1', u: [0.47, 0.8], v: [0.0, 0.55], x: 9.4, len: 7.2, dz: 2.6, ty: -0.5, fl: 1, eL: 0.2, eR: 0.08, sb: [0.0, 0.2] },
  // tầng dưới: đỉnh mây thấp nữa, thân xuống gần đất (tan thành sương)
  { r: 'lower', p: 'S3', u: [0.22, 0.7], v: [0.0, 0.7], x: 'L', ox: -0.2, len: 9.4, dz: 3.5, ty: -2.3, fl: -1, eL: 0.2, eR: 0.16 },
  { r: 'lower', p: 'M3', u: [0.05, 0.95], v: [0.03, 0.8], x: 7.0, len: 8.0, dz: 3.6, ty: -1.9, fl: 1, eL: 0.2, eR: 0.1 },
  { r: 'lower', p: 'S2', u: [0.55, 0.85], v: [0.0, 0.7], x: 13.2, len: 6.4, dz: 3.4, ty: -1.8, fl: -1, eL: 0.2, eR: 0.06 },
  // chân dải: đụn mây sát đất loe ra trước, tan thành sương chỗ chạm đất
  { r: 'base', p: 'M1', u: [0.52, 0.95], v: [0.3, 1.0], x: 'L', ox: -0.4, len: 5.0, dz: 4.3, y: 1.5, fl: -1, eL: 0.24, eR: 0.24 },
  { r: 'base', p: 'C3', x: 4.2, len: 6.2, dz: 4.2, y: 1.85, fl: 1 },
  { r: 'base', p: 'P1', x: 9.0, len: 4.0, dz: 4.4, y: 1.35, fl: -1 },
  { r: 'base', p: 'C9', x: 11.4, len: 6.0, dz: 4.0, y: 1.75, fl: 1 }
];
// ánh sáng mây theo cảnh (tuyến tính): hi = phần nắng, lo = phần râm (ánh trời), rim = viền ngược sáng, under = ánh hắt từ dưới
// (đèn phố đêm), lift = nâng bóng râm (đêm bớt tương phản), gam = độ dốc nắng / râm (ngược sáng: phần lớn khối mây trong bóng),
// dens = độ đặc (đêm đặc hơn). Cảnh không có trong bảng → derive() từ đèn nắng + ánh trời HDR (SH) của chính cảnh.
// con = độ tương phản ảnh (mũ độ sáng: đêm giữ rõ đụn sáng / khe tối), sh = tỉ lệ pha màu phần râm theo ánh trời HDR của cảnh,
// det = tăng chi tiết đụn (đỉnh cao tự bớt → đỉnh mịn), uh = ánh đèn phố hắt lên cao tới đâu (phần độ cao mặt mây; đêm: cả thềm mây
// rực ánh đèn như ảnh mây giông đêm thành phố thật, không thành khối khói đen).
// Bảng chỉnh ở lúc giông đủ (storm = 1, lúc có thần); mỗi khung nhân thêm theo đèn nắng / ánh trời / phơi sáng thật của cảnh.
const LIGHT = {
  nightcity: { hi: [0.30, 0.33, 0.45], lo: [0.085, 0.085, 0.125], rim: [0.06, 0.07, 0.10], under: [0.46, 0.18, 0.36], lift: 0.06, con: 1.12, gam: 1.3, dens: 1.3, sh: 0.15, det: 1.6, norm: 1, uh: 0.55 },
  sunset: { hi: [1.2, 0.64, 0.34], lo: [0.30, 0.30, 0.45], rim: [1.5, 0.7, 0.3], under: [0.03, 0.02, 0.03], lift: 0.1, con: 1, gam: 2.2, dens: 1.1, sh: 0.3 },
  beach: { hi: [1.0, 0.99, 0.96], lo: [0.62, 0.72, 0.88], rim: [0.12, 0.12, 0.11], under: [0, 0, 0], lift: 0.1, con: 1, gam: 1, dens: 1, sh: 0.35 },
  oldtown: { hi: [0.31, 0.33, 0.41], lo: [0.085, 0.09, 0.11], rim: [0.06, 0.065, 0.09], under: [0.78, 0.38, 0.11], lift: 0.06, con: 1.12, gam: 1.25, dens: 1.3, sh: 0.15, det: 1.6, norm: 1, uh: 0.42 },
  cityday: { hi: [0.64, 0.645, 0.65], lo: [0.36, 0.39, 0.44], rim: [0.05, 0.05, 0.05], under: [0.015, 0.016, 0.014], lift: 0.06, con: 1.12, gam: 0.95, dens: 1.05, sh: 0.3, det: 1.5, norm: 0.35 },
  field: { hi: [1.12, 0.86, 0.60], lo: [0.44, 0.46, 0.58], rim: [1.1, 0.7, 0.36], under: [0.02, 0.02, 0.01], lift: 0.12, con: 1, gam: 1.7, dens: 1.05, sh: 0.3 }
};
const FLASH = [0.62, 0.70, 1.0];

// thần chìm / trồi: world3d.js hạ thần (1 − g.k) · Ht · KH (Ht = chiều cao thần, bank() nhận o.ht)
const KH = 0.55;
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export function createPhotoClouds(THREE, opts) {
  const base = opts.base || './';
  return new THREE.TextureLoader().loadAsync(base + 'assets/tex/clouds_atlas.webp').then(map => {
    const pc = build(THREE, opts, map), r = opts.renderer;
    if (!r) return pc;
    // dựng sẵn lúc nạp: đẩy atlas (+ mip) và nhiễu lên GPU, biên dịch shader song song (KHR_parallel_shader_compile) —
    // xong mới trả về, trong lúc chờ thần mới tới vẫn dùng mây vẽ cũ → quà Thần Sấm đầu tiên không khựng thêm
    try { r.initTexture(map); r.initTexture(pc.noiseT); } catch (e) { /* bỏ qua */ }
    try {
      const pr = r.compileAsync ? r.compileAsync(pc.mesh, opts.cam, opts.scene || pc.mesh) : (r.compile(pc.mesh, opts.cam, opts.scene || pc.mesh), null);
      if (pr && pr.then) return pr.then(() => pc, () => pc);
    } catch (e) { /* bỏ qua: biên dịch lúc vẽ lần đầu */ }
    return pc;
  });
}

function build(THREE, opts, map) {
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4; map.needsUpdate = true;
  // nhiễu RG lặp 64² (méo UV cuồn cuộn, mép thân, chân sương)
  const N = 64, nd = new Uint8Array(N * N * 4);
  const h2 = (i, j, s) => { let h = (i * 374761393 + j * 668265263 + s * 2246822519) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const vn = (x, y, f, s) => { const x0 = Math.floor(x * f), y0 = Math.floor(y * f), fx = x * f - x0, fy = y * f - y0, w = (v) => ((v % f) + f) % f;
    const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
    return (h2(w(x0), w(y0), s) * (1 - ux) + h2(w(x0 + 1), w(y0), s) * ux) * (1 - uy) + (h2(w(x0), w(y0 + 1), s) * (1 - ux) + h2(w(x0 + 1), w(y0 + 1), s) * ux) * uy; };
  for (let j = 0; j < N; j += 1) for (let i = 0; i < N; i += 1) {
    const k = (j * N + i) * 4; let a = 0, b = 0;
    for (let o = 0, f = 4, am = 0.6; o < 3; o += 1, f *= 2, am *= 0.5) { a += vn(i / N, j / N, f, 7 + o) * am; b += vn(i / N, j / N, f, 19 + o) * am; }
    nd[k] = a / 1.05 * 255; nd[k + 1] = b / 1.05 * 255; nd[k + 2] = 0; nd[k + 3] = 255;
  }
  const noiseT = new THREE.DataTexture(nd, N, N); noiseT.wrapS = noiseT.wrapT = THREE.RepeatWrapping; noiseT.magFilter = noiseT.minFilter = THREE.LinearFilter; noiseT.needsUpdate = true;

  const MAX = 4 * KIT.length + BAND.length + 2;   // 8 + 26 (+ 2 dự phòng)
  // 2 lượt vẽ: mảnh XA (sau mặt phẳng Vua Biển Cả, z < ZS) vẽ trước bụi nước biển (renderOrder 3.3), mảnh GẦN vẽ sau (3.95:
  // sau bụi nước 3.4 / 3.5, TRƯỚC khói thiên thạch 4 → khói bay trước dải mây vẫn nằm trên mây)
  // → bụi nước / cột nước phun đứng trước tường mây xa vẫn nằm trên mây; mây gần vẫn che bụi nước phía sau nó
  const ZS = -13.5;
  const mk = (n) => new THREE.InstancedBufferAttribute(new Float32Array(MAX * n), n);
  function mkSet() {
    const geo = new THREE.PlaneGeometry(1, 1), at = { aRect: mk(4), aP: mk(4), aQ: mk(4), aS: mk(4), aE: mk(4) };
    // aP = độ hiện (ngưỡng mọc / tan), lật, hạt, độ đặc · aQ = chiều cao chân sương (m), đáy tan mềm (từ, tới), hệ số sáng đêm
    // aS = độ mờ tối đa, dải tan đỉnh lõi, hệ số ánh đèn phố hắt, kiểu (2 = lõi)
    // aE = [băng mây dài] tan 2 đầu đoạn dải (phần bề ngang màn: trái, phải), mờ xa (pha màu trời), biên độ cuộn
    for (const k in at) { at[k].setUsage(THREE.DynamicDrawUsage); geo.setAttribute(k, at[k]); }
    return { geo, at };
  }
  const SET2 = [mkSet(), mkSet()];
  const U = {
    map: { value: map }, noiseT: { value: noiseT }, uTime: { value: 0 }, uFlash: { value: 0 }, uDens: { value: 1 }, uDet: { value: 1.15 }, uNorm: { value: 0 }, uUh: { value: 0.3 },
    uHi: { value: new THREE.Color(1, 1, 1) }, uLo: { value: new THREE.Color(0.6, 0.7, 0.85) }, uRim: { value: new THREE.Color(0, 0, 0) }, uUnder: { value: new THREE.Color(0, 0, 0) },
    uFlashC: { value: new THREE.Color(...FLASH) }, uLift: { value: 0.1 }, uCon: { value: 1 }, uGam: { value: 1 }, uSun: { value: new THREE.Vector2(0.4, 0.9) }, uTop: { value: 5 },
    uBA: { value: new THREE.Vector4(0, 0, 0, 0) }, uBB: { value: new THREE.Vector3(0, -1, 0) }, uFP: { value: new THREE.Vector4(0, 0, 0, 0) }, uHaze: { value: new THREE.Color(0.6, 0.7, 0.85) }
  };
  const mat = new THREE.ShaderMaterial({
    uniforms: U, transparent: true, depthWrite: false, depthTest: true, toneMapped: false, fog: false,
    vertexShader: `
      attribute vec4 aRect; attribute vec4 aP; attribute vec4 aQ; attribute vec4 aS; attribute vec4 aE;
      varying vec2 vLoc; varying vec4 vRect; varying vec4 vP; varying vec4 vQ; varying vec4 vS; varying vec4 vE; varying vec3 vW; varying float vSx;
      void main(){
        vLoc = vec2(aP.y < 0.0 ? 1.0 - uv.x : uv.x, uv.y); vSx = uv.x;
        vRect = aRect; vP = aP; vQ = aQ; vS = aS; vE = aE;
        vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
        vW = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    // (đọc ảnh: đạo hàm / mức mip tính 1 lần ở đầu, ngoài mọi nhánh → trong nhánh chỉ dùng textureLod / textureGrad:
    //  đúng trên mọi GPU, cả ANGLE D3D11 của máy Windows streamer)
    fragmentShader: `
      uniform sampler2D map, noiseT; uniform float uTime, uFlash, uLift, uCon, uTop, uGam, uDens, uDet, uUh; uniform vec3 uHi, uLo, uRim, uUnder, uFlashC, uHaze; uniform vec2 uSun;
      uniform vec4 uBA, uFP; uniform vec3 uBB; uniform float uNorm;
      varying vec2 vLoc; varying vec4 vRect; varying vec4 vP; varying vec4 vQ; varying vec4 vS; varying vec4 vE; varying vec3 vW; varying float vSx;
      void main(){
        vec2 uv0 = mix(vRect.xy, vRect.zw, vLoc);
        vec2 gdx = dFdx(uv0), gdy = dFdy(uv0), tsz = vec2(textureSize(map, 0));
        float lod = 0.5 * log2(max(max(dot(gdx * tsz, gdx * tsz), dot(gdy * tsz, gdy * tsz)), 1e-8));
        // ngoài khối mây (alpha mip thô quanh điểm, phủ cả biên độ méo UV, = 0): bỏ ngay — phần lớn diện tích tấm, đỡ tốn GPU
        if (vS.w < 1.5 && textureLod(map, uv0, lod + 5.0).a < 0.003) discard;
        // cuồn cuộn: méo UV theo nhiễu trôi lên chậm (đối lưu), mỗi mảnh 1 pha
        vec2 q = vLoc;
        vec2 n1 = textureLod(noiseT, q * vec2(1.7, 1.1) + vec2(vP.z * 5.3, -uTime * 0.021), 0.0).rg - 0.5;
        vec2 n2 = textureLod(noiseT, q * vec2(3.9, 2.6) + vec2(uTime * 0.013, vP.z * 2.1 - uTime * 0.034), 0.0).rg - 0.5;
        q += (n1 * vec2(0.012, 0.016) + n2 * 0.005) * vE.w;
        q = clamp(q, 0.004, 0.996);
        vec2 uv = mix(vRect.xy, vRect.zw, q);
        vec4 tx = textureGrad(map, uv, gdx, gdy);
        float m4r = textureLod(map, uv, lod + 4.0).r, det0 = tx.r - m4r;   // chi tiết đụn của chính ảnh: lồi sáng (+) / khe tối (−)
        float gn = mix(1.0, vQ.w, uNorm); tx.r *= gn;                        // đêm: mảnh từ ảnh mây sáng hạ về cùng tông mây giông
        float m4 = m4r * gn, det = det0 * mix(1.0, gn, 0.35);                // (chi tiết đụn giữ gần đủ → mảnh hạ tông không thành mảng phẳng)
        // ruột mây đặc, chỉ viền mềm (alpha ảnh nâng lên; đêm đặc hơn)
        float a = clamp(smoothstep(0.02, 0.55 / uDens, tx.a) * vP.w, 0.0, 1.0);
        if (vS.w > 1.5) {
          // lõi: khối bo tròn ngay trước thân thần (hông → dưới đất), mép là đụn lồi lõm theo nhiễu + chính đụn ảnh, viền gọn
        // (smoothstep luôn cạnh dưới < cạnh trên — đảo chiều bằng 1 − …, đúng chuẩn GLSL trên mọi GPU)
          // (không thành cột mờ khi lộ qua khe giữa các lớp trước); cột giữa luôn đặc → thân thần luôn khuất
          float cx = abs(vLoc.x - 0.5) * 2.0;
          float lob = textureLod(noiseT, vec2(vLoc.y * 0.8 + vP.z, cx * 0.35 - uTime * 0.008), 0.0).r - 0.5;
          float hw = 0.8 - 0.24 * smoothstep(0.5, 1.0, vLoc.y);
          float top = 1.0 - smoothstep(1.0 - vS.y, 1.0, vLoc.y + (cx * cx * 0.5 + n1.y * 0.4 + n2.y * 0.2) * vS.y);
          a = max(1.0 - smoothstep(hw - 0.07, hw + 0.07, cx + lob * 0.45 + n2.x * 0.25 + det * 0.9), 1.0 - smoothstep(0.48, 0.56, cx)) * top;   // (giữa ±48 % luôn đặc: cả áo choàng loe ở hông)
        }
        if (vQ.z > vQ.y) {
          // đáy tan dần theo đụn của chính ảnh + nhiễu tần thấp (đỉnh mây sau / mây vụn / đáy tầng: tan thành đụn, không thành đường kẻ / chậu)
          float bw = textureLod(noiseT, vec2(vLoc.x * 1.9 + vP.z * 0.7, 0.37 + uTime * 0.004), 0.0).r - 0.5;
          a *= smoothstep(vQ.y, vQ.z, vLoc.y + (bw * 0.9 + det * 1.6 + n1.y * 0.4) * (vQ.z - vQ.y));
        }
        if (vE.x + vE.y > 0.0) {
          // [băng mây dài] 2 đầu đoạn dải: gặm theo đụn lớn của chính ảnh (mip thấp) + nhiễu tần thấp riêng mỗi đầu; càng lên cao
          // càng lùi vào trong → đầu đám mây thu tròn như đầu dải mây tích thật, không thành vách thẳng / chỗ nối lộ
          float dl = vE.x > 0.0 ? vSx / vE.x : 9.0, dr = vE.y > 0.0 ? (1.0 - vSx) / vE.y : 9.0, d = min(dl, dr);
          if (d < 1.6) {
            float hp = (m4 - textureLod(map, uv, lod + 6.0).r * gn) * 2.4 + (tx.r - textureLod(map, uv, lod + 3.0).r * gn) * 0.7;
            float wob = textureLod(noiseT, vec2((dl < dr ? 0.13 : 0.61) + vP.z * 0.7, vLoc.y * 1.3 - uTime * 0.006), 0.0).r - 0.5;
            float sh = 0.1 + 0.8 * smoothstep(0.1, 1.0, vLoc.y);          // vai trên lùi vào nhiều hơn chân → đầu dải tròn
            a *= smoothstep(0.0, 0.3, d - sh + hp * 0.32 / max(gn, 0.3) + wob * 0.55 + n1.x * 0.15);
          }
        }
        // chân mây chạm đất: đụn tròn (billow 2 tầng) — mép tan rộng chỗ khe, gọn chỗ đụn → không có đường kẻ thẳng, không thành lớp sương phẳng
        float fh = vQ.x;
        if (fh > 0.0 && vW.y < fh * 2.4 + 0.3) {
          float bx = vW.x + vW.z * 0.6;
          float b1 = textureLod(noiseT, vec2(bx * 0.11 + uTime * 0.004 + vP.z, vW.y * 0.16 - uTime * 0.012), 0.0).r;
          float b2 = textureLod(noiseT, vec2(bx * 0.33 - uTime * 0.006, vW.y * 0.45 + vP.z * 1.7 - uTime * 0.02), 0.0).g;
          float bil = (1.0 - abs(clamp((b1 - 0.5) * 5.0, -1.0, 1.0))) * 0.65 + (1.0 - abs(clamp((b2 - 0.5) * 5.0, -1.0, 1.0))) * 0.35;   // (nhiễu giãn tương phản → đụn rõ)
          // (lõi: đặc tới sát đất — phần thần trên mặt đất luôn khuất; chỉ mép chạm đất lởm chởm vài cm)
          if (vS.w > 1.5) a *= smoothstep(0.0, 0.1, vW.y + 0.04 + (bil - 0.6) * 0.12);
          else a *= smoothstep(0.0, fh * mix(1.7, 0.45, bil), vW.y - 0.1 * fh + (bil - 0.5) * fh * 1.3);
        }
        float th = vS.w > 1.5 ? 1.0 : textureLod(map, uv, lod + 3.5).a;   // alpha mờ = độ dày khối mây
        // mọc / tan (thần tới / bão tan): theo NGƯỠNG độ dày — ruột dày hiện trước, mép mỏng sau (tan thì ngược lại)
        // → mây cuộn lớn dần / bốc hơi từ mép, không mờ đều cả tấm (không thấy các lớp chồng xuyên qua nhau)
        float er = vP.x;
        if (vS.w > 1.5) a *= er;
        else a *= smoothstep(1.0 - er * 1.35, 1.3 - er * 1.35, max(0.0, th * 0.8 + det * 0.8 + n2.x * 0.25 + 0.05));
        if (a < 0.004) discard;
        // độ sáng ảnh + tăng chi tiết đụn cục bộ (uDet: đêm / ngày âm u giữ rõ đụn dù ảnh gốc ít tương phản; đỉnh cao bớt tăng → đỉnh
        // mịn, không lấm tấm đốm trắng)
        float dg = mix(uDet, 1.0 + (uDet - 1.0) * 0.4, smoothstep(uTop - 1.0, uTop + 2.5, vW.y));
        float L = pow(clamp(mix(tx.r + det * (dg - 1.0), 0.62, uLift), 0.0, 1.0), uCon) * (1.0 + n1.x * 0.08);
        float sunF = pow(smoothstep(0.06, 0.62, L), uGam);
        vec3 col = L * 1.25 * mix(uLo, uHi, sunF);
        // pháp tuyến mép (màn hình) từ độ dày: viền ngược sáng phía mặt trời, mặt dưới đụn nhận ánh đèn phố
        vec2 g = vec2(dFdx(th), dFdy(th)); float gl = length(g); vec2 nr = gl > 1e-5 ? -g / gl : vec2(0.0);
        float face = gl > 1e-5 ? clamp(dot(nr, uSun) * 0.7 + 0.45, 0.0, 1.0) : 0.4;
        float rim = a * pow(1.0 - th, 1.8) * face * face * smoothstep(1.2, 3.5, vW.y);   // chỉ phần mây trên cao (chân mây sát đất không có viền sáng)
        col += uRim * rim * 2.0;
        // ánh đèn phố hắt từ dưới (đêm): mạnh nhất sát chân mây, tắt dần theo độ cao; theo độ dày + đụn lồi / khe tối của chính ảnh
        // (nhân theo CHÍNH độ sáng ảnh, mạnh ở phần râm / dày → giữ nguyên đụn, không phủ 1 lớp màu đều); vS.z = hệ số riêng mảnh
        // (mảnh sát mặt đường ban đêm: sương mây sáng ánh đèn, không thành đống đất / bồ hóng)
        float hu = exp(-max(vW.y, 0.0) / (uUh * uTop + 0.5));
        float ug = hu * (0.45 + 0.55 * th) * max(L, 0.14) * (1.0 - 0.55 * sunF) * clamp(1.0 + 2.5 * det, 0.3, 2.0);   // (mép mỏng cũng sáng ánh đèn → không viền tối quanh đụn)
        col += uUnder * ug * 2.4 * (1.0 - vE.z) * vS.z;
        // mây xa: pha dần màu trời (không khí), bớt tương phản
        col = mix(col, uHaze * (0.8 + 0.35 * L), vE.z);
        // chớp sét: sáng từ trong lòng mây (đều, yếu) + đèn điểm trong lõi dải mây của thần vừa giáng + rực dọc đường tia (búa → đường)
        vec3 pa = vW - uBA.xyz, ba = uBB - uBA.xyz; float hb = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-3), 0.0, 1.0);
        vec3 dv = pa - ba * hb; float zap = uBA.w / (1.0 + dot(dv, dv) * 0.16);
        vec3 fp = vW - uFP.xyz; float fin = uFP.w / (1.0 + dot(fp, fp) * 0.09);
        // (ánh chớp hiện rõ ở phần râm / dày, theo chính đụn ảnh; phần đã sáng nắng chỉ sáng thêm ít → không thành mảng trắng phẳng;
        //  mảnh chân dải sát đất — nơi tia sét chạm đường — bớt ánh tia để giữ hình đụn)
        float lum = dot(col, vec3(0.2126, 0.7152, 0.0722));
        float sk = clamp(0.5 + 3.0 * det + 0.5 * L, 0.2, 1.5);   // theo đụn ảnh: đụn lồi bắt chớp, khe sâu vẫn tối
        float zk = fh > 0.0 ? 0.55 : 1.0;
        col += uFlashC * (uFlash * (0.12 + 0.6 * th * th) + (zap * (0.3 + 0.7 * th) + fin * th) * sk * zk) * (0.75 + n2.y) * clamp(1.1 - lum * 0.8, 0.25, 1.0);
        col = mix(col, 0.92 + 0.12 * (1.0 - exp(-(col - 0.92) / 0.12)), step(0.92, col));   // vai sáng mềm (không cháy trắng mảng)
        gl_FragColor = vec4(col, a * vS.x);
        #include <colorspace_fragment>
      }`
  });
  const meshes = SET2.map((st, i) => {
    const m = new THREE.InstancedMesh(st.geo, mat, MAX);
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    m.count = 0; m.frustumCulled = false; m.renderOrder = i ? 3.95 : 3.3;
    (opts.parent || opts.scene).add(m); st.mesh = m; return m;
  });
  const mesh = meshes[1];

  const m4 = new THREE.Matrix4(), pos = new THREE.Vector3(), quat = new THREE.Quaternion(), scl = new THREE.Vector3();
  // mảng cấp sẵn (không tạo object mỗi khung): pool = mảnh, ord = thứ tự vẽ
  const pool = [], ord = new Array(MAX);
  for (let i = 0; i < MAX; i += 1) pool.push({ z: 0, x: 0, y: 0, w: 1, h: 1, r0: 0, r1: 0, r2: 0, r3: 0, flip: 1, seed: 0, a: 0, solid: 1, foot: 0.9, sb0: 0, sb1: 0, sd0: 1, sd1: 0, sd2: 1, sd3: 0, e0: 0, e1: 0, e2: 0, e3: 1, gain: 1 });
  let n = 0, used = 0, prevUsed = 0, sunR = true, lightKey = '', shKey = null, root = null, zapOn = false;
  const lt = { hi: [1, 1, 1], lo: [0.6, 0.7, 0.85], rim: [0, 0, 0], under: [0, 0, 0], lift: 0.1, con: 1, gam: 1, dens: 1, sh: 0, det: 1.2, uh: 0.3, night: 0 }, tc = new THREE.Color();
  const rnd = (s) => { s = Math.sin(s * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const lum3 = (c) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  const fpos = [null, null, null, null];   // tâm lõi dải mây từng thần (đèn chớp trong lòng mây)
  // [băng mây dài] trạng thái dải chung: độ có mặt theo số thần (mượt), đầu trái dải (mượt), thần đang có (để đo đầu trái),
  // ax = chỗ neo dải (đi theo thần y như world3d dời thần: lerp dt·1,5 về chỗ thần ô 1), sink = độ chìm khi mọi thần cùng rời đi
  const band = { pres: [0, 0, 0, 0], vip: 0, xL: null, xE: null, tail: 0, lastT: null, gods: [], ax: 0, sink: 0 }, _v = new THREE.Vector3();
  for (let i = 0; i < 4; i += 1) band.gods.push({ x: 0, z: 0, sc: 1, k: 1, ht: 11, lv: false, v: 0, seed: 0 });
  let nG = 0;
  // đường viền trên của dải trong cửa sổ [u0, u1]: trung bình / cao nhất (phần chiều cao ô, tính từ trên)
  function prof(pid, u0, u1, mode) {
    const pr = PROF[pid]; if (!pr) return PARTS[pid][6];
    let s = 0, k = 0, mn = 1;
    for (let i = 1; i < 32; i += 1) { const u = i / 32; if (u < u0 - 0.016 || u > u1 + 0.016) continue; s += pr[i]; k += 1; mn = Math.min(mn, pr[i]); }
    return k ? (mode === 'min' ? mn : s / k) : PARTS[pid][6];
  }
  const BW = BAND.map(b => {   // cửa sổ + viền trong cửa sổ tính sẵn 1 lần
    const P = PARTS[b.p], u = b.u || [0, 1], v = b.v || [0, 1];
    const cm = (prof(b.p, u[0], u[1], b.top !== undefined ? 'min' : 'mean') - v[0]) / (v[1] - v[0]);
    const asp = (u[1] - u[0]) * P[4] / (v[1] - v[0]);
    return { r0: P[0] + (P[2] - P[0]) * u[0], r2: P[0] + (P[2] - P[0]) * u[1], r3: P[3] - (P[3] - P[1]) * v[0], r1: P[3] - (P[3] - P[1]) * v[1], cm, asp };
  });
  // ánh trời của CHÍNH cảnh (SH bậc 1 từ bản đồ HDR, E/π theo hướng n = a0 + A·n, xoay theo environmentRotation như three.js):
  // trung bình hướng trên đầu + hướng về máy quay hơi ngẩng = ánh trời rọi phần râm của mây
  function skyCol(sh, ry) {
    const c = Math.cos(ry), s = Math.sin(ry), out = [0, 0, 0];
    for (let ch = 0; ch < 3; ch += 1) {
      const wz = -s * sh.ax[ch] + c * sh.az[ch];
      out[ch] = Math.max(0, sh.a0[ch] + 0.5 * sh.ay[ch] + 0.5 * (0.45 * sh.ay[ch] + 0.89 * wz));
    }
    return out;
  }
  // màu (độ sáng = 1) bớt bão hoà của 1 màu trời
  function hue(c, sat) { const l = lum3(c) || 1; return c.map(v => (l + sat * (v - l)) / l); }
  // cảnh chưa có trong LIGHT: phần nắng = màu nắng (chuẩn hoá độ sáng), phần râm = ánh trời HDR (SH) của cảnh, hoặc màu sương
  function derive(b, sh, ry, fog) {
    tc.set(b.sun.color); const night = !!b.night, back = b.sun.dir[2] < 0;
    const hk = night ? 0.4 : Math.min(1.15, 0.55 + b.sun.int * 0.17);
    lt.hi = hue([tc.r, tc.g, tc.b], 0.65).map(v => v * hk);   // màu nắng bớt bão hoà (mây không thành cam / vàng chói)
    const sky = sh ? skyCol(sh, ry) : fog ? [fog.r, fog.g, fog.b] : [0.5, 0.6, 0.75], lk = night ? 0.09 : 0.64;
    lt.lo = hue(sky, 0.5).map(v => v * lk);
    lt.rim = back ? lt.hi.map(c => c * 1.2) : [0.12, 0.12, 0.11];
    lt.under = night ? hue(sky, 0.7).map(v => v * 0.2) : [0, 0, 0];
    lt.lift = night ? 0.05 : 0.1; lt.con = night ? 1.15 : 1; lt.gam = back ? 1.8 : 1.05; lt.dens = night ? 1.3 : 1; lt.sh = 0; lt.det = night ? 1.7 : 1.25; lt.norm = night ? 1 : 0;
    lt.uh = night ? 0.55 : 0.3; lt.night = night ? 1 : 0;
  }
  // đặt bảng ánh sáng cho cảnh: bảng tay (nếu có) + pha màu phần râm theo ánh trời HDR của cảnh (tỉ lệ lt.sh)
  function setLight(b, sh) {
    const ry = opts.scene ? opts.scene.environmentRotation.y : 0;
    if (!root) { root = mesh; while (root.parent) root = root.parent; }
    if (LIGHT[b.key]) { lt.det = 1.25; lt.norm = 0; lt.uh = 0.3; lt.night = b.night ? 1 : 0; const L0 = LIGHT[b.key]; for (const k in L0) lt[k] = Array.isArray(L0[k]) ? L0[k].slice() : L0[k]; }
    else derive(b, sh, ry, root.fog ? root.fog.color : null);
    if (sh && lt.sh > 0) {
      const hs = hue(skyCol(sh, ry), 0.45), l0 = lum3(lt.lo), h0 = hue(lt.lo, 1);
      lt.lo = h0.map((v, i) => l0 * (v + (hs[i] - v) * lt.sh));
    }
  }
  // mỗi thần mới nhận 1 bộ mảnh chưa ai dùng (không lặp giữa các thần); giữ nguyên bộ suốt đời thần → không nhảy hình
  function variantFor(p, id) {
    if (p._pcId === id && p._pcV !== undefined) return p._pcV;
    let v = 0; for (; v < SETS.length; v += 1) if (!((prevUsed | used) & (1 << v))) break;
    if (v >= SETS.length) v = (p._pcV || 0);
    p._pcId = id; p._pcV = v; p._pcSeed = Math.random() * 100; p._pcK = undefined; p._pcLv = false;
    return v;
  }
  function piece() { const c = pool[n]; c.foot = 0.9; c.sb0 = c.sb1 = 0; c.sd0 = 1; c.sd1 = 1; c.sd2 = 1; c.sd3 = 0; c.e0 = 0; c.e1 = 0; c.e2 = 0; c.e3 = 1; c.solid = 1; c.gain = 1; ord[n] = c; n += 1; return c; }
  // phần riêng mỗi thần: lõi đặc trước thân + 1 đụn trồi trước eo (gọi trong end(): biết th.a, độ chìm chung của dải)
  //  · thần TỚI: lõi đặc ngay khi thần bắt đầu trồi (hông còn dưới đất), lõi + đụn trồi lên cùng thần;
  //  · thần RỜI ĐI: lõi + đụn chìm CÙNG thần (đỉnh lõi luôn cao hơn hông thần 0,3 m) và giữ đặc tới khi bão tắt hẳn
  function godPieces(T, t, vF) {
    for (let gi = 0; gi < nG; gi += 1) {
      const g = band.gods[gi], v = g.v, set = SETS[v], seed = g.seed, side = v % 2 ? -1 : 1, sc = g.sc;
      const kk = Math.min(1, Math.max(0, g.k * 1.6)), ease = kk * kk * (3 - 2 * kk);
      const drop = g.lv ? (1 - g.k) * g.ht * KH : (1 - ease) * 1.6, grow = g.lv ? 1 : 0.85 + 0.15 * ease;
      for (let i = 0; i < KIT.length && n < MAX; i += 1) {
        const L = KIT[i], P = PARTS[set[i]]; if (!P) continue;
        const role = L[0], ox = L[1], ty = L[2], oz = L[3], w0 = L[4], ph = seed + i * 1.37;
        const c = piece();
        let flip = P[5] === 'F' ? (rnd(ph + v) < 0.5 ? -1 : 1) : ((P[5] === 'R') === sunR ? 1 : -1);
        const wv = w0 * sc * grow * (1 + 0.02 * Math.sin(t * 0.29 + ph));
        let hv = wv / P[4] * (1 + 0.03 * Math.sin(t * 0.21 + ph * 1.7)), y, x = g.x + (role === 'core' ? ox : ox * side) * sc;
        c.r0 = P[0]; c.r1 = P[1]; c.r2 = P[2]; c.r3 = P[3]; c.gain = GAIN[set[i]] || 1;
        if (role === 'core') {
          // lõi: ruột đặc của đám mây nguyên (dải 30–60 % ngang, 5–45 % cao từ đáy), từ đỉnh (trên hông 0,3 m) xuống dưới mặt đất
          const du = P[2] - P[0], dv = P[3] - P[1], topY = T + ty * sc - drop;
          c.r0 = P[0] + du * 0.3; c.r2 = P[0] + du * 0.6; c.r1 = P[1] + dv * 0.05; c.r3 = P[1] + dv * 0.45;
          hv = Math.max(0.4, topY + 0.4); y = topY - hv / 2; flip = 1; c.foot = 0.3; c.sd3 = 2; c.sd1 = 0.22 / hv;   // sd1 = dải tan ở đỉnh lõi (0,22 m) → đặc ngay dưới hông
          c.a = vF * (g.lv ? 1 : sstep(0, 0.12, g.k));
        } else {
          // đụn trồi trước eo: viền thật ở độ cao ty, trồi / chìm cùng thần
          y = T + ty * sc + P[6] * hv - hv / 2 - drop;
          x += Math.sin(t * 0.11 + ph) * 0.15;
          c.sb0 = 0.0; c.sb1 = 0.22;   // đáy tan mềm (khuất sau tầng trước)
          c.a = vF * (g.lv ? 1 : sstep(0, 0.35, g.k));
        }
        c.z = g.z + oz; c.x = x; c.y = y; c.w = wv; c.h = hv; c.flip = flip; c.seed = rnd(ph) * 10; c.solid = role === 'swell' ? 1.1 : 1.0;
      }
    }
  }
  // [băng mây dài] dải mây chung cho mọi thần (gọi trong end(): biết đủ số thần, chỗ đứng, máy quay)
  function bandPieces(o, dt, vF, vB) {
    const T = o.top, gz0 = o.gz0, t = o.t, ax = band.ax;
    for (let s = 0; s < 4; s += 1) {
      const tg = nG > s ? 1 : 0, pv = band.pres[s];
      band.pres[s] = pv + Math.max(-dt * 0.9, Math.min(dt * 1.1, tg - pv));   // trồi lên ~1 s, chìm ~1,1 s (thần đổi ô không nháy)
    }
    band.vip += ((o.vip ? 1 : 0) - band.vip) * Math.min(1, dt * 1.2);
    // đầu trái dải: đủ che thần đứng ngoài cùng bên trái (đo theo màn: chiếu mép trái thân thần về độ sâu thềm trước)
    const cam = opts.cam, zF = gz0 + 3.2;
    let xl = ax - 4.4;
    if (cam) for (let i = 0; i < nG; i += 1) {
      const g = band.gods[i], xg = g.x - 2.6 * g.sc, k = (cam.position.z - zF) / Math.max(1, cam.position.z - g.z);
      xl = Math.min(xl, cam.position.x + (xg - cam.position.x) * k - 1.4);
    }
    const xr = xl - ax;
    band.xL = band.xL === null ? xr : band.xL + (xr - band.xL) * Math.min(1, dt * 1.4);
    // đuôi trái: đầu đuôi ở ~12 % bề ngang màn (chiếu ngược từ màn về độ sâu thềm trước).
    // Vua Biển Cả: có sóng (st.ocean.a > 0, ngay khung đầu tiên có Vua) là đuôi rút về đầu dải + tan trong 0,3 s → sóng không bao giờ
    // trồi xuyên qua mây; hết Vua thì đuôi chậm rãi mọc lại (1,2 s)
    let xe = band.xL;
    if (cam) {
      _v.set(cam.position.x, 0, zF).project(cam); const s0 = _v.x; _v.set(cam.position.x + 1, 0, zF).project(cam); const k1 = _v.x - s0;
      if (Math.abs(k1) > 1e-6) xe = Math.min(band.xL - 1, cam.position.x + (-0.76 - s0) / k1 - ax);
    }
    const sea = o.sk > 0.001;
    band.tail = sea ? Math.max(0, band.tail - dt / 0.3) : Math.min(1, band.tail + dt / 1.2);
    const te = sstep(0, 1, band.tail);
    band.xE = band.xL + (xe - band.xL) * te;
    const night = lt.night > 0;
    const p0 = band.pres[0], vipK = band.vip, grow = 1 + 0.06 * Math.max(0, nG - 1) + 0.06 * vipK;
    for (let i = 0; i < BAND.length && n < MAX; i += 1) {
      const b = BAND[i], w = BW[i], need = b.n || 1, tail = b.r === 'tail', back = b.r === 'wall' || b.r === 'wisp';
      let pr = band.pres[need - 1] * (b.vip ? vipK : 1) * (tail ? te : 1);
      if (pr <= 0.002 || p0 <= 0.002) continue;
      const kk = Math.min(1, pr * 1.15), ease = kk * kk * (3 - 2 * kk);
      const len = b.len * (b.r === 'wall' ? grow : 1) * (0.88 + 0.12 * ease), ph = i * 2.17 + 0.6;
      let hv = len / w.asp * (b.sy || 1) * (b.r === 'wall' ? grow : 1);
      const zW = gz0 + b.dz;
      let x0;
      if (b.x === 'L') x0 = ax + band.xL + (b.ox || 0);
      else if (b.x === 'E') x0 = ax + band.xE + (b.ox || 0);
      else if (b.x === 'G') x0 = (cam ? cam.position.x + (ax - cam.position.x) * (cam.position.z - zW) / Math.max(1, cam.position.z - gz0) : ax) + (b.ox || 0);   // nấp sau thân thần ô 1
      else x0 = ax + b.x;
      const c = piece();
      c.r0 = w.r0; c.r1 = w.r1; c.r2 = w.r2; c.r3 = w.r3; c.flip = b.fl || 1; c.gain = GAIN[b.p] || 1;
      let yTop;   // đỉnh ô
      if (b.yt !== undefined) yTop = T + b.yt;
      else if (b.ty !== undefined) yTop = T + b.ty + w.cm * hv;
      else if (b.top !== undefined) yTop = T + b.top * grow + w.cm * hv;
      else yTop = b.y + (b.u || b.v ? w.cm : PARTS[b.p][6]) * hv;
      if (b.r === 'wisp') yTop = T + b.y + PARTS[b.p][6] * hv;
      const rise = -(1 - ease) * (b.r === 'wall' ? 2.6 : b.r === 'wisp' ? 1.2 : tail ? 1.2 : 1.8) - band.sink;
      c.x = x0 + len / 2 + Math.sin(t * (b.r === 'wisp' ? 0.07 : 0.05) + ph) * (b.r === 'wisp' ? 0.6 : b.r === 'base' ? 0.18 : 0.06);
      c.y = yTop - hv / 2 + rise + (b.r === 'wisp' ? Math.sin(t * 0.13 + ph) * 0.12 : 0);
      c.z = zW; c.w = len * (1 + 0.012 * Math.sin(t * 0.23 + ph)); c.h = hv * (1 + 0.02 * Math.sin(t * 0.19 + ph * 1.3));
      c.seed = rnd(ph) * 10; c.a = (back ? vB : vF) * Math.min(1, pr * 1.3); c.sd0 = b.a || 1;
      c.foot = b.r === 'wall' || b.r === 'wisp' || b.r === 'crest' || b.r === 'front' ? 0 : b.r === 'base' ? 1.1 : 0.9;
      if (b.r === 'body') c.solid = 1.25; else if (tail) c.solid = 1.15;
      if (b.sb) { c.sb0 = b.sb[0]; c.sb1 = b.sb[1]; }
      c.e0 = b.eL || 0; c.e1 = b.eR || 0; c.e2 = b.hz || 0; c.e3 = b.r === 'wall' ? 0.7 : 1;
      if (b.r === 'base') c.solid = 1.1;
      if (night && (tail || b.r === 'base')) {
        // đêm: đuôi + chân dải sát mặt đường = mây thấp / sương ánh đèn phố: đáy tan mềm, hơi trong, ánh đèn hắt mạnh hơn
        // (không thành đống đất nâu / bồ hóng viền cứng trên vỉa hè)
        c.sb0 = 0.0; c.sb1 = Math.max(c.sb1, 0.42); c.sd0 = 0.86; c.sd2 = 1.9; c.solid = 1.0;
      }
    }
  }
  return {
    begin() { prevUsed = used; used = 0; n = 0; nG = 0; },
    // ghi nhận 1 thần (mảnh riêng dựng trong end()). o: { id, slot, gx, gz, top (mặt mây), sc (cỡ thần), ht (chiều cao thần, m), a, k (0..1 trồi lên), t }
    bank(p, o) {
      const fs = fpos[(o.slot | 0) & 3] || (fpos[(o.slot | 0) & 3] = [0, 0, 0]); fs[0] = o.gx; fs[1] = o.top - 1.0 * o.sc; fs[2] = o.gz + 2.0;
      // atlas tải xong khi thần này đang đứng trên mây vẽ cũ → gỡ mây cũ (một lần)
      if (p.clouds && p.clouds.length) { for (const cl of p.clouds) { cl.m.visible = false; if (cl.m.parent) cl.m.parent.remove(cl.m); cl.m.material.dispose(); } p.clouds.length = 0; }
      const v = variantFor(p, o.id); used |= 1 << v;
      // thần đang rời đi = g.k giảm (world3d: k = ent · (1 − lv)); giữ cờ tới khi thần trồi đủ lại
      if (p._pcK !== undefined && o.k < p._pcK - 1e-4) p._pcLv = true; else if (o.k >= 0.999) p._pcLv = false;
      p._pcK = o.k;
      if (nG < 4) {
        const g = band.gods[nG]; g.x = o.gx; g.z = o.gz; g.sc = o.sc; g.k = Math.min(1, Math.max(0, o.k)); g.ht = o.ht || 11 * o.sc; g.lv = !!p._pcLv; g.v = v; g.seed = p._pcSeed;
        nG += 1;
      }
    },
    // tia sét vừa phóng (đầu búa → mặt đường) từ thần ở ô slot: mây rực dọc đường tia + sáng trong lòng dải mây của chính thần đó
    zap(from, to, slot) {
      U.uBA.value.set(from.x, from.y, from.z, 0); U.uBB.value.set(to.x, to.y, to.z); zapOn = true;
      const c = fpos[(slot | 0) & 3] || fpos.find(Boolean); if (c) U.uFP.value.set(c[0], c[1], c[2], 0);
    },
    // dải chung + mảnh từng thần, sắp xa → gần, đổ vào InstancedMesh; đặt ánh sáng theo cảnh.
    // o: { t, flash, storm, biome, top, sh, a (độ hiện bão th.a), gx0, gz0 (chỗ thần ô 1), vip, sk (độ hiện biển Vua Biển Cả) }
    end(o) {
      const b = o.biome, sh = o.sh || null, t = o.t, T = o.top || 5, gx0 = o.gx0 === undefined ? 0 : o.gx0;
      if (lightKey !== b.key || shKey !== sh) { setLight(b, sh); lightKey = b.key; shKey = sh; }
      sunR = b.sun.dir[0] >= 0;
      // bão mới (lần đầu / sau quãng nghỉ): dải bắt đầu từ dưới, trồi lên lại
      let dt = 0;
      if (band.lastT === null || t - band.lastT > 0.5 || t < band.lastT) { band.pres.fill(0); band.xL = null; band.xE = null; band.tail = (o.sk || 0) > 0.001 ? 0 : 1; band.sink = 0; band.ax = gx0; }
      else dt = Math.min(0.1, t - band.lastT);
      band.lastT = t;
      // neo dải đi theo thần (world3d dời mỗi thần lerp dt·1,5 về chỗ ô của nó): khi bão kéo đi / tới, dải trượt cùng thần, không trượt trước
      band.ax = nG === 0 ? gx0 : band.ax + (gx0 - band.ax) * Math.min(1, dt * 1.5);
      // độ hiện: lớp TRƯỚC thần (thân dải, tầng đỉnh / trước / dưới, chân, đuôi, lõi, đụn trồi) giữ đặc tới khi bão gần tắt hẳn
      // (th.a ≈ 0,1) → thần chưa biến mất thì từ hông xuống vẫn khuất; tháp mây sau + mây vụn tan sớm hơn
      const aS = o.a === undefined ? 1 : o.a, vF = sstep(0.02, 0.1, aS), vB = sstep(0.08, 0.6, aS);
      // mọi thần cùng rời đi (hết bão): cả dải chìm theo thần chìm ÍT nhất (đỉnh dải luôn cao hơn hông mọi thần) → lúc bão tắt dải đã
      // gần chìm hết, không còn mảng mây lớn biến mất đột ngột
      let allLv = nG > 0, sk = Infinity;
      for (let i = 0; i < nG; i += 1) { const g = band.gods[i]; if (!g.lv) allLv = false; sk = Math.min(sk, (1 - g.k) * g.ht * KH); }
      const sinkT = allLv ? Math.max(0, sk - 0.6) : 0;
      band.sink = sinkT >= band.sink ? sinkT : band.sink + (sinkT - band.sink) * Math.min(1, dt * 2.5);
      godPieces(T, t, vF);
      if (o.gx0 !== undefined) bandPieces({ t, top: T, gz0: o.gz0 === undefined ? -8.6 : o.gz0, vip: o.vip || 0, sk: o.sk || 0 }, dt, vF, vB);
      for (let i = 1; i < n; i += 1) { const c = ord[i]; let j = i - 1; while (j >= 0 && ord[j].z > c.z) { ord[j + 1] = ord[j]; j -= 1; } ord[j + 1] = c; }   // sắp chèn (≤ 40 mảnh)
      let k = 0; while (k < n && ord[k].z < ZS) k += 1;   // [0, k) = mảnh xa, [k, n) = mảnh gần
      for (let i = 0; i < n; i += 1) {
        const c = ord[i], st = SET2[i < k ? 0 : 1], j = i < k ? i : i - k, A = st.at;
        pos.set(c.x, c.y, c.z); scl.set(c.w, c.h, 1); m4.compose(pos, quat, scl); st.mesh.setMatrixAt(j, m4);
        A.aRect.setXYZW(j, c.r0, c.r1, c.r2, c.r3);
        A.aP.setXYZW(j, c.a, c.flip, c.seed, c.solid); A.aQ.setXYZW(j, c.foot, c.sb0, c.sb1, c.gain); A.aS.setXYZW(j, c.sd0, c.sd1, c.sd2, c.sd3); A.aE.setXYZW(j, c.e0, c.e1, c.e2, c.e3);
      }
      SET2[0].mesh.count = k; SET2[1].mesh.count = n - k;
      for (const st of SET2) { st.mesh.instanceMatrix.needsUpdate = true; for (const a in st.at) st.at[a].needsUpdate = true; }
      // theo đèn THẬT của cảnh lúc này so với lúc bảng được chỉnh (giông đủ: nắng × 0,4, ánh trời × 0,65): mây tối dần theo
      // cơn giông, sáng lên theo chớp (ánh trời của cảnh + chớp) và theo độ phơi sáng — như mọi vật khác trong cảnh
      const sunN = opts.sun ? opts.sun.intensity / Math.max(1e-3, b.sun.int * 0.4) : 2.5 - 1.5 * (o.storm || 0);
      const envN = opts.scene ? opts.scene.environmentIntensity / Math.max(1e-3, (b.env || 1) * 0.65) : 1.54 - 0.54 * (o.storm || 0);
      const kx = opts.renderer ? opts.renderer.toneMappingExposure / (b.exposure || 1) : 1;
      const kh = 0.82 * kx * (0.75 + 0.25 * Math.min(sunN, 3)), kl = kx * (0.75 + 0.25 * Math.min(envN, 3));
      U.uHi.value.setRGB(lt.hi[0] * kh, lt.hi[1] * kh, lt.hi[2] * kh); U.uLo.value.setRGB(lt.lo[0] * kl, lt.lo[1] * kl, lt.lo[2] * kl);
      U.uRim.value.setRGB(lt.rim[0] * kh, lt.rim[1] * kh, lt.rim[2] * kh); U.uUnder.value.setRGB(lt.under[0] * kx, lt.under[1] * kx, lt.under[2] * kx);
      // màu không khí cho mây xa: ánh trời phần râm sáng lên chút (đêm: tối như trời đêm)
      U.uHaze.value.setRGB((lt.lo[0] * kl * 0.6 + lt.hi[0] * kh * 0.4), (lt.lo[1] * kl * 0.6 + lt.hi[1] * kh * 0.4), (lt.lo[2] * kl * 0.6 + lt.hi[2] * kh * 0.4));
      U.uLift.value = lt.lift; U.uDet.value = lt.det || 1.2; U.uNorm.value = lt.norm || 0; U.uCon.value = lt.con || 1; U.uGam.value = lt.gam; U.uDens.value = lt.dens || 1; U.uTime.value = t; U.uTop.value = T;
      U.uUh.value = lt.uh || 0.3;
      const f = (o.flash || 0) * (b.night ? 1 : 0.55); U.uFlash.value = f * 0.75; U.uBA.value.w = zapOn ? f * 1.35 : 0; U.uFP.value.w = zapOn ? f * 1.3 : 0;
      if (f <= 0.001) zapOn = false;
      const sx = b.sun.dir[0], sy = b.sun.dir[1], sl = Math.hypot(sx, sy) || 1; U.uSun.value.set(sx / sl, sy / sl);
    },
    mesh, meshes, noiseT
  };
}
