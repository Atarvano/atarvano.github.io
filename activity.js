// Contribution calendar: the baked file is written from GitHub's contributionsCollection
// (last year, ending the day the file was generated). No token is used in the browser.
(function () {
  var grid = document.querySelector(".ship__grid");
  if (!grid) return;
  var countEl = document.querySelector(".ship__n");
  var fullFmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" });

  fetch("assets/contributions.json")
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(function (data) {
      if (countEl && data.total != null) {
        countEl.textContent = Number(data.total).toLocaleString("en-US");
      }
      grid.textContent = "";
      (data.weeks || []).forEach(function (week, wi) {
        var col = document.createElement("span");
        col.className = "ship__week";
        col.style.setProperty("--col", wi);
        week.forEach(function (d) {
          var i = document.createElement("i");
          i.className = "s" + d.level;
          var n = d.count;
          i.title = fullFmt.format(new Date(d.date + "T00:00:00")) + ": " + n + (n === 1 ? " contribution" : " contributions");
          col.appendChild(i);
        });
        grid.appendChild(col);
      });
      grid.dispatchEvent(new CustomEvent("ship:ready", { bubbles: true }));
    })
    .catch(function () {
      var note = document.createElement("p");
      note.className = "ship__note";
      note.appendChild(document.createTextNode("The calendar could not be read. See contributions on "));
      var a = document.createElement("a");
      a.href = "https://github.com/Atarvano";
      a.textContent = "github.com/Atarvano";
      note.appendChild(a);
      note.appendChild(document.createTextNode("."));
      if (grid.parentNode) grid.parentNode.appendChild(note);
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


(function () {
  var KEY = "theme";
  var root = document.documentElement;
  var btn = document.querySelector("[data-theme-toggle]");
  if (!btn) return;

  function current() {
    return root.getAttribute("data-theme") === "light" ? "light" : "dark";
  }

  function paint(theme, fromUser) {
    root.setAttribute("data-theme", theme);
    root.style.colorScheme = theme;
    var color = theme === "light" ? "#f3f2ef" : "#000000";
    var metas = document.querySelectorAll('meta[name="theme-color"]');
    for (var i = 0; i < metas.length; i++) metas[i].setAttribute("content", color);
    if (fromUser) { try { localStorage.setItem(KEY, theme); } catch (e) {} }
    var next = theme === "light" ? "dark" : "light";
    var name = btn.querySelector(".bar__theme-name");
    if (name) name.textContent = next;
    btn.setAttribute("aria-label", "Switch to " + next + " theme");
    if (fromUser) {
      root.classList.add("is-theming");
      window.setTimeout(function () { root.classList.remove("is-theming"); }, 220);
    }
  }

  paint(current(), false);
  btn.addEventListener("click", function () {
    paint(current() === "light" ? "dark" : "light", true);
  });
})();
