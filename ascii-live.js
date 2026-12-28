/* v26: living shape-aware ASCII renderer (opening + lock screen).
   Samples assets/bg/halftone-bust.jpg onto a character grid and maps
   brightness + edge direction to Geist Mono glyphs. A diagonal light sweep,
   a slow breathing wave and a pointer/scroll ripple keep it moving. */
(function () {
  "use strict";

  var SRC = "assets/bg/halftone-bust.webp";
  var RAMP = " .:-=+*#%@";
  var REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var canvases = [document.getElementById("ascii-intro"), document.getElementById("ascii-lock")].filter(Boolean);
  if (!canvases.length) return;

  var views = canvases.map(function (c) {
    return { el: c, ctx: c.getContext("2d"), w: 0, h: 0, cols: 0, rows: 0, cw: 0, ch: 0, lum: null, edge: null, ang: null, host: c.closest(".intro-overlay, .lock-screen") };
  });

  var img = new Image();
  var imgReady = false;
  var fontReady = false;
  var MOBILE = window.innerWidth <= 768;
  var dpr = MOBILE ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);
  var FRAME_MS = 1000 / 22; // ~22fps: ASCII cadence, about a third of the 60fps work

  var pointer = { x: -9999, y: -9999, active: 0 };
  var pointerTarget = 0;
  var scrollRipple = 0;
  var lastScroll = window.scrollY;
  var start = performance.now();
  var running = false;
  var lastDraw = 0;

  function isLight() { return document.documentElement.getAttribute("data-theme") === "light"; }

  var introHost = document.getElementById("intro-overlay");
  function visible(v) {
    if (!v.host) return true;
    if (v.host === introHost) return !introHost.classList.contains("is-done");
    // The lock screen sits under the opaque intro while the opening plays.
    if (introHost && !introHost.classList.contains("is-done")) return false;
    if (v.host.style.visibility === "hidden") return false;
    var op = v.host.style.opacity;
    return op === "" || parseFloat(op) >= 0.02;
  }

  /* Sample the source image (cover fit, biased toward the bust on the right) into the grid. */
  function sample(v) {
    var off = document.createElement("canvas");
    off.width = v.cols;
    off.height = v.rows;
    var o = off.getContext("2d", { willReadFrequently: true });
    var iw = img.naturalWidth, ih = img.naturalHeight;
    var cellAspect = v.cw / v.ch;
    // grid in "square" units
    var gw = v.cols * cellAspect, gh = v.rows;
    var portrait = v.w < 700;
    // Portrait screens: fit the whole bust by width instead of cropping into it.
    var scale = portrait ? (gw / (iw * 0.62)) : Math.max(gw / iw, gh / ih);
    var sw = gw / scale, sh = gh / scale;
    var sx = portrait ? 0 : (iw - sw) * 0.78, sy = (ih - sh) * (portrait ? 0.42 : 0.35);
    // Pre-blur at source resolution so the printed halftone dots merge into tone.
    var mid = document.createElement("canvas");
    mid.width = Math.max(1, Math.round(sw / 2));
    mid.height = Math.max(1, Math.round(sh / 2));
    var m = mid.getContext("2d");
    m.filter = "blur(" + Math.max(1, mid.width / 260).toFixed(2) + "px)";
    m.fillStyle = "#000";
    m.fillRect(0, 0, mid.width, mid.height);
    m.drawImage(img, sx, sy, sw, sh, 0, 0, mid.width, mid.height);
    o.imageSmoothingEnabled = true;
    o.imageSmoothingQuality = "high";
    o.drawImage(mid, 0, 0, v.cols, v.rows);
    var d = o.getImageData(0, 0, v.cols, v.rows).data;
    var n = v.cols * v.rows;
    var L = new Float32Array(n);
    for (var i = 0; i < n; i++) {
      var r = d[i * 4], g = d[i * 4 + 1], b = d[i * 4 + 2];
      L[i] = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
    }
    // normalize, drop the black ground, lift midtones so the form reads as glyphs
    var mx = 0;
    for (var q = 0; q < n; q++) if (L[q] > mx) mx = L[q];
    for (var k = 0; k < n; k++) {
      var lv = mx > 0 ? L[k] / mx : 0;
      lv = Math.max(0, (lv - 0.05) / 0.95);
      L[k] = Math.pow(lv, 0.85);
    }

    var E = new Float32Array(n), A = new Float32Array(n);
    var cols = v.cols, rows = v.rows;
    function at(x, y) { x = Math.max(0, Math.min(cols - 1, x)); y = Math.max(0, Math.min(rows - 1, y)); return L[y * cols + x]; }
    for (var y = 0; y < rows; y++) {
      for (var x = 0; x < cols; x++) {
        var gx = (at(x + 1, y - 1) + 2 * at(x + 1, y) + at(x + 1, y + 1)) - (at(x - 1, y - 1) + 2 * at(x - 1, y) + at(x - 1, y + 1));
        var gy = (at(x - 1, y + 1) + 2 * at(x, y + 1) + at(x + 1, y + 1)) - (at(x - 1, y - 1) + 2 * at(x, y - 1) + at(x + 1, y - 1));
        var idx = y * cols + x;
        E[idx] = Math.min(1, Math.sqrt(gx * gx + gy * gy) * 0.9);
        A[idx] = Math.atan2(gy, gx);
      }
    }
    v.lum = L; v.edge = E; v.ang = A;
  }

  function resize(v) {
    var w = v.el.clientWidth || window.innerWidth, h = v.el.clientHeight || window.innerHeight;
    if (!w || !h) return false;
    if (w === v.w && h === v.h && v.lum) return true;
    v.w = w; v.h = h;
    v.el.width = Math.round(w * dpr);
    v.el.height = Math.round(h * dpr);
    MOBILE = window.innerWidth <= 768;
    dpr = MOBILE ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);
    var fs = MOBILE ? 11 : (w < 600 ? 8 : 10);
    v.fs = fs;
    v.cw = fs * 0.6;
    v.ch = fs * 1.02;
    v.cols = Math.ceil(w / v.cw) + 1;
    v.rows = Math.ceil(h / v.ch) + 1;
    v.lum = null;
    if (imgReady) sample(v);
    return true;
  }

  function edgeGlyph(a) {
    // edge runs perpendicular to the gradient
    var t = a + Math.PI / 2;
    t = ((t % Math.PI) + Math.PI) % Math.PI; // 0..PI
    var deg = t * 180 / Math.PI;
    if (deg < 22.5 || deg >= 157.5) return "-";
    if (deg < 67.5) return "\\";
    if (deg < 112.5) return "|";
    return "/";
  }

  function draw(v, time, still) {
    if (!v.lum) return;
    var ctx = v.ctx;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, v.w, v.h);
    ctx.font = v.fs + 'px "Geist Mono", ui-monospace, monospace';
    ctx.textBaseline = "top";
    var light = isLight();
    var base = light ? "17,17,17" : "236,230,220";
    var warm = light ? "176,66,26" : "218,112,64";
    var cols = v.cols, rows = v.rows;
    var t = still ? 0 : time;
    var breathe = still ? 0 : 1;

    // diagonal sweep position cycles every ~7s
    var sweep = ((t * 0.14) % 1.6) - 0.3;
    var px = pointer.x, py = pointer.y;
    var rect = v.off || { left: 0, top: 0 };
    var pAmt = pointer.active;

    for (var y = 0; y < rows; y++) {
      for (var x = 0; x < cols; x++) {
        var i = y * cols + x;
        var l = v.lum[i];
        var e = v.edge[i];

        var u = x / cols, vv = y / rows;
        var diag = (u * 0.7 + vv * 0.3);
        var sd = diag - sweep;
        var sweepAmt = breathe * Math.exp(-(sd * sd) / 0.012);

        var wave = breathe * (Math.sin(x * 0.11 + y * 0.07 + t * 0.9) * 0.5 + Math.sin(x * 0.05 - y * 0.13 - t * 0.6) * 0.5);

        var rip = 0;
        var cx = x * v.cw, cy = y * v.ch;
        if (pAmt > 0.01 && !still) {
          var dx = cx - (px - rect.left), dy = cy - (py - rect.top);
          var dist = Math.sqrt(dx * dx + dy * dy);
          rip = Math.sin(dist * 0.045 - t * 5.0) * Math.exp(-dist / 160) * pAmt;
        }
        if (scrollRipple > 0.01 && !still) {
          rip += Math.sin((x + y) * 0.08 - t * 3.0) * scrollRipple * 0.6;
        }

        var val = l + wave * 0.06 * (0.35 + l) + sweepAmt * 0.32 * (0.25 + l) + rip * 0.22;
        val = Math.max(0, Math.min(1, val));

        var ch;
        if (e > 0.95 && l > 0.06 && l < 0.7) {
          ch = edgeGlyph(v.ang[i]);
        } else {
          var gi = Math.round(val * (RAMP.length - 1));
          ch = RAMP.charAt(gi);
        }
        if (ch === " ") continue;

        var alpha = 0.18 + val * 0.82;
        var bucket = Math.max(0, Math.min(12, Math.round(val * 12)));
        var pal = v.pal || colours();
        ctx.fillStyle = sweepAmt > 0.25 ? pal.warm[bucket] : pal.base[bucket];
        ctx.fillText(ch, cx, cy);
      }
    }
  }

  /* Colour strings are built once per theme, bucketed into 12 alpha steps. */
  var palette = null, paletteLight = null;
  function colours() {
    var light = isLight();
    if (palette && paletteLight === light) return palette;
    var base = light ? "17,17,17" : "236,230,220";
    var warm = light ? "176,66,26" : "218,112,64";
    palette = { base: [], warm: [] };
    for (var i = 0; i <= 12; i++) {
      var a = Math.min(1, 0.18 + (i / 12) * 0.82).toFixed(3);
      palette.base.push("rgba(" + base + "," + a + ")");
      palette.warm.push("rgba(" + warm + "," + a + ")");
    }
    paletteLight = light;
    return palette;
  }

  function anyVisible() {
    if (document.hidden) return false;
    for (var i = 0; i < views.length; i++) if (visible(views[i])) return true;
    return false;
  }

  var rafId = 0;
  function frame(now) {
    rafId = 0;
    if (!running) return;
    if (!anyVisible()) { running = false; return; }
    rafId = requestAnimationFrame(frame);
    if (now - lastDraw < FRAME_MS - 2) return;
    var step = lastDraw ? Math.min(4, (now - lastDraw) / (1000 / 60)) : 1;
    lastDraw = now;
    var time = (now - start) / 1000;
    pointer.active += (pointerTarget - pointer.active) * Math.min(1, 0.06 * step);
    scrollRipple *= Math.pow(0.94, step);
    var pal = colours();
    for (var i = 0; i < views.length; i++) {
      var v = views[i];
      if (!visible(v)) continue;
      if (!resize(v)) continue;
      v.pal = pal;
      draw(v, time, false);
    }
  }

  function drawStatic() {
    for (var i = 0; i < views.length; i++) {
      var v = views[i];
      if (!resize(v)) continue;
      v.pal = colours();
      draw(v, 0, true);
    }
  }

  function startLoop() {
    if (!imgReady || !fontReady) return;
    if (REDUCED) { drawStatic(); return; }
    if (!running && anyVisible()) { running = true; lastDraw = 0; rafId = requestAnimationFrame(frame); }
  }
  function wake() { if (!REDUCED) startLoop(); }

  img.onload = function () { imgReady = true; startLoop(); };
  img.src = SRC;

  if (document.fonts && document.fonts.load) {
    document.fonts.load('10px "Geist Mono"').then(function () { fontReady = true; startLoop(); }, function () { fontReady = true; startLoop(); });
  } else { fontReady = true; }

  window.addEventListener("resize", function () {
    for (var i = 0; i < views.length; i++) { views[i].w = 0; }
    if (REDUCED) drawStatic(); else wake();
  });
  window.addEventListener("pointermove", function (e) {
    pointer.x = e.clientX; pointer.y = e.clientY; pointerTarget = 1;
  }, { passive: true });
  window.addEventListener("pointerleave", function () { pointerTarget = 0; });
  window.addEventListener("scroll", function () {
    var d = Math.abs(window.scrollY - lastScroll);
    lastScroll = window.scrollY;
    scrollRipple = Math.min(1, scrollRipple + d / 240);
    wake();
  }, { passive: true });

  new MutationObserver(function () { palette = null; if (REDUCED) drawStatic(); else wake(); })
    .observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  if (introHost) new MutationObserver(wake).observe(introHost, { attributes: true, attributeFilter: ["class"] });
  var lockHost = document.getElementById("lock-screen");
  if (lockHost) new MutationObserver(wake).observe(lockHost, { attributes: true, attributeFilter: ["style", "class"] });
  window.addEventListener("pageshow", wake);

  document.addEventListener("visibilitychange", function () {
    if (REDUCED) return;
    if (document.hidden) { running = false; if (rafId) { cancelAnimationFrame(rafId); rafId = 0; } }
    else wake();
  });
})();
