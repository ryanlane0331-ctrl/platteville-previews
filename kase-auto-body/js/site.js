(function () {
  document.documentElement.classList.add("js");

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function intro() {
    const el = document.getElementById("intro");
    if (!el) return;
    if (sessionStorage.getItem("kase-intro") || reduce) {
      el.hidden = true;
      return;
    }
    function end() {
      el.hidden = true;
      sessionStorage.setItem("kase-intro", "1");
    }
    const t = window.setTimeout(end, 1400);
    function skip() {
      window.clearTimeout(t);
      end();
      window.removeEventListener("keydown", skip);
      window.removeEventListener("pointerdown", skip);
      window.removeEventListener("scroll", skip);
    }
    window.addEventListener("keydown", skip);
    window.addEventListener("pointerdown", skip);
    window.addEventListener("scroll", skip, { passive: true });
  }

  function menu() {
    const btn = document.getElementById("menu-btn");
    const panel = document.getElementById("menu-panel");
    if (!btn || !panel) return;
    const focusables = function () {
      return Array.from(panel.querySelectorAll("a, button"));
    };
    function open() {
      panel.classList.add("open");
      panel.hidden = false;
      btn.setAttribute("aria-expanded", "true");
      document.body.style.overflow = "hidden";
      const first = focusables()[0];
      if (first) first.focus();
    }
    function close() {
      panel.classList.remove("open");
      panel.hidden = true;
      btn.setAttribute("aria-expanded", "false");
      document.body.style.overflow = "";
      btn.focus();
    }
    btn.addEventListener("click", function () {
      if (panel.classList.contains("open")) close();
      else open();
    });
    panel.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape") close();
      if (ev.key !== "Tab") return;
      const list = focusables();
      if (!list.length) return;
      const first = list[0];
      const last = list[list.length - 1];
      if (ev.shiftKey && document.activeElement === first) {
        ev.preventDefault();
        last.focus();
      } else if (!ev.shiftKey && document.activeElement === last) {
        ev.preventDefault();
        first.focus();
      }
    });
  }

  function progress() {
    const bar = document.getElementById("scroll-progress");
    const topBtn = document.getElementById("to-top");
    function onScroll() {
      const h = document.documentElement;
      const max = h.scrollHeight - h.clientHeight;
      const p = max > 0 ? (h.scrollTop / max) * 100 : 0;
      if (bar) bar.style.width = p + "%";
      if (topBtn) topBtn.classList.toggle("show", h.scrollTop > 500);
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    if (topBtn) topBtn.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
    });
  }

  function reveals() {
    const items = document.querySelectorAll(".reveal");
    if (!items.length) return;
    if (reduce || !("IntersectionObserver" in window)) {
      items.forEach(function (el) { el.classList.add("in"); });
      return;
    }
    const io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add("in");
          io.unobserve(en.target);
        }
      });
    }, { threshold: 0.16 });
    items.forEach(function (el) { io.observe(el); });
    window.setTimeout(function () {
      items.forEach(function (el) { el.classList.add("in"); });
    }, 1800);
  }

  function faq() {
    document.querySelectorAll(".faq").forEach(function (group) {
      group.querySelectorAll("details").forEach(function (d) {
        d.addEventListener("toggle", function () {
          if (!d.open) return;
          group.querySelectorAll("details").forEach(function (other) {
            if (other !== d) other.open = false;
          });
        });
      });
    });
  }

  function magnetic() {
    if (reduce || !window.matchMedia("(pointer: fine)").matches) return;
    document.querySelectorAll(".btn.magnetic").forEach(function (btn) {
      btn.addEventListener("pointermove", function (ev) {
        const r = btn.getBoundingClientRect();
        const x = ev.clientX - r.left - r.width / 2;
        const y = ev.clientY - r.top - r.height / 2;
        btn.style.transform = "translate(" + x * 0.12 + "px," + y * 0.18 + "px)";
      });
      btn.addEventListener("pointerleave", function () { btn.style.transform = ""; });
    });
  }

  function heroSweep() {
    const hero = document.querySelector(".hero");
    const reflect = document.querySelector(".hero-reflect");
    if (!hero || !reflect || reduce) return;
    function onScroll() {
      const r = hero.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, 1 - r.bottom / (window.innerHeight + r.height)));
      reflect.style.setProperty("--sweep", (-30 + p * 70) + "%");
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  function canvasBoard() {
    const canvas = document.getElementById("dent-canvas");
    if (!canvas || reduce) return;
    const ctx = canvas.getContext("2d");
    let running = false;
    let raf = 0;
    function size() {
      const r = canvas.parentElement.getBoundingClientRect();
      canvas.width = Math.floor(r.width);
      canvas.height = Math.floor(r.height);
    }
    function draw(t) {
      if (!running) return;
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);
      ctx.strokeStyle = "rgba(247,251,255,0.35)";
      ctx.lineWidth = 1;
      for (let i = 0; i < 9; i++) {
        ctx.beginPath();
        const y = (h / 10) * (i + 1);
        for (let x = 0; x <= w; x += 8) {
          const bend = Math.sin((x + t * 0.04) * 0.02 + i) * 3;
          if (x === 0) ctx.moveTo(x, y + bend);
          else ctx.lineTo(x, y + bend);
        }
        ctx.stroke();
      }
      raf = requestAnimationFrame(draw);
    }
    const io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting && document.visibilityState === "visible") {
          running = true;
          size();
          raf = requestAnimationFrame(draw);
        } else {
          running = false;
          cancelAnimationFrame(raf);
        }
      });
    });
    io.observe(canvas.parentElement);
    document.addEventListener("visibilitychange", function () {
      if (document.visibilityState !== "visible") {
        running = false;
        cancelAnimationFrame(raf);
      }
    });
    window.addEventListener("resize", size);
  }

  document.addEventListener("DOMContentLoaded", function () {
    intro();
    menu();
    progress();
    reveals();
    faq();
    magnetic();
    canvasBoard();
    heroSweep();
  });
})();
