/* Bahdon Dahir — portfolio interactions (no dependencies) */
(function () {
  "use strict";

  var doc = document.documentElement;
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  /* ---- year ---- */
  var y = document.getElementById("year");
  if (y) y.textContent = new Date().getFullYear();

  /* ---- scroll state: header, progress bar, floating CTA, timeline fill ---- */
  var progress = document.querySelector(".progress");
  var hero = document.querySelector(".hero");
  var timeline = document.querySelector(".timeline");
  var tlLine = document.querySelector(".timeline__line");
  var ticking = false;

  function onScroll() {
    ticking = false;
    var sy = window.scrollY || window.pageYOffset;
    var max = doc.scrollHeight - window.innerHeight;
    doc.classList.toggle("is-scrolled", sy > 8);
    if (progress) progress.style.setProperty("--p", max > 0 ? (sy / max).toFixed(4) : 0);
    if (hero) doc.classList.toggle("show-float", sy > hero.offsetHeight * 0.7);
    if (timeline && tlLine) {
      var r = timeline.getBoundingClientRect();
      var t = (window.innerHeight * 0.6 - r.top) / r.height;
      tlLine.style.setProperty("--tl", Math.max(0, Math.min(1, t)).toFixed(4));
    }
  }
  window.addEventListener("scroll", function () {
    if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
  }, { passive: true });
  window.addEventListener("resize", onScroll);
  onScroll();

  /* ---- mobile menu ---- */
  var toggle = document.querySelector(".nav__toggle");
  var links = document.getElementById("nav-links");
  function setMenu(open) {
    doc.classList.toggle("nav-open", open);
    if (toggle) {
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
      toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    }
  }
  if (toggle) {
    toggle.addEventListener("click", function () { setMenu(!doc.classList.contains("nav-open")); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") setMenu(false); });
    links.addEventListener("click", function (e) { if (e.target.closest("a")) setMenu(false); });
    document.addEventListener("click", function (e) {
      if (doc.classList.contains("nav-open") && !e.target.closest(".nav")) setMenu(false);
    });
  }

  /* ---- active section indicator ---- */
  var navLinks = Array.prototype.slice.call(document.querySelectorAll(".nav__links a[data-section]"));
  var pill = document.querySelector(".nav__pill");
  var current = null;
  function movePill(a) {
    if (!pill) return;
    if (!a) { pill.style.opacity = "0"; return; }
    pill.style.width = a.offsetWidth + "px";
    pill.style.transform = "translateX(" + a.offsetLeft + "px)";
    pill.style.opacity = "1";
  }
  function setActive(id) {
    if (id === current) return;
    current = id;
    var activeLink = null;
    navLinks.forEach(function (a) {
      var on = a.getAttribute("data-section") === id;
      if (on) { a.setAttribute("aria-current", "true"); activeLink = a; }
      else a.removeAttribute("aria-current");
    });
    movePill(activeLink);
    doc.classList.toggle("at-contact", id === "contact");
  }
  var sections = navLinks.map(function (a) { return document.getElementById(a.getAttribute("data-section")); }).filter(Boolean);
  function pickSection() {
    var mid = window.innerHeight * 0.4, found = null;
    sections.forEach(function (s) {
      var r = s.getBoundingClientRect();
      if (r.top <= mid && r.bottom > mid) found = s.id;
    });
    setActive(found);
  }
  window.addEventListener("scroll", function () { requestAnimationFrame(pickSection); }, { passive: true });
  window.addEventListener("resize", function () { var c = current; current = null; setActive(c); });
  pickSection();

  /* ---- reveal on scroll ---- */
  var items = document.querySelectorAll(".reveal");
  if (!("IntersectionObserver" in window) || reduceMotion) {
    items.forEach(function (el) { el.classList.add("is-in"); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-in");
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
    var groups = new Map();
    // also reveal anything already scrolled past (fast scrolls and in-page jumps can skip the observer)
    var pending = Array.prototype.slice.call(items);
    var sweep = function () {
      var vh = window.innerHeight;
      pending = pending.filter(function (el) {
        if (el.classList.contains("is-in")) return false;
        if (el.getBoundingClientRect().top < vh * 0.94) { el.classList.add("is-in"); io.unobserve(el); return false; }
        return true;
      });
    };
    window.addEventListener("scroll", function () { requestAnimationFrame(sweep); }, { passive: true });
    items.forEach(function (el) {
      var key = el.parentElement;
      var i = groups.get(key) || 0;
      groups.set(key, i + 1);
      el.style.transitionDelay = Math.min(i * 70, 280) + "ms";
      io.observe(el);
      // clear the stagger once shown so hover/tilt transitions are not delayed
      el.addEventListener("transitionend", function clear() {
        if (el.classList.contains("is-in")) { el.style.transitionDelay = ""; el.removeEventListener("transitionend", clear); }
      });
    });
  }

  /* ---- animated stat counters ---- */
  function formatNum(n, el) {
    var s = el.getAttribute("data-format") === "comma" ? n.toLocaleString("en-US") : String(n);
    return s + (el.getAttribute("data-suffix") || "");
  }
  var counters = document.querySelectorAll("[data-count]");
  if (!reduceMotion && "IntersectionObserver" in window) {
    var cio = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var el = entry.target, target = +el.getAttribute("data-count"), start = null;
        cio.unobserve(el);
        function step(ts) {
          if (!start) start = ts;
          var p = Math.min(1, (ts - start) / 1600), e = 1 - Math.pow(1 - p, 4);
          el.textContent = formatNum(Math.round(target * e), el);
          if (p < 1) requestAnimationFrame(step);
        }
        requestAnimationFrame(step);
      });
    }, { threshold: 0.6 });
    counters.forEach(function (el) { cio.observe(el); });
  }

  /* ---- 3D tilt + glare on pointer ---- */
  if (finePointer && !reduceMotion) {
    document.querySelectorAll("[data-tilt]").forEach(function (el) {
      var max = parseFloat(el.getAttribute("data-tilt-max")) || 9;
      var target = el.classList.contains("feature__visual") ? el.querySelector(".fv") : el;
      var raf = null;
      el.addEventListener("pointermove", function (e) {
        var r = el.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
        if (raf) cancelAnimationFrame(raf);
        raf = requestAnimationFrame(function () {
          target.style.setProperty("--ry", ((px - 0.5) * 2 * max).toFixed(2) + "deg");
          target.style.setProperty("--rx", ((0.5 - py) * 2 * max).toFixed(2) + "deg");
          el.style.setProperty("--mx", (px * 100).toFixed(1) + "%");
          el.style.setProperty("--my", (py * 100).toFixed(1) + "%");
        });
      });
      el.addEventListener("pointerleave", function () {
        if (raf) cancelAnimationFrame(raf);
        target.style.setProperty("--rx", "0deg");
        target.style.setProperty("--ry", "0deg");
      });
    });
  }

  /* ---- skill chips filter the projects ---- */
  var work = document.getElementById("work");
  var bar = document.querySelector(".filter-bar");
  var barLabel = bar && bar.querySelector(".filter-bar__label");
  var chips = document.querySelectorAll(".chip[data-projects]");
  var projects = document.querySelectorAll("[data-project]");
  function clearFilter() {
    if (!work) return;
    work.classList.remove("is-filtered");
    projects.forEach(function (p) { p.classList.remove("is-match"); });
    chips.forEach(function (c) { c.classList.remove("is-active"); c.setAttribute("aria-pressed", "false"); });
    if (bar) bar.hidden = true;
  }
  chips.forEach(function (chip) {
    chip.setAttribute("aria-pressed", "false");
    chip.addEventListener("click", function () {
      var ids = chip.getAttribute("data-projects").split(" ");
      clearFilter();
      chip.classList.add("is-active");
      chip.setAttribute("aria-pressed", "true");
      work.classList.add("is-filtered");
      var first = null;
      projects.forEach(function (p) {
        var hit = ids.indexOf(p.getAttribute("data-project")) !== -1;
        p.classList.toggle("is-match", hit);
        if (hit) { p.classList.add("is-in"); if (!first) first = p; }
      });
      if (barLabel) barLabel.innerHTML = chip.getAttribute("data-label");
      if (bar) bar.hidden = false;
      var dest = first && ids.length === 1 ? first : work;
      dest.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
    });
  });
  if (bar) bar.querySelector(".filter-bar__clear").addEventListener("click", function () {
    clearFilter();
    var skills = document.getElementById("skills");
    if (skills) skills.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" });
  });

  /* ---- copy email ---- */
  var copyBtn = document.querySelector(".copy-email");
  if (copyBtn) {
    var label = copyBtn.querySelector(".copy-email__label");
    copyBtn.addEventListener("click", function () {
      var email = copyBtn.getAttribute("data-email");
      function done(ok) {
        label.textContent = ok ? "Copied" : email;
        copyBtn.classList.toggle("is-done", ok);
        setTimeout(function () { label.textContent = "Copy email"; copyBtn.classList.remove("is-done"); }, 2200);
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(email).then(function () { done(true); }, function () { done(false); });
      } else {
        done(false);
      }
    });
  }
})();
