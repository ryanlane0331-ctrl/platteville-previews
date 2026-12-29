(function () {
  "use strict";
  document.documentElement.classList.add("js");

  function seasonName() {
    var m = new Date().getMonth();
    if (m <= 1 || m === 11) return "winter";
    if (m <= 4) return "spring";
    if (m <= 7) return "summer";
    return "fall";
  }
  function seasonAngle() {
    var s = seasonName();
    return { winter: 0, spring: 90, summer: 180, fall: 270 }[s];
  }

  document.addEventListener("DOMContentLoaded", function () {
    var intro = document.getElementById("intro");
    if (intro) {
      var seen = false;
      try { seen = sessionStorage.getItem("kieler-intro") === "1"; } catch (e) {}
      var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      function endIntro() {
        intro.classList.add("is-gone");
        try { sessionStorage.setItem("kieler-intro", "1"); } catch (e) {}
      }
      if (seen || reduce) endIntro();
      else {
        var t = window.setTimeout(endIntro, 1600);
        function skip() { window.clearTimeout(t); endIntro(); }
        intro.addEventListener("click", skip);
        document.addEventListener("keydown", skip, { once: true });
        window.addEventListener("scroll", skip, { once: true, passive: true });
        var skipBtn = intro.querySelector(".intro-skip");
        if (skipBtn) skipBtn.addEventListener("click", skip);
      }
    }

    var header = document.querySelector(".site-header");
    var progress = document.querySelector(".progress");
    var toTop = document.querySelector(".to-top");
    var chatLaunch = document.getElementById("chat-launch");
    var mobileBar = document.getElementById("mobile-bar");
    function onScroll() {
      var y = window.scrollY || 0;
      var max = document.documentElement.scrollHeight - window.innerHeight;
      if (header) header.classList.toggle("is-solid", y > 8);
      if (progress) progress.style.width = (max > 0 ? (y / max) * 100 : 0) + "%";
      if (toTop) toTop.classList.toggle("is-show", y > 500);
      var phone = window.matchMedia("(max-width: 859px)").matches;
      var showBar = phone && y > window.innerHeight * 0.72;
      if (mobileBar) mobileBar.classList.toggle("is-show", showBar);
      if (chatLaunch) chatLaunch.classList.toggle("is-raised", showBar);
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    if (toTop) toTop.addEventListener("click", function () { window.scrollTo({ top: 0, behavior: "smooth" }); });

    var dial = document.querySelector(".season-dial");
    if (dial) {
      var needle = dial.querySelector(".needle");
      if (needle) needle.setAttribute("transform", "rotate(" + seasonAngle() + " 20 20)");
      dial.setAttribute("aria-label", "Current season: " + seasonName() + ". Open seasonal notes.");
      dial.addEventListener("click", function () {
        location.href = (document.body.getAttribute("data-base") || "") + "seasons/";
      });
    }
    document.querySelectorAll("[data-season-label]").forEach(function (el) {
      el.textContent = seasonName();
    });

    var menuBtn = document.querySelector(".menu-btn");
    var panel = document.getElementById("mobile-panel");
    var closeBtn = panel && panel.querySelector(".mobile-close");
    var lastFocus = null;
    function openMenu() {
      lastFocus = document.activeElement;
      panel.classList.add("is-open");
      panel.hidden = false;
      document.body.style.overflow = "hidden";
      closeBtn.focus();
    }
    function closeMenu() {
      panel.classList.remove("is-open");
      panel.hidden = true;
      document.body.style.overflow = "";
      if (lastFocus) lastFocus.focus();
    }
    if (menuBtn && panel) {
      menuBtn.addEventListener("click", openMenu);
      closeBtn.addEventListener("click", closeMenu);
      panel.addEventListener("keydown", function (ev) {
        if (ev.key === "Escape") closeMenu();
        if (ev.key !== "Tab") return;
        var f = panel.querySelectorAll("a, button");
        if (!f.length) return;
        var first = f[0], last = f[f.length - 1];
        if (ev.shiftKey && document.activeElement === first) { ev.preventDefault(); last.focus(); }
        else if (!ev.shiftKey && document.activeElement === last) { ev.preventDefault(); first.focus(); }
      });
    }

    var reveals = document.querySelectorAll(".reveal");
    function showAll() { reveals.forEach(function (el) { el.classList.add("is-in"); }); }
    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) {
            en.target.classList.add("is-in");
            io.unobserve(en.target);
          }
        });
      }, { threshold: 0.08, rootMargin: "0px 0px -4% 0px" });
      reveals.forEach(function (el) { io.observe(el); });
      window.setTimeout(showAll, 1800);
    } else {
      showAll();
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
