(function () {
  const KEY = "kase-chat";
  const engine = window.KaseChatEngine;

  function $(sel) { return document.querySelector(sel); }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c];
    });
  }

  function load() {
    try { return JSON.parse(sessionStorage.getItem(KEY) || "null"); } catch (e) { return null; }
  }
  function save(data) { sessionStorage.setItem(KEY, JSON.stringify(data)); }

  function stateObj(store) {
    return store.engineState || { lastIntent: null, intake: null };
  }

  function renderActions(actions) {
    if (!actions || !actions.length) return "";
    return "<div class='chat-actions'>" + actions.map(function (a) {
      if (a.action === "form") return "<button type='button' data-chat-form='1'>" + escapeHtml(a.label) + "</button>";
      const href = a.href || "#";
      const extra = href.indexOf("http") === 0 ? " target='_blank' rel='noopener'" : "";
      return "<a href='" + escapeHtml(href) + "'" + extra + ">" + escapeHtml(a.label) + "</a>";
    }).join("") + "</div>";
  }

  function addBubble(log, role, text, actions) {
    const div = document.createElement("div");
    div.className = "bubble " + role;
    div.innerHTML = escapeHtml(text).replace(/\(608\) 778-7926/g, "(608)&nbsp;778&#8209;7926") + (role === "bot" ? renderActions(actions) : "");
    log.appendChild(div);
    log.scrollTop = log.scrollHeight;
  }

  function bindActions(log, store) {
    log.querySelectorAll("[data-chat-form]").forEach(function (btn) {
      btn.onclick = function () {
        const pre = store.engineState && store.engineState.prefill;
        if (window.KaseForm) window.KaseForm.open(null, pre);
      };
    });
  }

  function boot() {
    const launch = $("#chat-launch");
    const panel = $("#chat-panel");
    const log = $("#chat-log");
    const chips = $("#chat-chips");
    const form = $("#chat-form");
    const input = $("#chat-input");
    const typing = $("#chat-typing");
    const closeBtn = $("#chat-close");
    if (!launch || !panel || !engine) {
      if (log) log.innerHTML = "<p>Chat could not load. Call (608) 778-7926 or use the contact page.</p>";
      return;
    }

    let store = load() || { messages: [], usedChips: [], engineState: { lastIntent: null }, greeted: false };

    function persist() { save(store); }

    function showChips(list) {
      chips.innerHTML = "";
      (list || []).forEach(function (q) {
        if (store.usedChips.indexOf(q) !== -1) return;
        const b = document.createElement("button");
        b.type = "button";
        b.className = "chip";
        b.textContent = q;
        b.addEventListener("click", function () {
          store.usedChips.push(q);
          persist();
          send(q);
        });
        chips.appendChild(b);
      });
    }

    function replay() {
      log.innerHTML = "";
      store.messages.forEach(function (m) { addBubble(log, m.role, m.text, m.actions); });
      bindActions(log, store);
    }

    function greetIfNeeded() {
      if (store.greeted) {
        replay();
        showChips(["What are your hours?", "Do you repair hail damage?", "How much will it cost?", "Do you work with insurance?"]);
        return;
      }
      const g = engine.greet();
      store.greeted = true;
      store.messages.push({ role: "bot", text: g.text, actions: g.actions });
      persist();
      replay();
      showChips(g.chips);
    }

    function open() {
      panel.classList.add("open");
      panel.hidden = false;
      launch.setAttribute("aria-expanded", "true");
      greetIfNeeded();
      const coarse = window.matchMedia("(pointer: coarse)").matches;
      if (!coarse) input.focus();
      else closeBtn.focus();
    }
    function close() {
      panel.classList.remove("open");
      panel.hidden = true;
      launch.setAttribute("aria-expanded", "false");
      launch.focus();
    }

    function send(text) {
      const clean = String(text || "").trim();
      if (!clean) return;
      store.messages.push({ role: "user", text: clean });
      persist();
      addBubble(log, "user", clean);
      typing.hidden = false;
      typing.textContent = "Estimate desk is typing";
      const wait = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 80 : 420;
      window.setTimeout(function () {
        typing.hidden = true;
        let result;
        try {
          result = engine.reply(clean, store.engineState);
        } catch (e) {
          result = { text: "Chat had a problem. Call (608) 778-7926 or use the contact page.", actions: [{ label: "Contact", href: (window.KASE_BASE || "") + "contact/" }] };
        }
        if (result.prefill) store.engineState.prefill = result.prefill;
        store.messages.push({ role: "bot", text: result.text, actions: result.actions });
        persist();
        addBubble(log, "bot", result.text, result.actions);
        bindActions(log, store);
      }, wait);
    }

    launch.addEventListener("click", function () {
      if (panel.classList.contains("open")) close();
      else open();
    });
    closeBtn.addEventListener("click", close);
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      const v = input.value;
      input.value = "";
      send(v);
    });
    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape" && panel.classList.contains("open")) close();
    });

    let lastY = window.scrollY;
    window.addEventListener("scroll", function () {
      const y = window.scrollY;
      const down = y > lastY && y > 80;
      lastY = y;
      const footer = document.querySelector(".site-footer");
      const nearFoot = footer && footer.getBoundingClientRect().top < window.innerHeight - 40;
      if (window.matchMedia("(max-width: 1099px)").matches && (down || nearFoot) && !panel.classList.contains("open")) {
        launch.classList.add("tucked");
      } else {
        launch.classList.remove("tucked");
      }
    }, { passive: true });
  }

  document.addEventListener("DOMContentLoaded", boot);
})();
