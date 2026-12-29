(function () {
  "use strict";

  document.documentElement.classList.add("js");

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var rail = document.querySelector(".emergency-rail");
  function setRail() {
    if (!rail) return;
    document.documentElement.style.setProperty("--rail-h", rail.offsetHeight + "px");
  }
  setRail();
  window.addEventListener("resize", setRail);

  /* Live 24 hour clocks */
  function pad(n) {
    return String(n).padStart(2, "0");
  }
  function tickClocks() {
    var now = new Date();
    var h = now.getHours();
    var m = now.getMinutes();
    var s = now.getSeconds();
    document.querySelectorAll("[data-live-time]").forEach(function (el) {
      el.textContent = pad(h) + ":" + pad(m);
    });
    document.querySelectorAll("[data-clock]").forEach(function (svg) {
      var hourHand = svg.querySelector("[data-hour]");
      var minHand = svg.querySelector("[data-minute]");
      if (hourHand) hourHand.setAttribute("transform", "rotate(" + ((h + m / 60) * 15) + " 50 50)");
      if (minHand) minHand.setAttribute("transform", "rotate(" + ((m + s / 60) * 6) + " 50 50)");
    });
  }
  tickClocks();
  if (!reduce) window.setInterval(tickClocks, 1000);
  else window.setInterval(tickClocks, 30000);

  var heroImg = document.querySelector(".hero-media img");
  if (heroImg && !reduce) {
    window.addEventListener("scroll", function () {
      var y = Math.min(window.scrollY, 280);
      heroImg.style.transform = "scale(1.04) translateY(" + (y * 0.08) + "px)";
    }, { passive: true });
  }

  /* Short skippable intro */
  var intro = document.querySelector("[data-intro]");
  function endIntro() {
    if (!intro) return;
    intro.hidden = true;
    try { sessionStorage.setItem("ingersoll-intro", "1"); } catch (err) {}
  }
  if (intro) {
    var seen = false;
    try { seen = sessionStorage.getItem("ingersoll-intro") === "1"; } catch (err) {}
    if (seen || reduce) intro.hidden = true;
    else {
      var skip = intro.querySelector("[data-intro-skip]");
      if (skip) skip.addEventListener("click", endIntro);
      window.addEventListener("keydown", endIntro, { once: true });
      window.addEventListener("pointerdown", endIntro, { once: true });
      window.addEventListener("scroll", endIntro, { once: true, passive: true });
      window.setTimeout(endIntro, 1600);
    }
  }

  /* Mobile menu */
  var toggle = document.querySelector("[data-nav-toggle]");
  var panel = document.querySelector("[data-mobile-panel]");
  var closeBtn = document.querySelector("[data-nav-close]");
  var lastFocus = null;
  function openMenu() {
    if (!panel) return;
    lastFocus = document.activeElement;
    panel.classList.add("is-open");
    panel.hidden = false;
    toggle.setAttribute("aria-expanded", "true");
    document.body.style.overflow = "hidden";
    closeBtn.focus();
  }
  function closeMenu() {
    if (!panel) return;
    panel.classList.remove("is-open");
    panel.hidden = true;
    toggle.setAttribute("aria-expanded", "false");
    document.body.style.overflow = "";
    if (lastFocus) lastFocus.focus();
  }
  if (toggle && panel) {
    panel.hidden = true;
    toggle.addEventListener("click", openMenu);
    closeBtn.addEventListener("click", closeMenu);
    panel.addEventListener("keydown", function (e) {
      if (e.key !== "Tab") return;
      var nodes = panel.querySelectorAll("a, button");
      var list = Array.prototype.slice.call(nodes);
      if (!list.length) return;
      var first = list[0];
      var last = list[list.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && panel.classList.contains("is-open")) closeMenu();
    });
  }

  /* Scroll progress and back to top */
  var bar = document.querySelector("[data-progress]");
  var toTop = document.querySelector("[data-to-top]");
  function onScroll() {
    var max = document.documentElement.scrollHeight - window.innerHeight;
    var p = max > 0 ? window.scrollY / max : 0;
    if (bar) bar.style.width = (p * 100).toFixed(2) + "%";
    if (toTop) toTop.classList.toggle("is-on", window.scrollY > 500);
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
  if (toTop) {
    toTop.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
    });
  }

  /* Reveal */
  if (!reduce && "IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-in");
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.16 });
    document.querySelectorAll(".reveal, .rule-draw").forEach(function (el) {
      io.observe(el);
    });
  } else {
    document.querySelectorAll(".reveal, .rule-draw").forEach(function (el) {
      el.classList.add("is-in");
    });
  }

  /* FAQ: one open at a time */
  document.querySelectorAll(".faq").forEach(function (group) {
    group.querySelectorAll("details").forEach(function (item) {
      item.addEventListener("toggle", function () {
        if (!item.open) return;
        group.querySelectorAll("details").forEach(function (other) {
          if (other !== item) other.open = false;
        });
      });
    });
  });

  /* Gauge count-up: final value already in HTML */
  if (!reduce && "IntersectionObserver" in window) {
    var gio = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var el = entry.target;
        var end = parseInt(el.getAttribute("data-count"), 10);
        if (!end) return;
        var start = 0;
        var t0 = performance.now();
        function frame(now) {
          var p = Math.min(1, (now - t0) / 700);
          el.textContent = String(Math.round(start + (end - start) * p));
          if (p < 1) requestAnimationFrame(frame);
        }
        requestAnimationFrame(frame);
        gio.unobserve(el);
      });
    }, { threshold: 0.6 });
    document.querySelectorAll("[data-count]").forEach(function (el) {
      gio.observe(el);
    });
  }
})();
