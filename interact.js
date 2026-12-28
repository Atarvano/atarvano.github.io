/* v29 interactions: editable hero verb, draggable stickers, Batam weather, vinyl swap,
   Finder search, dock Terminal + Notes, sound hooks. */
(function () {
  "use strict";

  var REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;
  function sfx(name) { if (window.Sfx && typeof window.Sfx[name] === "function") { try { window.Sfx[name](); } catch (e) {} } }
  function $(id) { return document.getElementById(id); }
  function restart(el, cls) {
    if (!el || REDUCED) return;
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
  }

  /* ======================= Sound hooks on existing controls ======================= */
  var unlockBtn = $("unlock-btn");
  if (unlockBtn) unlockBtn.addEventListener("click", function () { sfx("unlock"); setTimeout(function () { sfx("swoosh"); }, 90); });
  ["home-see-work", "home-say-hi", "jump-desktop-btn", "replay-intro"].forEach(function (id) {
    var el = $(id);
    if (el) el.addEventListener("click", function () { sfx("swoosh"); });
  });
  ["theme-toggle", "inline-theme-toggle"].forEach(function (id) {
    var el = $(id);
    if (el) el.addEventListener("click", function () { sfx("lightSwitch"); });
  });
  document.querySelectorAll(".m-seg__btn, [data-finder-tab]").forEach(function (el) {
    el.addEventListener("click", function () { sfx("toggle"); });
  });
  document.querySelectorAll("[data-repo]").forEach(function (el) {
    el.addEventListener("click", function () { sfx("toggle"); });
  });
  ["chat-input-1", "closing-input"].forEach(function (id) {
    var el = $(id);
    if (el) el.addEventListener("keydown", function (e) { if (e.key.length === 1 || e.key === "Backspace") sfx("clack"); });
  });

  /* Chat: pop when a visitor bubble lands, ding when Atarvano's reply appears. */
  ["chat-log-1", "chat-log-5"].forEach(function (id) {
    var log = $(id);
    if (!log || !window.MutationObserver) return;
    new MutationObserver(function (muts) {
      muts.forEach(function (m) {
        m.addedNodes.forEach(function (n) {
          if (n.nodeType === 1 && n.querySelector && n.querySelector(".bubble--visitor")) sfx("pop");
        });
      });
    }).observe(log, { childList: true });
    new MutationObserver(function (muts) {
      muts.forEach(function (m) {
        if (m.type === "attributes" && m.target.classList.contains("is-replied")) sfx("ding");
      });
    }).observe(log, { attributes: true, subtree: true, attributeFilter: ["class"] });
  });

  /* ======================= Hero verb ======================= */
  var verb = $("hero-verb");
  var verbBox = $("hero-verb-box");
  var cycleBtn = $("hero-verb-cycle");
  var tag = document.querySelector(".sticker__tag");
  var PRESETS = ["build", "ship", "larp", "design", "vibe"];
  var TAGS = { build: "#builder", ship: "#shipper", larp: "#larper", design: "#designer", vibe: "#vibecoder" };
  var stickerFloats = Array.prototype.slice.call(document.querySelectorAll("#home-stickers .sticker__float"));

  function cleanWord(t) {
    return (t || "").replace(/[^A-Za-z0-9]/g, "").slice(0, 14);
  }
  function tagFor(w) {
    var k = w.toLowerCase();
    if (!k) return "#vibecoder";
    if (TAGS[k]) return TAGS[k];
    if (/e$/.test(k) && k.length > 2) return "#" + k + "r";
    return "#" + k + "er";
  }
  function jiggleStickers() {
    stickerFloats.forEach(function (f, i) {
      setTimeout(function () { restart(f, "is-jiggle"); }, i * 28);
    });
  }
  function syncTag(pop) {
    if (!tag) return;
    var next = tagFor(cleanWord(verb.textContent));
    if (tag.textContent !== next) {
      tag.textContent = next;
      if (pop) restart(tag, "is-pop");
    }
  }
  function setVerb(w) {
    verb.textContent = w;
    syncTag(true);
  }
  function cycleVerb() {
    var cur = cleanWord(verb.textContent).toLowerCase();
    var i = PRESETS.indexOf(cur);
    setVerb(PRESETS[(i + 1) % PRESETS.length]);
    sfx("pop");
    jiggleStickers();
    restart(verb, "is-swap");
  }
  if (verb && verbBox) {
    try { if (verb.contentEditable !== "plaintext-only") verb.contentEditable = "true"; } catch (e) { verb.contentEditable = "true"; }
    verb.addEventListener("focus", function () { verbBox.classList.add("is-editing"); });
    verb.addEventListener("blur", function () {
      verbBox.classList.remove("is-editing");
      var w = cleanWord(verb.textContent);
      if (!w) w = "build";
      if (verb.textContent !== w) verb.textContent = w;
      syncTag(true);
    });
    verb.addEventListener("keydown", function (e) {
      if (e.key === "Enter") { e.preventDefault(); cycleVerb(); return; }
      if (e.key === "Escape") { e.preventDefault(); verb.blur(); return; }
      if (e.key === " " || e.key === "Spacebar") { e.preventDefault(); return; }
      if (e.key.length === 1 && !e.metaKey && !e.ctrlKey) {
        if (!/^[A-Za-z0-9]$/.test(e.key) || cleanWord(verb.textContent).length >= 14) { e.preventDefault(); return; }
      }
    });
    verb.addEventListener("keyup", function (e) {
      if (e.key === "Enter" || e.key === "Escape" || e.key === "Tab") return;
      if (e.key.length === 1 || e.key === "Backspace" || e.key === "Delete") {
        sfx("clack");
        jiggleStickers();
        syncTag(true);
      }
    });
    verb.addEventListener("input", function () {
      var w = cleanWord(verb.textContent);
      if (verb.textContent !== w) {
        verb.textContent = w;
        var sel = window.getSelection();
        if (sel && verb.firstChild) { sel.selectAllChildren(verb); sel.collapseToEnd(); }
      }
      syncTag(true);
    });
    verb.addEventListener("paste", function (e) {
      e.preventDefault();
      var t = cleanWord((e.clipboardData || window.clipboardData).getData("text"));
      if (!t) return;
      verb.textContent = t;
      sfx("clack");
      syncTag(true);
      jiggleStickers();
    });
    verb.addEventListener("dblclick", function (e) { e.preventDefault(); cycleVerb(); });
    if (cycleBtn) cycleBtn.addEventListener("mousedown", function (e) { e.preventDefault(); });
    if (cycleBtn) cycleBtn.addEventListener("click", function () { cycleVerb(); verb.focus(); });
  }

  /* Auto-typing verb: cycles while the hero is on screen, pauses while the visitor edits. */
  if (verb && verbBox && !REDUCED) {
    var homeScene = $("scene-home");
    var autoGen = 0;
    var autoTimer = 0;
    var userHold = false;
    var autoIndex = Math.max(0, PRESETS.indexOf(cleanWord(verb.textContent).toLowerCase()));

    function heroLive() {
      return homeScene && homeScene.getAttribute("data-active") === "true" && !document.hidden && !userHold;
    }
    function stopAuto() {
      autoGen++;
      clearTimeout(autoTimer);
      verbBox.classList.remove("is-auto");
    }
    function later(fn, ms) {
      var g = autoGen;
      clearTimeout(autoTimer);
      autoTimer = setTimeout(function () { if (g === autoGen) fn(); }, ms);
    }
    function microBounce() {
      stickerFloats.forEach(function (f, i) {
        setTimeout(function () { restart(f, "is-micro"); }, i * 45);
      });
    }
    function finishWord() {
      syncTag(true);
      microBounce();
      later(deleteStep, 1800);
    }
    function deleteStep() {
      if (!heroLive()) { stopAuto(); return; }
      var cur = verb.textContent || "";
      if (cur.length) {
        verb.textContent = cur.slice(0, -1);
        later(deleteStep, 55);
      } else {
        autoIndex = (autoIndex + 1) % PRESETS.length;
        later(typeStep, 120);
      }
    }
    function typeStep() {
      if (!heroLive()) { stopAuto(); return; }
      var target = PRESETS[autoIndex];
      var cur = verb.textContent || "";
      if (cur.length < target.length) {
        verb.textContent = target.slice(0, cur.length + 1);
        later(typeStep, 55);
      } else {
        finishWord();
      }
    }
    function startAuto() {
      if (!heroLive()) return;
      stopAuto();
      verbBox.classList.add("is-auto");
      syncTag(false);
      var cur = cleanWord(verb.textContent).toLowerCase();
      var i = PRESETS.indexOf(cur);
      if (i >= 0) autoIndex = i;
      later(deleteStep, 1800);
    }
    function holdForUser() {
      userHold = true;
      stopAuto();
    }
    function releaseUser() {
      if (document.activeElement === verb) return;
      userHold = false;
      if (!cleanWord(verb.textContent)) verb.textContent = "build";
      startAuto();
    }
    verb.addEventListener("pointerdown", holdForUser);
    verb.addEventListener("focus", holdForUser);
    verb.addEventListener("blur", function () { setTimeout(releaseUser, 0); });
    if (homeScene && window.MutationObserver) {
      new MutationObserver(function () {
        if (heroLive()) startAuto();
        else if (!userHold) stopAuto();
      }).observe(homeScene, { attributes: true, attributeFilter: ["data-active"] });
    }
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) stopAuto();
      else startAuto();
    });
    startAuto();
  }

  /* Inline tiles spring-pop */
  document.querySelectorAll(".scene--home .home__tile").forEach(function (tile) {
    function hit() { restart(tile, "is-pop"); sfx("pop"); }
    tile.addEventListener("click", hit);
    tile.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); hit(); } });
  });

  /* ======================= Stickers: drag + bounce ======================= */
  var homeScene = $("scene-home");
  document.querySelectorAll("#home-stickers .sticker").forEach(function (st) {
    var drag = document.createElement("div");
    drag.className = "sticker__drag";
    while (st.firstChild) drag.appendChild(st.firstChild);
    st.appendChild(drag);
    st.setAttribute("role", "button");
    st.setAttribute("tabindex", "0");
    var label = st.classList.contains("sticker--tag") ? "Hashtag sticker" : "Sticker";
    st.setAttribute("aria-label", label + ". Drag to move, tap to bounce.");
    var x = 0, y = 0, sx = 0, sy = 0, px = 0, py = 0, moved = false, active = false, pid = null;

    function place(nx, ny, animate) {
      x = nx; y = ny;
      drag.style.transition = animate && !REDUCED ? "transform 420ms var(--spring)" : "none";
      drag.style.transform = "translate3d(" + x.toFixed(1) + "px," + y.toFixed(1) + "px,0)";
    }
    function bounce() {
      var f = drag.firstElementChild;
      restart(f, "is-bounce");
      sfx("pop");
    }
    st.addEventListener("pointerdown", function (e) {
      if (e.button !== undefined && e.button !== 0) return;
      active = true; moved = false; pid = e.pointerId;
      sx = e.clientX; sy = e.clientY; px = x; py = y;
      try { st.setPointerCapture(pid); } catch (err) {}
      drag.style.transition = "none";
      st.classList.add("is-held");
    });
    st.addEventListener("pointermove", function (e) {
      if (!active || e.pointerId !== pid) return;
      var dx = e.clientX - sx, dy = e.clientY - sy;
      if (!moved && Math.hypot(dx, dy) < 5) return;
      moved = true;
      st.classList.add("is-dragging");
      var nx = px + dx, ny = py + dy;
      /* keep the sticker inside the hero */
      var r = st.getBoundingClientRect();
      var baseL = r.left - x, baseT = r.top - y;
      var W = window.innerWidth, H = window.innerHeight;
      nx = Math.min(Math.max(nx, 4 - baseL), W - r.width - 4 - baseL);
      ny = Math.min(Math.max(ny, 4 - baseT), H - r.height - 4 - baseT);
      place(nx, ny, false);
    });
    function release(e) {
      if (!active || (e && e.pointerId !== pid)) return;
      active = false;
      st.classList.remove("is-held", "is-dragging");
      if (!moved) bounce();
      else {
        /* playful: stay where dropped, with a small settle */
        drag.style.transition = REDUCED ? "none" : "transform 260ms var(--ease-out)";
      }
    }
    st.addEventListener("pointerup", release);
    st.addEventListener("pointercancel", release);
    st.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); bounce(); }
    });
    st.addEventListener("dragstart", function (e) { e.preventDefault(); });
  });

  /* ======================= Live Batam weather ======================= */
  var WX_URL = "https://api.open-meteo.com/v1/forecast?latitude=1.0456&longitude=104.0305&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m&timezone=Asia%2FJakarta";
  var hmFmt = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Jakarta", hour: "2-digit", minute: "2-digit", hour12: false });
  function condOf(code) {
    if (code === 0) return "Clear sky";
    if (code === 1) return "Mainly clear";
    if (code === 2) return "Partly cloudy";
    if (code === 3) return "Overcast";
    if (code === 45 || code === 48) return "Fog";
    if (code >= 51 && code <= 57) return "Drizzle";
    if (code >= 61 && code <= 67) return "Rain";
    if (code >= 71 && code <= 77) return "Snow";
    if (code >= 80 && code <= 82) return "Rain showers";
    if (code >= 95) return "Thunderstorm";
    return "Batam";
  }
  var wx = null;
  function renderWx() {
    var hm = hmFmt.format(new Date());
    var stmt = $("stmt-wib");
    if (wx) {
      var t = Math.round(wx.temperature_2m) + "°C";
      window.__batamTemp = t;
      if (stmt) stmt.textContent = t + " · Batam · " + hm + " WIB";
      var c = condOf(wx.weather_code);
      var set = function (id, v) { var el = $(id); if (el) el.textContent = v; };
      set("stmt-wx-cond", c);
      set("wx-pop-cond", Math.round(wx.temperature_2m) + "°C · " + c);
      set("wx-pop-hum", Math.round(wx.relative_humidity_2m) + "%");
      set("wx-pop-wind", Math.round(wx.wind_speed_10m) + " km/h");
      set("wx-pop-src", "Live from Open-Meteo");
      set("loc-wx-temp", t);
      set("loc-wx-cond", c);
      set("loc-wx-hum", Math.round(wx.relative_humidity_2m) + "%");
      set("loc-wx-wind", Math.round(wx.wind_speed_10m) + " km/h");
      var mw = $("m-loc-wx");
      if (mw) mw.textContent = " · " + t;
    } else {
      window.__batamTemp = "";
      var s2 = function (id, v) { var el = $(id); if (el) el.textContent = v; };
      s2("wx-pop-cond", "Weather unavailable offline");
      s2("wx-pop-src", "Batam · WIB");
      s2("loc-wx-temp", "Batam");
      s2("loc-wx-cond", "WIB · UTC+7");
    }
    var pt = $("wx-pop-time"); if (pt) pt.textContent = hm + " WIB";
    var nd = $("notes-date");
    if (nd) nd.textContent = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Jakarta", weekday: "long", month: "short", day: "numeric" }).format(new Date()) + " · Batam";
  }
  function loadWx() {
    if (!window.fetch) { renderWx(); return; }
    var ctrl = window.AbortController ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 8000) : null;
    fetch(WX_URL, ctrl ? { signal: ctrl.signal } : undefined).then(function (r) {
      if (!r.ok) throw new Error("wx " + r.status);
      return r.json();
    }).then(function (j) {
      if (timer) clearTimeout(timer);
      if (j && j.current && typeof j.current.temperature_2m === "number") wx = j.current;
      renderWx();
    }).catch(function () { if (timer) clearTimeout(timer); renderWx(); });
  }
  renderWx();
  loadWx();
  setInterval(renderWx, 15000);
  setInterval(loadWx, 15 * 60000);

  var wxBtn = $("stmt-wx"), wxPop = $("wx-pop");
  function closeWx() {
    if (!wxPop || wxPop.hidden) return;
    wxPop.classList.remove("is-open");
    wxBtn.setAttribute("aria-expanded", "false");
    setTimeout(function () { if (!wxPop.classList.contains("is-open")) wxPop.hidden = true; }, 180);
  }
  if (wxBtn && wxPop) {
    wxBtn.addEventListener("click", function (e) {
      e.stopPropagation();
      sfx("pop");
      if (!wxPop.hidden && wxPop.classList.contains("is-open")) { closeWx(); return; }
      renderWx();
      wxPop.hidden = false;
      requestAnimationFrame(function () { wxPop.classList.add("is-open"); });
      wxBtn.setAttribute("aria-expanded", "true");
    });
    document.addEventListener("click", function (e) { if (!wxPop.contains(e.target)) closeWx(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeWx(); });
  }

  /* ======================= Finder search ======================= */
  var search = $("finder-search");
  if (search) {
    var rows = Array.prototype.slice.call(document.querySelectorAll("#finder-repo-list [data-repo]"));
    var empty = $("finder-empty");
    search.addEventListener("input", function () {
      var q = search.value.trim().toLowerCase();
      var shown = 0, first = null;
      rows.forEach(function (r) {
        var name = (r.getAttribute("data-repo") || "").toLowerCase();
        var ok = !q || name.indexOf(q) !== -1;
        r.hidden = !ok;
        if (ok) { shown++; if (!first) first = r; }
      });
      if (empty) empty.hidden = shown !== 0;
      var barTag = $("finder-bar-tag");
      if (barTag && !q) barTag.textContent = "pinned · 04";
      else if (barTag) barTag.textContent = shown + " of 04";
      if (q && first && first.hidden === false) first.click();
    });
    search.addEventListener("keydown", function (e) {
      e.stopPropagation();
      if (e.key.length === 1 || e.key === "Backspace") sfx("clack");
      if (e.key === "Escape") { search.value = ""; search.dispatchEvent(new Event("input")); }
    });
    search.addEventListener("focus", function () {
      var pinnedTab = document.querySelector('[data-finder-tab="pinned"]');
      var pinned = $("finder-tab-pinned");
      if (pinned && pinned.hidden && pinnedTab) pinnedTab.click();
    });
  }

  /* ======================= Vinyl / CD ======================= */
  var vinyl = $("vinyl");
  var slide = $("vinyl-slide");
  var nextBtn = $("music-next-btn");
  var prevBtn = $("music-prev-btn");
  var swapping = false;
  function swapTrack(dir) {
    if (swapping || !nextBtn) return;
    swapping = true;
    sfx("vinyl");
    var out = dir < 0 ? "is-out-right" : "is-out-left";
    if (slide && !REDUCED) slide.classList.add(out);
    setTimeout(function () {
      (dir < 0 ? prevBtn : nextBtn).click();
      if (slide && !REDUCED) {
        slide.classList.remove(out);
        slide.classList.add(dir < 0 ? "is-in-left" : "is-in-right");
        requestAnimationFrame(function () {
          requestAnimationFrame(function () { slide.classList.remove("is-in-left", "is-in-right"); });
        });
      }
      setTimeout(function () { swapping = false; }, 220);
    }, REDUCED ? 0 : 180);
  }
  if (vinyl) {
    var vx = 0, vy = 0, vActive = false, vMoved = false, vpid = null;
    vinyl.addEventListener("pointerdown", function (e) {
      vActive = true; vMoved = false; vpid = e.pointerId; vx = e.clientX; vy = e.clientY;
      try { vinyl.setPointerCapture(vpid); } catch (err) {}
    });
    vinyl.addEventListener("pointermove", function (e) {
      if (!vActive || e.pointerId !== vpid || !slide) return;
      var dx = e.clientX - vx;
      if (Math.abs(dx) > 6) vMoved = true;
      if (vMoved && !REDUCED) slide.style.transform = "translate3d(" + Math.max(-60, Math.min(60, dx)) + "px,0,0)";
    });
    function vEnd(e) {
      if (!vActive || (e && e.pointerId !== vpid)) return;
      vActive = false;
      var dx = e ? e.clientX - vx : 0;
      if (slide) { slide.style.transition = "transform 240ms var(--spring)"; slide.style.transform = ""; setTimeout(function () { slide.style.transition = ""; }, 260); }
      if (vMoved && Math.abs(dx) > 28) swapTrack(dx < 0 ? 1 : -1);
      else if (!vMoved) swapTrack(1);
    }
    vinyl.addEventListener("pointerup", vEnd);
    vinyl.addEventListener("pointercancel", function (e) { vActive = false; if (slide) slide.style.transform = ""; });
    vinyl.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " " || e.key === "ArrowRight") { e.preventDefault(); swapTrack(1); }
      if (e.key === "ArrowLeft") { e.preventDefault(); swapTrack(-1); }
    });
    vinyl.addEventListener("dragstart", function (e) { e.preventDefault(); });
  }
  [nextBtn, prevBtn, $("music-play-btn")].forEach(function (b) {
    if (b) b.addEventListener("click", function () { if (!swapping) sfx(b === nextBtn || b === prevBtn ? "vinyl" : "toggle"); });
  });

  /* ======================= Dock: Terminal ======================= */
  var term = $("term-win"), termOut = $("term-out"), termForm = $("term-form"), termInput = $("term-input");
  var notes = $("notes-drawer");
  var desk = $("scene-desktop");

  function openPanel(el, focusEl) {
    if (!el) return;
    el.hidden = false;
    requestAnimationFrame(function () { el.classList.add("is-open"); });
    sfx("swoosh");
    if (focusEl) setTimeout(function () { try { focusEl.focus({ preventScroll: true }); } catch (e) { focusEl.focus(); } }, 60);
  }
  function closePanel(el) {
    if (!el || el.hidden) return;
    el.classList.remove("is-open");
    sfx("toggle");
    setTimeout(function () { if (!el.classList.contains("is-open")) el.hidden = true; }, 200);
  }
  function printLines(lines) {
    lines.forEach(function (l) {
      var p = document.createElement("p");
      if (typeof l === "string") p.textContent = l;
      else { p.innerHTML = l.html; }
      if (l && l.cls) p.className = l.cls;
      termOut.appendChild(p);
    });
    termOut.scrollTop = termOut.scrollHeight;
  }
  var history = [], hIdx = 0;
  function runCmd(raw) {
    var cmd = raw.trim();
    printLines([{ html: '<span class="term-win__prompt">~/atarvano</span> $ ' + cmd.replace(/[<>&]/g, function (c) { return { "<": "&lt;", ">": "&gt;", "&": "&amp;" }[c]; }) }]);
    if (!cmd) return;
    history.push(cmd); hIdx = history.length;
    var c = cmd.toLowerCase();
    if (c === "help") {
      printLines([
        "help    show this list",
        "about   who is atarvano",
        "batam   live Batam weather and time",
        "theme   switch dark / light  (or: theme dark | theme light)",
        "links   github, linkedin, email",
        "work    list pinned repos",
        "clear   clear the terminal"
      ]);
    } else if (c === "about") {
      printLines([
        "Irvan (@Atarvano). Front end web developer in Batam.",
        "Professional Larper | Professional Vibecoder.",
        (function () { var n = window.__atarvanoContribs; var label = (typeof n === "number" ? n : 1912).toLocaleString("en-US"); return "Shipping in public since June 2023. " + label + " contributions in the last year."; })()
      ]);
    } else if (c === "batam") {
      var hm = hmFmt.format(new Date());
      if (wx) printLines(["Batam, ID · " + hm + " WIB", Math.round(wx.temperature_2m) + "°C · " + condOf(wx.weather_code) + " · humidity " + Math.round(wx.relative_humidity_2m) + "% · wind " + Math.round(wx.wind_speed_10m) + " km/h"]);
      else printLines(["Batam, ID · " + hm + " WIB", "Live weather unavailable right now."]);
    } else if (c === "theme" || c === "theme dark" || c === "theme light") {
      var want = c.split(" ")[1];
      var cur = document.documentElement.getAttribute("data-theme") || "dark";
      var next = want || (cur === "dark" ? "light" : "dark");
      if (next !== cur) { var t = $("theme-toggle"); if (t) t.click(); }
      printLines(["theme: " + next]);
    } else if (c === "links") {
      printLines([{ html: '<a href="https://github.com/Atarvano" target="_blank" rel="noopener">github.com/Atarvano</a>' },
        { html: '<a href="https://www.linkedin.com/in/irvani-heldy-fauzan-4a53102ba" target="_blank" rel="noopener">linkedin.com/in/irvani-heldy-fauzan-4a53102ba</a>' },
        { html: '<a href="mailto:irvanheldyfauzan96@gmail.com">irvanheldyfauzan96@gmail.com</a>' }]);
    } else if (c === "work" || c === "ls") {
      printLines(["vanompp               Rust        vanompp.cyou", "UangKas               PHP", "BijakOsis             Blade", "qwen-account-creator  JavaScript"]);
    } else if (c === "clear") {
      termOut.innerHTML = "";
    } else {
      printLines([{ html: "command not found: " + cmd.replace(/[<>&]/g, "") + ". Type <b>help</b>.", cls: "is-err" }]);
    }
  }
  var dockTerm = $("dock-terminal"), dockNotes = $("dock-notes");
  if (dockTerm && term) {
    dockTerm.addEventListener("click", function () {
      closePanel(notes);
      if (!term.hidden && term.classList.contains("is-open")) { closePanel(term); return; }
      if (!termOut.childElementCount) printLines(["atarvano terminal. Type help to see commands."]);
      openPanel(term, termInput);
    });
  }
  $("term-close") && $("term-close").addEventListener("click", function () { closePanel(term); });
  if (termForm && termInput) {
    termForm.addEventListener("submit", function (e) {
      e.preventDefault();
      runCmd(termInput.value);
      termInput.value = "";
    });
    termInput.addEventListener("keydown", function (e) {
      e.stopPropagation();
      if (e.key.length === 1 || e.key === "Backspace" || e.key === "Enter") sfx("clack");
      if (e.key === "ArrowUp") { e.preventDefault(); if (hIdx > 0) { hIdx--; termInput.value = history[hIdx]; } }
      if (e.key === "ArrowDown") { e.preventDefault(); if (hIdx < history.length - 1) { hIdx++; termInput.value = history[hIdx]; } else { hIdx = history.length; termInput.value = ""; } }
    });
    term.addEventListener("click", function (e) { if (!e.target.closest("a, button")) termInput.focus({ preventScroll: true }); });
  }
  /* drag terminal by its title bar (desktop) */
  var termBar = $("term-bar");
  if (termBar && term) {
    var tx = 0, ty = 0, ox = 0, oy = 0, tActive = false;
    termBar.addEventListener("pointerdown", function (e) {
      if (e.target.closest("button") || window.innerWidth <= 768) return;
      tActive = true; tx = e.clientX; ty = e.clientY;
      try { termBar.setPointerCapture(e.pointerId); } catch (err) {}
    });
    termBar.addEventListener("pointermove", function (e) {
      if (!tActive) return;
      term.style.transform = "translate3d(" + (ox + e.clientX - tx) + "px," + (oy + e.clientY - ty) + "px,0)";
    });
    termBar.addEventListener("pointerup", function (e) {
      if (!tActive) return;
      tActive = false; ox += e.clientX - tx; oy += e.clientY - ty;
    });
  }

  /* ======================= Dock: Notes ======================= */
  var notesText = $("notes-text");
  var NOTES_KEY = "atarvano-note";
  if (notesText) {
    try { var saved = localStorage.getItem(NOTES_KEY); if (saved !== null) notesText.value = saved; } catch (e) {}
    notesText.addEventListener("input", function () { try { localStorage.setItem(NOTES_KEY, notesText.value); } catch (e) {} });
    notesText.addEventListener("keydown", function (e) { e.stopPropagation(); if (e.key.length === 1 || e.key === "Backspace") sfx("clack"); });
  }
  if (dockNotes && notes) {
    dockNotes.addEventListener("click", function () {
      closePanel(term);
      if (!notes.hidden && notes.classList.contains("is-open")) { closePanel(notes); return; }
      openPanel(notes, null);
    });
  }
  $("notes-close") && $("notes-close").addEventListener("click", function () { closePanel(notes); });
  var notesHi = $("notes-say-hi");
  if (notesHi) notesHi.addEventListener("click", function () {
    closePanel(notes);
    sfx("swoosh");
    var input = $("chat-input-1");
    var max = document.documentElement.scrollHeight - window.innerHeight;
    /* chat scene sits at CHAT_U = 3.25 / 11 of the track */
    window.scrollTo({ top: Math.round(max * (3.25 / 11)), behavior: REDUCED ? "auto" : "smooth" });
    setTimeout(function () { if (input) input.focus({ preventScroll: true }); }, 1500);
  });

  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    closePanel(term); closePanel(notes);
  });
  /* close dock apps when leaving the desktop scene */
  if (desk && window.MutationObserver) {
    new MutationObserver(function () {
      if (desk.getAttribute("data-active") !== "true") {
        if (term && !term.hidden) { term.classList.remove("is-open"); term.hidden = true; }
        if (notes && !notes.hidden) { notes.classList.remove("is-open"); notes.hidden = true; }
      }
    }).observe(desk, { attributes: true, attributeFilter: ["data-active"] });
  }

/* ======================= Track dots ======================= */
(function () {
  var dots = document.getElementById("music-dots");
  if (!dots) return;
  Array.prototype.forEach.call(dots.children, function (d, i) {
    d.addEventListener("click", function () {
      var cur = Array.prototype.indexOf.call(dots.children, dots.querySelector(".is-on"));
      if (i === cur) return;
      var next = document.getElementById("music-next-btn");
      var prev = document.getElementById("music-prev-btn");
      var n = dots.children.length;
      var fwd = (i - cur + n) % n, back = (cur - i + n) % n;
      if (window.Sfx) window.Sfx.vinyl();
      if (fwd <= back) { for (var k = 0; k < fwd; k++) next.click(); }
      else { for (var j = 0; j < back; j++) prev.click(); }
    });
  });
})();

/* ======================= Project modal ======================= */
(function () {
  var modal = document.getElementById("project-modal");
  if (!modal) return;
  var dialog = modal.querySelector(".pm__dialog");
  var media = document.getElementById("pm-media");
  var nameEl = document.getElementById("pm-name");
  var crumb = document.getElementById("pm-crumb");
  var descEl = document.getElementById("pm-desc");
  var stackEl = document.getElementById("pm-stack");
  var actionsEl = document.getElementById("pm-actions");
  var chatEl = document.getElementById("pm-chat");
  var chipsEl = document.getElementById("pm-chips");
  var REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var lastFocus = null;
  var current = null;
  var runId = 0;

  /* Facts below come from each repo's GitHub page, description, languages and README. */
  var PROJECTS = {
    vanompp: {
      name: "vanompp",
      desc: "A lightweight Laragon/XAMPP Lite for students, especially vocational high school (RPL/PPLG) and first-year university students: a ready-to-use local environment for PHP, MySQL and Apache.",
      stack: ["Rust", "Svelte", "TypeScript", "NSIS", "PowerShell"],
      live: "https://vanompp.cyou",
      gh: "https://github.com/Atarvano/vanompp",
      img: "assets/projects/vanompp-preview.jpg",
      meta: "Rust · vanompp.cyou",
      qa: {
        what: ["What is this?", "Vanompp is a portable dev environment for learning web development. Apache, MySQL, PHP 8.3 and phpMyAdmin are included for Windows x64, so there is no localhost path setup."],
        stack: ["Tech stack?", "GitHub counts Rust as the largest language, followed by Svelte, NSIS, TypeScript and PowerShell. The repo's quickstart runs it with npm and Tauri."],
        why: ["Why build it?", "The README puts it simply: a portable dev env for learning web, without the hassle of setting up localhost paths. Just click."]
      }
    },
    UangKas: {
      name: "UangKas",
      desc: "UangKas - Solusi Uang Kas Digital.",
      stack: ["PHP", "HTML", "CSS", "JavaScript"],
      live: "",
      gh: "https://github.com/Atarvano/UangKas",
      meta: "PHP · 2 stars",
      qa: {
        what: ["What is this?", "UangKas - Solusi Uang Kas Digital. The README marks the project as finished: \"Project ini sudah selesai.\""],
        stack: ["Tech stack?", "Mostly PHP, with HTML, CSS and JavaScript alongside it."],
        why: ["Repo stats?", "Public on GitHub since April 2025, with 2 stars."]
      }
    },
    BijakOsis: {
      name: "BijakOsis",
      desc: "BijakOSIS - Sistem Pendaftaran OSIS. A web app for managing OSIS student registration and selection, built with Laravel and a SQLite database.",
      stack: ["Laravel", "Blade", "PHP", "SQLite"],
      live: "",
      gh: "https://github.com/Atarvano/BijakOsis",
      meta: "Blade · Laravel · 2 forks",
      qa: {
        what: ["What is this?", "BijakOSIS is a Sistem Pendaftaran OSIS: a web app that manages OSIS student registration and selection."],
        stack: ["Tech stack?", "Laravel with Blade templates and a SQLite database, plus CSS and JavaScript."],
        why: ["Repo stats?", "Public on GitHub since July 2025, with 2 forks."]
      }
    },
    "qwen-account-creator": {
      name: "qwen-account-creator",
      desc: "A Node.js automation script that uses Playwright to sign up Qwen accounts automatically.",
      stack: ["JavaScript", "Node.js", "Playwright"],
      live: "",
      gh: "https://github.com/Atarvano/qwen-account-creator",
      meta: "JavaScript · 1 star",
      qa: {
        what: ["What is this?", "A Node.js automation script that uses Playwright to create Qwen accounts, then saves the successful ones to accounts.txt."],
        stack: ["Tech stack?", "JavaScript on Node.js 18 or newer, with Playwright running Firefox."],
        why: ["Repo stats?", "Public on GitHub since March 2026, with 1 star and 1 fork."]
      }
    }
  };

  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  function fill(key) {
    var p = PROJECTS[key];
    if (!p) return;
    current = key;
    runId++;
    nameEl.textContent = p.name;
    crumb.textContent = p.name;
    descEl.textContent = p.desc;
    stackEl.innerHTML = p.stack.map(function (s) { return '<span class="pm__pill">' + esc(s) + "</span>"; }).join("");
    actionsEl.innerHTML =
      (p.live ? '<a class="pill-btn pill-btn--accent" href="' + p.live + '" target="_blank" rel="noopener">Open live ↗</a>' : "") +
      '<a class="pill-btn" href="' + p.gh + '" target="_blank" rel="noopener">GitHub ↗</a>';
    if (p.img) {
      media.className = "pm__media";
      media.innerHTML = '<img src="' + p.img + '" alt="' + esc(p.name) + ' preview" width="480" height="300" />';
    } else {
      media.className = "pm__media pm__media--repo";
      media.innerHTML = '<div class="pm__repo"><p class="pm__repo-cmd"><span>$</span> git clone github.com/Atarvano/' + esc(p.name) + '</p>' +
        '<p class="pm__repo-name">' + esc(p.name) + '</p><p class="pm__repo-meta">' + esc(p.meta) + "</p></div>";
    }
    chatEl.innerHTML = "";
    chipsEl.innerHTML = ["what", "stack", "why"].map(function (q) {
      return '<button class="chip" type="button" data-pm-q="' + q + '">' + esc(p.qa[q][0]) + "</button>";
    }).join("");
  }

  function scrollModal() {
    var sc = document.getElementById("pm-scroll");
    if (sc) sc.scrollTop = sc.scrollHeight;
  }

  function bubble(cls, text, who) {
    var row = document.createElement("div");
    row.className = "pm__row pm__row--" + who;
    var b = document.createElement("p");
    b.className = "pm__bubble " + cls;
    b.textContent = text;
    row.appendChild(b);
    chatEl.appendChild(row);
    requestAnimationFrame(function () { row.classList.add("is-in"); });
    scrollModal();
    return row;
  }

  function answer(q, done) {
    var p = PROJECTS[current];
    if (!p || !p.qa[q]) return;
    var myRun = runId;
    var chip = chipsEl.querySelector('[data-pm-q="' + q + '"]');
    if (chip) chip.classList.add("is-used");
    bubble("pm__bubble--you", p.qa[q][0], "you");
    sfx("pop");
    setTimeout(function () {
      if (myRun !== runId) return;
      var typing = document.createElement("div");
      typing.className = "pm__row pm__row--me";
      typing.innerHTML = '<p class="pm__bubble pm__bubble--me pm__bubble--typing" aria-label="Typing"><i></i><i></i><i></i></p>';
      chatEl.appendChild(typing);
      requestAnimationFrame(function () { typing.classList.add("is-in"); });
      scrollModal();
      setTimeout(function () {
        if (myRun !== runId) return;
        typing.remove();
        var row = bubble("pm__bubble--me", "", "me");
        var b = row.querySelector(".pm__bubble");
        sfx("ding");
        streamWords(b, p.qa[q][1], myRun, done);
      }, REDUCED ? 40 : 420);
    }, REDUCED ? 20 : 220);
  }

  function streamWords(b, text, myRun, done) {
    var words = text.split(" ");
    var spans = words.map(function (w, i) {
      var s = document.createElement("span");
      s.className = "sw";
      s.textContent = w;
      b.appendChild(s);
      if (i < words.length - 1) b.appendChild(document.createTextNode(" "));
      return s;
    });
    if (REDUCED) { spans.forEach(function (s) { s.classList.add("is-in"); }); if (done) done(); return; }
    var i = 0;
    (function next() {
      if (myRun !== runId) return;
      if (i < spans.length) {
        spans[i++].classList.add("is-in");
        scrollModal();
        setTimeout(next, 26);
      } else if (done) done();
    })();
  }

  var autoSeq = 0;
  function playAuto(step) {
    var order = ["what", "stack", "why"];
    if (step >= order.length || modal.hidden) return;
    var seq = autoSeq;
    answer(order[step], function () {
      if (seq !== autoSeq || modal.hidden) return;
      setTimeout(function () {
        if (seq !== autoSeq || modal.hidden) return;
        playAuto(step + 1);
      }, REDUCED ? 200 : 700);
    });
  }

  function open(key) {
    if (!PROJECTS[key]) return;
    lastFocus = document.activeElement;
    fill(key);
    autoSeq++;
    modal.hidden = false;
    requestAnimationFrame(function () { modal.classList.add("is-open"); });
    sfx("swoosh");
    setTimeout(function () { try { dialog.focus({ preventScroll: true }); } catch (e) {} }, 80);
    var seq = autoSeq;
    setTimeout(function () {
      if (seq !== autoSeq || modal.hidden) return;
      playAuto(0);
    }, REDUCED ? 80 : 420);
  }
  function close() {
    if (modal.hidden) return;
    runId++;
    autoSeq++;
    modal.classList.remove("is-open");
    sfx("swoosh");
    setTimeout(function () { if (!modal.classList.contains("is-open")) modal.hidden = true; }, 220);
    if (lastFocus && lastFocus.focus) { try { lastFocus.focus({ preventScroll: true }); } catch (e) {} }
  }

  document.addEventListener("click", function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    if (t.closest("#preview-inspect")) {
      var sel = document.querySelector("#finder-repo-list [data-repo].is-selected");
      open(sel ? sel.getAttribute("data-repo") : "vanompp");
      return;
    }
    if (t.closest("#pm-close") || t.closest("#pm-backdrop")) { close(); return; }
    var chip = t.closest("[data-pm-q]");
    if (chip) {
      autoSeq++;
      runId++;
      chatEl.querySelectorAll(".pm__bubble--typing").forEach(function (el) { var row = el.parentNode; if (row) row.remove(); });
      answer(chip.getAttribute("data-pm-q"));
      return;
    }
    var row = t.closest("#finder-repo-list [data-repo]");
    if (row) { open(row.getAttribute("data-repo")); return; }
    var media2 = t.closest("#preview-media");
    if (media2) {
      var s2 = document.querySelector("#finder-repo-list [data-repo].is-selected");
      open(s2 ? s2.getAttribute("data-repo") : "vanompp");
    }
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && !modal.hidden) { e.stopPropagation(); close(); }
  }, true);
  var pm = document.getElementById("preview-media");
  if (pm) { pm.style.cursor = "pointer"; pm.setAttribute("title", "Inspect project"); }
})();


  /* ======================= v31: sticky notes, link cards, focus widgets ======================= */
  var board = $("sticky-board");
  var stickyForm = $("sticky-form");
  var stickyInput = $("sticky-input");
  var STICKY_KEY = "atarvano-stickies";
  var CURATED = [
    { tone: "a", kicker: "Batam", text: "Based in Batam, Indonesia." },
    { tone: "b", kicker: "Shipping", text: "Shipping in public since June 2023." },
    { tone: "c", kicker: "vanompp", text: "vanompp is my portable dev environment for learning web." }
  ];
  function readPins() {
    try { var raw = localStorage.getItem(STICKY_KEY); var arr = raw ? JSON.parse(raw) : []; return Array.isArray(arr) ? arr : []; }
    catch (e) { return []; }
  }
  function writePins(arr) { try { localStorage.setItem(STICKY_KEY, JSON.stringify(arr)); } catch (e) {} }
  function stickyEl(note, isNew) {
    var el = document.createElement("article");
    el.className = "sticky sticky--" + (note.tone || "a") + (isNew ? " is-new" : "");
    var k = document.createElement("small");
    k.textContent = note.kicker || "Note";
    var p = document.createElement("p");
    p.style.margin = "0";
    p.textContent = note.text;
    el.appendChild(k); el.appendChild(p);
    return el;
  }
  function renderBoard() {
    if (!board) return;
    board.innerHTML = "";
    CURATED.forEach(function (n) { board.appendChild(stickyEl(n, false)); });
    readPins().forEach(function (t) { board.appendChild(stickyEl({ tone: "b", kicker: "You", text: t }, false)); });
  }
  renderBoard();
  if (stickyForm && stickyInput) {
    stickyForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var text = stickyInput.value.replace(/\s+/g, " ").trim();
      if (!text) return;
      var pins = readPins();
      pins.push(text.slice(0, 140));
      writePins(pins);
      board.appendChild(stickyEl({ tone: "c", kicker: "You", text: text.slice(0, 140) }, true));
      stickyInput.value = "";
      sfx("pop");
    });
    stickyInput.addEventListener("keydown", function (e) { e.stopPropagation(); });
  }

  var LINKS = {
    github: { title: "Atarvano", sub: "github.com/Atarvano · 40 repos · 1,912 contributions", href: "https://github.com/Atarvano", q: "GitHub" },
    linkedin: { title: "Irvan Heldy Fauzan", sub: "linkedin.com/in/irvani-heldy-fauzan-4a53102ba", href: "https://www.linkedin.com/in/irvani-heldy-fauzan-4a53102ba", q: "LinkedIn" },
    email: { title: "Email", sub: "irvanheldyfauzan96@gmail.com", href: "mailto:irvanheldyfauzan96@gmail.com", q: "Email" }
  };
  function linkCard(kind) {
    var d = LINKS[kind];
    var card = document.createElement("div");
    card.className = "link-card";
    card.setAttribute("data-link-card", kind);
    var img = document.createElement("img");
    img.src = "assets/avatar-atarvano.jpg?v=2";
    img.alt = "";
    img.width = 42; img.height = 42;
    var meta = document.createElement("div");
    meta.className = "link-card__meta";
    var strong = document.createElement("strong");
    strong.textContent = d.title;
    var span = document.createElement("span");
    span.textContent = d.sub;
    if (kind === "github") {
      var n = window.__atarvanoContribs;
      var label = (typeof n === "number" ? n : 1912).toLocaleString("en-US");
      span.textContent = "github.com/Atarvano · 40 repos · " + label + " contributions";
      span.setAttribute("data-contrib-card", "1");
    }
    meta.appendChild(strong); meta.appendChild(span);
    var a = document.createElement("a");
    a.className = "link-card__open";
    a.href = d.href;
    a.target = kind === "email" ? "_self" : "_blank";
    a.rel = "noopener";
    a.textContent = "Open ↗";
    card.appendChild(img); card.appendChild(meta); card.appendChild(a);
    return card;
  }
  function showLinkCard(kind, logId) {
    var log = $(logId || "chat-log-1");
    if (!log || !LINKS[kind]) return;
    var row = document.createElement("div");
    row.className = "chat-row";
    var clip = document.createElement("div");
    clip.className = "chat-row__clip";
    var bubble = document.createElement("div");
    bubble.className = "bubble bubble--me";
    bubble.appendChild(linkCard(kind));
    clip.appendChild(bubble);
    row.appendChild(clip);
    var receipt = document.getElementById(log.id === "chat-log-5" ? "imsg-receipt-5" : "chat-receipt-1");
    if (receipt && receipt.parentNode === log) log.insertBefore(row, receipt);
    else log.appendChild(row);
    requestAnimationFrame(function () { requestAnimationFrame(function () { row.classList.add("is-open"); }); });
    log.scrollTop = log.scrollHeight;
    sfx("ding");
  }
  document.addEventListener("click", function (e) {
    var chip = e.target && e.target.closest && e.target.closest("[data-link]");
    if (chip) {
      e.preventDefault();
      showLinkCard(chip.getAttribute("data-link"));
      return;
    }
    var pill = e.target && e.target.closest && e.target.closest(".contact__pills a.pill-btn");
    if (!pill) return;
    var href = pill.getAttribute("href") || "";
    var kind = href.indexOf("github.com") >= 0 ? "github" : href.indexOf("linkedin.com") >= 0 ? "linkedin" : href.indexOf("mailto:") === 0 ? "email" : "";
    if (!kind) return;
    e.preventDefault();
    showLinkCard(kind, "chat-log-5");
  });

  var focus = $("focus-modal");
  var focusBody = $("focus-body");
  var focusTitle = $("focus-title");
  var focusKind = "";
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]; }); }
  function musicState() {
    var api = window.AtarvanoMusic;
    if (api) return api;
    return null;
  }
  function renderMusicFocus() {
    var api = musicState();
    var tracks = api ? api.tracks : [];
    var idx = api ? api.index() : 0;
    var cur = tracks[idx] || { title: ($("music-title") || {}).textContent || "", sub: ($("music-sub") || {}).textContent || "", cover: ($("music-cover") || {}).src || "" };
    var html = '<div class="focus-vinyl' + (api && api.playing() ? " is-spin" : "") + '"><img src="' + esc(cur.cover) + '" alt=""></div><div class="focus-tracks">';
    tracks.forEach(function (t, i) {
      html += '<button class="focus-track' + (i === idx ? " is-on" : "") + '" type="button" data-focus-track="' + i + '"><img src="' + esc(t.cover) + '" alt=""><span>' + esc(t.title) + '<small>' + esc(t.sub) + "</small></span></button>";
    });
    focusBody.innerHTML = html + "</div>";
  }
  function renderLocFocus() {
    var time = ($("loc-clock") || {}).textContent || "--:-- WIB";
    var temp = ($("loc-wx-temp") || {}).textContent || "--°";
    var cond = ($("loc-wx-cond") || {}).textContent || "Batam · WIB";
    var hum = ($("loc-wx-hum") || {}).textContent || "--";
    var wind = ($("loc-wx-wind") || {}).textContent || "--";
    focusBody.innerHTML = '<div class="focus-wx"><p class="focus-wx__time">' + esc(time) + '</p><p class="focus-wx__temp">' + esc(temp) + '</p><p class="focus-wx__cond">' + esc(cond) + '</p><div class="focus-wx__stats"><span>Humidity ' + esc(hum) + '</span><span>Wind ' + esc(wind) + '</span></div><p class="focus-wx__note">Batam, Indonesia · 1.1° N</p></div>';
  }
  function openFocus(kind) {
    if (!focus) return;
    focusKind = kind;
    focusTitle.textContent = kind === "music" ? "Now playing" : "Batam, ID";
    if (kind === "music") renderMusicFocus(); else renderLocFocus();
    focus.hidden = false;
    requestAnimationFrame(function () { focus.classList.add("is-open"); });
    sfx("swoosh");
  }
  function closeFocus() {
    if (!focus || focus.hidden) return;
    focus.classList.remove("is-open");
    sfx("swoosh");
    setTimeout(function () { if (!focus.classList.contains("is-open")) focus.hidden = true; }, 220);
  }
  document.addEventListener("click", function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    if (t.closest("#music-expand")) { e.preventDefault(); e.stopPropagation(); openFocus("music"); return; }
    if (t.closest("#loc-expand")) { e.preventDefault(); e.stopPropagation(); openFocus("loc"); return; }
    if (t.closest("#focus-close") || t.closest("#focus-backdrop")) { closeFocus(); return; }
    var tr = t.closest("[data-focus-track]");
    if (tr && window.AtarvanoMusic) {
      window.AtarvanoMusic.play(parseInt(tr.getAttribute("data-focus-track"), 10));
      renderMusicFocus();
    }
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") closeFocus();
  });

})();
