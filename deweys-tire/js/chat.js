(function () {
  "use strict";

  var engine = window.DeweysAnswerEngine;
  var launch = document.getElementById("chat-launch");
  var panel = document.getElementById("chat-panel");
  if (!launch || !panel || !engine) return;

  var log = panel.querySelector(".chat-log");
  var chips = panel.querySelector(".chips");
  var form = panel.querySelector(".chat-form");
  var input = form.querySelector("input");
  var typing = panel.querySelector(".typing");
  var live = document.getElementById("chat-live");
  var storeKey = "deweys-chat";
  var state = { lastIntent: null, intake: { active: false } };
  var lastFocus = null;
  var prefix = document.body.getAttribute("data-root") || "";
  var greeting = "Hey, this is Dewey's Tire Counter. Tell me what you are driving, or ask about a flat, farm tires, hours, or after-hours help.";

  var CHIP_LIST = [
    "Flat tire right now",
    "Truck or SUV tires",
    "Farm or commercial tire",
    "Hours & Saturday service"
  ];

  function load() {
    try { return JSON.parse(sessionStorage.getItem(storeKey) || "[]"); } catch (e) { return []; }
  }
  function save(items) { sessionStorage.setItem(storeKey, JSON.stringify(items)); }

  function formHref(prefill) {
    var q = "";
    if (prefill) {
      q = "?name=" + encodeURIComponent(prefill.name || "") +
        "&phone=" + encodeURIComponent(prefill.phone || "") +
        "&vehicle=" + encodeURIComponent(prefill.vehicle || "") +
        "&problem=" + encodeURIComponent(prefill.problem || "");
    }
    var homeForm = document.getElementById("request-form");
    if (homeForm && !prefill) return "#request";
    if (homeForm && prefill) return q + "#request";
    return prefix + "visit/" + q + "#request";
  }

  function actionHtml(actions, prefill) {
    var html = "";
    (actions || []).forEach(function (a) {
      if (a === "call") html += '<a href="tel:6083485456">Call (608) 348-5456</a>';
      if (a === "after") html += '<a href="tel:6087780625">Call Duane (608) 778-0625</a>';
      if (a === "visit") html += '<a href="' + prefix + 'visit/">Hours and map</a>';
      if (a === "directions") html += '<a href="https://maps.google.com/?q=6934+Highway+81+West+Platteville+WI+53818" target="_blank" rel="noopener">Directions</a>';
      if (a === "tires") html += '<a href="' + prefix + 'tires/">Tires</a>';
      if (a === "flat") html += '<a href="' + prefix + 'flat-repair/">Flat repair</a>';
      if (a === "farm") html += '<a href="' + prefix + 'farm-heavy/">Farm and heavy</a>';
      if (a === "roadside") html += '<a href="' + prefix + 'roadside/">Roadside</a>';
      if (a === "reviews") html += '<a href="' + prefix + 'reviews/">Reviews</a>';
      if (a === "finder") html += '<a href="' + prefix + 'finder/">Open the finder</a>';
      if (a === "form") html += '<a href="' + formHref() + '">Tire inquiry</a>';
      if (a === "prefill" && prefill) html += '<a href="' + formHref(prefill) + '">Open filled form</a>';
    });
    return html ? '<div class="acts">' + html + "</div>" : "";
  }

  function addBubble(text, who, actions, prefill) {
    var div = document.createElement("div");
    div.className = "bubble" + (who === "me" ? " me" : "");
    div.innerHTML = engine.escapeHtml(text) + (who === "bot" ? actionHtml(actions, prefill) : "");
    log.appendChild(div);
    log.scrollTop = log.scrollHeight;
  }

  function renderHistory() {
    log.innerHTML = "";
    var items = load();
    if (!items.length) {
      addBubble(greeting, "bot", ["call", "finder"]);
      items = [{ who: "bot", text: greeting, actions: ["call", "finder"] }];
      save(items);
    } else {
      items.forEach(function (m) { addBubble(m.text, m.who, m.actions, m.prefill); });
    }
  }

  function renderChips() {
    var used = load().map(function (m) { return m.text; });
    chips.innerHTML = "";
    CHIP_LIST.forEach(function (q) {
      if (used.indexOf(q) !== -1) return;
      var b = document.createElement("button");
      b.type = "button";
      b.textContent = q;
      b.addEventListener("click", function () { ask(q); });
      chips.appendChild(b);
    });
  }

  function ask(text) {
    var items = load();
    items.push({ who: "me", text: text });
    save(items);
    addBubble(text, "me");
    renderChips();
    typing.hidden = false;
    typing.textContent = "One moment";
    setTimeout(function () {
      var res = engine.reply(text, state);
      state = res.state || state;
      typing.hidden = true;
      addBubble(res.text, "bot", res.actions, res.prefill);
      items = load();
      items.push({ who: "bot", text: res.text, actions: res.actions, prefill: res.prefill });
      save(items);
      if (live) live.textContent = res.text;
    }, 380);
  }

  function openChat() {
    lastFocus = document.activeElement;
    panel.classList.add("is-open");
    panel.hidden = false;
    launch.setAttribute("aria-expanded", "true");
    renderHistory();
    renderChips();
    if (window.matchMedia("(pointer: fine)").matches) input.focus();
    else panel.querySelector(".chat-close").focus();
  }
  function closeChat() {
    panel.classList.remove("is-open");
    panel.hidden = true;
    launch.setAttribute("aria-expanded", "false");
    if (lastFocus) lastFocus.focus();
    else launch.focus();
  }

  launch.addEventListener("click", function () {
    if (panel.classList.contains("is-open")) closeChat();
    else openChat();
  });
  panel.querySelector(".chat-close").addEventListener("click", closeChat);
  panel.addEventListener("keydown", function (e) {
    if (e.key === "Escape") closeChat();
  });
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var text = input.value.trim();
    if (!text) return;
    input.value = "";
    ask(text);
  });

  document.querySelectorAll("[data-open-chat]").forEach(function (btn) {
    btn.addEventListener("click", openChat);
  });
})();
