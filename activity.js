/* Contribution calendar: paint the saved snapshot first, then refresh from the live GitHub contributions API. */
(function () {
  var grid = document.getElementById("ship-grid");
  if (!grid) return;

  var countEl = document.querySelector(".ship__n");
  var LIVE_URL = "https://github-contributions-api.jogruber.de/v4/Atarvano?y=last";
  var CACHE_KEY = "atarvano-contribs-live";
  var CACHE_MS = 5 * 60 * 1000;
  var dateFmt = new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC"
  });

  function formatDate(iso) {
    var parts = iso.split("-");
    var d = new Date(Date.UTC(+parts[0], +parts[1] - 1, +parts[2]));
    return dateFmt.format(d);
  }

  function fmt(n) {
    return n.toLocaleString("en-US");
  }

  function weeksFromDays(days) {
    var weeks = [];
    var col = [];
    for (var i = 0; i < days.length; i++) {
      var day = days[i];
      var parts = String(day.date || "").split("-");
      var dow = new Date(Date.UTC(+parts[0], +parts[1] - 1, +parts[2])).getUTCDay();
      if (col.length && dow === 0) {
        weeks.push(col);
        col = [];
      }
      col.push(day);
    }
    if (col.length) weeks.push(col);
    return weeks;
  }

  function normalize(data) {
    if (!data || typeof data !== "object") return null;
    var weeks = data.weeks;
    var total = typeof data.total === "number" ? data.total : null;
    if (!weeks && Array.isArray(data.contributions)) {
      weeks = weeksFromDays(data.contributions);
      if (data.total && typeof data.total.lastYear === "number") total = data.total.lastYear;
      else total = data.contributions.reduce(function (sum, day) { return sum + (day.count || 0); }, 0);
    }
    if (!weeks || !weeks.length || typeof total !== "number") return null;
    return { total: total, weeks: weeks };
  }

  function publish(total) {
    var prev = window.__atarvanoContribs;
    window.__atarvanoContribs = total;
    var formatted = fmt(total);
    if (countEl) countEl.textContent = formatted;
    grid.setAttribute("aria-label", formatted + " GitHub contributions in the last year");
    document.querySelectorAll("[data-contrib-count]").forEach(function (el) {
      var mode = el.getAttribute("data-contrib-count");
      if (mode === "commits") el.textContent = formatted + " commits";
      else if (mode === "meta") el.textContent = "04 pinned · 08 tools · " + formatted + " commits";
      else if (mode === "journey") el.textContent = formatted + " GitHub contributions in the last year. Daily stack centered around Zed and open agent workflows.";
      else el.textContent = formatted;
    });
    if (prev !== total) {
      document.dispatchEvent(new CustomEvent("atarvano:contribs", { detail: { total: total } }));
    }
  }

  function render(data) {
    var norm = normalize(data);
    if (!norm) return false;
    publish(norm.total);

    var frag = document.createDocumentFragment();
    var weeks = norm.weeks;
    for (var w = 0; w < weeks.length; w++) {
      var col = document.createElement("span");
      col.className = "ship__week";
      var days = weeks[w];
      for (var d = 0; d < days.length; d++) {
        var day = days[d];
        var cell = document.createElement("i");
        var cnt = typeof day.count === "number" ? day.count : (day.c || 0);
        var rawLvl = typeof day.level === "number" ? day.level : (day.l || 0);
        var iso = day.date || day.d || "";
        var lvl = Math.max(0, Math.min(4, rawLvl));
        cell.className = "s" + lvl;
        var label = cnt === 1 ? "1 contribution" : cnt + " contributions";
        cell.title = iso ? (label + " on " + formatDate(iso)) : label;
        col.appendChild(cell);
      }
      frag.appendChild(col);
    }
    grid.textContent = "";
    grid.appendChild(frag);
    return true;
  }

  function readCache() {
    try {
      var raw = sessionStorage.getItem(CACHE_KEY);
      if (!raw) return null;
      var cached = JSON.parse(raw);
      if (!cached || typeof cached.at !== "number" || Date.now() - cached.at > CACHE_MS) return null;
      return cached.data;
    } catch (e) {
      return null;
    }
  }

  function writeCache(data) {
    try {
      sessionStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), data: data }));
    } catch (e) {}
  }

  function loadLive(force) {
    if (!force) {
      var cached = readCache();
      if (cached && render(cached)) return;
    }
    fetch(LIVE_URL, { cache: "no-store" })
      .then(function (res) {
        if (!res.ok) throw new Error("HTTP " + res.status);
        return res.json();
      })
      .then(function (data) {
        if (render(data)) writeCache(data);
      })
      .catch(function () {
        /* Keep the snapshot already on screen. */
      });
  }

  fetch("assets/contributions.json")
    .then(function (res) {
      if (!res.ok) throw new Error("HTTP " + res.status);
      return res.json();
    })
    .then(function (data) {
      render(data);
      loadLive(false);
    })
    .catch(function () {
      loadLive(false);
      if (!grid.childNodes.length) {
        var note = document.createElement("p");
        note.className = "dim";
        note.innerHTML = 'Contribution data unavailable. View live on <a href="https://github.com/Atarvano">github.com/Atarvano</a>.';
        grid.replaceWith(note);
      }
    });

  document.addEventListener("atarvano:contribs", function (ev) {
    var total = ev.detail && ev.detail.total;
    if (typeof total !== "number") return;
    var formatted = fmt(total);
    document.querySelectorAll("[data-contrib-card]").forEach(function (el) {
      el.textContent = "github.com/Atarvano · 40 repos · " + formatted + " contributions";
    });
    var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    var node;
    while ((node = walker.nextNode())) {
      var text = node.nodeValue;
      if (!text) continue;
      var next = text
        .replace(/[\d,]+ commits in the last year/g, formatted + " commits in the last year")
        .replace(/[\d,]+ contributions in the last year/g, formatted + " contributions in the last year");
      if (next !== text) node.nodeValue = next;
    }
  });

  setInterval(function () {
    if (document.hidden) return;
    loadLive(true);
  }, CACHE_MS);
})();
