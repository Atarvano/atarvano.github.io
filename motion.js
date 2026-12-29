/* ==========================================================================
   Atarvano v24 - Liquid-Smooth Engine + ~4.4s Opening + iMessage UI
   Real 2-Track Music Player (Gone, Gone, Gone & Ditto) + Finder Preview
   ========================================================================== */
(function () {
  "use strict";

  var REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var FINE = matchMedia("(hover: hover) and (pointer: fine)").matches;

  var VH = window.innerHeight, VW = window.innerWidth;
  var TOUCH = matchMedia("(pointer: coarse)").matches || window.innerWidth <= 768;
  var MAX_P = 11.0;
  var SHIFT_P = 2.0; // scroll distance given to the new Home hero, in viewport heights

  var progEl = document.getElementById("scroll-prog");
  var introOverlay = document.getElementById("intro-overlay");
  var introFrame = document.getElementById("intro-frame");
  var introCaption = document.getElementById("intro-caption");
  var lockScreen = document.getElementById("lock-screen");
  var lockClockEl = document.getElementById("lock-clock");
  var lockDateEl = document.getElementById("lock-date");
  var unlockBtn = document.getElementById("unlock-btn");

  var SCENES = {
    home: document.getElementById("scene-home"),
    chat: document.getElementById("scene-chat"),
    statement: document.getElementById("scene-statement"),
    breath: document.getElementById("scene-breath"),
    burst: document.getElementById("scene-burst"),
    desktop: document.getElementById("scene-desktop"),
    contact: document.getElementById("scene-contact")
  };

  var chatInitEls = document.querySelectorAll("#chat-log-1 > .bubble, #chat-chips-1 .chip");
  var breathBubbles = document.querySelectorAll("#breath-shell .bubble, #breath-shell .chip");
  var sWords1 = document.querySelectorAll(".s-word");
  var sWords2 = document.querySelectorAll(".s-word2");
  var gatherTools = document.querySelectorAll(".g-tool");
  var gatherFolder = document.getElementById("gather-folder");
  var gatherCount = document.getElementById("gather-count");
  var burstFlap = document.getElementById("burst-flap");
  var burstFolder = document.getElementById("burst-folder");
  var burstCards = document.querySelectorAll(".bcard");
  var deskWidgets = [
    document.querySelector(".win--finder"),
    document.querySelector(".win--music"),
    document.querySelector(".win--ship"),
    document.querySelector(".win--loc"),
    document.getElementById("genie-dock")
  ];
  var genieDock = document.getElementById("genie-dock");
  var dockItems = document.querySelectorAll(".dock-item");

  /* ---- Quintic Smootherstep & Critically-Damped Spring ---- */
  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function smootherstep(edge0, edge1, x) {
    var t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
    return t * t * t * (t * (t * 6 - 15) + 10);
  }
  function easeOutExpo(t) { return t >= 1 ? 1 : 1 - Math.pow(2, -10 * t); }
  function easeInOutQuint(t) { return t < 0.5 ? 16 * t * t * t * t * t : 1 - Math.pow(-2 * t + 2, 5) / 2; }
  function quadBezier(p0, p1, p2, t) {
    var inv = 1 - t;
    return inv * inv * p0 + 2 * inv * t * p1 + t * t * p2;
  }

  function CriticallyDampedSpring(val, stiffness, damping, mass) {
    this.x = val; this.v = 0; this.target = val;
    this.k = stiffness || 52; this.d = damping || 14.5; this.m = mass || 1;
  }
  CriticallyDampedSpring.prototype.step = function (dt) {
    var sub = dt > 0.02 ? 2 : 1;
    var h = dt / sub;
    for (var s = 0; s < sub; s++) {
      var acc = (-this.k * (this.x - this.target) - this.d * this.v) / this.m;
      this.v += acc * h;
      this.x += this.v * h;
    }
    return this.x;
  };
  CriticallyDampedSpring.prototype.snap = function (val) { this.x = val; this.target = val; this.v = 0; };

  /* ---- Smooth Programmatic Scroll (easeInOutQuint) ---- */
  var scrollAnimId = null;
  function smoothScrollToU(targetU, durationMs) {
    if (scrollAnimId) cancelAnimationFrame(scrollAnimId);
    var startY = window.scrollY;
    var endY = Math.round(targetU * MAX_P * VH);
    if (REDUCED) { window.scrollTo(0, endY); return; }
    var dur = durationMs || 1100;
    var t0 = performance.now();
    function step(now) {
      var t = clamp((now - t0) / dur, 0, 1);
      window.scrollTo(0, startY + (endY - startY) * easeInOutQuint(t));
      if (t < 1) scrollAnimId = requestAnimationFrame(step);
      else scrollAnimId = null;
    }
    scrollAnimId = requestAnimationFrame(step);
  }
  window.addEventListener("wheel", function () { if (scrollAnimId) { cancelAnimationFrame(scrollAnimId); scrollAnimId = null; } }, { passive: true });
  window.addEventListener("touchstart", function () { if (scrollAnimId) { cancelAnimationFrame(scrollAnimId); scrollAnimId = null; } }, { passive: true });

  /* ---- Live Batam WIB Clocks & Receipts ---- */
  var wibTimeFmt = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Jakarta", hour: "2-digit", minute: "2-digit", hour12: false
  });
  var wibDateFmt = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Jakarta", weekday: "short", month: "short", day: "numeric"
  });
  var chatClock = document.getElementById("chat-clock");
  var stmtWib = document.getElementById("stmt-wib");
  var locClock = document.getElementById("loc-clock");
  var receipt1 = document.getElementById("imsg-receipt-1");
  var clockCountDone = false;

  function getWibHM() { return wibTimeFmt.format(new Date()); }
  function tickClocks() {
    var hm = getWibHM();
    var dtStr = wibDateFmt.format(new Date()) + " · Batam WIB";
    if (lockDateEl) lockDateEl.textContent = dtStr;
    if (lockClockEl && clockCountDone) lockClockEl.textContent = hm;
    if (chatClock) chatClock.textContent = "Batam · " + hm + " WIB";
    if (stmtWib) stmtWib.textContent = (window.__batamTemp ? window.__batamTemp + " · " : "") + "Batam · " + hm + " WIB";
    if (locClock) locClock.textContent = hm + " WIB";
    var mLoc = document.getElementById("m-loc-clock");
    if (mLoc) mLoc.textContent = hm;
    if (receipt1) receipt1.textContent = "Read · " + hm + " WIB";
  }
  tickClocks();
  setInterval(tickClocks, 15000);

  function animateLockClockCountUp() {
    if (!lockClockEl) return;
    var hm = getWibHM();
    var parts = hm.split(":");
    var targetH = parseInt(parts[0], 10) || 21;
    var targetM = parseInt(parts[1], 10) || 12;
    if (REDUCED) { lockClockEl.textContent = hm; clockCountDone = true; return; }
    clockCountDone = false;
    var dur = 1150, t0 = performance.now();
    function step(now) {
      var t = clamp((now - t0) / dur, 0, 1);
      var e = easeOutExpo(t);
      lockClockEl.textContent = String(Math.round(targetH * e)).padStart(2, "0") + ":" + String(Math.round(targetM * e)).padStart(2, "0");
      if (t < 1) requestAnimationFrame(step);
      else { lockClockEl.textContent = hm; clockCountDone = true; }
    }
    requestAnimationFrame(step);
  }

  /* ---- Unhurried ~4.4s 3-Beat Opening Sequence ---- */
  var introTimers = [];
  var introDone = false;
  var INTRO_CAPS = [
    "batam, id · 1.1° N",
    "40 public repos · since june 2023",
    "Atarvano"
  ];

  function clearIntroTimers() {
    for (var i = 0; i < introTimers.length; i++) clearTimeout(introTimers[i]);
    introTimers = [];
  }
  function setIntroCaption(text) {
    if (!introCaption) return;
    introCaption.classList.add("is-swap");
    setTimeout(function () {
      introCaption.textContent = text;
      introCaption.classList.toggle("is-name", text === "Atarvano");
      introCaption.classList.remove("is-swap");
    }, 200);
  }

  function runOpeningSequence() {
    clearIntroTimers();
    introDone = false;
    if (REDUCED || window.scrollY > 24) {
      introDone = true;
      if (introOverlay) introOverlay.classList.add("is-done");
      if (lockScreen) lockScreen.classList.remove("is-entering");
      clockCountDone = true;
      tickClocks();
      return;
    }
    if (introOverlay) introOverlay.classList.remove("is-done");
    if (lockScreen) lockScreen.classList.add("is-entering");
    if (introFrame) introFrame.setAttribute("data-step", "0");
    if (introCaption) { introCaption.classList.remove("is-swap", "is-name"); introCaption.textContent = INTRO_CAPS[0]; }

    // Beat 2 (~1.45s)
    introTimers.push(setTimeout(function () {
      if (introFrame) introFrame.setAttribute("data-step", "1");
      setIntroCaption(INTRO_CAPS[1]);
    }, 1450));

    // Beat 3 (~2.90s)
    introTimers.push(setTimeout(function () {
      if (introFrame) introFrame.setAttribute("data-step", "2");
      setIntroCaption(INTRO_CAPS[2]);
    }, 2900));

    // Cut smoothly to Lock Screen (~4.35s)
    introTimers.push(setTimeout(function () {
      introDone = true;
      if (introOverlay) introOverlay.classList.add("is-done");
      if (lockScreen) lockScreen.classList.remove("is-entering");
      animateLockClockCountUp();
    }, 4350));
  }

  if (unlockBtn) {
    unlockBtn.addEventListener("click", function () {
      introDone = true;
      if (introOverlay) introOverlay.classList.add("is-done");
      if (lockScreen) lockScreen.classList.remove("is-entering");
      smoothScrollToU(HOME_U, 1200);
    });
  }

  var replayBtn = document.getElementById("replay-intro");
  if (replayBtn) {
    replayBtn.addEventListener("click", function () {
      smoothScrollToU(0, 900);
      setTimeout(runOpeningSequence, 920);
    });
  }
  runOpeningSequence();

  /* ---- Theme Toggle (Corner Pill + Inline Scene 2 Toggle) ---- */
  var cornerBtn = document.getElementById("theme-toggle");
  var cornerLbl = document.getElementById("theme-pill-label");
  var inlineBtn = document.getElementById("inline-theme-toggle");
  var optDark = document.getElementById("inline-opt-dark");
  var optLight = document.getElementById("inline-opt-light");

  function syncThemeUI(theme) {
    if (cornerLbl) cornerLbl.textContent = theme;
    if (inlineBtn) inlineBtn.setAttribute("aria-checked", theme === "light" ? "true" : "false");
  }
  function applyTheme(theme) {
    var r = document.documentElement;
    r.setAttribute("data-theme", theme);
    r.style.colorScheme = theme;
    try { localStorage.setItem("atarvano-v21-theme", theme); } catch (e) {}
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", theme === "light" ? "#f4f2ee" : "#0a0a0a");
    syncThemeUI(theme);
  }
  syncThemeUI(document.documentElement.getAttribute("data-theme") || "dark");

  function handleThemeToggle(ev) {
    var cur = document.documentElement.getAttribute("data-theme") || "dark";
    var next = cur === "dark" ? "light" : "dark";
    var rect = ev.currentTarget.getBoundingClientRect();
    var x = rect.left + rect.width / 2;
    var y = rect.top + rect.height / 2;
    var maxR = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));

    if (REDUCED) { applyTheme(next); return; }
    if (typeof document.startViewTransition === "function") {
      var vt = document.startViewTransition(function () { applyTheme(next); });
      vt.ready.then(function () {
        document.documentElement.animate(
          { clipPath: ["circle(0px at " + x + "px " + y + "px)", "circle(" + maxR + "px at " + x + "px " + y + "px)"] },
          { duration: 580, easing: "cubic-bezier(0.22, 1, 0.36, 1)", pseudoElement: "::view-transition-new(root)" }
        );
      }).catch(function () {});
      return;
    }
    var wipe = document.createElement("div");
    wipe.className = "theme-wipe";
    wipe.style.setProperty("--wx", x + "px");
    wipe.style.setProperty("--wy", y + "px");
    wipe.style.setProperty("--wipe-bg", next === "light" ? "#f4f2ee" : "#0a0a0a");
    document.body.appendChild(wipe);
    requestAnimationFrame(function () {
      wipe.classList.add("is-on");
      setTimeout(function () {
        applyTheme(next);
        wipe.classList.add("is-out");
        setTimeout(function () { wipe.remove(); }, 260);
      }, 360);
    });
  }
  if (cornerBtn) cornerBtn.addEventListener("click", handleThemeToggle);
  if (inlineBtn) inlineBtn.addEventListener("click", handleThemeToggle);

  /* ---- Authentic iMessage Interactive Chat (Scene 1 & Scene 5) ---- */
  var chatLog1 = document.getElementById("chat-log-1");
  var chatChips1 = document.getElementById("chat-chips-1");
  var chatForm1 = document.getElementById("chat-form-1");
  var chatInput1 = document.getElementById("chat-input-1");
  var receipt5 = document.getElementById("imsg-receipt-5");

  var CHAT_QA = {
    who: {
      q: "who are you?",
      a: "Irvan (@Atarvano). Front end web developer in Batam, shipping in public since June 2023."
    },
    building: {
      q: "what are you building now?",
      a: function () { var n = window.__atarvanoContribs; var label = (typeof n === "number" ? n : 1912).toLocaleString("en-US"); return "Building tools and shipping open utilities like vanompp (vanompp.cyou). " + label + " commits in the last year."; }
    },
    zed: {
      q: "why Zed?",
      a: "Native Rust speed, zero bloat, stays out of my way while vibecoding alongside OpenBot, OpenCode, and Pi."
    },
    contact: {
      q: "github / email?",
      a: '<a href="https://github.com/Atarvano" target="_blank" rel="noopener">github.com/Atarvano</a>, <a href="https://www.linkedin.com/in/irvani-heldy-fauzan-4a53102ba" target="_blank" rel="noopener">LinkedIn</a>, and irvanheldyfauzan96@gmail.com. Always down to build.'
    }
  };

  function smoothScrollLog(logEl) {
    if (!logEl) return;
    logEl.scrollTo({ top: logEl.scrollHeight, behavior: REDUCED ? "auto" : "smooth" });
  }
  function createChatRow(innerEl) {
    var row = document.createElement("div");
    row.className = "chat-row";
    var clip = document.createElement("div");
    clip.className = "chat-row__clip";
    clip.appendChild(innerEl);
    row.appendChild(clip);
    return row;
  }

  /* Stream a reply word by word. Words are laid out up front (visibility hidden),
     so the bubble never reflows while text appears; only opacity/transform animate. */
  function streamReply(el, html, logEl) {
    if (!el) return;
    var tpl = document.createElement("template");
    tpl.innerHTML = html;
    var words = [];
    function walk(src, dst) {
      for (var n = src.firstChild; n; n = n.nextSibling) {
        if (n.nodeType === 3) {
          var parts = n.nodeValue.split(/(\s+)/);
          for (var i = 0; i < parts.length; i++) {
            if (!parts[i]) continue;
            if (/^\s+$/.test(parts[i])) { dst.appendChild(document.createTextNode(parts[i])); continue; }
            var w = document.createElement("span");
            w.className = "sw";
            w.textContent = parts[i];
            dst.appendChild(w);
            words.push(w);
          }
        } else if (n.nodeType === 1) {
          var c = n.cloneNode(false);
          if (c.tagName === "A" || c.tagName === "BUTTON") { c.classList.add("sw"); words.push(c); dst.appendChild(c); walk(n, c); words = words.filter(function (w) { return w === c || !c.contains(w); }); }
          else { dst.appendChild(c); walk(n, c); }
        }
      }
    }
    el.textContent = "";
    walk(tpl.content, el);
    el.classList.add("is-streaming");
    if (REDUCED || !words.length) {
      words.forEach(function (w) { w.classList.add("is-in"); });
      el.classList.remove("is-streaming");
      smoothScrollLog(logEl);
      return;
    }
    var idx = 0, last = 0;
    var per = Math.max(22, Math.min(30, 900 / words.length));
    function step(now) {
      if (!last) last = now;
      while (idx < words.length && now - last >= per) {
        words[idx++].classList.add("is-in");
        last += per;
      }
      if (logEl) logEl.scrollTop = logEl.scrollHeight;
      if (idx < words.length) requestAnimationFrame(step);
      else el.classList.remove("is-streaming");
    }
    requestAnimationFrame(step);
  }

  function appendChatExchange(logEl, receiptEl, userText, replyHtml, compact) {
    if (!logEl) return;
    var vBubble = document.createElement("div");
    vBubble.className = "bubble bubble--visitor is-pop" + (compact ? " bubble--compact" : "");
    vBubble.innerHTML = '<p class="bubble__text imsg-tail-out"></p>';
    vBubble.querySelector(".bubble__text").textContent = userText;
    var vRow = createChatRow(vBubble);
    if (receiptEl && receiptEl.parentNode === logEl) logEl.insertBefore(vRow, receiptEl);
    else logEl.appendChild(vRow);
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        vRow.classList.add("is-open");
        smoothScrollLog(logEl);
      });
    });

    setTimeout(function () {
      var tBubble = document.createElement("div");
      tBubble.className = "bubble bubble--me is-pop" + (compact ? " bubble--compact" : "");
      tBubble.innerHTML =
        '<div class="bubble__stack"><div class="bubble__morph">' +
          '<div class="typing-dots" aria-label="Atarvano is typing"><i></i><i></i><i></i></div>' +
          '<p class="bubble__text imsg-tail-in morph-reply"></p>' +
        '</div></div>';
      var replyEl = tBubble.querySelector(".morph-reply");
      var tRow = createChatRow(tBubble);
      if (receiptEl && receiptEl.parentNode === logEl) logEl.insertBefore(tRow, receiptEl);
      else logEl.appendChild(tRow);
      requestAnimationFrame(function () {
        requestAnimationFrame(function () {
          tRow.classList.add("is-open");
          smoothScrollLog(logEl);
        });
      });

      setTimeout(function () {
        var morph = tBubble.querySelector(".bubble__morph");
        if (morph) morph.classList.add("is-replied");
        if (receiptEl) receiptEl.textContent = "Read · " + getWibHM() + " WIB";
        streamReply(replyEl, replyHtml, logEl);
      }, REDUCED ? 40 : 400);
    }, REDUCED ? 20 : 200);
  }

  if (chatChips1) {
    chatChips1.addEventListener("click", function (ev) {
      var btn = ev.target.closest("[data-q]");
      if (!btn) return;
      var item = CHAT_QA[btn.getAttribute("data-q")];
      if (!item) return;
      btn.disabled = true;
      btn.style.opacity = "0.42";
      appendChatExchange(chatLog1, receipt1, item.q, typeof item.a === "function" ? item.a() : item.a, false);
    });
  }

  if (chatForm1 && chatInput1) {
    chatForm1.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var msg = chatInput1.value.trim();
      if (!msg) return;
      chatInput1.value = "";
      var mailto = "mailto:irvanheldyfauzan96@gmail.com?subject=" + encodeURIComponent("Hey Atarvano") + "&body=" + encodeURIComponent(msg);
      appendChatExchange(chatLog1, receipt1, msg, 'nice. scroll down to see ~/atarvano, or <a href="' + mailto + '">email me directly ↗</a>.', false);
    });
  }

  // Handle inline "open music player" button inside chat reply
  document.addEventListener("click", function (ev) {
    if (ev.target && ev.target.closest("[data-jump-music]")) {
      smoothScrollToU(DESK_U, 1400);
    }
  });

  var closingForm = document.getElementById("closing-form");
  var closingInput = document.getElementById("closing-input");
  var chatLog5 = document.getElementById("chat-log-5");
  if (closingForm && closingInput) {
    closingForm.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var msg = closingInput.value.trim();
      if (!msg) return;
      closingInput.value = "";
      var mailto = "mailto:irvanheldyfauzan96@gmail.com?subject=" +
        encodeURIComponent("Hey Atarvano") + "&body=" + encodeURIComponent(msg);
      var reply = 'got it. <a href="' + mailto + '">open prefilled email ↗</a> to send straight to my inbox.';
      appendChatExchange(chatLog5, receipt5, msg, reply, true);
    });
  }

  var copyBtn = document.getElementById("copy-email");
  if (copyBtn) {
    copyBtn.addEventListener("click", function () {
      var email = copyBtn.getAttribute("data-email");
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(email).then(function () {
          copyBtn.textContent = "[copied]";
          setTimeout(function () { copyBtn.textContent = "[copy email]"; }, 1600);
        }).catch(function () {});
      }
    });
  }

  var jumpDeskBtn = document.getElementById("jump-desktop-btn");
  if (jumpDeskBtn) {
    jumpDeskBtn.addEventListener("click", function () { smoothScrollToU(DESK_U, 1300); });
  }

  /* ---- Interactive Finder Project Preview Pane + Journey Tab ---- */
  var REPO_DATA = {
    vanompp: {
      name: "vanompp",
      lang: "Rust",
      desc: "Lightweight Laragon/XAMPP Lite designed for students (RPL/PPLG & university) to run PHP, MySQL, and Apache locally in one click.",
      live: "https://vanompp.cyou",
      gh: "https://github.com/Atarvano/vanompp",
      img: "assets/projects/vanompp-preview.jpg"
    },
    UangKas: {
      name: "UangKas",
      lang: "PHP · 2 ★",
      desc: "UangKas - Solusi Uang Kas Digital. Public web app for tracking class treasury and cash-flow records.",
      live: "",
      gh: "https://github.com/Atarvano/UangKas",
      term: "$ git clone github.com/Atarvano/UangKas<br><code>lang:</code> PHP · <code>stars:</code> 2<br><code>desc:</code> Solusi Uang Kas Digital"
    },
    BijakOsis: {
      name: "BijakOsis",
      lang: "Blade",
      desc: "Public Laravel Blade web application built for student council workflows on GitHub (@Atarvano/BijakOsis).",
      live: "",
      gh: "https://github.com/Atarvano/BijakOsis",
      term: "$ git clone github.com/Atarvano/BijakOsis<br><code>lang:</code> Blade (Laravel)<br><code>repo:</code> github.com/Atarvano/BijakOsis"
    },
    "qwen-account-creator": {
      name: "qwen-account-creator",
      lang: "JavaScript · 1 ★",
      desc: "Public JavaScript automation utility published on GitHub (@Atarvano/qwen-account-creator).",
      live: "",
      gh: "https://github.com/Atarvano/qwen-account-creator",
      term: "$ git clone github.com/Atarvano/qwen-account-creator<br><code>lang:</code> JavaScript · <code>stars:</code> 1<br><code>type:</code> CLI / automation utility"
    }
  };

  var finderRepoList = document.getElementById("finder-repo-list");
  var previewMedia = document.getElementById("preview-media");
  var previewName = document.getElementById("preview-name");
  var previewLang = document.getElementById("preview-lang");
  var previewDesc = document.getElementById("preview-desc");
  var previewLive = document.getElementById("preview-live");
  var previewGh = document.getElementById("preview-gh");

  function selectRepo(key) {
    var d = REPO_DATA[key];
    if (!d) return;
    var btns = document.querySelectorAll("[data-repo]");
    for (var i = 0; i < btns.length; i++) {
      btns[i].classList.toggle("is-selected", btns[i].getAttribute("data-repo") === key);
    }
    if (previewName) previewName.textContent = d.name;
    if (previewLang) previewLang.textContent = d.lang;
    if (previewDesc) previewDesc.textContent = d.desc;
    if (previewGh) previewGh.href = d.gh;
    if (previewLive) {
      if (d.live) { previewLive.href = d.live; previewLive.hidden = false; }
      else { previewLive.hidden = true; }
    }
    if (previewMedia) {
      if (d.img) previewMedia.innerHTML = '<img src="' + d.img + '" alt="' + d.name + ' live preview" width="480" height="300" />';
      else previewMedia.innerHTML = '<div class="preview__term">' + d.term + '</div>';
    }
  }
  if (finderRepoList) {
    finderRepoList.addEventListener("click", function (ev) {
      var btn = ev.target.closest("[data-repo]");
      if (btn) selectRepo(btn.getAttribute("data-repo"));
    });
  }

  var tabBtns = document.querySelectorAll("[data-finder-tab]");
  var tabPinned = document.getElementById("finder-tab-pinned");
  var tabJourney = document.getElementById("finder-tab-journey");
  var finderBarTag = document.getElementById("finder-bar-tag");
  for (var tbi = 0; tbi < tabBtns.length; tbi++) {
    tabBtns[tbi].addEventListener("click", function () {
      var which = this.getAttribute("data-finder-tab");
      for (var k = 0; k < tabBtns.length; k++) {
        tabBtns[k].classList.toggle("is-on", tabBtns[k] === this);
      }
      if (tabPinned) tabPinned.hidden = which !== "pinned";
      if (tabJourney) tabJourney.hidden = which !== "journey";
      if (finderBarTag) finderBarTag.textContent = which === "pinned" ? "pinned · 04" : "journey · 03";
    });
  }

  /* ---- Real 2-Track Music Player (Gone, Gone, Gone & Ditto) ---- */
  var TRACKS = [
    {
      title: "Ditto",
      sub: "NewJeans · Ditto - Single",
      cover: "assets/music/ditto.jpg",
      preview: "assets/music/ditto.m4a"
    },
    {
      title: "Wonderwall",
      sub: "Oasis · (What's the Story) Morning Glory?",
      cover: "assets/music/wonderwall.jpg",
      preview: "assets/music/wonderwall.m4a"
    },
    {
      title: "Gone, Gone, Gone",
      sub: "Phillip Phillips · The Amazing Spider-Man 2",
      cover: "assets/music/gone-gone-gone.jpg",
      preview: "assets/music/gone-gone-gone.m4a"
    },
    {
      title: "the cure",
      sub: "Olivia Rodrigo · the cure - Single",
      cover: "assets/music/the-cure.jpg",
      preview: "assets/music/the-cure.m4a"
    },
    {
      title: "love.",
      sub: "wave to earth · 0.1 flaws and all.",
      cover: "assets/music/love.jpg",
      preview: "assets/music/love.m4a"
    }
  ];

  var trackIdx = 0;
  var isPlaying = false;
  var audioEl = new Audio();
  audioEl.preload = "none";
  var fallbackSec = 0;
  var fallbackTimer = null;

  var albumArt = document.getElementById("album-art");
  var musicCover = document.getElementById("music-cover");
  var musicTitle = document.getElementById("music-title");
  var musicSub = document.getElementById("music-sub");
  var musicCounter = document.getElementById("music-counter");
  var musicEq = document.getElementById("music-eq");
  var playBtn = document.getElementById("music-play-btn");
  var prevBtn = document.getElementById("music-prev-btn");
  var nextBtn = document.getElementById("music-next-btn");
  var musicScrub = document.getElementById("music-scrub");
  var musicTime = document.getElementById("music-time");

  function fmtSec(s) {
    var sec = Math.max(0, Math.floor(s || 0));
    return String(Math.floor(sec / 60)).padStart(2, "0") + ":" + String(sec % 60).padStart(2, "0");
  }

  function loadTrack(idx, autoPlay) {
    trackIdx = (idx + TRACKS.length) % TRACKS.length;
    var tr = TRACKS[trackIdx];
    fallbackSec = 0;
    if (musicCover) { musicCover.src = tr.cover; musicCover.alt = tr.title + " album cover"; }
    if (musicTitle) musicTitle.textContent = tr.title;
    if (musicSub) musicSub.textContent = tr.sub;
    if (musicCounter) musicCounter.textContent = "0" + (trackIdx + 1) + " / 0" + TRACKS.length;
    var dots = document.querySelectorAll("#music-dots i");
    for (var di = 0; di < dots.length; di++) dots[di].classList.toggle("is-on", di === trackIdx);
    if (musicScrub) musicScrub.value = "0";
    if (musicTime) musicTime.textContent = "00:00";
    audioEl.src = tr.preview;
    if (autoPlay) setMusicPlaying(true);
  }

  function setMusicPlaying(on) {
    isPlaying = on;
    if (playBtn) { playBtn.setAttribute("aria-pressed", on ? "true" : "false"); playBtn.textContent = on ? "Pause" : "Play"; }
    if (albumArt) albumArt.classList.toggle("is-playing", on);
    if (musicEq) musicEq.classList.toggle("is-playing", on);

    if (fallbackTimer) { clearInterval(fallbackTimer); fallbackTimer = null; }
    if (on) {
      if (!audioEl.src) audioEl.src = TRACKS[trackIdx].preview;
      var p = audioEl.play();
      if (p && typeof p.catch === "function") {
        p.catch(function () {
          // Graceful visual fallback if browser blocks autoplay/audio
          fallbackTimer = setInterval(function () {
            fallbackSec = (fallbackSec + 1) % 30;
            if (musicScrub) musicScrub.value = String(Math.round((fallbackSec / 30) * 100));
            if (musicTime) musicTime.textContent = fmtSec(fallbackSec);
          }, 1000);
        });
      }
    } else {
      try { audioEl.pause(); } catch (e) {}
    }
  }

  audioEl.addEventListener("timeupdate", function () {
    if (!audioEl.duration || isNaN(audioEl.duration)) return;
    if (musicScrub) musicScrub.value = String(Math.round((audioEl.currentTime / audioEl.duration) * 100));
    if (musicTime) musicTime.textContent = fmtSec(audioEl.currentTime);
  });
  window.AtarvanoMusic = {
    tracks: TRACKS,
    index: function () { return trackIdx; },
    playing: function () { return isPlaying; },
    play: function (i) { loadTrack(i, true); }
  };

  audioEl.addEventListener("ended", function () { loadTrack(trackIdx + 1, true); });

  if (playBtn) playBtn.addEventListener("click", function () { setMusicPlaying(!isPlaying); });
  if (prevBtn) prevBtn.addEventListener("click", function () { loadTrack(trackIdx - 1, isPlaying); });
  if (nextBtn) nextBtn.addEventListener("click", function () { loadTrack(trackIdx + 1, isPlaying); });
  if (musicScrub) {
    musicScrub.addEventListener("input", function () {
      var pct = parseInt(musicScrub.value, 10) / 100;
      if (audioEl.duration && !isNaN(audioEl.duration)) {
        audioEl.currentTime = pct * audioEl.duration;
      } else {
        fallbackSec = Math.round(pct * 30);
        if (musicTime) musicTime.textContent = fmtSec(fallbackSec);
      }
    });
  }

  /* ---- Cosine-Curve Genie Dock Magnification ---- */
  if (FINE && !REDUCED && genieDock && dockItems.length) {
    genieDock.addEventListener("pointermove", function (ev) {
      var radius = 122;
      for (var i = 0; i < dockItems.length; i++) {
        var r = dockItems[i].getBoundingClientRect();
        var dist = Math.abs(ev.clientX - (r.left + r.width / 2));
        if (dist < radius) {
          var k = Math.cos((dist / radius) * (Math.PI / 2));
          dockItems[i].style.transform = "translate3d(0," + (-k * 10).toFixed(1) + "px,0) scale(" + (1 + k * 0.28).toFixed(3) + ")";
        } else {
          dockItems[i].style.transform = "";
        }
      }
    });
    genieDock.addEventListener("pointerleave", function () {
      for (var i = 0; i < dockItems.length; i++) dockItems[i].style.transform = "";
    });
  }

  /* Mobile resting spots for the gathering tools, as fractions of viewport w/h from center.
     Top band sits above the quote, bottom band below the folder sentence. */
  var M_TOOLS = [
    [-0.36, -0.33],
    [ 0.36, -0.33],
    [-0.41, -0.19],
    [-0.34,  0.31],
    [ 0.34,  0.31],
    [ 0.00, -0.38],
    [ 0.00,  0.40]
  ];

  var BURST_VECS = [
    { x: -310, y: -170, r: -10 },
    { x:  300, y: -160, r:   9 },
    { x: -360, y:   42, r:  -7 },
    { x:  350, y:   52, r:   8 },
    { x: -230, y:  200, r:  -5 },
    { x:  240, y:  190, r:   6 }
  ];

  /* ---- v33 Spatial 3D Scene Handoff Helper (Zero Dead Blank Gaps) ---- */
  var lockTopEl = lockScreen ? lockScreen.querySelector(".lock-screen__top") : null;
  var lockAvatarEl = document.getElementById("lock-avatar");
  var lockBottomEl = lockScreen ? lockScreen.querySelector(".lock-screen__bottom") : null;

  function applySceneSpatial(el, inT, outT, cfg) {
    if (!el) return 0;
    // Overlapping eased visibility curve so outgoing & incoming scenes stay physically connected
    var inOp = smootherstep(0.0, 0.72, inT);
    var outOp = 1 - smootherstep(0.28, 1.0, outT);
    var vis = inOp * outOp;
    el.style.opacity = vis.toFixed(4);
    el.style.visibility = vis > 0.004 ? "visible" : "hidden";
    var interactive = vis > 0.45 && inT > 0.55 && outT < 0.35;
    el.style.pointerEvents = interactive ? "auto" : "none";
    el.inert = !interactive;
    el.setAttribute("data-active", interactive ? "true" : "false");

    if (vis > 0.004 && !REDUCED) {
      var mob = VW <= 768;
      var tiltScale = mob ? 0.42 : 1.0;
      var yScale = mob ? 0.62 : 1.0;

      // Settled plateau: identity transform & zero filter so interactive widgets stay razor-sharp
      if (inT >= 0.999 && outT <= 0.001) {
        el.style.transform = "none";
        el.style.filter = "";
        return vis;
      }

      var ty = lerp(cfg.inY * yScale, 0, inT) + lerp(0, cfg.outY * yScale, outT);
      var sc = lerp(cfg.inScale, 1, inT) * lerp(1, cfg.outScale, outT);
      var rx = (lerp(cfg.inRx, 0, inT) + lerp(0, cfg.outRx, outT)) * tiltScale;
      el.style.transform =
        "perspective(1400px) translate3d(0," + ty.toFixed(2) + "px,0) scale(" + sc.toFixed(4) + ") rotateX(" + rx.toFixed(2) + "deg)";

      var blurPx = 0;
      if (cfg.inBlur && inT < 0.98) blurPx += (1 - inT) * cfg.inBlur * (mob ? 0.5 : 1);
      if (cfg.outBlur && outT > 0.02) blurPx += outT * cfg.outBlur * (mob ? 0.5 : 1);
      el.style.filter = blurPx > 0.12 ? "blur(" + blurPx.toFixed(2) + "px)" : "";
    } else if (vis > 0.004) {
      el.style.transform = "none";
      el.style.filter = "";
    }
    return vis;
  }

  /* ---- 60fps Critically-Damped Liquid Scroll Loop ---- */
  var cameraSpring = TOUCH ? new CriticallyDampedSpring(0, 190, 27.6, 1) : new CriticallyDampedSpring(0, 72, 17.0, 1);
  var folderBreath = new CriticallyDampedSpring(1, 90, 19, 1);
  var lastGathered = 0;
  var lastTime = performance.now();

  var folderCX = 0, folderCY = 0;
  function measureLayout() {
    VH = window.innerHeight; VW = window.innerWidth;
    if (!gatherFolder) return;
    var prev = gatherFolder.style.transform;
    gatherFolder.style.transform = "none";
    var fr = gatherFolder.getBoundingClientRect();
    gatherFolder.style.transform = prev;
    folderCX = fr.left + fr.width / 2;
    folderCY = fr.top + fr.height / 2;
  }
  var stickers = Array.prototype.slice.call(document.querySelectorAll("#home-stickers .sticker"));
  function updateHomeStickers(camP, hIn, hOut) {
    if (REDUCED) return;
    var drift = (1 - hIn) * 38 + hOut * 88;
    var tilt = ((1 - hIn) * -6 + hOut * 9);
    for (var i = 0; i < stickers.length; i++) {
      var st = stickers[i];
      var px = parseFloat(st.getAttribute("data-px") || "0");
      var py = parseFloat(st.getAttribute("data-py") || "0");
      st.style.setProperty("--sx", (px * drift).toFixed(2) + "px");
      st.style.setProperty("--sy", (py * drift - hOut * 24).toFixed(2) + "px");
      st.style.setProperty("--srot", (px * tilt).toFixed(2) + "deg");
    }
  }
  var HOME_U = 1.42 / MAX_P;
  var CHAT_U = (1.10 + SHIFT_P) / MAX_P;
  var DESK_U = (0.79 * 9 + SHIFT_P) / MAX_P;

  function tick(now) {
    var dt = Math.min(0.04, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;

    var rawP = clamp(window.scrollY / Math.max(1, VH), 0, MAX_P);
    if (rawP > 0.01 && !introDone) {
      introDone = true;
      if (introOverlay) introOverlay.classList.add("is-done");
      if (lockScreen) lockScreen.classList.remove("is-entering");
    }

    if (REDUCED) cameraSpring.snap(rawP);
    else { cameraSpring.target = rawP; cameraSpring.step(dt); }

    var camP = cameraSpring.x;
    var normScroll = clamp(camP / MAX_P, 0, 1);
    var u = clamp((camP - SHIFT_P) / 9, 0, 1);
    if (progEl) progEl.style.transform = "scaleX(" + normScroll.toFixed(4) + ")";

    // Feed continuous 3D camera journey in Three.js
    if (window.Atarvano3D && typeof window.Atarvano3D.setScroll === "function") {
      window.Atarvano3D.setScroll(normScroll);
    }

    // 0. Lock Screen -> Home Hero: Spatial Zoom-Through & Pill Morph Handoff
    if (lockScreen && introDone) {
      if (camP > 0.005) lockScreen.style.transition = "none";
      var lOut = smootherstep(0.00, 0.92, camP);
      var lVis = 1 - smootherstep(0.22, 0.92, camP);
      lockScreen.style.opacity = lVis.toFixed(4);
      lockScreen.style.visibility = lVis > 0.004 ? "visible" : "hidden";
      lockScreen.style.pointerEvents = lVis > 0.4 ? "auto" : "none";
      if (!REDUCED) {
        if (lOut <= 0.001) {
          lockScreen.style.transform = "none";
          if (lockTopEl) lockTopEl.style.transform = "";
          if (lockAvatarEl) lockAvatarEl.style.transform = "";
          if (lockBottomEl) lockBottomEl.style.transform = "";
        } else {
          lockScreen.style.transform = "perspective(1400px) scale(" + lerp(1, 1.06, lOut).toFixed(4) + ")";
          if (lockTopEl) lockTopEl.style.transform = "translate3d(0," + (-lOut * 78).toFixed(1) + "px,0) scale(" + lerp(1, 1.14, lOut).toFixed(4) + ")";
          if (lockAvatarEl) lockAvatarEl.style.transform = "translate3d(0," + (-lOut * 46).toFixed(1) + "px,0) scale(" + lerp(1, 0.78, lOut).toFixed(4) + ")";
          if (lockBottomEl) lockBottomEl.style.transform = "translate3d(0," + (-lOut * 36).toFixed(1) + "px,0) scale(" + lerp(1, 1.16, lOut).toFixed(4) + ")";
        }
      }
    }

    // 0b. Home Hero: Rises from Z-depth with blur-to-sharp, exits by flying past camera into Chat
    var hIn = smootherstep(0.22, 1.05, camP);
    var hOut = smootherstep(1.75, 2.55, camP);
    var hVis = applySceneSpatial(SCENES.home, hIn, hOut, {
      inY: 54, outY: -56,
      inScale: 0.87, outScale: 1.15,
      inRx: 10, outRx: -8,
      inBlur: 7, outBlur: 5
    });
    if (hVis > 0.004) updateHomeStickers(camP, hIn, hOut);

    // 1. Scene 1: iMessage Intro (Overlaps Home exit, recedes backward into Statement)
    var cIn = smootherstep(1.85, 2.65, camP);
    var cOut = smootherstep(0.14, 0.24, u);
    var cVis = applySceneSpatial(SCENES.chat, cIn, cOut, {
      inY: 64, outY: -46,
      inScale: 0.88, outScale: 0.86,
      inRx: 10, outRx: 8,
      inBlur: 4, outBlur: 3
    });
    if (cVis > 0.004 && !REDUCED) {
      for (var ci = 0; ci < chatInitEls.length; ci++) {
        var ct = smootherstep(0.01 + ci * 0.009, 0.085 + ci * 0.009, u);
        chatInitEls[ci].style.opacity = ct.toFixed(4);
        chatInitEls[ci].style.transform = "translate3d(0," + lerp(14, 0, ct).toFixed(2) + "px,0) scale(" + lerp(0.96, 1, ct).toFixed(4) + ")";
      }
    }

    // 2. Scene 2: Word-by-Word Statement + Bezier Tool Arcs (Rises in front of receding Chat)
    var sIn = smootherstep(0.15, 0.26, u);
    var sOut = smootherstep(0.46, 0.56, u);
    var sVis = applySceneSpatial(SCENES.statement, sIn, sOut, {
      inY: 48, outY: -42,
      inScale: 1.08, outScale: 1.12,
      inRx: -7, outRx: -6,
      inBlur: 4, outBlur: 4
    });
    if (sVis > 0.004) {
      for (var i = 0; i < sWords1.length; i++) {
        var wT = REDUCED ? 1 : smootherstep(0.18 + i * 0.013, 0.255 + i * 0.013, u);
        sWords1[i].style.opacity = lerp(0.18, 1, wT).toFixed(4);
        sWords1[i].style.transform = "translate3d(0," + lerp(10, 0, wT).toFixed(2) + "px,0)";
      }
      for (var j = 0; j < sWords2.length; j++) {
        var w2T = REDUCED ? 1 : smootherstep(0.28 + j * 0.008, 0.35 + j * 0.008, u);
        sWords2[j].style.opacity = lerp(0.18, 1, w2T).toFixed(4);
        sWords2[j].style.transform = "translate3d(0," + lerp(8, 0, w2T).toFixed(2) + "px,0)";
      }

      var targetX = 0, targetY = 0;
      if (gatherFolder) {
        targetX = folderCX - VW / 2;
        targetY = folderCY - VH / 2;
      }
      var spreadX = Math.min(1, VW / 1180);
      var spreadY = Math.min(1, VH / 780);
      var gathered = 0;

      for (var ti = 0; ti < gatherTools.length; ti++) {
        var el = gatherTools[ti];
        var ox, oy;
        if (VW <= 768) {
          var mo = M_TOOLS[ti] || [0, 0];
          ox = mo[0] * VW;
          oy = mo[1] * VH;
        } else {
          ox = parseFloat(el.getAttribute("data-ox") || "0") * spreadX;
          oy = parseFloat(el.getAttribute("data-oy") || "0") * spreadY;
        }
        var rot = parseFloat(el.getAttribute("data-rot") || "0");

        var enterT = REDUCED ? 1 : smootherstep(0.25 + ti * 0.011, 0.33 + ti * 0.011, u);
        var gathT = REDUCED ? 0 : smootherstep(0.37 + ti * 0.010, 0.465 + ti * 0.010, u);
        if (gathT >= 0.86) gathered++;

        var ctrlX = (ox + targetX) * 0.5 + (ti % 2 === 0 ? -44 : 44);
        var ctrlY = (oy + targetY) * 0.5 + (oy < 0 ? -52 : 52);
        var curX = quadBezier(ox, ctrlX, targetX, gathT);
        var curY = quadBezier(oy, ctrlY, targetY, gathT);
        var curRot = lerp(rot, 0, gathT);
        var curScale = lerp(0.84, 1, enterT) * lerp(1, 0.46, gathT);
        var curOp = enterT * (1 - smootherstep(0.74, 1.0, gathT));

        el.style.opacity = curOp.toFixed(4);
        el.style.transform =
          "translate(-50%,-50%) translate3d(" + curX.toFixed(2) + "px," + curY.toFixed(2) + "px,0) rotate(" + curRot.toFixed(2) + "deg) scale(" + curScale.toFixed(4) + ")";
      }

      if (gatherCount) gatherCount.textContent = gathered + "/8";
      if (gatherFolder) {
        gatherFolder.classList.toggle("is-receiving", gathered > 0);
        if (gathered !== lastGathered) {
          folderBreath.v += (gathered > lastGathered ? 0.55 : -0.35);
          lastGathered = gathered;
        }
        gatherFolder.style.transform = "scale(" + clamp(folderBreath.step(dt), 0.98, 1.045).toFixed(4) + ")";
      }
    }

    // 3. Scene 3: Quiet Breath Beat (Overlaps Statement exit -> hands off directly to Folder Burst)
    var bIn = smootherstep(0.47, 0.56, u);
    var bOut = smootherstep(0.56, 0.65, u);
    var bVis = applySceneSpatial(SCENES.breath, bIn, bOut, {
      inY: 44, outY: -36,
      inScale: 0.90, outScale: 0.88,
      inRx: 7, outRx: 6,
      inBlur: 3, outBlur: 3
    });
    if (bVis > 0.004 && !REDUCED) {
      for (var bi0 = 0; bi0 < breathBubbles.length; bi0++) {
        var bt = smootherstep(0.48 + bi0 * 0.018, 0.555 + bi0 * 0.018, u);
        breathBubbles[bi0].style.opacity = bt.toFixed(4);
        breathBubbles[bi0].style.transform = "translate3d(0," + lerp(16, 0, bt).toFixed(2) + "px,0) scale(" + lerp(0.94, 1, bt).toFixed(4) + ")";
      }
    }

    // 4A. Scene 4A: 3D Folder Burst (Explodes forward into Desktop OS)
    var fIn = smootherstep(0.56, 0.64, u);
    var fOpen = smootherstep(0.59, 0.71, u);
    var fOut = smootherstep(0.66, 0.75, u);
    var fVis = applySceneSpatial(SCENES.burst, fIn, fOut, {
      inY: 42, outY: -20,
      inScale: 0.84, outScale: 1.38,
      inRx: 10, outRx: -8,
      inBlur: 3, outBlur: 4
    });
    if (fVis > 0.004) {
      if (burstFolder) burstFolder.style.transform = "scale(" + (lerp(0.86, 1, fIn) * lerp(1, 1.32, fOut)).toFixed(4) + ")";
      if (burstFlap) burstFlap.style.transform = "rotateX(" + (-fOpen * 62).toFixed(2) + "deg)";
      var bSpread = VW <= 768 ? 0.34 : (VW < 760 ? 0.5 : 1.0);
      var bDepth = VW <= 768 ? 140 : 540;
      for (var bi = 0; bi < burstCards.length; bi++) {
        var bv = BURST_VECS[bi] || BURST_VECS[0];
        var loc = smootherstep(0.60 + bi * 0.008, 0.72 + bi * 0.008, u);
        var op = smootherstep(0.0, 0.22, loc) * (1 - smootherstep(0.70, 1.0, loc));
        burstCards[bi].style.opacity = (op * fVis).toFixed(4);
        burstCards[bi].style.transform =
          "translate(-50%,-50%) translate3d(" + (bv.x * bSpread * loc).toFixed(2) + "px," +
          (bv.y * bSpread * loc).toFixed(2) + "px," +
          lerp(-240, bDepth, loc).toFixed(2) + "px) rotate(" + (bv.r * loc).toFixed(2) + "deg)";
      }
    }

    // 4B. Scene 4B: Axiom OS Desktop (3D Perspective Pitch-Up Reveal -> Recessed Card Exit)
    var dIn = smootherstep(0.65, 0.76, u);
    var dOut = smootherstep(0.83, 0.93, u);
    var dVis = applySceneSpatial(SCENES.desktop, dIn, dOut, {
      inY: 52, outY: -44,
      inScale: 0.90, outScale: 0.85,
      inRx: 12, outRx: 8,
      inBlur: 4, outBlur: 3
    });
    if (dVis > 0.004 && !REDUCED) {
      for (var wi = 0; wi < deskWidgets.length; wi++) {
        var wEl = deskWidgets[wi];
        if (!wEl) continue;
        var wt = smootherstep(0.66 + wi * 0.015, 0.745 + wi * 0.015, u);
        var isDock = wEl === genieDock;
        if (wt >= 0.999) {
          wEl.style.opacity = "1";
          wEl.style.transform = "";
        } else {
          wEl.style.opacity = wt.toFixed(4);
          wEl.style.transform = isDock
            ? "translate3d(0," + lerp(42, 0, wt).toFixed(2) + "px,0) scale(" + lerp(0.94, 1, wt).toFixed(4) + ")"
            : "translate3d(0," + lerp(28, 0, wt).toFixed(2) + "px,0) scale(" + lerp(0.95, 1, wt).toFixed(4) + ")";
        }
      }
    }

    // 5. Scene 5: Full-Circle Closing (Glides forward over receding Desktop OS card)
    var ctIn = smootherstep(0.84, 0.94, u);
    applySceneSpatial(SCENES.contact, ctIn, 0, {
      inY: 58, outY: 0,
      inScale: 0.90, outScale: 1,
      inRx: -7, outRx: 0,
      inBlur: 3, outBlur: 0
    });

    if (sVis <= 0.004) folderBreath.step(dt);

    var camSettled = Math.abs(cameraSpring.target - cameraSpring.x) < 0.0001 && Math.abs(cameraSpring.v) < 0.0001;
    var folderSettled = Math.abs(1 - folderBreath.x) < 0.0005 && Math.abs(folderBreath.v) < 0.0005;
    if (camSettled && folderSettled) { looping = false; return; }
    rafId = requestAnimationFrame(tick);
  }
  var looping = false, rafId = 0;
  function wake() {
    if (looping) return;
    looping = true;
    lastTime = performance.now();
    rafId = requestAnimationFrame(tick);
  }
  measureLayout();
  wake();

  window.addEventListener("scroll", wake, { passive: true });
  var resizeTimer = 0;
  window.addEventListener("resize", function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () { measureLayout(); wake(); }, 120);
  });
  window.addEventListener("click", wake, { passive: true });
  document.addEventListener("visibilitychange", function () { if (!document.hidden) wake(); });

  var sayHi = document.getElementById("home-say-hi");
  var seeWork = document.getElementById("home-see-work");
  if (sayHi) sayHi.addEventListener("click", function () { smoothScrollToU(CHAT_U, 1400); wake(); });
  if (seeWork) seeWork.addEventListener("click", function () { smoothScrollToU(DESK_U, 1600); wake(); });

  /* ---- Desktop-only Lenis ---- */
  if (FINE && !REDUCED) {
    import("https://cdn.jsdelivr.net/npm/lenis@1.3.11/+esm")
      .then(function (mod) {
        var Lenis = mod.default || mod.Lenis;
        if (!Lenis) return;
        var lenis = new Lenis({
          lerp: 0.08,
          smoothWheel: true,
          prevent: function (node) {
            var sc = node && node.closest ? node.closest("[data-scrolls]") : null;
            return !!(sc && sc.scrollHeight > sc.clientHeight + 2);
          }
        });
        var lenisOn = false;
        function rafLenis(time) {
          lenis.raf(time);
          if (lenis.isScrolling) requestAnimationFrame(rafLenis);
          else lenisOn = false;
        }
        function wakeLenis() {
          if (lenisOn) return;
          lenisOn = true;
          requestAnimationFrame(rafLenis);
        }
        window.addEventListener("wheel", wakeLenis, { passive: true });
        window.addEventListener("scroll", wakeLenis, { passive: true });
      })
      .catch(function () {});
  }
})();

/* v28 mobile desktop switcher: Work | Music | Activity */
(function () {
  var desk = document.getElementById("scene-desktop");
  var btns = Array.prototype.slice.call(document.querySelectorAll(".m-seg__btn"));
  if (!desk || !btns.length) return;
  var order = ["work", "music", "activity"];
  function select(name, focus) {
    var idx = order.indexOf(name);
    if (idx < 0) return;
    desk.setAttribute("data-mtab", name);
    desk.style.setProperty("--mtab", String(idx));
    btns.forEach(function (b) {
      var on = b.getAttribute("data-mtab") === name;
      b.classList.toggle("is-on", on);
      b.setAttribute("aria-selected", on ? "true" : "false");
      b.tabIndex = on ? 0 : -1;
      if (on && focus) b.focus();
    });
    var sc = desk.querySelector(".desk-scroll");
    if (sc) sc.scrollTop = 0;
  }
  btns.forEach(function (b, i) {
    b.addEventListener("click", function () { select(b.getAttribute("data-mtab")); });
    b.addEventListener("keydown", function (e) {
      var d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
      if (!d) return;
      e.preventDefault();
      select(order[(i + d + order.length) % order.length], true);
    });
  });
  select("work");

  /* Horizontal swipe between panels on touch */
  var sx = 0, sy = 0, tracking = false;
  desk.addEventListener("touchstart", function (e) {
    if (window.innerWidth > 768 || e.touches.length !== 1) return;
    if (e.target.closest && e.target.closest("input, .ship__wrap")) return;
    sx = e.touches[0].clientX; sy = e.touches[0].clientY; tracking = true;
  }, { passive: true });
  desk.addEventListener("touchend", function (e) {
    if (!tracking) return;
    tracking = false;
    var t = e.changedTouches[0];
    var dx = t.clientX - sx, dy = t.clientY - sy;
    if (Math.abs(dx) < 56 || Math.abs(dx) < Math.abs(dy) * 1.6) return;
    var cur = order.indexOf(desk.getAttribute("data-mtab"));
    var next = dx < 0 ? cur + 1 : cur - 1;
    if (next >= 0 && next < order.length) select(order[next]);
  }, { passive: true });
})();
