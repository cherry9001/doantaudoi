# Trận Chiến 2 Vị Thần — luật chơi

(mã game `tran-chien-2-vi-than`, trước đây tên Zombie Về Đích / `zombie-ve-dich`)

Game TikTok LIVE làm lại theo live **@vikhang079** (20/11/2026): một **đàn zombie xanh** tự chạy trên con đường dài
**40.000 m**. Người xem tặng quà ở **cột trái "UP"** để đẩy đàn zombie **tiến về đích**, hoặc ở **cột phải "DOWN"** để đẩy
**lùi về nhà**. Hai phe cùng đẩy một lúc thì thành màn **VS**: tia nước xanh đấu tia lửa, hai bên bị trừ mét bằng nhau, đàn
zombie trôi về phía phe yếu hơn. Giữ được đàn zombie trong **vùng đích 10 giây** là **CHIẾN THẮNG** (WIN +1); bị đẩy lùi về
vạch xuất phát thì **nhà zombie** (ngôi nhà ma bằng gỗ, cửa sổ sáng đèn) bị đánh, nhà sập là **THẤT BẠI** (WIN −1). Chữ trong game mặc định tiếng Việt như live mẫu
(đổi được sang **23 ngôn ngữ như trang OngChuLive**: Việt, English, Indonesia, Thái, Filipino, Mã Lai, Khmer, Lào, Myanmar, Nhật,
Hàn, Trung phồn thể, Hindi, Bengal, Urdu, Nepal, Ả Rập, Thổ Nhĩ Kỳ, Nga, Bồ Đào Nha, Tây Ban Nha, Pháp, Đức — chữ hô to, màn
GIỮ VỮNG / CHIẾN THẮNG / THẤT BẠI, nhãn dưới UP / DOWN, chữ "+N ZOMBIE"…; Ả Rập / Urdu viết từ phải sang trái).

**Cảnh 3D như thật** (three.js, đổ bóng, phản chiếu bầu trời HDR): nhân vật / xe / trực thăng / 2 vị thần là **mô hình 3D thật** (Sketchfab CC BY /
Poly Haven CC0 — tác giả ghi ở `assets/NGUON.txt`), phông nền là **ảnh 360° chụp thật** của từng nơi, mặt đất dùng chất liệu chụp thật
(nhựa đường, gạch lát, đá cuội, cát, cỏ). Không lấy hình / tên của game gốc. **Zombie là nhân vật hoạt hình tự dựng**
theo đúng kiểu ảnh mẫu user gửi: đầu hạt đậu xanh lá to (gần nửa thân) chúi ra trước, sáng lục vàng trên đỉnh, ô-liu đậm phía dưới;
**mắt lồi to tròn** nằm trong vành mí dày phía trước mặt (lòng trắng xám, tròng nâu / xanh / lục / hồng / tím, con ngươi to), con mắt
phía xa nhô thành vòm xám sau đầu; mõm tù tròn, miệng ngắn với 4–5 răng thưa; thân nhỏ áo thun (xanh đậm, đỏ, đen, vàng, nâu…), quần
lửng phồng, chân trần xanh, tay gập khuỷu với bàn tay vuốt to vươn ra trước, chạy sải dài hất gót, quay 3/4 về phía người xem; mỗi
con 1 màu áo / quần / mắt / độ sụp mí riêng.
Người dân là 2 người chạy thật (nữ áo hoodie trắng, nam áo đen); bị cắn thì thành 1 zombie mới. Máy không chạy được 3D (WebGL hỏng)
thì game tự vẽ bản 2D dự phòng (zombie hoạt hình đầu xanh to, mắt lồi).

## Màn hình (bố cục live mẫu, khung 1080×1920)

- **Cả khung là cảnh 3D**: phía trên là trời + thành phố / biển của ảnh 360° (trôi chậm theo quãng đường), giữa là con đường nhựa có
  vỉa hè, đèn đường, ghế đá, thùng rác, trụ cứu hoả, cây (tuỳ cảnh); phía dưới là mặt sân / cát / cỏ phía trước có chữ **WIN**. Đèn đường
  sáng thật ở cảnh đêm (vũng sáng trên mặt đường ướt). Lúc mới mở game có màn "Đang tải cảnh 3D…" vài giây (tải ~45 MB lần đầu).
- **Góc trên trái**: số **xu** đàn zombie nhặt được, số **zombie** trong đàn, **tốc độ** (m/s, âm = đang bị đẩy lùi).
- **Thanh quãng đường** có đầu zombie chạy, cờ ca-rô + "**30,602 / 40,000 m**".
- **Góc trên phải**: cúp **tổng thắng / tổng thua** của buổi live, dưới là **danh sách xe / chiêu đang chạy** (thẻ kính tối: ảnh mô hình 3D
  + số mét còn lại; chữ xanh = phe UP, cam = phe DOWN).
- **Bảng quà trái "UP · ĐẨY TỚI"** (nền xanh đậm) và **phải "DOWN · ĐẨY LÙI"** (nền đỏ đậm): mỗi hàng 1 thẻ to (236×58), nền
  gần như đặc có đổ bóng nên không chìm vào cảnh — **icon quà to** trong vòng tròn trắng ở mép ngoài, **TÊN kỹ năng** (XE RÁC, LỐC XOÁY,
  VUA BIỂN CẢ, TÀU HOẢ, THIÊN THẠCH, THẦN SẤM — đổi theo ngôn ngữ), **số mét to màu vàng** ("+1,000m", "+10Km", "+120Km", "+1.5Mm")
  và **hình kỹ năng 3D to** có quầng sáng phía sau; hàng COMBO hiện cả 3 hình kỹ năng (ra cả 3) + chữ COMBO; COMBO viền màu phe,
  COMBO VIP viền hồng, VIP SUPPER viền vàng. Cài đặt **🎁 Bảng quà**: tắt hẳn bảng quà; hoặc cho bảng **ẩn hiện liên tục nhẹ nhàng TỪNG THẺ MỘT,
  cả 2 bên cùng lúc** — hiện N giây (mặc định 8) → tiêu đề UP / DOWN rồi lần lượt từng hàng quà từ trên xuống mờ dần + trượt nhẹ ra
  mép màn (mỗi thẻ cách nhau 0,24 giây) → ẩn M giây (mặc định 2) → lần lượt hiện lại từng thẻ từ trên xuống, lặp lại (mặc định tắt =
  luôn hiện).
- **"WIN 6/30 🏆"** trên mặt sân phía dưới: số ván thắng trừ số ván thua (xanh lá, âm thì đỏ) / mục tiêu.
- Khi **VS**: số mét 2 phe + ảnh đại diện người góp nhiều nhất mỗi phe (kèm người thứ 2 nhỏ hơn) + chữ **VS**, tia nước xanh từ
  trái đấu tia lửa từ phải; phe nào nhiều mét hơn thì điểm va chạm bị đẩy sang phía kia và luồng của phe đó to hơn.
- Chỉ 1 phe đẩy: trên xe hiện **số mét + ảnh đại diện** người góp nhiều nhất, phe có nhiều xe / thần thì có nhãn **x2, x3…**
  (số xe / thần của phe). Danh sách góc phải gộp theo loại: tổng số mét + **x số chiếc** (VD "4,173m x5" = 5 tàu hoả).
- **Người vừa tặng**: thẻ trượt vào (nảy nhẹ) từ phía phe mình — nền xanh (UP) / đỏ cam (DOWN), ảnh đại diện viền trắng, tên, icon
  quà đã tặng (tương tác: ❤️), "**+1,000m**" vàng, "x5" nếu tặng combo; mỗi phe hiện cùng lúc 3 thẻ, mỗi thẻ 2 giây (chỉnh được,
  0 = tắt). **Thẻ xếp hàng, KHÔNG BỎ AI**: đông người thì thẻ chờ lần lượt ra — quà người thật trước (quà to trước), rồi tương tác, clone
  sau cùng; hàng chờ dài thì mỗi thẻ hiện ngắn lại (tối thiểu 0,9 giây) nhưng ai cũng được hiện, kể cả khi sang ván mới; cùng 1 người
  thả tim / chia sẻ liên tục thì gộp vào 1 thẻ (cộng mét, "x" số lần). Chỉ thẻ clone mới có thể bị bỏ bớt khi quá đông. Mỗi xe / chiêu tới
  có **chữ to kiểu truyện tranh** + loé vạch tốc độ phủ cả màn nửa giây: "XE RÁC!! RẦMMM!", "TÀU HOẢ!", "THIÊN THẠCH!!",
  "LỐC XOÁY!!", "VUA BIỂN CẢ!!", "THẦN SẤM!!", "COMBO!!"…
- **MỖI QUÀ = 1 XE / 1 THẦN** (số mét từng quà tính riêng) nhưng **cùng loại thì GỘP LÀM 1 như 2 vị thần**: VD 5 người tặng tàu hoả →
  5 tàu hoả lần lượt phi từ rìa màn vào (cách nhau 0,35 giây), chiếc sau **lao vào đúng chỗ chiếc đang đứng rồi nhập vào** (va vào
  thì rung nhẹ) — trên màn **chỉ thấy 1 tàu hoả**, nhãn số mét ghi tổng mét của phe + **x2, x3…** (áp dụng cho xe rác, lốc xoáy, tàu hoả,
  thiên thạch; lốc xoáy nổi trên biển cũng nhập làm 1). Tặng combo ×5 cũng ra 5 xe nhập làm 1. **Không ăn bớt quà nào**: tặng N quà giống
  nhau (1 lần ×N hay N lần) = **N lần kỹ năng** — N chiếc lần lượt phi vào (mỗi chiếc 1 lần húc / rơi xuống: tiếng nổ, bụi, rung màn),
  mỗi chiếc đủ số mét của 1 quà; mỗi loại xe / chiêu lao vào liền tới 12 chiếc (quá 12 thì chờ, tới lượt phi vào, mét vẫn đủ). **Xe nào hết số mét thì rời đi
  trước** (xe tới trước bị trừ mét trước), chiếc đã nhập sẵn hiện ra đúng chỗ đứng tiếp. Mỗi loại xe / chiêu lao vào cùng lúc tối đa **12 chiếc** (Vua Biển Cả / Thần Sấm 4 vị), dư thì chờ ngoài màn, tới lượt
  mới phi ra (số mét vẫn tính đủ). Riêng **xe tăng** của tim / theo dõi / chia sẻ gộp chung 1 xe.
- Khác loại cùng phe cũng chồng lên nhau: xe nhỏ đứng trước, xe to phía sau (VD xe tăng trước, xe rác sau, lốc xoáy phía sau cùng;
  thiên thạch trước đầu tàu hoả).
- **Xe / chiêu 3D**: xe rác xanh sơn bóng, tàu hơi nước BR52 đen đỏ (bánh + tay biên chạy theo tốc độ), xe tăng Sherman rằn ri (nòng
  súng hướng về đàn zombie),
  lốc xoáy bụi cuộn (lốp xe, thùng gỗ bay quanh), thiên thạch = tảng đá thật có vân nham thạch đỏ rực, đuôi lửa + khói, chiếu sáng
  cả mặt đường.

## Đàn zombie trên đường

- Đàn tự chạy **50 m/s** khi không có xe nào đẩy (chỉnh được). **Trong 1 ván cảnh nền giữ nguyên 1 cảnh** (không đổi theo quãng
  đường); **hết mỗi ván — thắng hay thua — sang ván mới là đổi sang 1 cảnh khác** (không trùng cảnh ván trước; cảnh mới được tải sẵn
  trong lúc hiện màn CHIẾN THẮNG / THẤT BẠI, ván mới bắt đầu thì màn tối nửa giây rồi sáng ở cảnh mới; bấm "Chơi lại ván mới" cũng đổi). Có 6 cảnh ảnh thật: **Thành phố đêm bên sông** (tháp truyền hình, nhà cao tầng đèn neon phản
  chiếu mặt sông, đường ướt), **Bờ biển hoàng hôn** (trời đỏ cam, biển), **Bãi biển** (cát, biển xanh, nắng), **Phố cổ mưa đêm** (nhà
  vàng cửa xanh, đá cuội ướt, đèn lồng), **Quảng trường châu Âu** (toà thị chính gạch đỏ), **Đồng quê sương sớm** (nắng sớm, sương,
  cây lớn, hàng rào).
  - Cài đặt **"🌃 Cảnh nền: chọn cảnh"**: mặc định **Ngẫu nhiên** — mỗi lần mở game là 1 cảnh khác lần mở trước (để các buổi live không
    giống nhau) và mỗi ván 1 cảnh khác; hoặc chọn hẳn 1 cảnh cố định thì giữ nguyên cảnh đó (không đổi theo ván).
  - Cài đặt **"🌃 Cảnh nền: hết mỗi ván đổi sang cảnh mới"**: mặc định **bật** (tắt thì giữ 1 cảnh suốt buổi live).
  - Cài đặt **"🌃 Cảnh nền: tự đổi sau mỗi bao nhiêu phút"**: mặc định **0 = không đổi** (giữ 1 cảnh). Đặt N > 0 thì cứ đúng N phút
    (giờ thật) đổi sang 1 cảnh khác cảnh đang có. Nút lệnh **"🌃 Đổi cảnh nền ngay"** đổi tức thì. Lúc đổi: màn tối dần nửa giây rồi sáng
    lại ở cảnh mới (bảng quà / chữ vẫn hiện).
- Đầu ván có **12 zombie**. Người dân đứng trên đường bỏ chạy, bị đàn đuổi kịp là **bị cắn thành zombie**: số zombie góc trên
  trái **+1 cho mỗi người bị cắn** và hiện chữ xanh **"+1 ZOMBIE"**; cắn nhiều người liền nhau thì gộp vào 1 chữ (**"+2 ZOMBIE"**,
  **"+3 ZOMBIE"**…) — số trên chữ đúng bằng số vừa cộng. **Giới hạn số zombie** (cài đặt, mặc định **100**): đủ rồi thì cắn người
  không cộng thêm, hiện chữ vàng **"ĐÃ ĐỦ 100 ZOMBIE!"** (tối đa 3 giây 1 lần); nâng giới hạn lên thì cộng tiếp. Như live mẫu, trên màn chỉ dựng **vài con chụm lại** (14 con → 4 con, 70 con → 10 con,
  tối đa 14), chen nhau thành đám đông theo nhiều làn ngang mặt đường; bị kẹp giữa 2 phe thì dồn thành cụm chặt. Đàn **nhặt xu** dọc đường. **Xe ô tô có người ngồi bên trong** chạy chắn giữa đường (xe cảnh sát 1–2 người, xe dân sơn 8 màu 1–4 người; nhìn rõ người qua
  cửa kính): đàn zombie lao tới vồ xe → xe rung lắc, **4 cửa bật mở**, **từng người nhảy ra** khỏi xe xuống mặt đường rồi bị đàn cắn
  **hoá zombie** (mỗi người +1 zombie, chữ "+N ZOMBIE" cộng đúng số người trong xe; đủ giới hạn zombie thì không cộng), sau đó xe trống
  bị **hất tung** ("BOANG!"). Đàn **không mất zombie nào** (số zombie chỉ tăng, không tự giảm).
- **Trực thăng chiến đấu** (Mi-24 3D rằn ri, cánh quạt chính + đuôi quay, nòng súng xoay) mỗi 35–60 giây **bay từ phía trước tới
  đón đầu đàn zombie** (mũi hướng về đàn), lượn nhấp nhô, **chúi mũi xả súng máy THẲNG VÀO ĐÀN ZOMBIE** (mỗi viên đạn thân máy bay
  **giật lùi** + ngóc mũi lên rồi bật lại như lò xo, phóng tên lửa giật mạnh hơn): từng loạt 8–12 viên đạn vạch sáng cách nhau 0,065 giây
  (nghỉ 0,3–0,6 giây giữa các loạt) quét dọc đàn, tháp súng dưới mũi cúi theo chỗ bắn, lửa đầu nòng, trúng zombie bắn tia lửa + nhớt
  xanh; mỗi lượt **phóng tối đa 4 tên lửa** (0,9–1,4 giây / quả, luân phiên 2 ống phóng) có vệt khói trắng, **nổ ngay giữa đàn** (quả
  cầu lửa, khói đen, tia lửa, rung màn) kèm chữ đỏ **"-100m"**. **Bị bắn trúng thì đàn zombie bị đẩy TỤT VỀ** (cảnh nền trôi ngược,
  số mét giảm): mỗi viên đạn trúng đẩy lùi 1,2% và mỗi quả tên lửa 10% của ô cài đặt **"trực thăng bắn đẩy lùi … mét mỗi lượt bay"**
  (mặc định **1.000 m** ≈ 1 lượt bay; 0 = chỉ bắn, không đẩy). Đàn bị đẩy lùi nhanh nhất 1.200 m/s, **không mất zombie nào**; đang có
  xe UP đẩy thì bị trừ bớt tốc độ. Bay qua giữa màn thì thả **hộp gỗ "?"** có dù; đàn nhặt được thì có **sức mạnh 9 giây**
  (chữ xanh + thanh thời gian giữa trên): **KHỔNG LỒ!** (zombie đầu đàn to gấp 2,3 lần, mắt bắn tia laser hồng xuống đường),
  **BÓNG BAY!** (mỗi zombie buộc 1 quả bóng bay bóng loáng, cả đàn bay lơ lửng), **VÀNG!** (mưa xu vàng). Sức mạnh chỉ để đẹp,
  **không đổi tốc độ / quãng đường** (giống live mẫu). (Bản 2D dự phòng còn thêm RỒNG, NINJA, CẦU THỦ, SÓNG THẦN.)
- Số zombie / xu chỉ để khoe (hiện ở màn CHIẾN THẮNG / THẤT BẠI), không ảnh hưởng thắng thua. Tắt được người dân / xe cản / trực
  thăng trong Cài đặt (tắt "trực thăng" thì không còn trực thăng bay qua bắn / thả hộp; nút lệnh **🚁 gọi trực thăng chiến đấu tới bắn
  đàn zombie ngay** vẫn gọi được 1 lượt để xem, khi đó không thả hộp).

## Cách chơi / tương tác

| Người xem làm gì | Ra gì |
|---|---|
| Tặng quà ở **cột trái UP** | Thêm xe / chiêu phe UP mang N mét, **đẩy đàn zombie tiến về đích** |
| Tặng quà ở **cột phải DOWN** | Thêm xe / chiêu phe DOWN mang N mét, **đẩy đàn zombie lùi về nhà** |
| **Thả tim** | **xe tăng phe UP 300 m × số tim** — tính đủ mọi tim, không giới hạn số tim mỗi lần |
| **Theo dõi** (follow) | Xe tăng phe UP **1.000 m** — mỗi lượt theo dõi đều tính |
| **Chia sẻ** (share) | Xe tăng phe UP **1.000 m** — mỗi lượt chia sẻ đều tính (không chặn) |
| Bình luận, vào phòng | Không làm gì |
| Quà không có trong 2 cột | Tính cho **phe UP** (xe rác): mỗi xu = số mét hàng ① (1.000 m) — đổi được sang phe DOWN / bỏ qua |

Tặng combo ×N thì ra **N xe / N thần** (mỗi chiếc đủ số mét của 1 quà). Cùng loại xe đang chạy thì **thêm xe mới**, không gộp. **Không mất quà / tương tác nào**:
quà / tương tác tới đúng lúc màn CHIẾN THẮNG / THẤT BẠI thì để dành (tương tác cộng dồn theo từng người, không giới hạn số lượt),
ván mới bắt đầu là chạy ngay. Quà tặng liên tục (giữ nút combo) được core gom thành 1 lần với đủ số món (chuỗi 50 hoa hồng = 50 xe rác).
Hàng quà đặt là tim / theo dõi / chia sẻ: thả 20 tim một lần = 20 phần quà của hàng đó. Thử dồn dập (21/11): 40 người tặng Hoa hồng +
20 người GG + 30 lần thả 20–30 tim + 10 chia sẻ + 5 theo dõi trong ~2 giây → đủ 40 xe rác, 20 tàu hoả, đủ mét xe tăng, 67 thẻ đều hiện.

## Bảng quà mặc định (đúng 2 cột trong live mẫu, dò icon bằng bộ quà TikTok thật)

| Hàng | Số mét | Cột trái UP (đẩy tới) | Cột phải DOWN (đẩy lùi) |
|---|---|---|---|
| ① | 1.000 m | **Rose** (1 xu) → Xe rác | **GG** (1 xu) → Tàu hoả |
| ② | 10.000 m | **Journey Pass** (10 xu) → Lốc xoáy | **Rosa** (10 xu) → Thiên thạch |
| ③ | 20.000 m | **Perfume** (20 xu) → **Vua Biển Cả** | **little kisses** (20 xu) → **Thần Sấm** |
| ④ COMBO | 120.000 m | **Hand Heart** (100 xu) | **Marvelous Confetti** (100 xu) |
| ⑤ COMBO VIP | 400.000 m | **Boxing Gloves** (299 xu) | **Corgi** (299 xu) |
| ⑥ VIP SUPPER | 1.500.000 m | **Watermelon Love** (1.000 xu) | **The Magic Lamp** (1.000 xu) |

- **COMBO** = ra **cả 3 xe/chiêu** của phe đó cùng lúc (xe rác + lốc xoáy + Vua Biển Cả, hoặc tàu hoả + thiên thạch + Thần Sấm),
  số mét chia đều 3. **COMBO VIP** như COMBO nhưng xe to hơn, đẩy nhanh ×1,25. **VIP SUPPER** to nhất, đẩy nhanh ×1,6, rung màn.
- **Vua Biển Cả** (Perfume): bên trái, phía sau con đường, biển dâng thành **một ngọn sóng lớn đang VỠ như sóng biển thật quay
  phim** (không phải bức tường / mô hình đứng yên): **đầu ngọn nhô lên thành những mũi nhọn** cao thấp khác nhau (mũi sắc, trôi chậm
  dọc ngọn) và **mép ngọn luôn cong tới trước** như sóng thật sắp đổ (lúc đổ thì cuộn mạnh hơn thành ống); mặt sóng **lõm**, càng lên càng dốc rồi **thẳng đứng**; **mép ngọn cuộn tới
  trước thành ống sóng**, màn nước mỏng xanh ngọc trong suốt đổ xuống, dưới mép là **lòng ống tối** (mép che ánh trời); màn nước
  đập xuống thì **nổ tung thành nước trắng** rồi nước trắng **đổ ào xuống mặt sóng** thành từng lưỡi dài ngắn khác nhau, để lại ren
  bọt. Ngọn **vỡ dần dọc chiều dài** (chỗ vỡ chạy dần sang phải ~1,7 m/giây, mỗi đoạn ngọn ~6 giây một nhịp, có đoạn đổ ụp thành ống,
  có đoạn chỉ tràn trắng): **cùng lúc chỗ thì đang dâng dốc, chỗ mép đang đổ, chỗ đã vỡ trắng** — đỉnh đã vỡ sôi lổn nhổn, mép trên
  tơi thành bụi; đoạn vừa vỡ xong hạ thấp rồi dâng lại. Cả con sóng **dồn tới / lùi lại chậm** và mạnh / nhẹ theo từng đợt, không
  đứng im. Thân nước **xanh ngọc đậm** — chân sóng xanh biển gần đen, lên gần ngọn sáng dần thành **xanh ngọc trong** (ánh trời lọt
  qua phần nước mỏng); cảnh có nắng ở sau sóng (Hoàng hôn, Đồng quê bình minh) thì màn nước / dải nước mỏng dưới mép sáng rực.
  Mặt sóng có **gờ sóng nhỏ nằm ngang chạy lên ngọn**, gợn gió nhiều cỡ, ren bọt bị kéo ngược lên (không còn sọc dọc đều), phản
  chiếu bầu trời. **Bọt là ảnh bọt biển chụp thật** (nước trắng mờ đục, sáng, không bóng như giấy bạc). **Chân sóng** là dải nước
  trắng sủi, phủ kín vỉa hè bên kia đường; **nước tràn mỏng loang ra mặt đường thành từng lưỡi** dài ngắn không đều (dài ra khi
  nước trắng đổ tới chân, rút dần khi đoạn ngọn dâng lại), mép có viền bọt, nước rút để lại vệt ướt bóng. **Nước tung toé liên tục
  như thật**: gió thổi bụi nước thành màn sương mỏng bay ngược khỏi đỉnh sóng (nhiều ở đoạn dốc / đang đổ / vừa vỡ), **nổ nước
  trắng đúng chỗ màn nước vừa đập xuống** (chuỗi nổ chạy dọc ngọn theo chỗ vỡ), khối nước trắng sôi trên đỉnh đã vỡ, vỡ thành giọt
  li ti + sương rồi rơi xuống, bọt trượt dọc mặt sóng; vai sóng bên phải sập ầm tung khối nước, tấm nước + sương; chân sóng tung
  bọt (mạnh lúc nước trắng đổ tới) và thỉnh thoảng hắt ào nước ra mặt đường — nước rơi xuống đường thành vệt ướt sẫm rồi khô nhanh.
  Bụi nước được chiếu sáng theo cảnh (nắng trắng, ngược nắng viền sáng ấm, đêm chỉ ánh trăng / đèn phố, chớp lóe khi sét), chìm
  mềm vào mặt nước, nằm sau mây của Thần Sấm khi mây ở phía trước; máy yếu (dưới 45 khung/giây) thì tự giảm một nửa số hạt nước. Vai sóng bên phải thấp dần theo đường gồ ghề, vẫn là
  nước xanh đặc, viền trên rách lởm chởm có nước trắng. Cảnh đêm: nước xanh sẫm gần đen, chỉ ánh đèn / trăng phản chiếu, bọt xám
  dịu, không phát sáng. Phía sau ngọn sóng là **mặt biển có sóng thật** chạy về phía người xem, lăn tăn, mũ trắng thưa, càng xa càng
  hoà vào màu biển / chân trời của ảnh nền; mép phải mặt biển mờ dần, không thành vách. Càng nhiều mét nước biển dâng càng cao, ngọn sóng càng lớn
  (VIP lớn hơn). Vua Biển Cả là **nhân vật anh hùng biển cả 3D có cử động** (tự làm theo tinh thần "vua biển cả" kiểu
  Aquaman nhưng tự thiết kế, không chép trang phục DC / phim, không chép mặt hay hình xăm diễn viên nào): **cởi trần**, ngực bụng
  vạm vỡ 6 múi, da **rám nắng màu đồng** bóng nước; **tóc dài gợn sóng nâu sẫm, ngọn tóc cháy nắng sáng màu** + **râu quai nón rậm**;
  **hình xăm bộ lạc chủ đề biển** (tự vẽ: vảy cá, sóng cuộn, răng cá mập, đinh ba) phủ vai + bắp tay trái và tràn xuống nửa ngực
  trái; vai phải đeo **giáp vai vảy xanh ngọc viền vàng** ôm sát bắp vai + vòng bắp tay vàng gắn ngọc; 2 cẳng tay đeo **giáp tay vảy
  xanh ngọc**; **thắt lưng vảy vàng** khoá tròn gắn ngọc xanh ngay mặt nước; vương miện vàng nhỏ gọn, mũi trước hình đinh ba; vòng cổ
  vàng xoắn; tay phải cầm **đinh ba vàng**; nét mặt cương nghị, mắt xanh rêu tự nhiên) đứng giữa biển **ngay sau ngọn sóng, chỉ lộ nửa người trên** (mặt nước ngang rốn); mới tới thì
  **giơ cao đinh ba gọi sóng** rồi đứng thở, quay đầu, tay trái giơ bàn tay mở ra lệnh cho biển; vừa trồi lên thì nước nhỏ giọt từ tay / râu / đinh ba; đầu đinh ba phát sáng có tia điện; sau lưng vua **trong rõ** (không phủ quầng sáng mờ, chỉ loé ngắn lúc có vị lao vào nhập). Khi VS, đầu đinh ba **phun dòng nước xoáy** đấu phe DOWN. Lốc xoáy có thì xoáy ngay chân ngọn sóng.
  **Tặng bao nhiêu ra bấy nhiêu Vua Biển Cả** (mỗi quà 1 vị, hiện cùng lúc tối đa 4): vị mới **xuất hiện từ RÌA TRÁI màn rồi lao ngang vào chỗ** cùng con sóng tràn vào (đứng sẵn, **không chui từ dưới lên**; hiện ngay khi tặng, không khựng hình) kèm **cột nước
  lớn phun cao 2 bên thân** (không phun ngay trước mặt — người tặng luôn thấy rõ mặt vua của mình; bụi nước bay ngang trước mặt / ngực
  vua tự mờ bớt). **Nhiều vị GỘP LÀM 1, không đứng riêng**: người khác tặng thêm thì vị mới cũng từ rìa trái màn **lao
  vào nhập đúng chỗ vị đang đứng** (hào quang loé sáng) — trên màn **chỉ thấy 1 Vua Biển Cả**, số vị hiện ở nhãn số mét (**x2, x3, x4**);
  mỗi lần có vị nhập vào thì vua giơ cao đinh ba gọi sóng lại. Vị nào hết số mét thì vị đã nhập sẵn đứng tiếp đúng chỗ, đúng dáng (không
  giật); vị cuối cùng hết số mét thì **chìm xuống biển** (nước phun lên lần nữa).
- **Thần Sấm** (little kisses): bên phải kéo tới **một dải mây tích DÀI liền mạch** (cắt từ ảnh chụp dải mây tích / mây giông thật):
  dải mây chạy từ quanh giữa màn **sang hết mép phải và còn kéo dài khuất ngoài màn**, đỉnh súp lơ cao thấp khác nhau suốt chiều dài
  (không lặp lại một kiểu), nhiều tầng trước sau, phía sau các thần có **tháp mây cao xa dần**, vài **cụm mây nhỏ lơ lửng** trên dải;
  khi bên trái **không có Vua Biển Cả** thì dải mây thấp dần **kéo dài sang trái gần tới mép màn** (đầu dải thu tròn như đầu đám mây
  thật), Vua Biển Cả tới thì đuôi trái **rút về + tan ngay (~0,3 giây, trước khi sóng dâng)** để không che phía biển. Mây cuồn cuộn chậm, chân dải tan thành đụn sương sát
  mặt đường; ánh sáng theo từng cảnh: ngày nắng trắng, ngày âm u xám dịu, hoàng hôn / bình minh vàng ấm, ban đêm thành **mây giông
  xám xanh**, nửa dưới rực ánh đèn phố (phố đêm Thượng Hải hồng tím, phố cổ vàng cam; chân mây sát mặt đường như sương ánh đèn); tối dần theo cơn giông, mỗi tia sét làm sáng rực trong lòng mây của đúng vị
  thần vừa giáng. Thần Sấm là **thần sấm Bắc Âu 3D có cử động** (tự làm
  theo tinh thần Thor thần thoại, không chép trang phục / logo Marvel, không giống diễn viên nào): **thân hình vạm vỡ, ngực nở, vai rộng,
  2 cánh tay trần cuồn cuộn cơ bắp**, **gương mặt nam tính góc cạnh** (quai hàm vuông, mày chau, mí mắt hạ — ánh nhìn nghiêm),
  **mắt xanh băng phát sáng**, **tóc vàng óng dài vuốt ngược** xoã xuống vai + **2 bím tết từ thái dương ra sau** (tóc, bím đung đưa
  theo gió), **râu vàng rậm + ria mép**; **giáp ngực thép đen rèn tay** (thép xám đen có vết búa rèn, sống giữa ngực nổi, mép cuộn vàng,
  dải nút thắt Bắc Âu bạc quanh cổ, huy hiệu nút thắt vàng giữa ngực, 3 lớp giáp bụng chồng nhau có đinh tán, dây da đeo vai khoá
  vàng), **giáp vai trái nhiều lớp** thép đen viền vàng chạm nút thắt bạc, **hộ cổ tay thép + da** nẹp vàng, vòng vàng cổ tay, thắt
  lưng da, **áo choàng đỏ thẫm viền nút thắt vàng bay trong gió**; tay phải cầm **búa thần thép rèn** (đầu búa khắc nút thắt vàng, cán
  quấn da), tay trái nắm chặt giơ ngang vai; **điện nổ lách tách (lõi trắng, quầng xanh) dọc cánh tay, nhảy quanh đầu búa và nắm tay
  trái** (giáng sét thì điện dày + sáng hơn, viền búa loé xanh, thần vung búa sang ngang về phía đàn zombie, tay trái thu về hông))
  **đứng trên mây, chỉ lộ nửa người trên** (mây che kín từ hông xuống),
  **giơ búa lên trời**, đầu búa sáng điện; thỉnh thoảng (≥ 3 giây / lần) **vung búa** giáng xuống rồi lại giơ lên (nhiều thần thì
  mỗi vị lệch nhịp, không cử động giống hệt nhau). Thần Sấm
  **liên tục phóng sét 3D** (0,5–1,2 giây / lần, VIP nhanh hơn) **từ đầu búa** xuống đường ngay trước mặt đàn zombie: tia sét có nhánh, chớp sáng cả cảnh, tia lửa, khói, rung màn, tiếng
  sấm. Khi VS với Vua Biển Cả thì **sét đấu dòng nước** giữa 2 thần: **bên nào nhiều mét hơn thì điểm va chạm bị đẩy về phía bên ít
  mét** (Vua Biển Cả mạnh hơn → dòng nước đẩy sét lùi về phía Thần Sấm, và ngược lại), giống luồng VS trên cao.
  **Tặng bao nhiêu ra bấy nhiêu Thần Sấm** (mỗi quà 1 vị, hiện cùng lúc tối đa 4; **mọi vị đứng chung trong cùng 1 dải mây dài**, thêm
  thần thì dải dài ra / tháp mây phía sau cao thêm chút, có thần VIP thì thêm 1 tháp mây): thần đầu tới thì cả dải mây **trồi lên + hiện
  dần**, thần mới **xuất hiện từ RÌA PHẢI màn rồi lao ngang vào chỗ** cùng dải mây kéo vào (đứng sẵn, **không chui từ dưới lên**, mây che hông ngay từ lúc lao vào; hiện ngay khi tặng, không khựng hình; có cụm mây trồi theo trước eo), **nhiều thần GỘP LÀM 1, không đứng
  riêng**: người khác tặng thêm thì thần mới cũng từ rìa phải màn **lao vào nhập đúng chỗ thần
  đang đứng** (điện loé mạnh) — trên màn **chỉ thấy 1 Thần Sấm**, số vị hiện ở nhãn số mét (**x2, x3, x4**); mỗi lần có thần nhập vào thì
  thần vung búa giáng xuống 1 lần; thần nào hết số mét thì vị đã nhập sẵn đứng tiếp đúng chỗ, đúng dáng; sét vẫn phóng từ búa (nhiều thần thì sét dày hơn, tối đa ×2,5); thần nào hết số mét thì chìm vào mây, hết thần thì cả dải
  mây **chìm xuống cùng các thần** (vẫn che kín từ hông xuống tới lúc thần biến mất) rồi tan; mây mọc / tan từ ruột dày ra mép
  như mây cuộn thật (không mờ đều cả tấm).
- Có Vua Biển Cả hoặc Thần Sấm thì trời bão (tối lại, mưa, chớp), máy quay lùi ra một chút để thấy cả thần.
- **Nhiều người tặng quà cùng lúc thì máy quay lùi ra xa thêm** cho đủ chỗ mọi chiêu: mỗi loại chiêu đang chạy thêm lùi 5%, mỗi chiêu
  thêm cùng loại lùi 1,2% (xa nhất còn 64% cỡ thường, thần / xe vẫn đủ to); hết chiêu thì máy quay từ từ tiến lại gần.
- **Cây / ghế / cột đèn ven đường không che, không nhô lên**: cây đứng trước và chồng lên Vua Biển Cả / Thần Sấm; mọi vật ở lề bên kia
  nằm trong vùng sóng biển hay dải mây Thần Sấm (cột đèn, ghế, cây… khỏi nhô lên khỏi mặt sóng / mây); vật ở cả 2 lề chồng lên chỗ xe /
  chiêu đang chạy qua → tan dần (lốm đốm) rồi ẩn đi; thần / xe đi rồi thì hiện lại.
- Mỗi hàng đổi được quà (cả tim / theo dõi / chia sẻ / bỏ hàng) và số mét trong Cài đặt; 2 cột dùng chung số mét mỗi hàng.
- Nhận quà theo tên (tiếng Anh hoặc tiếng Việt) + giá 1 món.

## Luật đẩy (số liệu trong code)

- **Chỉ 1 phe có xe**: xe đẩy với tốc độ riêng — xe tăng **180 m/s**, xe rác **234**, lốc xoáy **260**, Vua Biển Cả **300**, tàu
  hoả **234**, thiên thạch **300**, Thần Sấm **260** (COMBO VIP ×1,25, VIP SUPPER ×1,6; **khác loại** cùng phe thì cộng tốc độ,
  tối đa 950 m/s; **nhiều chiếc cùng loại không nhanh hơn mà đẩy được lâu hơn**). Đàn đi được bao nhiêu mét thì phe **trừ bấy
  nhiêu mét** (chia cho từng loại theo tỉ lệ số mét; trong 1 loại trừ chiếc tới trước); chiếc nào hết mét thì rời đi.
- **Hai phe cùng có xe → VS**: mỗi giây **hai bên bị trừ số mét bằng nhau** = Tốc độ VS (0,21) × (½ số mét của bên ít hơn,
  kẹp 400 → 12.500) — tức từ **84 đến 2.625 m/giây** mỗi bên. **Bên nào nhiều mét hơn thì đẩy đàn zombie về phía bên ít mét**:
  UP nhiều hơn → đàn trôi tới (về phía DOWN), DOWN nhiều hơn → đàn trôi lùi (về phía UP), **50 m/s** (ô "tốc độ trôi VS").
  **Cứ va nhau là rung màn** (rung cả khung hình — trời, cảnh xa, nhân vật — như máy quay bị va; nhẹ, ngắn ~0,3 giây): 2 bên VS vả nhau
  (vừa vào VS rung + tiếng ầm, giằng co thì rung lăn tăn và cứ 0,55–1 giây một nhịp va), đàn zombie vồ xe, quà cộng thêm vào xe / chiêu
  đang chạy (xe giật), Vua Biển Cả / Thần Sấm lao tới va vào chỗ, đàn bị ép vào nhà, đạn trực thăng trúng đàn (tắt cả bằng ô "⚔️ VS: rung
  màn nhẹ mỗi khi va chạm", mặc định bật; nổ tên lửa, sét đánh, xe tới húc đàn, thua ván vẫn rung như cũ). Bên nào hết mét trước thì bên kia đẩy tiếp với tốc độ xe.
  - Tuỳ chọn: **Chậm dần cuối VS** (bên ít mét sắp hết thì trôi chậm lại, tới ¼), **Tăng tốc VS lớn** (chênh nhau 10 lần thì
    trôi nhanh gấp đôi, tối đa ×3).
- **Về đích**: chạm vạch 40.000 m thì **đàn zombie đứng yên tại đích, cảnh nền thôi trôi** (dù xe vẫn đẩy; tốc độ hiện 0 m/s);
  vào 80 m cuối là hiện **"GIỮ VỮNG! Đứng trong vùng đích 10 giây để chiến thắng"** + vòng
  đếm ngược 10 → 1 (giọng đọc 3-2-1). Bị đẩy ra khỏi vùng đích thì đếm lại từ đầu. Đủ 10 giây: **"CHIẾN THẮNG! Về đích 40,000 m ·
  Coin … · Còn x… zombie"**, WIN +1, pháo hoa, kèn ăn mừng 7 giây rồi sang ván mới (mọi xe bị xoá, đàn về 0 m).
- **Bị đẩy lùi về 0 m**: đàn bị ép sát nhà nên cũng đứng yên (cảnh nền thôi trôi); ngôi nhà ma bằng gỗ (cửa sổ sáng đèn) hiện sau lưng đàn, thanh máu nhà **40.000 m**; phe DOWN đẩy tiếp bao nhiêu mét
  thì **trừ máu nhà** bấy nhiêu (nhà rung, tiếng gỗ). Nhà về 0: **"THẤT BẠI! Nhà zombie đã bị phá"**, WIN −1, sang ván mới với nhà
  đầy máu. Tắt "trừ máu nhà" thì nhà không bao giờ sập. Bật "Nhà hồi máu" thì không bị đánh 5 giây là hồi 1%/giây.
- **Nổ** (nút lệnh): đẩy đàn tới ngay số mét trong Cài đặt "Nổ" (mặc định 0 = tắt) — như phím 0 của game gốc.

## Acc clone (người xem giả)

1. **Luôn ưu tiên người thật**: người thật tặng quà / thả tim / theo dõi / chia sẻ là **bỏ NGAY toàn bộ phần mét của clone** trên mọi
   xe (xe chỉ có clone thì rời đi). Còn xe của người thật đang chạy, hoặc người thật vừa tương tác chưa đủ **8 giây** (chỉnh được),
   thì clone không tặng gì.
2. **Tắt acc clone là dừng hẳn ngay**: mọi xe / phần mét / thẻ / chữ hô của clone bị xoá liền, kể cả xe clone đang chờ lượt và quà
   clone để dành lúc màn thắng / thua — **không clone nào nhảy ra nữa** (nút "Thử đông người" cũng không chạy); bật lại mới chạy.
3. Có acc **ocmm game live** (ảnh đại diện = logo OngChuLive), hành xử như clone khác, mỗi lúc chỉ 1 bản.
4. Tên clone **toàn bộ tiếng Anh** (Emma Johnson, jake.miller99…), ảnh mặt người nước ngoài khớp nam / nữ (bộ bots chung đã bỏ mặt
   Đông Á). Người xem của "dữ liệu chạy thử" cũng là clone. Tên người xem thật in nguyên.

**Clone chỉ tặng QUÀ NHỎ NHẤT của 2 phe** (hàng có quà ít xu nhất — mặc định Hoa hồng / Rose → xe rác phe UP, GG → tàu hoả phe
DOWN); không thả tim, không tặng quà hàng khác. Cài đặt: **vắng người thật bao lâu thì clone mới tặng** (mặc định 8 giây), **mỗi lượt
cách nhau bao nhiêu giây** (mặc định 6 giây, ±40%), **mỗi lượt tặng bao nhiêu quà** (mặc định 1; đặt 3 thì mỗi lượt 1 acc clone tặng
×3 = 3 xe). Gần đích thì clone hay chặn (DOWN), gần nhà thì hay đẩy (UP) cho ván kéo dài vui mắt; mỗi phe clone giữ tối đa khoảng
6 xe (= 6 × số mét hàng ①; tặng nhiều quà mỗi lượt thì thêm), để hàng chờ không dài.

## Cài đặt chính

| Cài đặt | Mặc định |
|---|---|
| Ngôn ngữ chữ trong game | Tiếng Việt (23 ngôn ngữ như trang OngChuLive) |
| Quà từng hàng 2 cột / số mét mỗi hàng | như bảng trên |
| Tim / theo dõi / chia sẻ = xe tăng UP | 300 m mỗi tim · 1.000 m · 1.000 m (mọi lượt đều tính) |
| Quà khác | phe UP |
| Quãng đường / máu nhà | 40.000 m / 40.000 m |
| Trừ máu nhà khi bị đẩy về 0 / nhà hồi máu | bật / tắt |
| Đứng trong vùng đích để thắng | 10 giây |
| Tốc độ tự chạy | 50 m/s |
| Màn thắng / thua | 7 giây |
| Số zombie đầu ván | 12 |
| Giới hạn số zombie (đủ thì cắn người không cộng thêm) | 100 |
| WIN: mục tiêu / cộng sẵn | 30 / 0 |
| Tốc độ VS / tốc độ trôi VS | 0,21× / 50 m/s |
| Chậm dần cuối VS / tăng tốc VS lớn | tắt / tắt |
| Rung màn nhẹ mỗi khi va chạm | bật |
| Độ to luồng VS | 100% |
| Nổ (nút lệnh) | 0 m (tắt) |
| Cảnh nền: chọn cảnh | Ngẫu nhiên (mỗi lần mở game khác lần trước) |
| Cảnh nền: hết mỗi ván đổi sang cảnh mới | bật |
| Cảnh nền: tự đổi sau mỗi N phút | 0 = không đổi (giữ 1 cảnh) |
| Người dân / xe cản / trực thăng sức mạnh | bật |
| Trực thăng bắn đẩy lùi đàn zombie (m mỗi lượt bay, 0 = chỉ bắn) | 1.000 m |
| Tên người xem | tên hiển thị (hoặc @ID, hoặc cả hai) |
| Thời gian hiện avatar người vừa tặng | 2 giây |
| Bảng quà: hiện / ẩn hiện liên tục / mỗi lần hiện / mỗi lần ẩn | bật / tắt / 8 giây / 2 giây |
| Âm lượng (ô "🔊 Âm lượng (%)" — không có chữ "hiệu ứng" để app OngChuLive không ép về 1%) | 70% |
| Acc clone: bật / chờ vắng người thật / cách nhau / số quà mỗi lượt | bật / 8 giây / 6 giây / 1 |

Nút lệnh nhanh (gộp nhóm, bấm tên nhóm mới xổ ra): **⬆️ Thử UP** (6 hàng quà) · **⬇️ Thử DOWN** (6 hàng quà) · **💬 Thử tương tác**
(10 tim, theo dõi, chia sẻ) · **🏁 Trận** (đưa đàn tới sát đích, về sát nhà, chơi lại ván mới) · **✨ Hiệu ứng** (Nổ, sức mạnh ngẫu nhiên,
🚁 gọi trực thăng chiến đấu tới bắn đàn zombie ngay, đổi cảnh nền ngay) · **🏆 WIN** (+1, −1, đặt lại về 0) · nút riêng **🧪 Thử đông người: 8 acc clone tặng quà**.

## Âm thanh

Tiếng thật CC0 (Kenney) + tiếng tổng hợp: còi + động cơ xe rác, còi tàu + tiếng xình xịch, vút thiên thạch + nổ, gió lốc xoáy,
sóng ầm, sấm nổ + rền (Thần Sấm, mỗi tia sét), súng xe tăng, zombie rên "uuurgh" + cắn, xu "ting", xe bị húc vỡ kính, trực thăng, tia VS lách tách, đếm 3-2-1,
kèn + reo hò khi thắng, kèn trầm khi thua. Không có nhạc nền (app OngChuLive tắt nhạc nền game).

**Tiếng kỹ năng (thu thật, 21/11/2026)** — mỗi kỹ năng có tiếng lúc xuất hiện + tiếng lặp ngắn trong lúc đang chạy (mỗi loại cách
nhau ~2,3–3,4 giây; cả game mỗi 0,9 giây chỉ bắt đầu 1 tiếng lặp để không ồn; tiếng lặp nhỏ hơn tiếng xuất hiện):
| Kỹ năng | Lúc xuất hiện | Trong lúc chạy |
|---|---|---|
| Xe rác | còi hơi diesel 2 kèn rú + va đập kim loại nặng | động cơ xe tải diesel rồ ga |
| Xe tăng (tim / theo dõi / chia sẻ) | phát pháo 120 mm thật + nổ trầm | máy xe tăng gầm + xích sắt lách cách |
| Lốc xoáy | gió hú dồn lên + giật gió bão | gió bão hú cuộn |
| Vua Biển Cả | sóng lớn trồi lên rồi đổ ầm, nước tạt vào đá | sóng biển vỡ liên tục |
| Tàu hoả | còi hơi đầu máy hơi nước + xì hơi | đầu máy xình xịch + bánh sắt lạch cạch |
| Thiên thạch | quả cầu lửa rít xuống rồi nổ lớn | lửa thổi phần phật, nổ lách tách |
| Thần Sấm | sét đánh sát đầu + sấm nổ + rền dài | sấm rền xa; **mỗi tia sét** xuống đường có tiếng sét chát + điện xẹt |
| COMBO / COMBO VIP / VIP SUPPER | đoạn kèn đồng fanfare (COMBO) / dàn nhạc cao trào + "braam" trầm (VIP) | — |
| Trực thăng chiến đấu | cánh quạt "phập phập" thật vụt qua (lúc bay vào); mỗi loạt súng: loạt liên thanh thật; mỗi tên lửa: tiếng phóng rít xa dần + tiếng nổ lớn, đất đá rơi | — |
Nguồn: Wikimedia Commons, OpenGameArt, Kenney — CC0 / phạm vi công cộng / CC BY (ghi công trong `assets/NGUON.txt`). Ô
"🔊 Âm lượng (%)" (mặc định 70) chỉnh to nhỏ mọi tiếng; nhãn không có chữ "hiệu ứng" để app OngChuLive không ép về 1%.
