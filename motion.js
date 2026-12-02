// Scroll-driven entrances via GSAP 3.15.1 + ScrollTrigger, loaded from the CDN in index.html.
// If either script fails to load, every [reveal] section is marked is-in so the CSS hide never sticks.
(function () {
  var sections = document.querySelectorAll(".reveal");

  function revealAll() {
    sections.forEach(function (el) { el.classList.add("is-in"); });
  }

  if (!window.gsap || !window.ScrollTrigger) {
    revealAll();
    return;
  }

  var gsap = window.gsap;
  gsap.registerPlugin(window.ScrollTrigger);
  window.ScrollTrigger.config({ ignoreMobileResize: true });

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var y = reduce ? 0 : 12;
  var dur = reduce ? 0.25 : 0.55;
  var ease = "power3.out";
  var start = "top 88%";

  function mark(el) {
    if (el && !el.classList.contains("is-in")) {
      el.classList.add("is-in");
      if (el.id === "log") playGrid();
    }
  }

  function enter(targets, opts) {
    opts = opts || {};
    var nodes = typeof targets === "string" ? document.querySelectorAll(targets) : targets;
    if (!nodes || (nodes.length !== undefined && !nodes.length)) return;
    gsap.fromTo(nodes, { opacity: 0, y: opts.y != null ? opts.y : y }, {
      opacity: 1,
      y: 0,
      duration: opts.duration || dur,
      delay: opts.delay || 0,
      stagger: opts.stagger,
      ease: ease,
      immediateRender: true,
      overwrite: "auto",
      onStart: function () { if (opts.section) mark(opts.section); },
      scrollTrigger: {
        trigger: opts.trigger,
        start: opts.start || start,
        once: true
      }
    });
  }

  function fade(targets, opts) {
    opts = opts || {};
    var nodes = typeof targets === "string" ? document.querySelectorAll(targets) : targets;
    if (!nodes || (nodes.length !== undefined && !nodes.length)) return;
    gsap.fromTo(nodes, { opacity: 0 }, {
      opacity: 1,
      duration: opts.duration || (reduce ? 0.25 : 0.7),
      ease: ease,
      immediateRender: true,
      overwrite: "auto",
      onStart: function () { if (opts.section) mark(opts.section); },
      scrollTrigger: {
        trigger: opts.trigger,
        start: opts.start || start,
        once: true
      }
    });
  }

  // Hero: name and chrome first, then the two caption lines, then the prose. The bust only fades.
  var intro = document.querySelector(".intro");
  if (intro) {
    enter(".intro .who, .intro .cmd, .intro .intro__name", { trigger: intro, section: intro, y: y, stagger: 0 });
    enter(".intro__caption--roles", { trigger: intro, section: intro, delay: 0.08 });
    enter(".intro__editor", { trigger: intro, section: intro, delay: 0.14 });
    enter(".intro__prose p", { trigger: intro, section: intro, delay: 0.2, stagger: { each: 0.06 } });
    fade(".intro__art", { trigger: intro, section: intro, duration: reduce ? 0.25 : 0.8, start: "top 100%" });
    if (!reduce) {
      gsap.to(".intro__art", {
        y: 24,
        ease: "none",
        scrollTrigger: {
          trigger: intro,
          start: "top top",
          end: "bottom top",
          scrub: 0.4
        }
      });
    }
  }

  // Work rail: header, then the four cards on a shrinking stagger.
  var work = document.getElementById("work");
  if (work) {
    enter("#work .sec__row", { trigger: work, section: work });
    enter("#work .card", { trigger: work, section: work, stagger: { each: 0.07, ease: "power1.out" } });
  }

  // Readme: header, quote plate (bust + line), stack, languages.
  var readme = document.getElementById("readme");
  if (readme) {
    enter("#readme .sec__row", { trigger: readme, section: readme });
    enter("#readme .plate", { trigger: readme, section: readme, delay: 0.08 });
    enter("#readme .stack", { trigger: readme, section: readme, delay: 0.14 });
    enter("#readme .langs", { trigger: readme, section: readme, delay: 0.2 });
  }

  // Shipping: header and count first; the grid staggers by week once the JSON has painted.
  var log = document.getElementById("log");
  var gridPlayed = false;
  function playGrid() {
    var weeks = document.querySelectorAll("#log .ship__week");
    if (gridPlayed || !weeks.length) return;
    if (log && !log.classList.contains("is-in")) return;
    gridPlayed = true;
    gsap.fromTo(weeks, { opacity: 0 }, {
      opacity: 1,
      duration: reduce ? 0.25 : 0.4,
      ease: ease,
      stagger: reduce ? 0 : { amount: 0.5, from: "start" },
      overwrite: "auto"
    });
  }
  if (log) {
    enter("#log .ship__row", { trigger: log, section: log });
    enter("#log .ship__count", { trigger: log, section: log, delay: 0.06 });
    enter("#log .tools", { trigger: log, section: log, delay: 0.16 });
    log.addEventListener("ship:ready", playGrid);
    if (log.querySelectorAll(".ship__week").length) playGrid();
  }

  // Contact: dome fades (and a slight parallax), then the prompt, portrait and body.
  var contact = document.getElementById("contact");
  if (contact) {
    fade("#contact .contact__bg", { trigger: contact, section: contact, duration: reduce ? 0.25 : 0.7 });
    enter("#contact .sec__row", { trigger: contact, section: contact });
    enter("#contact .portrait", { trigger: contact, section: contact, delay: 0.08 });
    enter("#contact .contact__body", { trigger: contact, section: contact, delay: 0.14 });
    if (!reduce) {
      gsap.to("#contact .contact__bg", {
        y: 16,
        ease: "none",
        scrollTrigger: {
          trigger: contact,
          start: "top bottom",
          end: "bottom top",
          scrub: 0.5
        }
      });
    }
  }

  var foot = document.querySelector(".foot");
  if (foot) enter(foot, { trigger: foot, section: foot });

  // Last resort: if a trigger never fires, do not leave the section hidden.
  requestAnimationFrame(function () {
    requestAnimationFrame(function () {
      sections.forEach(function (el) {
        if (el.classList.contains("is-in")) return;
        var r = el.getBoundingClientRect();
        if (r.bottom > 0 && r.top < window.innerHeight) mark(el);
      });
    });
  });
})();
