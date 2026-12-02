// Live public activity from the GitHub REST API (it returns up to the last 90 days of public events).
// Anonymous requests are limited to 60 an hour per visitor IP, so the error state links to the profile
// instead of showing stale or invented data.
(function () {
  var root = document.querySelector(".log");
  if (!root) return;
  var user = root.dataset.user;
  var profile = "https://github.com/" + user;
  var cells = root.querySelector(".graph__cells");
  var months = root.querySelector(".graph__months");
  var big = root.querySelector(".log__big");
  var unit = root.querySelector(".log__unit");
  var types = root.querySelector(".log__types");
  var status = root.querySelector(".log__status");
  var list = root.querySelector(".log__list");
  var DAYS = 90;
  var DAY = 86400000;

  var dayFmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" });
  var fullFmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" });
  var monFmt = new Intl.DateTimeFormat("en-US", { month: "short" });

  function setStatus(text, linkText) {
    status.textContent = "";
    var prompt = document.createElement("span");
    prompt.setAttribute("aria-hidden", "true");
    prompt.textContent = "$ ";
    status.appendChild(prompt);
    status.appendChild(document.createTextNode(text));
    if (linkText) {
      var a = document.createElement("a");
      a.href = profile;
      a.textContent = linkText;
      status.appendChild(a);
      status.appendChild(document.createTextNode("."));
    }
  }

  function verb(e) {
    var p = e.payload || {};
    switch (e.type) {
      case "PushEvent": return "pushed to";
      case "CreateEvent": return p.ref_type === "repository" ? "created" : "new " + p.ref_type + " in";
      case "WatchEvent": return "starred";
      case "ForkEvent": return "forked";
      case "PullRequestEvent": return (p.action || "updated") + " PR in";
      case "IssuesEvent": return (p.action || "updated") + " issue in";
      case "IssueCommentEvent": return "commented in";
      case "ReleaseEvent": return "released";
      case "PublicEvent": return "made public";
      default: return e.type.replace(/Event$/, "").toLowerCase() + " in";
    }
  }

  var typeNames = {
    WatchEvent: ["star", "stars"], PushEvent: ["push", "pushes"], CreateEvent: ["create", "creates"],
    ForkEvent: ["fork", "forks"], PullRequestEvent: ["pull request", "pull requests"],
    IssuesEvent: ["issue", "issues"], IssueCommentEvent: ["comment", "comments"],
    ReleaseEvent: ["release", "releases"], PublicEvent: ["repo made public", "repos made public"]
  };

  function midnight(d) { var x = new Date(d); x.setHours(0, 0, 0, 0); return x; }

  // Contribution-style grid: columns are weeks (Sunday first, like GitHub), rows are days.
  function drawGrid(events) {
    var today = midnight(new Date());
    var first = new Date(today.getTime() - (DAYS - 1) * DAY);
    var start = new Date(first); start.setDate(start.getDate() - start.getDay());
    var counts = {};
    events.forEach(function (e) {
      var k = midnight(e.created_at).getTime();
      counts[k] = (counts[k] || 0) + 1;
    });
    var max = 0;
    Object.keys(counts).forEach(function (k) { if (+k >= first.getTime()) max = Math.max(max, counts[k]); });

    cells.textContent = "";
    months.textContent = "";
    var lastMonth = -1;
    var col = 0;
    for (var d = new Date(start); d <= today; d.setDate(d.getDate() + 1)) {
      var i = document.createElement("i");
      var t = d.getTime();
      if (d < first) {
        i.className = "cx";
      } else {
        var n = counts[t] || 0;
        var lvl = n === 0 ? 0 : Math.max(1, Math.ceil((n / max) * 3));
        i.className = "c" + lvl;
        i.title = fullFmt.format(d) + ": " + n + (n === 1 ? " event" : " events");
      }
      i.style.setProperty("--col", col);
      cells.appendChild(i);
      if (d.getDay() === 0) {
        if (d.getMonth() !== lastMonth && d.getDate() <= 7) {
          var m = document.createElement("span");
          m.textContent = monFmt.format(d);
          m.style.left = "calc(" + col + " * (var(--cell) + var(--gap)))";
          months.appendChild(m);
        }
        lastMonth = d.getMonth();
        col += 1;
      }
    }
    var total = 0;
    Object.keys(counts).forEach(function (k) { if (+k >= first.getTime()) total += counts[k]; });
    return total;
  }

  function drawTypes(events) {
    var tally = {};
    events.forEach(function (e) { tally[e.type] = (tally[e.type] || 0) + 1; });
    types.textContent = "";
    Object.keys(tally).sort(function (a, b) { return tally[b] - tally[a]; }).forEach(function (k) {
      var n = tally[k];
      var name = typeNames[k] ? typeNames[k][n === 1 ? 0 : 1] : k.replace(/Event$/, "").toLowerCase();
      var li = document.createElement("li");
      var b = document.createElement("b");
      b.textContent = n;
      li.appendChild(b);
      li.appendChild(document.createTextNode(name));
      types.appendChild(li);
    });
  }

  function drawList(events) {
    list.textContent = "";
    events.slice(0, 8).forEach(function (e) {
      var li = document.createElement("li");
      var when = document.createElement("time");
      when.dateTime = e.created_at;
      when.textContent = dayFmt.format(new Date(e.created_at));
      var v = document.createElement("span");
      v.className = "verb";
      v.textContent = verb(e);
      var a = document.createElement("a");
      a.href = "https://github.com/" + e.repo.name;
      a.textContent = e.repo.name;
      li.appendChild(when); li.appendChild(v); li.appendChild(a);
      list.appendChild(li);
    });
  }

  fetch("https://api.github.com/users/" + user + "/events/public?per_page=100", {
    headers: { Accept: "application/vnd.github+json" }
  })
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(function (events) {
      root.classList.add("is-loaded");
      var recent = events.filter(function (e) { return Date.now() - new Date(e.created_at).getTime() < DAYS * DAY; });
      var total = drawGrid(recent);
      big.textContent = total;
      unit.textContent = (total === 1 ? "public event" : "public events") + " in the last 90 days";
      drawTypes(recent);
      if (!total) {
        setStatus("Nothing public in the last 90 days. Older work is on ", "github.com/" + user);
      } else {
        setStatus("Live from the GitHub public events API on every visit. Latest " + Math.min(8, recent.length) + " below.");
        drawList(recent);
      }
      try { root.dispatchEvent(new CustomEvent("log:ready")); } catch (err) {}
    })
    .catch(function () {
      root.classList.add("is-error");
      setStatus("GitHub did not answer just now (it rate-limits anonymous requests). See recent activity on ", "github.com/" + user);
    });
})();

// Marks the section in view as the current tmux window in the status bar.
(function () {
  var links = document.querySelectorAll(".bar__nav a[data-win]");
  if (!links.length || !("IntersectionObserver" in window)) return;
  var byId = {};
  links.forEach(function (a) { byId[a.dataset.win] = a; });
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (!en.isIntersecting) return;
      links.forEach(function (a) { a.removeAttribute("aria-current"); });
      var a = byId[en.target.id];
      if (a) a.setAttribute("aria-current", "true");
    });
  }, { rootMargin: "-45% 0px -50% 0px" });
  Object.keys(byId).forEach(function (id) { var s = document.getElementById(id); if (s) io.observe(s); });
  // At the top of the page no window is current.
  window.addEventListener("scroll", function () {
    if (window.scrollY < 200) links.forEach(function (a) { a.removeAttribute("aria-current"); });
  }, { passive: true });
})();

// Work rail: previous and next buttons scroll one card; each is disabled at its end of the rail.
(function () {
  var rail = document.getElementById("rail");
  if (!rail) return;
  var btns = document.querySelectorAll(".rail__btn");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  function step() {
    var card = rail.querySelector(".card:not(.card--feature)") || rail.firstElementChild;
    return card.getBoundingClientRect().width + 16;
  }
  function update() {
    var max = rail.scrollWidth - rail.clientWidth - 2;
    btns.forEach(function (b) {
      b.disabled = b.dataset.dir === "-1" ? rail.scrollLeft <= 2 : rail.scrollLeft >= max;
    });
  }
  btns.forEach(function (b) {
    b.addEventListener("click", function (e) {
      // detail is 0 for a keyboard activation: those jump, pointer clicks glide.
      rail.scrollBy({ left: step() * Number(b.dataset.dir), behavior: reduce.matches || e.detail === 0 ? "auto" : "smooth" });
    });
  });
  rail.addEventListener("scroll", update, { passive: true });
  window.addEventListener("resize", update);
  update();
})();

// Pointer-only smooth scrolling for in-page links; keyboard activation (click.detail === 0) jumps instantly.
(function () {
  var root = document.documentElement;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  var timer;
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    if (!a || e.detail === 0 || reduce.matches) return;
    root.classList.add("is-smooth");
    clearTimeout(timer);
    timer = setTimeout(function () { root.classList.remove("is-smooth"); }, 1500);
  });
  // iOS Safari only paints :active (the press scale) once a touch listener exists on the document.
  document.addEventListener("touchstart", function () {}, { passive: true });
})();
