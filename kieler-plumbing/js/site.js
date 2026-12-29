(function () {
  "use strict";

  document.addEventListener("DOMContentLoaded", function () {
    var header = document.querySelector(".site-header");
    function onScroll() {
      var y = window.scrollY || 0;
      var homeHero = document.querySelector(".hero");
      if (header) header.classList.toggle("is-solid", !homeHero || y > 12);
      var ribbon = document.querySelector(".ribbon");
      var ribbonVisible = false;
      if (ribbon && !window.matchMedia("(max-width: 760px)").matches) {
        var ribbonBox = ribbon.getBoundingClientRect();
        ribbonVisible = ribbonBox.bottom > 0 && ribbonBox.top < window.innerHeight - 8;
      }
      document.body.classList.toggle("ribbon-in-view", ribbonVisible);
      parallax(y);
      updateStory();
    }

    var heroImg = document.querySelector(".hero-media img");
    var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    function parallax(y) {
      if (!heroImg || reduce) return;
      if (window.matchMedia("(max-width: 760px)").matches) {
        heroImg.style.transform = "none";
        return;
      }
      var shift = Math.max(-20, Math.min(20, y * 0.08));
      heroImg.style.transform = "translate3d(0," + shift + "px,0) scale(1.04)";
    }

    var chapters = Array.prototype.slice.call(document.querySelectorAll("[data-chapter]"));
    var photos = Array.prototype.slice.call(document.querySelectorAll("[data-story-photo]"));
    var rail = document.querySelector("[data-rail]");
    function updateStory() {
      if (!chapters.length || window.matchMedia("(max-width: 980px)").matches) return;
      var mid = window.innerHeight * 0.42;
      var active = 0;
      chapters.forEach(function (ch, i) {
        var rect = ch.getBoundingClientRect();
        if (rect.top < mid) active = i;
      });
      chapters.forEach(function (ch, i) { ch.classList.toggle("is-active", i === active); });
      photos.forEach(function (img, i) { img.classList.toggle("is-on", i === active); });
      if (rail) rail.style.height = ((active + 1) / chapters.length) * 100 + "%";
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    onScroll();

    var menuBtn = document.querySelector(".menu-btn");
    var panel = document.getElementById("mobile-panel");
    var closeBtn = panel && panel.querySelector(".mobile-close");
    var lastFocus = null;
    function openMenu() {
      lastFocus = document.activeElement;
      panel.hidden = false;
      document.body.style.overflow = "hidden";
      closeBtn.focus();
    }
    function closeMenu() {
      panel.hidden = true;
      document.body.style.overflow = "";
      if (lastFocus) lastFocus.focus();
    }
    if (menuBtn && panel) {
      menuBtn.addEventListener("click", openMenu);
      closeBtn.addEventListener("click", closeMenu);
      panel.querySelectorAll("a").forEach(function (a) {
        a.addEventListener("click", closeMenu);
      });
      panel.addEventListener("keydown", function (ev) {
        if (ev.key === "Escape") closeMenu();
      });
    }

    document.querySelectorAll(".faq").forEach(function (faq) {
      faq.addEventListener("toggle", function (ev) {
        var d = ev.target;
        if (d.tagName !== "DETAILS" || !d.open) return;
        faq.querySelectorAll("details").forEach(function (other) {
          if (other !== d) other.open = false;
        });
      }, true);
    });
  });
})();
