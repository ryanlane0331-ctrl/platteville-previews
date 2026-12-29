(function () {
  "use strict";

  var engine = window.IngersollAnswerEngine;
  var root = document.querySelector("[data-chat]");
  if (!engine || !root) return;

  var launch = root.querySelector("[data-chat-launch]");
  var panel = root.querySelector("[data-chat-panel]");
  var log = root.querySelector("[data-chat-log]");
  var form = root.querySelector("[data-chat-form]");
  var input = root.querySelector("[data-chat-input]");
  var chips = root.querySelector("[data-chat-chips]");
  var closeBtn = root.querySelector("[data-chat-close]");
  var live = root.querySelector("[data-chat-live]");
  var prefix = root.getAttribute("data-prefix") || "";
  var STORE = "ingersoll-chat-v1";
  var state = { lastIntent: null, intake: null };
  var history = [];
  var usedChips = {};
  var lastFocus = null;
  var scrollY = 0;

  function load() {
    try {
      var raw = sessionStorage.getItem(STORE);
      if (!raw) return;
      var data = JSON.parse(raw);
      history = data.history || [];
      state = data.state || state;
      usedChips = data.usedChips || {};
    } catch (err) {
      history = [];
    }
  }

  function save() {
    try {
      sessionStorage.setItem(STORE, JSON.stringify({ history: history, state: state, usedChips: usedChips }));
    } catch (err) {}
  }

  function actionHtml(action) {
    if (!action) return "";
    if (action.type === "call") {
      return '<a href="' + engine.tel + '">' + engine.escapeHtml(action.label) + "</a>";
    }
    if (action.type === "page") {
      return '<a href="' + prefix + action.href + '">' + engine.escapeHtml(action.label) + "</a>";
    }
    if (action.type === "tool") {
      return '<a href="' + prefix + '#triage">' + engine.escapeHtml(action.label) + "</a>";
    }
    if (action.type === "form") {
      return '<button type="button" data-open-form data-prefill="' + engine.escapeHtml(JSON.stringify(action.prefill || state.prefill || {})) + '">' + engine.escapeHtml(action.label) + "</button>";
    }
    return "";
  }

  function renderHistory() {
    log.innerHTML = "";
    history.forEach(function (item) {
      var div = document.createElement("div");
      div.className = "bubble " + item.role;
      var p = document.createElement("p");
      p.textContent = item.text;
      div.appendChild(p);
      if (item.actions && item.actions.length) {
        var wrap = document.createElement("div");
        wrap.className = "actions";
        wrap.innerHTML = item.actions.map(actionHtml).join("");
        div.appendChild(wrap);
      }
      log.appendChild(div);
    });
    log.scrollTop = log.scrollHeight;
  }

  function add(role, text, actions) {
    history.push({ role: role, text: text, actions: actions || [] });
    save();
    renderHistory();
  }

  function greetIfNeeded() {
    if (history.length) return;
    add("bot", "Hi, I'm the Ingersoll Dispatch Assistant. I can help with plumbing, heating, cooling, water, wells, or an emergency. What is going on?");
  }

  function renderChips() {
    var list = [
      "No heat or furnace issue",
      "Water heater leaking",
      "Well pump or pressure drop",
      "Free in-home estimate"
    ];
    chips.innerHTML = "";
    list.forEach(function (label) {
      if (usedChips[label]) return;
      var btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = label;
      btn.addEventListener("click", function () {
        usedChips[label] = true;
        save();
        ask(label);
        renderChips();
      });
      chips.appendChild(btn);
    });
  }

  function ask(text) {
    add("user", text);
    var typing = document.createElement("div");
    typing.className = "typing";
    typing.textContent = "One moment...";
    log.appendChild(typing);
    window.setTimeout(function () {
      typing.remove();
      var result;
      try {
        result = engine.reply(text, state);
      } catch (err) {
        result = {
          text: "I could not answer that. Call 608-348-5555 or use the contact page.",
          actions: [{ type: "call", label: "Call 608-348-5555" }],
          state: state
        };
      }
      state = result.state || state;
      add("bot", result.text, result.actions);
      if (live) live.textContent = result.text;
    }, 420);
  }

  function openPanel() {
    lastFocus = document.activeElement;
    panel.classList.add("is-open");
    panel.hidden = false;
    launch.setAttribute("aria-expanded", "true");
    greetIfNeeded();
    renderHistory();
    renderChips();
    var coarse = window.matchMedia("(pointer: coarse)").matches;
    if (!coarse) input.focus();
    else closeBtn.focus();
  }

  function closePanel() {
    panel.classList.remove("is-open");
    panel.hidden = true;
    launch.setAttribute("aria-expanded", "false");
    if (lastFocus && lastFocus.focus) lastFocus.focus();
    else launch.focus();
  }

  launch.addEventListener("click", function () {
    if (panel.classList.contains("is-open")) closePanel();
    else openPanel();
  });
  document.querySelectorAll("[data-chat-from-menu]").forEach(function (link) {
    link.addEventListener("click", function (e) {
      e.preventDefault();
      var menuClose = document.querySelector("[data-nav-close]");
      if (menuClose) menuClose.click();
      launch.classList.remove("is-tucked");
      openPanel();
    });
  });
  closeBtn.addEventListener("click", closePanel);
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && panel.classList.contains("is-open")) closePanel();
  });
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var text = input.value.trim();
    if (!text) return;
    input.value = "";
    ask(text);
  });

  function syncLaunch() {
    var y = window.scrollY;
    var nearEnd = window.innerHeight + y > document.body.offsetHeight - 280;
    var phone = window.matchMedia("(max-width: 720px)").matches;
    var triage = document.querySelector("#triage");
    var overTriage = false;
    if (triage) {
      var box = triage.getBoundingClientRect();
      overTriage = box.top < window.innerHeight - 40 && box.bottom > 120;
    }
    if (phone && (overTriage || nearEnd)) launch.classList.add("is-tucked");
    else if (nearEnd) launch.classList.add("is-tucked");
    else launch.classList.remove("is-tucked");
    scrollY = y;
  }

  load();
  panel.hidden = true;
  if (window.matchMedia("(max-width: 720px)").matches) {
    launch.textContent = "";
    launch.insertAdjacentHTML("afterbegin", '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v11H8l-4 3V5z" fill="none" stroke="currentColor" stroke-width="1.8"/></svg> Chat');
  }
  syncLaunch();

  var ticking = false;
  window.addEventListener("scroll", function () {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(function () {
      syncLaunch();
      ticking = false;
    });
  }, { passive: true });
  window.addEventListener("hashchange", syncLaunch);
})();
