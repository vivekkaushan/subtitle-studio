/* Animated captions: templates, animations, and a canvas renderer. One caption state = one transparent PNG. */
(function (root) {
  // Animation keyframes: [seconds, scale (1 = normal), opacity 0-100, dy (fraction of frame height, + = down), dx (fraction of width)]
  var ANIMS = {
    none: { name: "None", k: [[0, 1, 100, 0, 0]] },
    pop: { name: "Pop", k: [[0, 0.45, 0, 0], [0.06, 1.16, 100, 0], [0.14, 1, 100, 0]] },
    elastic: { name: "Elastic", k: [[0, 0.2, 0, 0], [0.07, 1.3, 100, 0], [0.14, 0.88, 100, 0], [0.2, 1.07, 100, 0], [0.26, 0.98, 100, 0], [0.32, 1, 100, 0]] },
    bounce: { name: "Bounce", k: [[0, 0.3, 0, -0.05], [0.09, 1.18, 100, 0.012], [0.17, 0.93, 100, 0], [0.24, 1.04, 100, 0], [0.3, 1, 100, 0]] },
    slide: { name: "Slide up", k: [[0, 1, 0, 0.045], [0.2, 1, 100, 0]] },
    rise: { name: "Rise", k: [[0, 0.8, 0, 0.05], [0.24, 1, 100, 0]] },
    drop: { name: "Drop in", k: [[0, 1, 0, -0.07], [0.12, 1, 100, 0.01], [0.2, 1, 100, 0]] },
    zoom: { name: "Zoom out", k: [[0, 1.6, 0, 0], [0.16, 1, 100, 0]] },
    fade: { name: "Fade", k: [[0, 1, 0, 0], [0.22, 1, 100, 0]] },
    shake: { name: "Shake", k: [[0, 0.6, 0, 0.01], [0.05, 1.12, 100, -0.01], [0.09, 1.0, 100, 0.008], [0.13, 1.05, 100, -0.006], [0.18, 1, 100, 0]] },
    glitch: { name: "Glitch", k: [[0, 1, 100, 0, -0.03], [0.03, 1, 100, 0, 0.03], [0.06, 1, 100, 0, -0.015], [0.09, 1, 100, 0, 0.01], [0.12, 1, 100, 0, 0]] },
    blur: { name: "Blur in", k: [[0, 1, 100, 0]], blur: [0.7, 0.38, 0.14] } // uses pre-rendered blurred frames
  };
  Object.keys(ANIMS).forEach(function (n) { ANIMS[n].k = ANIMS[n].k.map(function (k) { return [k[0], k[1], k[2], k[3] || 0, k[4] || 0]; }); });
  var BASE = { fontMode: "any", font: "Arial Black", size: 8.5, bold: true, upper: false, color: "#ffffff", hiMode: "color", hiColor: "#ffe600", strokeW: 8, strokeColor: "#000000",
    shadow: true, shadowColor: "#000000", glow: 0, glowAmt: 100, glowColor: "#ffffff", boxOn: false, boxColor: "#000000", boxAlpha: 70, bubble: false,
    emph: "none", font2: "Georgia", bold2: true, italic2: true, color2: "#ffffff", emphScale: 1, underline: false,
    x: 50, width: 86, lineSp: 1, wordSp: 1, letterSp: 0, latinFont: "Arial", italic: false, stack: false, hiText: "", latinUpper: false, wordsPer: 3, reveal: false, chars: false, y: 72, anim: "pop", speed: 1, track: "auto" };
  var TEMPLATES = [
    { id: "boldpop", name: "Bold Pop", s: { font: "Arial Black", size: 8.5, hiColor: "#ffe600", strokeW: 9, wordsPer: 3, anim: "pop", y: 70, latinUpper: true } },
    { id: "wordbox", name: "Word Box", s: { font: "Helvetica Neue", size: 7.5, hiMode: "box", hiColor: "#ffe600", hiText: "#111111", strokeW: 0, shadow: false, wordsPer: 4, anim: "fade", y: 72 } },
    { id: "pastel", name: "Pastel Karaoke", s: { font: "Helvetica Neue", size: 6.5, color: "#2a2340", hiColor: "#7c4dff", strokeW: 0, shadow: false, boxOn: true, boxColor: "#efe8ff", boxAlpha: 100, wordsPer: 5, anim: "slide", y: 78 } },
    { id: "brightk", name: "Bright Karaoke", s: { font: "Arial Black", size: 7.5, hiColor: "#ffb020", strokeW: 0, shadow: true, wordsPer: 5, anim: "fade", y: 78 } },
    { id: "script", name: "Script Accent", s: { font: "Helvetica Neue", size: 7.5, hiMode: "none", strokeW: 0, shadow: false, emph: "last", font2: "Snell Roundhand", bold2: true, italic2: false, color2: "#ff8a1f", emphScale: 1.5, wordsPer: 3, anim: "slide", y: 62 } },
    { id: "yellowkw", name: "Yellow Keyword", s: { font: "Helvetica Neue", size: 7, hiMode: "none", strokeW: 0, shadow: true, emph: "key", font2: "Helvetica Neue", italic2: false, bold2: true, color2: "#ffe600", emphScale: 1.3, wordsPer: 4, anim: "pop", y: 66 } },
    { id: "mixsize", name: "Mixed Size", s: { font: "Helvetica Neue", size: 5.2, hiMode: "none", strokeW: 0, shadow: true, stack: true, latinUpper: true, emph: "key", font2: "Arial Black", italic2: false, bold2: true, color2: "#ffffff", emphScale: 2.4, wordsPer: 3, anim: "rise", y: 50 } },
    { id: "marker", name: "Marker", s: { font: "Arial Black", size: 8, hiMode: "box", hiColor: "#ffe600", hiText: "#111111", strokeW: 0, shadow: true, wordsPer: 3, anim: "pop", y: 70 } },
    { id: "darkpill", name: "Dark Pill", s: { font: "Helvetica Neue", size: 6.5, hiMode: "none", strokeW: 0, shadow: false, boxOn: true, bubble: true, boxColor: "#000000", boxAlpha: 85, wordsPer: 4, anim: "pop", y: 78 } },
    { id: "limeglow", name: "Lime Glow", s: { font: "Helvetica Neue", size: 9, italic: true, color: "#e4ff5a", hiMode: "none", strokeW: 0, shadow: false, glow: 55, glowColor: "#7dff00", wordsPer: 2, anim: "slide", y: 58 } },
    { id: "stackhook", name: "Stack hook", s: { font: "Helvetica Neue", size: 4.8, hiMode: "none", strokeW: 0, shadow: true, stack: true, latinUpper: true, emph: "key", font2: "Arial Black", italic2: false, bold2: true, color2: "#d4ff3a", emphScale: 3, wordsPer: 3, anim: "zoom", y: 52, glow: 0 } },
    { id: "hype", name: "Hype", s: { font: "Impact", size: 11, upper: true, hiColor: "#ffe600", strokeW: 10, wordsPer: 3, anim: "pop", y: 70 } },
    { id: "pov", name: "POV", s: { font: "Impact", size: 13, upper: true, color: "#f6c515", hiMode: "none", strokeW: 0, shadow: false, wordsPer: 3, anim: "elastic", y: 50 } },
    { id: "serif", name: "Serif mix", s: { font: "Helvetica Neue", size: 8, hiMode: "none", strokeW: 0, shadow: false, emph: "last", font2: "Georgia", color2: "#3d6bff", emphScale: 1.25, wordsPer: 2, anim: "slide", y: 55 } },
    { id: "cleancap", name: "Clean caption", s: { font: "Helvetica Neue", size: 5.5, bold: false, hiMode: "none", strokeW: 0, shadow: false, emph: "last", font2: "Helvetica Neue", italic2: false, emphScale: 1.9, wordsPer: 2, anim: "rise", y: 55 } },
    { id: "bubble", name: "Chat bubble", s: { font: "Helvetica Neue", size: 6, bold: false, hiMode: "none", strokeW: 0, shadow: false, boxOn: true, bubble: true, boxColor: "#2f9bff", boxAlpha: 100, wordsPer: 4, anim: "pop", y: 60 } },
    { id: "quote", name: "Serif quote", s: { font: "Georgia", size: 8, bold: true, hiMode: "none", strokeW: 0, shadow: false, wordsPer: 3, anim: "fade", y: 60 } },
    { id: "blur", name: "Blur in", s: { font: "Helvetica Neue", size: 7, hiMode: "none", strokeW: 0, shadow: false, wordsPer: 3, anim: "blur", y: 60 } },
    { id: "titlecard", name: "Title card", s: { font: "Helvetica Neue", size: 9, hiMode: "none", strokeW: 0, shadow: false, emph: "alt", font2: "Georgia", emphScale: 1.2, wordsPer: 2, anim: "slide", y: 50 } },
    { id: "money", name: "Money", s: { font: "Helvetica Neue", size: 11, hiMode: "none", color: "#3dff7a", strokeW: 0, shadow: false, wordsPer: 2, anim: "zoom", y: 55 } },
    { id: "typebox", name: "Type in box", s: { font: "Helvetica Neue", size: 7, hiMode: "none", strokeW: 0, shadow: false, boxOn: true, boxColor: "#22c55e", boxAlpha: 100, chars: true, wordsPer: 2, anim: "none", y: 60 } },
    { id: "glow", name: "Glow", s: { font: "Arial Black", size: 9, hiMode: "none", strokeW: 0, shadow: false, glow: 60, glowColor: "#b04dff", wordsPer: 2, anim: "zoom", y: 60 } },
    { id: "soft", name: "Soft glow", s: { font: "Helvetica Neue", size: 9, hiMode: "none", strokeW: 0, shadow: false, glow: 40, glowColor: "#ffffff", wordsPer: 2, anim: "blur", y: 60 } },
    { id: "underline", name: "Underline", s: { font: "Helvetica Neue", size: 8, hiMode: "none", strokeW: 0, shadow: false, emph: "last", font2: "Georgia", color2: "#7cff3d", underline: true, wordsPer: 2, anim: "slide", y: 60 } },
    { id: "karaoke", name: "Karaoke", s: { font: "Arial Black", size: 8, hiMode: "box", hiColor: "#7c4dff", strokeW: 0, wordsPer: 4, anim: "fade", y: 78 } },
    { id: "one", name: "One word", s: { font: "Arial Black", size: 16, upper: true, hiMode: "none", strokeW: 12, wordsPer: 1, anim: "bounce", y: 55 } },
    { id: "boxed", name: "Boxed", s: { font: "Helvetica Neue", size: 6.5, hiMode: "none", strokeW: 0, shadow: false, boxOn: true, boxColor: "#000000", boxAlpha: 72, wordsPer: 5, anim: "slide", y: 80 } },
    { id: "neon", name: "Neon", s: { font: "Arial Black", size: 9, color: "#e8fcff", hiColor: "#ff4fd8", strokeW: 0, shadow: false, glow: 50, glowColor: "#00e5ff", wordsPer: 3, anim: "pop", y: 68 } },
    { id: "glitch", name: "Glitch", s: { font: "Arial Black", size: 9, upper: true, hiColor: "#00e5ff", strokeW: 0, shadowColor: "#ff2a6d", wordsPer: 3, anim: "glitch", y: 60 } },
    { id: "type", name: "Typewriter", s: { font: "Menlo", size: 6, hiMode: "none", strokeW: 0, reveal: true, wordsPer: 6, anim: "none", y: 82 } },
    { id: "clean", name: "Clean", s: { font: "Helvetica Neue", size: 5.6, bold: false, hiMode: "none", strokeW: 0, wordsPer: 6, anim: "fade", y: 86 } },
    { id: "comic", name: "Comic", s: { font: "Arial Black", size: 10.5, upper: true, color: "#ffd400", hiColor: "#ffffff", strokeW: 14, wordsPer: 2, anim: "shake", y: 66 } },
    { id: "drop", name: "Drop", s: { font: "Arial Black", size: 8.5, hiColor: "#3ddc84", strokeW: 6, wordsPer: 3, anim: "drop", y: 72 } }
  ];
  function make(id, over) { var t = TEMPLATES.filter(function (x) { return x.id === id; })[0] || TEMPLATES[0], s = {}, k; for (k in BASE) s[k] = BASE[k]; for (k in t.s) s[k] = t.s[k]; for (k in (over || {})) s[k] = over[k]; return s; }
  function rgba(hex, a) { var n = parseInt(hex.slice(1), 16); return "rgba(" + (n >> 16) + "," + (n >> 8 & 255) + "," + (n & 255) + "," + a + ")"; }
  function isFM(s) { return s.fontMode === "fm" || /^fm[\s_\-]?[a-z]/i.test(s.font); }
  var mctx = document.createElement("canvas").getContext("2d");
  var SIN = ', "Sinhala MN", "Noto Sans Sinhala", "Iskoola Pota", sans-serif';
  function fontStr(s, px, emp, lat) {
    if (lat && isFM(s)) return (s.italic ? "italic " : "") + (s.bold ? "800 " : "400 ") + Math.round(px) + 'px "' + (s.latinFont || "Arial") + '"' + SIN; // English words in an FM font would turn into Sinhala junk
    if (emp && !isFM(s)) return (s.italic2 ? "italic " : "") + (s.bold2 ? "700 " : "400 ") + Math.round(px) + 'px "' + s.font2 + '"' + SIN;
    return (s.italic ? "italic " : "") + (s.bold ? "800 " : "400 ") + Math.round(px) + 'px "' + s.font + '"' + SIN;
  }
  function lsp(ctx, s, p) { if ("letterSpacing" in ctx) ctx.letterSpacing = ((s.letterSp || 0) / 100 * p).toFixed(2) + "px"; } // letter gap, in % of the letter size
  // items: [{t, emp}] -> lines
  function layout(s, items, W, H) {
    var anyBr = items.some(function (q) { return q.br; }), px = s.size / 100 * Math.min(W, H), maxW = W * (s.width || 86) / 100, lines = [], cur = { items: [], w: 0, lh: 0 }, sp = px * 0.3 * (s.wordSp == null ? 1 : s.wordSp);
    items.forEach(function (it, i) {
      var p = px * (it.emp ? s.emphScale : 1) * (it.fx && it.fx.sc ? it.fx.sc : 1); mctx.font = fontStr(s, p, it.emp, it.lat); lsp(mctx, s, p);
      var w = mctx.measureText(it.t).width;
      if (cur.items.length && ((s.stack && !anyBr) || (i > 0 && items[i - 1].br) || (!anyBr && cur.w + sp + w > maxW))) { lines.push(cur); cur = { items: [], w: 0, lh: 0 }; }
      cur.items.push({ i: i, t: it.t, emp: it.emp, lat: it.lat, fx: it.fx, px: p, x: cur.w ? cur.w + sp : 0, w: w }); cur.w = (cur.w ? cur.w + sp : 0) + w; cur.lh = Math.max(cur.lh, p * 1.18 * (s.lineSp || 1));
    });
    if (cur.items.length) lines.push(cur);
    var bw = 0, bh = 0; lines.forEach(function (l) { bw = Math.max(bw, l.w); bh += l.lh; });
    if (anyBr && bw > maxW + 1) return layout(Object.assign({}, s, { size: s.size * maxW / bw * 0.995 }), items, W, H); // your rows stay your rows: shrink to fit instead of wrapping
    return { lines: lines, px: px, w: bw, h: bh };
  }
  function rr(c, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  // Draw one state. active = highlighted word (-1 none). chars = how many characters are visible (-1 all).
  function render(s, items, active, W, H, chars) {
    var L = layout(s, items, W, H), px = L.px, bl = ANIMS[s.anim] && ANIMS[s.anim].blur ? px * 1.1 : 0;
    var pad = Math.ceil((s.strokeW ? px * s.strokeW / 100 : 0) + (s.shadow ? px * 0.2 : 0) + (s.glow ? px * s.glow / 100 * 2.2 : 0) + (s.boxOn ? px * 0.4 : 0) + px * 0.14 + bl + 6);
    var cv = document.createElement("canvas"); cv.width = Math.ceil(L.w + pad * 2); cv.height = Math.ceil(L.h + pad * 2); var c = cv.getContext("2d");
    c.textBaseline = "middle"; c.lineJoin = "round";
    if (s.boxOn) { c.fillStyle = rgba(s.boxColor, s.boxAlpha / 100); var bh = L.h + px * 0.3; rr(c, pad - px * 0.32, pad - px * 0.15, L.w + px * 0.64, bh, s.bubble ? bh / 2 : px * 0.26); c.fill(); }
    var left = chars < 0 ? 1e9 : chars, y = pad;
    L.lines.forEach(function (ln) {
      var ox = pad + (L.w - ln.w) / 2, cy = y + ln.lh / 2; y += ln.lh;
      ln.items.forEach(function (it) {
        if (s.reveal && it.i > active) return;
        var t = it.t; if (left <= 0) return; if (left < t.length) { t = t.slice(0, left); left = 0; } else left -= t.length + 1;
        var isA = it.i === active, x = ox + it.x; c.font = fontStr(s, it.px, it.emp, it.lat); lsp(c, s, it.px);
        if (isA && s.hiMode === "box") { c.fillStyle = s.hiColor; rr(c, x - px * 0.14, cy - ln.lh * 0.46, it.w + px * 0.28, ln.lh * 0.92, px * 0.2); c.fill(); }
        var col = it.emp ? s.color2 : (isA && s.hiMode === "color" ? s.hiColor : (isA && s.hiMode === "box" && s.hiText ? s.hiText : s.color));
        if (it.fx && it.fx.col) col = it.fx.col;
        if (s.strokeW) { c.shadowBlur = 0; c.strokeStyle = s.strokeColor; c.lineWidth = px * s.strokeW / 100 * 2; c.strokeText(t, x, cy); }
        if (s.glow) { c.shadowColor = s.glowColor; c.fillStyle = col; var amt = (s.glowAmt == null ? 100 : s.glowAmt) / 100, passes = amt > 1 ? [0.5, 1, 2, 0.5, 1] : [0.5, 1, 2]; c.globalAlpha = Math.min(1, amt); passes.forEach(function (m) { c.shadowBlur = px * s.glow / 100 * m; c.fillText(t, x, cy); }); c.globalAlpha = 1; }
        if (s.shadow) { c.shadowColor = s.shadowColor; c.shadowBlur = px * 0.18; c.shadowOffsetY = px * 0.04; } else { c.shadowBlur = 0; }
        c.fillStyle = col; c.fillText(t, x, cy); c.shadowBlur = 0; c.shadowOffsetY = 0;
        if (s.underline && it.emp) { c.fillStyle = s.color2; rr(c, x, cy + it.px * 0.5, it.w, Math.max(3, it.px * 0.07), 3); c.fill(); }
      });
    });
    return cv;
  }
  function blurred(src, radius) { var o = document.createElement("canvas"); o.width = src.width; o.height = src.height; var c = o.getContext("2d"); c.filter = "blur(" + radius.toFixed(1) + "px)"; c.drawImage(src, 0, 0); return o; }
  // Full stops are dropped (3.5 and google.com keep theirs). Done on Unicode text, before any FM conversion (in FM "." is a letter).
  function noDots(t) { return String(t).replace(/\.{2,}|\u2026|\u3002/g, "").replace(/\.(?=\s|$)/g, "").replace(/[ \t]{2,}/g, " ").replace(/[ \t]*\n[ \t]*/g, "\n").trim(); }
  function wordsOf(seg) {
    if (root.CaptionFX_noDots !== false) { seg.text = noDots(seg.text); if (seg.words) { seg.words.forEach(function (w) { w.text = noDots(w.text); }); seg.words = seg.words.filter(function (w) { return w.text; }); } }
    var toks = [], brs = [], rx = /(\S+)(\s*)/g, mm, src = String(seg.text).trim();
    while ((mm = rx.exec(src))) { toks.push(mm[1]); brs.push(/\n/.test(mm[2])); }
    if (seg.words && seg.words.length === toks.length && seg.words.map(function (w) { return w.text; }).join(" ") === toks.join(" ")) { seg.words.forEach(function (w, i) { w.br = brs[i]; if (seg.wfx) w.fx = seg.wfx[i]; if (seg.wl2) w.l2 = !!seg.wl2[i]; }); return seg.words; }
    var tot = toks.join("").length || 1, t = seg.start, out = [];
    toks.forEach(function (w, i) { var d = (seg.end - seg.start) * w.length / tot; out.push({ text: w, start: t, end: t + d, br: brs[i], fx: seg.wfx && seg.wfx[i], l2: !!(seg.wl2 && seg.wl2[i]) }); t += d; });
    seg.words = out; return out; // kept, so a word's layer choice survives
  }
  function itemsFor(s, grp) {
    var fm = isFM(s), key = -1, n = grp.length;
    if (s.emph === "key") { var m = 0; grp.forEach(function (w, i) { if (w.text.length > m) { m = w.text.length; key = i; } }); }
    return grp.map(function (w, i) {
      var emp = s.emph === "last" ? i === n - 1 : s.emph === "alt" ? i % 2 === 1 : s.emph === "key" ? i === key : false;
      var t = (s.upper && !emp) || (s.latinUpper && /[A-Za-z]/.test(w.text)) ? w.text.toUpperCase() : w.text; var lat = fm && !/[\u0D80-\u0DFF]/.test(w.text); if (fm && !lat && root.toFM) t = root.toFM(t);
      return { t: t, emp: emp, lat: lat, br: !!w.br, fx: w.fx };
    });
  }
  // The full plan: [{start,end,canvas,cx,cy,first,keys?}] in seconds.
  function plan(s, segs, W, H, layer) {
    var out = [], N = Math.max(1, s.wordsPer | 0), hl = s.hiMode !== "none" || s.reveal, A = ANIMS[s.anim] || ANIMS.none;
    segs.forEach(function (seg) {
      var from0 = out.length;
      var ws = wordsOf(seg).filter(function (w) { return layer === 2 ? !!w.l2 : !w.l2; });
      // a line with your own Enter breaks is shown whole, with exactly those rows (not cut into groups of wordsPer)
      var per = ws.some(function (w, k) { return k > 0 && w.br; }) ? ws.length : N;
      for (var g = 0; g < ws.length; g += per) {
        var grp = ws.slice(g, g + per), items = itemsFor(s, grp), gs = grp[0].start, ge = grp[grp.length - 1].end, nextS = ws[g + per] ? ws[g + per].start : null;
        if (nextS !== null && nextS - ge < 0.35) ge = nextS; else ge = Math.max(ge, gs + 0.3);
        var states = [], total = items.reduce(function (a, it) { return a + it.t.length + 1; }, 0) - 1;
        if (s.chars && total <= 32) {
          var typing = Math.min((ge - gs) * 0.7, total * 0.05), step = typing / total;
          for (var ch = 1; ch <= total; ch++) states.push({ start: gs + (ch - 1) * step, end: ch === total ? ge : gs + ch * step, canvas: render(s, items, -1, W, H, ch) });
          states[0].first = true;
        } else if (!hl) states.push({ start: gs, end: ge, canvas: render(s, items, -1, W, H, -1), first: true });
        else grp.forEach(function (w, i) { states.push({ start: i === 0 ? gs : w.start, end: i + 1 < grp.length ? grp[i + 1].start : ge, canvas: render(s, items, i, W, H, -1), first: i === 0 }); });
        if (A.blur && states.length) { // pre-rendered blur frames in front of the first state
          var f = states[0], n = A.blur.length, d = Math.min(0.04, Math.max(0.01, (f.end - f.start - 0.05) / n)), px = s.size / 100 * Math.min(W, H);
          for (var b = 0; b < n; b++) out.push({ start: f.start + b * d, end: f.start + (b + 1) * d, canvas: blurred(f.canvas, A.blur[b] * px * 0.35), first: false, keys: [[0, 1, 35 + b * 22, 0, 0], [d / 2, 1, 35 + b * 22, 0, 0]] });
          f.start += n * d;
        }
        states.forEach(function (st) { out.push(st); });
      }
      for (var q0 = from0; q0 < out.length; q0++) out[q0].seg = seg;
    });
    out.forEach(function (c) { c.cx = (s.x == null ? 50 : s.x) / 100; c.cy = s.y / 100; c.sty = s; });
    return out.filter(function (c) { return c.end - c.start > 0.015; });
  }
  function keys(s, dur) { // compress the animation to fit short clips so it always settles at 100%
    var a = ANIMS[s.anim] || ANIMS.none, sp = s.speed || 1, total = a.k[a.k.length - 1][0] / sp, avail = Math.max(dur * 0.8, 0.06), f = total > avail ? avail / total : 1;
    return a.k.length < 2 ? [] : a.k.map(function (k) { return [k[0] / sp * f, k[1], k[2], k[3], k[4]]; });
  }
  // small picture of a template for the picker
  function thumb(s, w, h) {
    var cv = document.createElement("canvas"); cv.width = w; cv.height = h; var c = cv.getContext("2d"); c.fillStyle = "#101012"; c.fillRect(0, 0, w, h);
    var W = 1920, H = 1080, t = JSON.parse(JSON.stringify(s)); t.anim = "none"; t.reveal = false; t.chars = false; t.wordsPer = 2; t.size = Math.min(t.size, 11) * 1.15;
    var src = render(t, itemsFor(t, [{ text: "Viral" }, { text: "Title" }]), 1, W, H, -1), z = Math.min((w * 0.9) / src.width, (h * 0.8) / src.height, 0.06 * 8);
    c.drawImage(src, (w - src.width * z) / 2, (h - src.height * z) / 2, src.width * z, src.height * z); return cv;
  }
  root.CaptionFX = { noDots: noDots, ANIMS: ANIMS, TEMPLATES: TEMPLATES, BASE: BASE, make: make, plan: plan, keys: keys, wordsOf: wordsOf, thumb: thumb, isFM: isFM };
})(window);
