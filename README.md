# Trận Chiến 2 Vị Thần (`doantaudoi`)

Source đầy đủ game tương tác TikTok LIVE 3D **Trận Chiến 2 Vị Thần** (Three.js + WebGL + Canvas 2D), kèm máy chủ chạy cục bộ hỗ trợ Windows & macOS, xuất hình chuẩn **1080×1920 @ 60fps** cho OBS Studio và kết nối **TikFinity WebSocket**.

## Cấu trúc thư mục

- `game/` — Toàn bộ mã nguồn & tài nguyên gốc (`index.html`, `game.js`, `art*.js`, `assets/3d/*.glb`, `assets/sky/*`, âm thanh, font, `game.json`, `rules.json`, `LUAT-CHOI.md`).
- `core/` — Bridge SDK (`offline-bridge.js`), bộ trộn/nén âm thanh (`audio.js`), danh mục quà TikTok (`gifts.json`).
- `server.cjs` — Máy chủ Node.js độc lập (HTTP + WebSocket + OBS `/stage/` + TikFinity WS + Proxy Avatar).
- `panel.html` — Giao diện điều khiển Studio (xem trước 9:16, 59 cài đặt, 26 lệnh test, giả lập quà/chat).

## Cài đặt & chạy nhanh (Windows / macOS)

Yêu cầu: **Node.js >= 20**.

```bash
npm install
npm start
```

Mở trình duyệt tại:

- **Bảng điều khiển Studio:** `http://127.0.0.1:43218/`
- **Link OBS Studio Browser Source (`1080×1920 @ 60fps`):** `http://127.0.0.1:43218/stage/`
- **Chạy thẳng khung game:** `http://127.0.0.1:43218/play/tran-chien-2-vi-than/index.html`

## Kết nối TikTok LIVE

Mở **TikFinity** (bật WebSocket Server tại `ws://127.0.0.1:21213/`) rồi bấm **Kết nối** trong tab *Kết nối LIVE & Thử lệnh*.
