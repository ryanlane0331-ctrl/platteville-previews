(function () {
  "use strict";

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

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

  document.querySelectorAll("[data-ledger]").forEach(function (ledger) {
    var rows = ledger.querySelectorAll(".ledger-row");
    var view = ledger.querySelector("[data-ledger-image]");
    var caption = ledger.querySelector("[data-ledger-caption]");
    function activate(row) {
      rows.forEach(function (item) {
        var on = item === row;
        item.classList.toggle("is-open", on);
        item.setAttribute("aria-expanded", on ? "true" : "false");
      });
      if (!view) return;
      var next = row.getAttribute("data-image");
      var alt = row.getAttribute("data-alt") || "";
      if (view.getAttribute("src") === next) return;
      if (reduce) {
        view.src = next;
        view.alt = alt;
        if (caption) caption.textContent = row.getAttribute("data-caption") || "";
        return;
      }
      view.classList.add("is-fading");
      window.setTimeout(function () {
        view.src = next;
        view.alt = alt;
        if (caption) caption.textContent = row.getAttribute("data-caption") || "";
        view.classList.remove("is-fading");
      }, 180);
    }
    rows.forEach(function (row) {
      row.addEventListener("click", function () { activate(row); });
      row.addEventListener("mouseenter", function () {
        if (window.matchMedia("(hover: hover)").matches) activate(row);
      });
    });
  });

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
})();
