/* v29 procedural UI sound engine. No audio files: everything is synthesized with the Web Audio API. */
(function () {
  "use strict";

  var KEY = "atarvano-sfx";
  var ctx = null;
  var master = null;
  var noiseBuf = null;
  var enabled = true;
  var log = [];

  try { if (localStorage.getItem(KEY) === "off") enabled = false; } catch (e) {}

  function ensure() {
    if (ctx) return ctx;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try {
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.9;
      master.connect(ctx.destination);
      var len = Math.floor(ctx.sampleRate * 1.2);
      noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      var d = noiseBuf.getChannelData(0);
      for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    } catch (e) { ctx = null; }
    return ctx;
  }

  function unlockAudio() {
    var c = ensure();
    if (c && c.state === "suspended") { try { c.resume(); } catch (e) {} }
  }
  ["pointerdown", "keydown", "touchstart"].forEach(function (ev) {
    window.addEventListener(ev, unlockAudio, { passive: true, capture: true });
  });

  function ready() {
    if (!enabled) return null;
    var c = ensure();
    if (!c) return null;
    if (c.state === "suspended") { try { c.resume(); } catch (e) {} }
    return c;
  }

  function note(name) { log.push(name); if (log.length > 200) log.shift(); }

  /* Short pitched tone with an exponential decay. */
  function tone(c, o) {
    var t = c.currentTime + (o.delay || 0);
    var osc = c.createOscillator();
    var g = c.createGain();
    osc.type = o.type || "sine";
    osc.frequency.setValueAtTime(o.f0, t);
    if (o.f1) osc.frequency.exponentialRampToValueAtTime(o.f1, t + o.dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(o.gain, t + (o.attack || 0.003));
    g.gain.exponentialRampToValueAtTime(0.0001, t + o.dur);
    osc.connect(g);
    var out = g;
    if (o.filter) {
      var f = c.createBiquadFilter();
      f.type = o.filter;
      f.frequency.value = o.ff || 2000;
      g.connect(f);
      out = f;
    }
    out.connect(master);
    osc.start(t);
    osc.stop(t + o.dur + 0.02);
  }

  /* Filtered noise burst, optionally sweeping the filter. */
  function noise(c, o) {
    var t = c.currentTime + (o.delay || 0);
    var src = c.createBufferSource();
    src.buffer = noiseBuf;
    var f = c.createBiquadFilter();
    f.type = o.filter || "bandpass";
    f.Q.value = o.q || 1;
    f.frequency.setValueAtTime(o.f0, t);
    if (o.f1) f.frequency.exponentialRampToValueAtTime(o.f1, t + o.dur);
    var g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(o.gain, t + (o.attack || 0.004));
    g.gain.exponentialRampToValueAtTime(0.0001, t + o.dur);
    src.connect(f); f.connect(g); g.connect(master);
    src.start(t);
    src.stop(t + o.dur + 0.02);
  }

  var Sfx = {
    log: log,
    isEnabled: function () { return enabled; },
    setEnabled: function (v) {
      enabled = !!v;
      try { localStorage.setItem(KEY, enabled ? "on" : "off"); } catch (e) {}
      syncPill();
    },
    state: function () { return ctx ? ctx.state : "none"; },

    /* Crisp iOS-style lock click. */
    unlock: function () {
      note("unlock"); var c = ready(); if (!c) return;
      noise(c, { f0: 3200, q: 1.4, gain: 0.35, dur: 0.035 });
      tone(c, { type: "triangle", f0: 1800, f1: 900, gain: 0.18, dur: 0.05 });
      noise(c, { f0: 2200, q: 1.2, gain: 0.28, dur: 0.04, delay: 0.07 });
      tone(c, { type: "triangle", f0: 1200, f1: 600, gain: 0.14, dur: 0.06, delay: 0.07 });
    },
    /* Soft filtered noise sweep. */
    swoosh: function () {
      note("swoosh"); var c = ready(); if (!c) return;
      noise(c, { f0: 380, f1: 2600, q: 0.8, gain: 0.16, dur: 0.32, attack: 0.08 });
    },
    /* Warm bubble pop. */
    pop: function () {
      note("pop"); var c = ready(); if (!c) return;
      var base = 520 + Math.random() * 80;
      tone(c, { type: "sine", f0: base, f1: base * 0.38, gain: 0.32, dur: 0.11 });
      noise(c, { f0: 1400, q: 2, gain: 0.06, dur: 0.02 });
    },
    /* Gentle two-tone chime for an incoming reply. */
    ding: function () {
      note("ding"); var c = ready(); if (!c) return;
      tone(c, { type: "sine", f0: 1174.7, gain: 0.16, dur: 0.42 });
      tone(c, { type: "sine", f0: 1568, gain: 0.14, dur: 0.55, delay: 0.11 });
    },
    /* Mechanical typewriter key. */
    clack: function () {
      note("clack"); var c = ready(); if (!c) return;
      var v = 0.85 + Math.random() * 0.3;
      noise(c, { filter: "highpass", f0: 1800 * v, q: 0.7, gain: 0.22, dur: 0.028 });
      tone(c, { type: "square", f0: 240 * v, f1: 120, gain: 0.05, dur: 0.035, filter: "lowpass", ff: 1400 });
    },
    /* Subtle tactile switch click. */
    toggle: function () {
      note("toggle"); var c = ready(); if (!c) return;
      noise(c, { f0: 4200, q: 2.2, gain: 0.2, dur: 0.018 });
      tone(c, { type: "triangle", f0: 2600, f1: 1500, gain: 0.08, dur: 0.03 });
    },
    /* Physical light-switch click: snap on, softer return. */
    lightSwitch: function () {
      note("lightSwitch"); var c = ready(); if (!c) return;
      noise(c, { f0: 2800, q: 1.6, gain: 0.4, dur: 0.025 });
      tone(c, { type: "square", f0: 420, f1: 180, gain: 0.07, dur: 0.04, filter: "lowpass", ff: 1800 });
      noise(c, { f0: 1900, q: 1.6, gain: 0.22, dur: 0.03, delay: 0.055 });
    },
    /* Vinyl / CD slide brush. */
    vinyl: function () {
      note("vinyl"); var c = ready(); if (!c) return;
      noise(c, { f0: 900, f1: 3800, q: 1.1, gain: 0.14, dur: 0.26, attack: 0.05 });
      noise(c, { f0: 5200, q: 6, gain: 0.05, dur: 0.02, delay: 0.05 });
      noise(c, { f0: 4800, q: 6, gain: 0.05, dur: 0.02, delay: 0.13 });
      noise(c, { f0: 5000, q: 6, gain: 0.04, dur: 0.02, delay: 0.2 });
    }
  };

  /* Corner sound pill */
  var pill = null, pillLabel = null;
  function syncPill() {
    if (!pill) return;
    pill.setAttribute("aria-pressed", enabled ? "true" : "false");
    pill.classList.toggle("is-muted", !enabled);
    if (pillLabel) pillLabel.textContent = enabled ? "sfx" : "muted";
    pill.setAttribute("aria-label", enabled ? "Sound effects on. Mute" : "Sound effects muted. Unmute");
  }
  function bindPill() {
    pill = document.getElementById("sfx-toggle");
    pillLabel = document.getElementById("sfx-pill-label");
    syncPill();
    if (!pill) return;
    pill.addEventListener("click", function () {
      var next = !enabled;
      Sfx.setEnabled(next);
      if (next) Sfx.toggle();
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", bindPill);
  else bindPill();

  window.Sfx = Sfx;
})();
