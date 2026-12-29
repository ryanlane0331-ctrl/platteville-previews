(function () {
  "use strict";
  var STORE = "kieler-chat";
  var panel, log, input, chips, launch, typingEl;
  var ctx = { last: null, intake: null, base: "" };
  var history = [];

  function basePath() {
    return document.body.getAttribute("data-base") || "";
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c];
    });
  }

  function save() {
    try { sessionStorage.setItem(STORE, JSON.stringify({ history: history, ctx: { last: ctx.last } })); } catch (e) {}
  }

  function load() {
    try {
      var raw = JSON.parse(sessionStorage.getItem(STORE) || "null");
      if (raw && raw.history) {
        history = raw.history;
        ctx.last = raw.ctx && raw.ctx.last;
      }
    } catch (e) {}
  }

  function addBubble(role, text, actions) {
    var div = document.createElement("div");
    div.className = "bubble " + role;
    div.innerHTML = escapeHtml(text).replace(/\n/g, "<br>").replace(/\(608\) 330-2485/g, '<span style="white-space:nowrap">(608) 330-2485</span>');
    if (actions && actions.length) {
      var row = document.createElement("div");
      row.className = "chat-actions";
      actions.forEach(function (a) {
        if (a.type === "form") {
          var b = document.createElement("button");
          b.type = "button";
          b.textContent = a.label;
          b.addEventListener("click", function () {
            if (window.KielerForm) window.KielerForm.openRequest(a.prefill || ctx.prefill);
          });
          row.appendChild(b);
        } else {
          var link = document.createElement("a");
          link.href = a.href;
          link.textContent = a.label;
          row.appendChild(link);
        }
      });
      div.appendChild(row);
    }
    log.appendChild(div);
    log.scrollTop = log.scrollHeight;
  }

  function renderHistory() {
    log.innerHTML = "";
    history.forEach(function (m) { addBubble(m.role, m.text, m.actions); });
  }

  var suggestions = [
    "Heating or cooling repair",
    "New HVAC system quote",
    "New plumbing or leak repair",
    "Focus on Energy info"
  ];

  function renderChips() {
    chips.innerHTML = "";
    var used = history.filter(function (m) { return m.role === "user"; }).map(function (m) { return m.text; });
    suggestions.forEach(function (q) {
      if (used.indexOf(q) !== -1) return;
      var b = document.createElement("button");
      b.type = "button";
      b.textContent = q;
      b.addEventListener("click", function () { send(q); });
      chips.appendChild(b);
    });
  }

  function greetIfNeeded() {
    if (history.length) return;
    history.push({
      role: "bot",
      text: "Hello. I can help with plumbing, heating, cooling, or a request for Platteville and Grant County. What do you need?",
      actions: [
        { type: "call", href: "tel:6083302485", label: "Call (608) 330-2485" },
        { type: "form", label: "Start a request" }
      ]
    });
    save();
  }

  function send(text) {
    var msg = String(text || "").trim();
    if (!msg) return;
    history.push({ role: "user", text: msg });
    renderHistory();
    renderChips();
    typingEl.hidden = false;
    var delay = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 420;
    window.setTimeout(function () {
      typingEl.hidden = true;
      var engine = window.KielerAnswerEngine;
      var result;
      if (!engine || typeof engine.reply !== "function") {
        result = { text: "The assistant could not load. Please call (608) 330-2485 or use the contact page.", actions: [{ type: "link", href: basePath() + "contact/", label: "Contact page" }] };
      } else {
        ctx.base = basePath();
        result = engine.reply(msg, ctx);
      }
      history.push({ role: "bot", text: result.text, actions: result.actions || [] });
      save();
      renderHistory();
    }, delay);
    input.value = "";
  }

  function openChat() {
    panel.classList.add("is-open");
    panel.hidden = false;
    launch.setAttribute("aria-expanded", "true");
    greetIfNeeded();
    renderHistory();
    renderChips();
    var coarse = window.matchMedia("(pointer: coarse)").matches;
    if (!coarse) input.focus();
    else panel.querySelector("[data-close-chat]").focus();
  }

  function closeChat() {
    panel.classList.remove("is-open");
    panel.hidden = true;
    launch.setAttribute("aria-expanded", "false");
    launch.focus();
  }

  document.addEventListener("DOMContentLoaded", function () {
    panel = document.getElementById("chat-panel");
    launch = document.getElementById("chat-launch");
    if (!panel || !launch) return;
    log = panel.querySelector("[data-chat-log]");
    input = panel.querySelector("[data-chat-input]");
    chips = panel.querySelector("[data-chat-chips]");
    typingEl = panel.querySelector("[data-typing]");
    ctx.base = basePath();
    load();
    launch.addEventListener("click", function () {
      if (panel.classList.contains("is-open")) closeChat();
      else openChat();
    });
    panel.querySelector("[data-close-chat]").addEventListener("click", closeChat);
    panel.querySelector("form").addEventListener("submit", function (ev) {
      ev.preventDefault();
      send(input.value);
    });
    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape" && !panel.hidden) closeChat();
    });
  });
})();
