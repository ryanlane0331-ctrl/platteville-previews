(function () {
  "use strict";

  var depth = Number(document.body.getAttribute("data-depth") || "0");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.documentElement.classList.add("js");

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function prefix(path) {
    if (!path || /^(https?:|tel:|mailto:|#)/.test(path)) return path;
    return (depth ? "../".repeat(depth) : "") + path;
  }

  /* Door mode */
  var door = "pet";
  try { door = sessionStorage.getItem("pvc-door") || "pet"; } catch (e) {}
  function setDoor(next) {
    door = next === "farm" ? "farm" : "pet";
    document.documentElement.setAttribute("data-door", door);
    try { sessionStorage.setItem("pvc-door", door); } catch (e) {}
    $all("[data-door-btn]").forEach(function (btn) {
      btn.setAttribute("aria-pressed", btn.getAttribute("data-door-btn") === door ? "true" : "false");
    });
  }
  setDoor(door);
  $all("[data-door-btn]").forEach(function (btn) {
    btn.addEventListener("click", function () { setDoor(btn.getAttribute("data-door-btn")); });
  });

  /* Intro */
  var intro = $("#intro");
  function endIntro() {
    if (!intro || intro.hidden) return;
    intro.classList.add("is-out");
    window.setTimeout(function () { intro.hidden = true; }, reduce ? 0 : 560);
    try { sessionStorage.setItem("pvc-intro", "1"); } catch (e) {}
  }
  if (intro) {
    var seen = false;
    try { seen = sessionStorage.getItem("pvc-intro") === "1"; } catch (e) {}
    if (seen || reduce) intro.hidden = true;
    else {
      window.setTimeout(endIntro, 1400);
      intro.addEventListener("click", endIntro);
      $("#intro-skip") && $("#intro-skip").addEventListener("click", function (ev) {
        ev.stopPropagation();
        endIntro();
      });
      window.addEventListener("keydown", endIntro, { once: true });
      window.addEventListener("scroll", endIntro, { once: true, passive: true });
    }
  }

  /* Header progress and sticky state */
  var header = $(".site-header");
  var bar = $(".progress span");
  var lastY = 0;
  function onScroll() {
    var y = window.scrollY || 0;
    var max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    if (bar) bar.style.width = Math.min(100, (y / max) * 100) + "%";
    if (header) header.classList.toggle("is-scrolled", y > 8);
    var topBtn = $(".to-top");
    if (topBtn) topBtn.classList.toggle("is-on", y > 500);
    var launch = $(".chat-launch");
    if (launch && window.innerWidth < 980) {
      var goingDown = y > lastY + 8;
      var nearEnd = y + window.innerHeight > document.documentElement.scrollHeight - 220;
      launch.classList.toggle("is-tucked", goingDown || nearEnd);
    }
    lastY = y;
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
  $(".to-top") && $(".to-top").addEventListener("click", function () {
    window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
  });

  /* Mobile menu */
  var menu = $("#mobile-nav");
  var menuBtn = $("#menu-btn");
  var lastFocus = null;
  function openMenu() {
    if (!menu) return;
    lastFocus = document.activeElement;
    menu.classList.add("is-open");
    menu.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    var closeBtn = $("#menu-close");
    closeBtn && closeBtn.focus();
  }
  function closeMenu() {
    if (!menu) return;
    menu.classList.remove("is-open");
    menu.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
    (menuBtn || lastFocus) && (menuBtn || lastFocus).focus();
  }
  menuBtn && menuBtn.addEventListener("click", openMenu);
  $("#menu-close") && $("#menu-close").addEventListener("click", closeMenu);
  menu && menu.addEventListener("keydown", function (ev) {
    if (ev.key === "Escape") closeMenu();
    if (ev.key !== "Tab") return;
    var focusable = $all("a, button", menu).filter(function (el) { return !el.disabled; });
    if (!focusable.length) return;
    var first = focusable[0];
    var last = focusable[focusable.length - 1];
    if (ev.shiftKey && document.activeElement === first) { ev.preventDefault(); last.focus(); }
    else if (!ev.shiftKey && document.activeElement === last) { ev.preventDefault(); first.focus(); }
  });

  /* Reveals */
  if (!reduce && "IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-in");
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    $all(".reveal").forEach(function (el) { io.observe(el); });
  } else {
    $all(".reveal").forEach(function (el) { el.classList.add("is-in"); });
  }

  /* Count up */
  $all("[data-count]").forEach(function (el) {
    var finalVal = el.getAttribute("data-count");
    el.textContent = finalVal;
  });

  /* FAQ: one open at a time */
  $all(".faq").forEach(function (group) {
    group.addEventListener("toggle", function (ev) {
      var d = ev.target;
      if (d.tagName !== "DETAILS" || !d.open) return;
      $all("details", group).forEach(function (other) {
        if (other !== d) other.open = false;
      });
    }, true);
  });

  /* Vestibule doors open as the page scrolls */
  var vestibule = $("#vestibule");
  if (vestibule && !reduce) {
    window.addEventListener("scroll", function () {
      var rect = vestibule.getBoundingClientRect();
      var span = Math.max(1, vestibule.offsetHeight);
      var open = Math.min(1, Math.max(0, -rect.top / span));
      vestibule.style.setProperty("--open", open.toFixed(3));
    }, { passive: true });
  }

  /* Quiet canvas */
  var canvas = $("#chart-canvas");
  if (canvas && !reduce) {
    var ctx = canvas.getContext("2d");
    var running = true;
    function size() {
      canvas.width = canvas.clientWidth * devicePixelRatio;
      canvas.height = canvas.clientHeight * devicePixelRatio;
    }
    size();
    window.addEventListener("resize", size);
    var t = 0;
    function draw() {
      if (!running) return;
      t += 0.015;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.strokeStyle = "rgba(27,103,136,0.35)";
      ctx.lineWidth = 1 * devicePixelRatio;
      var mid = canvas.height * 0.55;
      ctx.beginPath();
      for (var x = 0; x < canvas.width; x += 4) {
        var y = mid + Math.sin(x * 0.02 + t) * 8 * devicePixelRatio;
        if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
      requestAnimationFrame(draw);
    }
    var vis = new IntersectionObserver(function (entries) {
      running = entries[0].isIntersecting && document.visibilityState === "visible";
      if (running) draw();
    });
    vis.observe(canvas);
    document.addEventListener("visibilitychange", function () {
      running = document.visibilityState === "visible";
      if (running) draw();
    });
  }

  /* Planner */
  var planner = $("#planner");
  if (planner) {
    var state = { step: 1, patient: "", reason: "" };
    var stepEls = $all("[data-step]", planner);
    function showStep(n) {
      state.step = n;
      stepEls.forEach(function (el) {
        el.hidden = Number(el.getAttribute("data-step")) !== n;
      });
      $all(".steps span", planner).forEach(function (el, i) {
        el.classList.toggle("is-on", i === n - 1);
      });
    }
    $all("[data-patient]", planner).forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.patient = btn.getAttribute("data-patient");
        $all("[data-patient]", planner).forEach(function (b) { b.setAttribute("aria-pressed", "false"); });
        btn.setAttribute("aria-pressed", "true");
        showStep(2);
      });
    });
    $all("[data-reason]", planner).forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.reason = btn.getAttribute("data-reason");
        $all("[data-reason]", planner).forEach(function (b) { b.setAttribute("aria-pressed", "false"); });
        btn.setAttribute("aria-pressed", "true");
        renderResult();
        showStep(3);
      });
    });
    function plannerBack() {
      showStep(state.step === 3 ? 2 : 1);
    }
    $("#planner-back") && $("#planner-back").addEventListener("click", plannerBack);
    $("#planner-back-2") && $("#planner-back-2").addEventListener("click", plannerBack);
    function renderResult() {
      var farmish = /calf|cattle|large|horse|farm/i.test(state.patient) || /farm/i.test(state.reason);
      var urgent = /sick|injured/i.test(state.reason);
      var where = farmish
        ? "Call us to arrange this visit. Large animal care is often done on the farm, and we will tell you whether to bring a young animal in."
        : "Call us to arrange a visit at the clinic on East Mineral Street.";
      var ready = "Have the animal type, name, age if you know it, and a short description of why you are calling.";
      var html = "<div class='chart-card'><p class='eyebrow'>Visit card</p><h3>" + escapeText(state.patient) + "</h3><p>" + escapeText(state.reason) + "</p></div>" +
        "<div class='chart-card'><h3>What to do next</h3>" +
        "<p>" + where + "</p>" +
        "<p>" + ready + "</p>" +
        "<p>We are open Monday through Friday, 8 AM to 5 PM. We are closed on weekends.</p>" +
        (urgent ? "<p>This planner cannot assess symptoms. Call us. If you cannot reach us and the animal is in distress, contact the nearest emergency veterinary service.</p>" : "") +
        "<p>This is general guidance only. It is not a diagnosis.</p></div>";
      $("#planner-result").innerHTML = html;
      $("#planner-result").classList.add("is-on");
      try {
        sessionStorage.setItem("pvc-prefill", JSON.stringify({
          animalType: state.patient,
          reason: state.reason
        }));
      } catch (e) {}
    }
    showStep(1);
  }

  function escapeText(str) {
    return String(str || "").replace(/[&<>"']/g, function (c) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c];
    });
  }

  /* Forms */
  var EMAIL_DOMAINS = ["gmail.com", "yahoo.com", "hotmail.com", "outlook.com", "icloud.com"];
  function suggestEmail(value) {
    var parts = value.split("@");
    if (parts.length !== 2) return "";
    var domain = parts[1].toLowerCase();
    var best = "";
    var bestD = 99;
    EMAIL_DOMAINS.forEach(function (d) {
      var dist = levenshtein(domain, d);
      if (dist > 0 && dist < bestD && dist <= 2) { bestD = dist; best = d; }
    });
    return best ? parts[0] + "@" + best : "";
  }
  function levenshtein(a, b) {
    var prev = [], i, j;
    for (j = 0; j <= b.length; j++) prev[j] = j;
    for (i = 1; i <= a.length; i++) {
      var cur = [i];
      for (j = 1; j <= b.length; j++) {
        cur[j] = Math.min(cur[j - 1] + 1, prev[j] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      }
      prev = cur;
    }
    return prev[b.length];
  }

  function bindForm(form) {
    var status = $(".form-status", form);
    var draftKey = "pvc-draft-" + (form.getAttribute("data-form-id") || "request");
    try {
      var draft = JSON.parse(sessionStorage.getItem(draftKey) || "null");
      if (draft) {
        Object.keys(draft).forEach(function (name) {
          var field = form.elements[name];
          if (field && field.type !== "checkbox") field.value = draft[name];
          if (field && field.type === "checkbox") field.checked = !!draft[name];
        });
      }
      var pre = JSON.parse(sessionStorage.getItem("pvc-prefill") || "null");
      if (pre) {
        if (pre.animalType && form.elements.animalType && !form.elements.animalType.value) form.elements.animalType.value = pre.animalType;
        if (pre.animalName && form.elements.animalName && !form.elements.animalName.value) form.elements.animalName.value = pre.animalName;
        if (pre.reason && form.elements.reason && !form.elements.reason.value) form.elements.reason.value = pre.reason;
      }
    } catch (e) {}

    form.addEventListener("input", function () {
      var data = {};
      Array.prototype.forEach.call(form.elements, function (el) {
        if (!el.name || el.name === "company") return;
        data[el.name] = el.type === "checkbox" ? el.checked : el.value;
      });
      try { sessionStorage.setItem(draftKey, JSON.stringify(data)); } catch (e) {}
    });

    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var ok = true;
      $all("[data-error-for]", form).forEach(function (el) { el.textContent = ""; });
      function fail(name, msg) {
        ok = false;
        var box = form.querySelector('[data-error-for="' + name + '"]');
        if (box) box.textContent = msg;
      }
      if (form.company && form.company.value) return;
      var name = (form.ownerName.value || "").trim();
      var phone = (form.phone.value || "").trim();
      var email = (form.email.value || "").trim();
      if (name.length < 2) fail("ownerName", "Enter your name.");
      if (!/^[0-9+().\-\s]{7,}$/.test(phone)) fail("phone", "Enter a phone number the clinic could use.");
      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fail("email", "Enter a valid email, or leave it blank.");
      if (email) {
        var sug = suggestEmail(email);
        var hint = form.querySelector("[data-email-hint]");
        if (hint) hint.textContent = sug ? "Did you mean " + sug + "?" : "";
      }
      if (!(form.animalType.value || "").trim()) fail("animalType", "Choose the animal type.");
      if (!(form.reason.value || "").trim()) fail("reason", "Choose a reason for the visit.");
      if (!ok) {
        if (status) {
          status.classList.add("is-on");
          status.textContent = "Please fix the highlighted fields.";
        }
        return;
      }
      if (status) {
        status.classList.add("is-on");
        status.textContent = "This is a preview. Nothing was sent. To request a real visit, call (608) 349-6726.";
      }
      try { sessionStorage.removeItem(draftKey); } catch (e) {}
    });
  }
  $all("form[data-request-form]").forEach(bindForm);

  /* Request dialog */
  var backdrop = $("#request-dialog");
  function openDialog() {
    if (!backdrop) return;
    lastFocus = document.activeElement;
    backdrop.classList.add("is-open");
    backdrop.setAttribute("aria-hidden", "false");
    var first = backdrop.querySelector("input, button, select");
    first && first.focus();
  }
  function closeDialog() {
    if (!backdrop) return;
    backdrop.classList.remove("is-open");
    backdrop.setAttribute("aria-hidden", "true");
    lastFocus && lastFocus.focus();
  }
  $all("[data-open-request]").forEach(function (btn) {
    btn.addEventListener("click", function (ev) {
      ev.preventDefault();
      openDialog();
    });
  });
  $("#dialog-close") && $("#dialog-close").addEventListener("click", closeDialog);
  backdrop && backdrop.addEventListener("click", function (ev) {
    if (ev.target === backdrop) closeDialog();
  });

  /* Chat */
  var engine = window.PVCAnswerEngine;
  var panel = $("#chat-panel");
  var launch = $("#chat-launch");
  var log = $("#chat-log");
  var chips = $("#chat-chips");
  var live = $("#chat-live");
  var chatState = { depth: depth };
  var chatFocus = null;

  function saveChat(payload) {
    try { sessionStorage.setItem("pvc-chat", JSON.stringify(payload)); } catch (e) {}
  }
  function loadChat() {
    try { return JSON.parse(sessionStorage.getItem("pvc-chat") || "null"); } catch (e) { return null; }
  }
  function addMsg(role, text, acts) {
    var div = document.createElement("div");
    div.className = "msg " + role;
    var p = document.createElement("p");
    p.textContent = text;
    div.appendChild(p);
    if (acts && acts.length) {
      var row = document.createElement("div");
      row.className = "msg-actions";
      acts.forEach(function (a) {
        var el;
        if (a.type === "form") {
          el = document.createElement("button");
          el.type = "button";
          el.textContent = a.label;
          el.addEventListener("click", openDialog);
        } else {
          el = document.createElement("a");
          el.href = a.href;
          el.textContent = a.label;
          if (a.type === "ext") { el.target = "_blank"; el.rel = "noopener noreferrer"; }
        }
        row.appendChild(el);
      });
      div.appendChild(row);
    }
    log.appendChild(div);
    log.scrollTop = log.scrollHeight;
  }
  function renderChips(used) {
    if (!chips || !engine) return;
    chips.innerHTML = "";
    engine.suggestions.forEach(function (q) {
      if (used && used.indexOf(q) !== -1) return;
      var b = document.createElement("button");
      b.type = "button";
      b.textContent = q;
      b.addEventListener("click", function () { sendChat(q); });
      chips.appendChild(b);
    });
  }
  function bootChat() {
    if (!engine || !log) {
      if (log) addMsg("bot", "Chat could not load. Please use the contact page or call (608) 349-6726.");
      return;
    }
    var saved = loadChat();
    log.innerHTML = "";
    if (saved && saved.history && saved.history.length) {
      chatState = saved.state || chatState;
      chatState.depth = depth;
      saved.history.forEach(function (m) { addMsg(m.role, m.text, m.actions); });
      renderChips(saved.used || []);
    } else {
      var g = engine.greeting(depth);
      addMsg("bot", g.text, g.actions);
      saveChat({ history: [{ role: "bot", text: g.text, actions: g.actions }], state: chatState, used: [] });
      renderChips([]);
    }
  }
  function currentHistory() {
    var saved = loadChat();
    return (saved && saved.history) || [];
  }
  function sendChat(text) {
    if (!engine) return;
    var clean = String(text || "").trim();
    if (!clean) return;
    addMsg("user", clean);
    var chatHistory = currentHistory();
    if (!Array.isArray(chatHistory)) chatHistory = [];
    chatHistory.push({ role: "user", text: clean });
    var typing = document.createElement("div");
    typing.className = "typing";
    typing.textContent = "Front desk is typing";
    log.appendChild(typing);
    window.setTimeout(function () {
      typing.remove();
      var result = engine.reply(clean, chatState);
      chatState = result.state || chatState;
      addMsg("bot", result.text, result.actions);
      chatHistory.push({ role: "bot", text: result.text, actions: result.actions });
      var saved = loadChat() || {};
      var used = saved.used || [];
      if (engine.suggestions.indexOf(clean) !== -1 && used.indexOf(clean) === -1) used.push(clean);
      saveChat({ history: chatHistory, state: chatState, used: used });
      renderChips(used);
      if (live) live.textContent = result.text;
    }, reduce ? 0 : 450);
  }
  function openChat() {
    if (!panel) return;
    chatFocus = document.activeElement;
    panel.classList.add("is-open");
    panel.setAttribute("aria-hidden", "false");
    launch && launch.setAttribute("aria-expanded", "true");
    var input = $("#chat-input");
    if (input && window.matchMedia("(pointer: fine)").matches) input.focus();
    else $("#chat-close") && $("#chat-close").focus();
  }
  function closeChat() {
    if (!panel) return;
    panel.classList.remove("is-open");
    panel.setAttribute("aria-hidden", "true");
    launch && launch.setAttribute("aria-expanded", "false");
    (launch || chatFocus) && (launch || chatFocus).focus();
  }
  launch && launch.addEventListener("click", function () {
    if (panel.classList.contains("is-open")) closeChat(); else openChat();
  });
  $("#chat-close") && $("#chat-close").addEventListener("click", closeChat);
  $("#chat-form") && $("#chat-form").addEventListener("submit", function (ev) {
    ev.preventDefault();
    var input = $("#chat-input");
    sendChat(input.value);
    input.value = "";
  });
  document.addEventListener("keydown", function (ev) {
    if (ev.key === "Escape") {
      if (panel && panel.classList.contains("is-open")) closeChat();
      if (backdrop && backdrop.classList.contains("is-open")) closeDialog();
      if (menu && menu.classList.contains("is-open")) closeMenu();
    }
  });
  bootChat();
})();
