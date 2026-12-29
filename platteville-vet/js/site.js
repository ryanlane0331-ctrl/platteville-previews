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

  /* Door mode is handled with the planner switcher below. */

  /* No intro overlay in the v3 layout. */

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

  /* Two-door planner and showcase */
  var doorState = { door: "pet", reason: "Routine Checkup" };
  try {
    var savedDoor = sessionStorage.getItem("pvc-door");
    if (savedDoor === "farm" || savedDoor === "pet") doorState.door = savedDoor;
  } catch (e) {}

  function checklistFor(door, reason) {
    var items = door === "farm"
      ? ["Have the farm address and gate notes ready.", "Know the animal count.", "Leave the best callback number for our country vets."]
      : ["Bring a leash or carrier.", "Jot down recent appetite or behavior changes.", "Use the free lot at 945 East Mineral Street."];
    if (/urgent/i.test(reason)) items = items.concat(["Call (608) 349-6726 so we can hear what you are seeing."]);
    if (/new client/i.test(reason)) items = items.concat(["Tell us you are a new client when you call."]);
    return items;
  }

  function applyDoor(door) {
    doorState.door = door === "farm" ? "farm" : "pet";
    document.documentElement.setAttribute("data-door", doorState.door);
    try { sessionStorage.setItem("pvc-door", doorState.door); } catch (e) {}
    $all("[data-door-btn]").forEach(function (btn) {
      btn.setAttribute("aria-pressed", btn.getAttribute("data-door-btn") === doorState.door ? "true" : "false");
    });
    function swapImage(img, src, alt) {
      if (!img) return;
      if (img.getAttribute("src") === src) {
        img.alt = alt;
        return;
      }
      if (reduce) {
        img.src = src;
        img.alt = alt;
        return;
      }
      img.classList.add("is-swap");
      window.setTimeout(function () {
        img.src = src;
        img.alt = alt;
        img.classList.remove("is-swap");
      }, 180);
    }
    var pre = depth ? "../" : "";
    swapImage($("#tool-portrait"), pre + (doorState.door === "farm" ? "images/tool-farm-care.webp" : "images/tool-pet-care.webp"), doorState.door === "farm" ? "A calf and a horse" : "A golden retriever and a tabby cat");
    swapImage($("#showcase-image"), pre + (doorState.door === "farm" ? "images/service-dairy-calf.webp" : "images/service-cat-exam.webp"), doorState.door === "farm" ? "A dairy calf in a barn" : "An orange tabby cat on an exam table");
    var showTitle = $("#showcase-title");
    var showCopy = $("#showcase-copy");
    if (showTitle && showCopy) {
      if (doorState.door === "farm") {
        showTitle.textContent = "Out in the country where your animals live.";
        showCopy.textContent = "Large animal care across southwest Wisconsin happens out on the farm, with very young animals also welcome at the clinic when needed. Call (608) 349-6726 during weekday hours to coordinate with our large animal team.";
      } else {
        showTitle.textContent = "Patient care and clear explanations at 945 East Mineral Street.";
        showCopy.textContent = "From routine visits to urgent concerns, our veterinarians take time to explain what is happening so you leave feeling comfortable and informed. Clients praise our clean clinic, kind receptionists, and vets who remember their pets year after year.";
      }
    }
    renderChecklist();
    $all("select[name='animalType']").forEach(function (sel) {
      var current = sel.value;
      var petDefault = !current || current === "Dog" || current === "Cat" || current === "Other small pet";
      var farmDefault = !current || current === "Calf or young farm animal" || current === "Cattle or other large animal";
      if (doorState.door === "farm" && petDefault) sel.value = "Cattle or other large animal";
      if (doorState.door === "pet" && farmDefault) sel.value = "Dog";
    });
  }

  function renderChecklist() {
    var list = $("#prep-list");
    if (!list) return;
    list.innerHTML = checklistFor(doorState.door, doorState.reason).map(function (item) {
      return "<li>" + escapeText(item) + "</li>";
    }).join("");
    try {
      sessionStorage.setItem("pvc-prefill", JSON.stringify({
        animalType: doorState.door === "farm" ? "Cattle or other large animal" : "Dog",
        reason: doorState.reason,
        door: doorState.door
      }));
    } catch (e) {}
  }

  $all("[data-door-btn]").forEach(function (btn) {
    btn.addEventListener("click", function () { applyDoor(btn.getAttribute("data-door-btn")); });
  });
  $all("[data-door-link]").forEach(function (link) {
    link.addEventListener("click", function () { applyDoor(link.getAttribute("data-door-link")); });
  });
  $all("[data-reason]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      doorState.reason = btn.getAttribute("data-reason");
      $all("[data-reason]").forEach(function (b) { b.setAttribute("aria-pressed", "false"); });
      btn.setAttribute("aria-pressed", "true");
      renderChecklist();
    });
  });
  applyDoor(doorState.door);
  var firstReason = $("[data-reason]");
  if (firstReason) firstReason.setAttribute("aria-pressed", "true");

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
      if (form.animalType && form.animalType.required && !(form.animalType.value || "").trim()) fail("animalType", "Choose the animal type.");
      if (form.reason && !(form.reason.value || "").trim()) fail("reason", "Add a reason or a short note.");
      if (!ok) {
        if (status) {
          status.classList.add("is-on");
          status.textContent = "Please fix the highlighted fields.";
        }
        return;
      }
      if (status) {
        status.classList.add("is-on");
        status.textContent = "This is a preview. Nothing was sent. To reach reception, call (608) 349-6726.";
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
