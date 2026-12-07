// Âm thanh của trang game — server chèn vào <head> TRƯỚC script game ('!/core/audio.js[?sink=<thiết bị>]'), ba việc:
//
// 1. Mixer 3 kênh + limiter (tab Audio kéo các thanh trượt; bridge.js gọi window.__studioAudio(audio)):
//    sfx = tiếng game, user = nhạc người dùng thêm. NHẠC NỀN CỦA GAME LUÔN CÂM: vẫn nhận ra nó (kênh 'music') để tắt đúng
//    chỗ, nhưng âm lượng kênh đó ghim ở 0 — buổi live chỉ có tiếng game + nhạc của bạn. (Video chèn khung cũng luôn câm.) Không sửa game: mọi nguồn WebAudio
//    (AudioBufferSource, Oscillator, MediaElementSource) được chèn một GainNode ngay sau nguồn; gain đó do một
//    ConstantSourceNode/kênh/context điều khiển nên đổi âm lượng = đổi vài offset, không cần danh sách nguồn (không rò 4 h).
//    <audio>/<video> game không nối vào WebAudio thì nối qua context "router" của mình (như đường sink cũ).
//    ponytail: game không khai nguồn nào là nhạc → đoán: loop hoặc dài > MUSIC_SECONDS = music, còn lại = sfx.
//    Nâng cấp khi đoán sai nhiều: game.json khai `audio.music` (tên file) và bridge báo xuống đây.
// 2. Nhạc người dùng: playlist /music/<tên> (userData/music), phát nối tiếp và lặp. TRANG BỌC ('/') phát, không phải game →
//    phát/dừng/đổi game không reset nhạc. Mỗi cửa sổ (xem trước / phát) phát bản riêng —
//    khung xem trước và cửa sổ phát không cùng vị trí; khung xem trước tự ẩn khi camera ảo bật nên thường không nghe đôi.
// 3. ?sink=<tên>: chọn thiết bị ra cho MỌI âm thanh (cửa sổ camera ảo / cửa sổ phát → BlackHole nếu có). Không thấy thiết bị →
//    phát qua thiết bị mặc định (LIVE Studio bắt "Âm thanh máy tính"; panel tắt tiếng xem trước). KHÔNG gọi setSinkId trên <audio>/<video>: trong app đóng gói
//    (Electron 44, macOS 26) lệnh đó với {type:'none'} làm tiến trình chính segfault (exit 139) — chỉ setSinkId trên context.
//    Báo kết quả qua console "[audio-sink] ..." để vcam.js đọc và hiện trên bảng điều khiển.
(function () {
    var params = new URL(document.currentScript.src).searchParams;
    var wanted = (params.get('sink') || '').toLowerCase();
    // frame=1: trang game trong iframe của trang bọc → chỉ mixer. Nhạc người dùng + MC ảo do TRANG BỌC phát (không reload khi phát/dừng game).
    var framePage = params.get('frame') === '1';
    // Còn là iframe game của TRANG BỌC (chèn video) không? Cùng origin nên đọc được cờ trang bọc. Server phục vụ iframe này
    // KHÔNG kèm frame=1 (chỉ ?sink=), nên không xét cờ này thì trang bọc VÀ iframe cùng phát playlist → nghe nhạc đôi (vang/ồn).
    try { if (window.parent !== window && window.parent.__studioWrapper === true) framePage = true; } catch (e) { /* khác origin (khung xem trước trong panel) → không phải iframe trang bọc, cứ phát */ }
    var Native = window.AudioContext || window.webkitAudioContext;
    if (!Native) { console.log('[audio-sink] khong ho tro'); return; }
    var MUSIC_SECONDS = 30;
    // Không có kênh cho video chèn khung: video chèn CHỈ LẤY HÌNH, trang bọc đặt muted ngay trên thẻ (core/server.js).
    var KINDS = ['sfx', 'music', 'user', 'voice'];   // voice = MC ảo (core/voice.js)
    var MUTED_KINDS = { music: true };   // nhạc nền game: nhận ra để TẮT, không cho chỉnh
    var MAX_LEVEL = { sfx: 2 };          // tiếng game kéo được tới 200% (khuếch đại) — limiter phía dưới lo phần đỉnh
    var vol = { sfx: 1, music: 0, user: 1, voice: 1 };
    var DUCKED = { music: true, user: true };   // hạ trong lúc MC nói (sfx giữ nguyên: tiếng quà/pháo hoa ngắn, đè lên giọng cũng được)
    var duck = 1;                          // hệ số đang áp cho các kênh DUCKED (1 = không hạ)
    // "Âm lượng chung" (audio.master, option chung ở tab Video → Cấu hình chung): nhân lên MỌI kênh, kể cả MC ảo.
    var master = 1;
    var contexts = [];                     // mọi AudioContext của trang (game tạo + router)
    var sink = null;                       // deviceId | {type:'none'} | null (chưa biết / không yêu cầu)
    var router = null;                     // AudioContext của mình, gom <audio>/<video> game không tự nối
    var routed = new WeakSet();
    var noop = function () {};

    // ---- mixer ----------------------------------------------------------------------------------------------------
    var connect = AudioNode.prototype.connect;
    var disconnect = AudioNode.prototype.disconnect;
    var isOffline = function (ctx) { return typeof OfflineAudioContext !== 'undefined' && ctx instanceof OfflineAudioContext; };
    // ConstantSource thường lái AudioParam (LFO/automation) → không nhân âm lượng vào nó.
    var isSource = function (node) {
        return (node instanceof AudioScheduledSourceNode || node instanceof MediaElementAudioSourceNode)
            && !(typeof ConstantSourceNode !== 'undefined' && node instanceof ConstantSourceNode) && !isOffline(node.context);
    };
    var guess = function (loop, seconds) { return loop || seconds > MUSIC_SECONDS ? 'music' : 'sfx'; };
    function kindOf(node) {
        if (node.__el) return node.__el.__kind || guess(node.__el.loop, node.__el.duration || 0);
        if ('buffer' in node) return guess(node.loop, node.buffer ? node.buffer.duration : 0);
        return 'sfx';
    }
    /** Ba ConstantSource/context: offset = âm lượng kênh, nối vào gain.gain của từng nguồn (gain.value = 0 + offset). */
    function mixOf(ctx) {
        if (!ctx.__mix) {
            ctx.__mix = {};
            KINDS.forEach(function (kind) {
                var knob = ctx.createConstantSource();
                knob.offset.value = effective(kind);
                knob.start();
                ctx.__mix[kind] = knob;
            });
            trackContext(ctx);
        }
        return ctx.__mix;
    }
    function setKind(node, kind) {
        var gain = node.__gain;
        if (!gain || gain.__kind === kind) return;
        var mix = mixOf(node.context);
        if (gain.__kind) disconnect.call(mix[gain.__kind], gain.gain);
        connect.call(mix[kind], gain.gain);
        gain.__kind = kind;
    }
    function gainFor(node) {
        if (!node.__gain) {
            var gain = node.context.createGain();
            gain.gain.value = 0;
            connect.call(node, gain);
            node.__gain = gain;
            setKind(node, kindOf(node));
        }
        return node.__gain;
    }
    // ---- limiter ----------------------------------------------------------------------------------------------------
    // Tổng nhiều nguồn (tiếng game + nhạc game + nhạc người dùng + video chèn, mỗi kênh tới 1.0) dễ vượt 0 dBFS → Chromium cắt cứng
    // → tiếng rè khi lên live (đo: 3 nguồn full-scale = +8,8 dBFS). Mọi nối vào ctx.destination đi qua một DynamicsCompressor kiểu
    // leveler + limiter (ngưỡng −6 dB, gối 3, tỉ số 20:1, attack 3 ms, release 250 ms) đặt ngay trước destination. Đo (Chrome, chỉ limiter): 3 nguồn
    // full-scale +8,8 dBFS → ra −1,4 dBFS; 1 nguồn 0 dBFS → −2,1; nguồn −20 dBFS → −16,6 (Chromium bù +3,4 dB cho tiếng nhỏ).
    // Game thật (Ông Chú MMO, quà dồn dập + nhạc DJ, mọi kênh 100%): Unity trộn vượt ~+7 dBFS → trước đây cắt cứng = rè; nay ra −1 dBFS.
    // Chuỗi chuẩn phát sóng: LEVELER (nén mềm 2.5:1 từ −20 dB, attack 10 ms, release 300 ms) → trim −6 dB (bù makeup gain Chromium
    // tự cộng) → LIMITER. Game thật (Ông Chú MMO) quà dồn dập trộn vượt +7 dBFS: chỉ có limiter thì nó phải hạ 8 dB liên tục (nghe
    // nén/bơm); có leveler thì đợt quà được ép mềm từ trước, limiter chỉ còn bắt đỉnh lẻ; nhạc nhỏ được nâng nhẹ → tiếng đều hơn.
    function limiterOf(ctx) {
        if (!ctx.__limiter) {
            var lev = ctx.createDynamicsCompressor();
            lev.threshold.value = -20; lev.knee.value = 10; lev.ratio.value = 2.5; lev.attack.value = 0.01; lev.release.value = 0.3;
            var trim = ctx.createGain();
            trim.gain.value = 0.5;
            var lim = ctx.createDynamicsCompressor();
            // attack 3 ms (Chromium lookahead 6 ms vẫn bắt kịp đỉnh, bớt méo dải trầm so với 1 ms), gối 3 dB, release 250 ms (bớt "bơm")
            lim.threshold.value = -6; lim.knee.value = 3; lim.ratio.value = 20; lim.attack.value = 0.003; lim.release.value = 0.25;
            connect.call(lev, trim);
            connect.call(trim, lim);
            connect.call(lim, ctx.destination);
            ctx.__limiter = lev;      // đầu vào chuỗi (mọi nguồn nối vào đây)
            ctx.__leveler = lev;
            ctx.__peak = lim;         // limiter cuối: .reduction = đang hạ bao nhiêu dB
            ctx.__limiterOut = lim;   // test/DevTools đo đỉnh ra ở đây
            trackContext(ctx);
        }
        return ctx.__limiter;
    }
    // Nối/ngắt tới AudioDestinationNode (context thật) → đổi đích thành limiter của context đó.
    function viaLimiter(node, args) {
        if (!args.length || !(args[0] instanceof AudioDestinationNode) || isOffline(node.context)) return args;
        var list = Array.prototype.slice.call(args);
        list[0] = limiterOf(node.context);
        return list;
    }
    AudioNode.prototype.connect = function () { var node = isSource(this) ? gainFor(this) : this; return connect.apply(node, viaLimiter(node, arguments)); };
    AudioNode.prototype.disconnect = function () { var node = this.__gain || this; return disconnect.apply(node, viaLimiter(node, arguments)); };
    // loop / buffer thường gán sau connect → xếp lại kênh lúc start.
    [AudioScheduledSourceNode, AudioBufferSourceNode].forEach(function (Type) {
        if (!Object.prototype.hasOwnProperty.call(Type.prototype, 'start')) return;
        var start = Type.prototype.start;
        Type.prototype.start = function () { if (this.__gain) setKind(this, kindOf(this)); return start.apply(this, arguments); };
    });
    var createMediaElementSource = Native.prototype.createMediaElementSource;
    Native.prototype.createMediaElementSource = function (el) {
        var node = createMediaElementSource.call(this, el);
        node.__el = el;
        el.__src = node;
        return node;
    };
    // Phần tử do MÌNH sở hữu (player nhạc người dùng __kind='user', MC ảo __kind='voice'): đặt thẳng volume/muted
    // song song với gain WebAudio. Electron / CEF trong OBS có lúc vẫn phát thẳng <video> ra loa dù đã nối MediaElementSource
    // → kéo về 0 mà vẫn nghe. Đặt trên phần tử thì về 0 là chắc chắn im ở mọi đường; phần tử của game không đụng (game tự chỉnh volume).
    var OWNED = { user: true, voice: true };
    var effective = function (kind) { return MUTED_KINDS[kind] ? 0 : vol[kind] * (DUCKED[kind] ? duck : 1) * master; };
    function applyElement(el) {
        if (!(el instanceof HTMLMediaElement) || !OWNED[el.__kind]) return;
        var v = effective(el.__kind);
        el.volume = v;
        el.muted = v <= 0;
    }
    function applyVolumes() {
        contexts.forEach(function (ctx) { if (ctx.__mix) KINDS.forEach(function (kind) { ctx.__mix[kind].offset.value = effective(kind); }); });
        Array.prototype.forEach.call(document.querySelectorAll('video,audio'), applyElement);
        if (player) applyElement(player);   // không nằm trong DOM
        if (speaker) applyElement(speaker);
    }

    // ---- <audio>/<video> -------------------------------------------------------------------------------------------
    function resume(ctx) { if (ctx.state === 'suspended' || ctx.state === 'interrupted') ctx.resume().catch(noop); }
    // Máy treo không ai chạm vào trang phát → pointerdown (dưới) không bao giờ có. Windows đổi/khởi động lại thiết bị ra (LIVE Studio
    // mở/nhả thiết bị lúc Go/End LIVE, VB-Cable, dịch vụ âm thanh) làm context dừng hoặc báo lỗi rồi IM LUÔN tới khi mở lại app (11/11).
    // Nên: context tự rơi khỏi 'running' → chạy lại; lỗi thiết bị → mở lại thiết bị ra (đổi sink đi rồi đổi về). Game TỰ suspend()
    // (sky-climber, ran-san-moi tạm dừng khi rảnh) thì để yên — đánh dấu qua suspend()/resume() bên dưới. Ghi '[audio-ctx]' cho boot log.
    var suspendCtx = Native.prototype.suspend;
    var resumeCtx = Native.prototype.resume;
    Native.prototype.suspend = function () { this.__gameSuspended = true; return suspendCtx.apply(this, arguments); };
    Native.prototype.resume = function () { this.__gameSuspended = false; return resumeCtx.apply(this, arguments); };
    var REOPEN_MS = 2000;
    function reopenSink(ctx) {
        if (typeof ctx.setSinkId !== 'function' || ctx.state === 'closed') return;
        var target = sink === null ? '' : sink;
        ctx.setSinkId({ type: 'none' }).catch(noop).then(function () { return ctx.setSinkId(target); })
            .then(function () { console.log('[audio-ctx] da mo lai thiet bi ra'); resume(ctx); })
            .catch(function (error) { console.log('[audio-ctx] mo lai thiet bi ra loi: ' + error.message); });
    }
    function watchContext(ctx) {
        if (ctx.__watched || isOffline(ctx)) return;
        ctx.__watched = true;
        ctx.addEventListener('statechange', function () {
            if (ctx.state === 'running' || ctx.state === 'closed' || ctx.__gameSuspended) return;
            console.log('[audio-ctx] context ' + ctx.state + ' → chay lai');
            resume(ctx);
        });
        ctx.addEventListener('error', function () {
            console.log('[audio-ctx] loi thiet bi ra (state ' + ctx.state + ') → mo lai sau ' + REOPEN_MS + ' ms');
            setTimeout(function () { reopenSink(ctx); }, REOPEN_MS);
        });
    }
    // Dùng CHUNG context với game nếu game đã tự tạo một cái (contexts[0]): nhạc người dùng/MC ảo/video chèn và tiếng
    // game khi đó qua CÙNG một limiter trước khi ra phần cứng. Trước đây router luôn tự tạo context riêng → hai limiter
    // độc lập, mỗi bên tự ≤ 0 dBFS nhưng cộng lại ở phần cứng vẫn vượt ngưỡng → rè + hai nguồn nghe chồng lên nhau.
    // Chỉ tự tạo router riêng khi trang chưa có AudioContext nào (game chỉ dùng <audio>/<video> thường, không WebAudio).
    function route(el) {
        if (routed.has(el) || el.__src) return;   // game đã tự nối vào context của nó → đã qua gainFor
        routed.add(el);
        try {
            var ctx = router || contexts[0];
            if (!ctx) { router = new window.AudioContext(); ctx = router; }   // qua Proxy bên dưới → được trackContext + sink
            ctx.createMediaElementSource(el).connect(ctx.destination);
            resume(ctx);
        } catch (e) { /* phần tử đã thuộc context khác */ }
    }
    function onMedia(event) {
        var el = event.target;
        if (!(el instanceof HTMLMediaElement)) return;
        route(el);
        if (el.__src) setKind(el.__src, kindOf(el.__src));
        applyElement(el);   // phần tử của mình bắt đầu phát: ăn ngay âm lượng kênh, không đợi frame audio kế
    }
    var play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () { onMedia({ target: this }); return play.apply(this, arguments); };
    document.addEventListener('play', onMedia, true);              // <audio autoplay> không qua play()
    document.addEventListener('durationchange', onMedia, true);    // biết độ dài mới đoán được music/sfx
    document.addEventListener('pointerdown', function () { contexts.forEach(resume); }, true);

    // ---- nhạc người dùng ---------------------------------------------------------------------------------------------
    var playlist = [];
    var index = 0;
    var playing = false;
    var player = null;
    function ensurePlayer() {
        if (player) return player;
        player = new Audio();
        player.__kind = 'user';
        player.preload = 'auto';
        applyElement(player);
        player.addEventListener('ended', function () { index += 1; playNext(); });
        // ponytail: file hỏng thì bỏ qua sang bài kế; hỏng cả vòng thì dừng, không quay vô tận.
        player.addEventListener('error', function () { index += 1; if (index % playlist.length !== 0) playNext(); });
        window.__studioAudio.player = player;   // không gắn vào DOM (game có thể querySelectorAll('audio')); test/DevTools xem ở đây
        return player;
    }
    function playNext() {
        if (!playing || !playlist.length) { if (player) player.pause(); return; }
        var el = ensurePlayer();
        var next = playlist[index % playlist.length];
        if (el.__track !== next) { el.__track = next; el.src = '/music/' + encodeURIComponent(next); }
        var pending = el.play();
        if (pending && pending.catch) pending.catch(noop);
    }
    window.__studioAudio = function (audio) {
        if (!audio || typeof audio !== 'object') return;
        KINDS.forEach(function (kind) { if (!MUTED_KINDS[kind] && typeof audio[kind] === 'number') vol[kind] = Math.min(MAX_LEVEL[kind] || 1, Math.max(0, audio[kind])); });
        if (typeof audio.master === 'number') master = Math.min(1, Math.max(0, audio.master));
        applyVolumes();
        if (framePage) return;
        var tracks = Array.isArray(audio.tracks) ? audio.tracks.filter(function (t) { return typeof t === 'string'; }) : [];
        var current = player && player.__track;
        var changed = tracks.join('\n') !== playlist.join('\n');
        playlist = tracks;
        if (changed) index = Math.max(0, playlist.indexOf(current));   // thêm/xoá bài khác thì bài đang phát cứ phát tiếp
        var wantPlay = Boolean(audio.play) && playlist.length > 0;
        if (wantPlay !== playing || changed) { playing = wantPlay; playNext(); }
    };
    window.__studioAudio.contexts = contexts;   // chẩn đoán (DevTools/test): mọi AudioContext đã qua mixer + limiter
    // Đánh thức lại mọi AudioContext + phần tử của mình. Trang tự làm khi có chạm (pointerdown ở trên), nhưng trên điện thoại
    // trang game nằm trong WebView và mọi cú chạm rơi vào lớp giao diện native phía trên → trang không bao giờ thấy chạm; thêm
    // nữa Android treo (suspend) context khi app xuống nền (lúc sang app TikTok bấm Go LIVE) và KHÔNG tự chạy lại khi quay về.
    // App gọi hàm này lúc trang sẵn sàng và mỗi lần app trở lại foreground. Trả SỐ CONTEXT ĐÃ YÊU CẦU chạy lại — không phải
    // số context đang chạy: ctx.resume() là bất đồng bộ, đọc state ngay sau đó vẫn còn 'suspended'.
    window.__studioAudio.resume = function () {
        contexts.forEach(resume);
        if (player && playing) playNext();
        return contexts.length;
    };

    // ---- MC ảo (kênh 'voice') ----------------------------------------------------------------------------------------
    // Frame 'voice-play' {url, kind, text, volume, duck} từ core (qua bridge.js): phát một câu, hạ nhạc/video còn `duck`,
    // xong trả lại và báo 'voice-done' để core nói câu kế. Chỉ trang bọc phát (game trong iframe bỏ qua; khung xem trước
    // trong panel tắt tiếng khi camera ảo bật nên không nghe đôi). Một câu một lúc: câu mới đến khi đang nói thì thay.
    var speaker = null;
    // MC nói → hạ cả nhạc game trong iframe (cùng origin) chứ không chỉ nhạc người dùng/video của trang bọc.
    window.__studioAudio.duck = function (value) { duck = value; applyVolumes(); };
    function setDuck(value) {
        duck = value;
        applyVolumes();
        Array.prototype.forEach.call(document.querySelectorAll('iframe'), function (f) {
            try { if (f.contentWindow.__studioAudio) f.contentWindow.__studioAudio.duck(value); } catch (e) { /* khác origin */ }
        });
    }
    function voiceDone() {
        setDuck(1);
        if (window.TikTokBridge && typeof window.TikTokBridge.send === 'function') window.TikTokBridge.send({ type: 'voice-done' });
    }
    window.__studioVoice = function (msg) {
        if (framePage || !msg || typeof msg.url !== 'string') return;
        if (!speaker) {
            speaker = new Audio();
            speaker.__kind = 'voice';
            speaker.preload = 'auto';
            speaker.addEventListener('ended', voiceDone);
            speaker.addEventListener('error', voiceDone);
            window.__studioAudio.speaker = speaker;   // không gắn vào DOM (game có thể querySelectorAll('audio')); DevTools xem ở đây
        }
        if (typeof msg.volume === 'number') vol.voice = Math.min(1, Math.max(0, msg.volume));
        setDuck(typeof msg.duck === 'number' ? Math.min(1, Math.max(0, msg.duck)) : duck);
        applyElement(speaker);
        speaker.src = msg.url;
        // Đọc bình luận: tốc độ (rate) giữ cao độ; cao độ (pitch) ≠ 1 thì đổi cao độ bằng cách phát lệch tốc (trình duyệt không đổi
        // cao độ riêng được) — ponytail: pitch kéo theo nhanh/chậm một chút; muốn tách hẳn thì tổng hợp lại giọng với cao độ mới.
        var rate = typeof msg.rate === 'number' ? msg.rate : 1;
        var pitch = typeof msg.pitch === 'number' ? msg.pitch : 1;
        speaker.preservesPitch = pitch === 1;
        speaker.playbackRate = Math.min(4, Math.max(0.25, rate * pitch));
        var pending = speaker.play();
        if (pending && pending.catch) pending.catch(voiceDone);   // autoplay bị chặn (trang chưa có tương tác) → trả lượt ngay
    };

    // ---- thiết bị ra (?sink=) ----------------------------------------------------------------------------------------
    function applySink(ctx) {
        if (sink === null || typeof ctx.setSinkId !== 'function') return;
        try { ctx.setSinkId(sink).catch(noop); } catch (e) { /* trình duyệt cũ */ }
    }
    function trackContext(ctx) { if (contexts.indexOf(ctx) < 0) contexts.push(ctx); watchContext(ctx); applySink(ctx); }
    ['AudioContext', 'webkitAudioContext'].forEach(function (name) {
        if (!window[name]) return;
        window[name] = new Proxy(window[name], { construct: function (Target, args, newTarget) { var ctx = Reflect.construct(Target, args, newTarget); trackContext(ctx); return ctx; } });
    });
    /* Đổi thiết bị ra NGAY khi đang phát (panel: "Tiếng game ra"; server gửi {type:'sink'} qua bridge.js) — không phải nạp
       lại trang, nên đổi giữa buổi live không làm game khởi động lại. 'default'/rỗng = trả về thiết bị mặc định của máy. */
    window.__studioSink = function (name) {
        var target = String(name || '').toLowerCase();
        if (!target || target === 'default') {
            sink = '';   // setSinkId('') = thiết bị mặc định; khác null (= chưa biết, đừng đụng vào)
            window.__audioSink = 'default';
            console.log('[audio-sink] default');
            contexts.forEach(applySink);
            return;
        }
        if (navigator.mediaDevices) findSink(target);
    };
    if (!wanted || !navigator.mediaDevices) return;
    findSink(wanted);
    // Thiết bị ảo gỡ/cắm lại (VB-Cable cài lại, Windows dựng lại endpoint) → tìm lại theo tên, deviceId có thể đã đổi.
    navigator.mediaDevices.addEventListener('devicechange', function () { findSink(wanted); });
    function findSink(target) {
    navigator.mediaDevices.enumerateDevices().then(function (list) {
        var matches = list.filter(function (d) { return d.kind === 'audiooutput' && d.label.toLowerCase().indexOf(target) >= 0; });
        // Chromium liệt kê thêm mục "Default - <tên>" (id 'default') trỏ tới thiết bị mặc định hệ thống: ưu tiên mục thật.
        var device = matches.filter(function (d) { return d.deviceId !== 'default'; })[0] || matches[0];
        // Không có thiết bị ảo (máy không cài BlackHole — mặc định, người dùng không phải cài gì): phát qua thiết bị mặc định (loa).
        // LIVE Studio lấy tiếng qua "Âm thanh máy tính" (bắt tiếng hệ thống, không cần driver); panel tự tắt tiếng khung xem trước
        // khi cửa sổ phát/camera ảo bật để chỉ có MỘT bản tiếng, và có tuỳ chọn tắt loa máy để mic không thu lại (main.js `quiet`).
        sink = device ? device.deviceId : null;
        window.__audioSink = device ? device.label : 'default';   // vcam.js hỏi lại nếu gắn listener console muộn
        console.log('[audio-sink] ' + window.__audioSink);
        contexts.forEach(applySink);
    }).catch(function (error) { console.log('[audio-sink] loi: ' + error.message); });
    }
})();
