(function () {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function menu() {
    const btn = document.getElementById("menu-btn");
    const panel = document.getElementById("menu-panel");
    if (!btn || !panel) return;
    function open() {
      panel.classList.add("open");
      panel.hidden = false;
      btn.setAttribute("aria-expanded", "true");
      document.body.style.overflow = "hidden";
      const first = panel.querySelector("a");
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
      if (panel.classList.contains("open")) close(); else open();
    });
    panel.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape") close();
    });
  }

  function sweep() {
    const root = document.getElementById("inspection-sweep");
    if (!root) return;
    const handle = root.querySelector(".sweep-handle");
    function setFromEvent(ev) {
      const r = root.getBoundingClientRect();
      const x = (("touches" in ev ? ev.touches[0].clientX : ev.clientX) - r.left) / r.width;
      const pct = Math.max(6, Math.min(94, x * 100));
      root.style.setProperty("--sweep", pct + "%");
    }
    let dragging = false;
    handle.addEventListener("pointerdown", function (ev) {
      dragging = true;
      handle.setPointerCapture(ev.pointerId);
      setFromEvent(ev);
    });
    handle.addEventListener("pointermove", function (ev) { if (dragging) setFromEvent(ev); });
    handle.addEventListener("pointerup", function () { dragging = false; });
    root.addEventListener("pointerdown", function (ev) {
      if (ev.target === handle || handle.contains(ev.target)) return;
      setFromEvent(ev);
    });
    if (!reduce) {
      let t = 0;
      const id = window.setInterval(function () {
        if (dragging) return;
        t += 0.012;
        const pct = 42 + Math.sin(t) * 18;
        root.style.setProperty("--sweep", pct + "%");
      }, 40);
      handle.addEventListener("pointerdown", function () { window.clearInterval(id); }, { once: true });
    }
  }

  function faq() {
    document.querySelectorAll(".faq").forEach(function (group) {
      group.querySelectorAll("details").forEach(function (d) {
        d.addEventListener("toggle", function () {
          if (!d.open) return;
          group.querySelectorAll("details").forEach(function (other) { if (other !== d) other.open = false; });
        });
      });
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    menu();
    sweep();
    faq();
  });
})();
