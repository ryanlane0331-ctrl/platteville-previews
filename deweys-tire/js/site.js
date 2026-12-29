(function () {
  "use strict";

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.documentElement.classList.add("js");

  /* Intro */
  var intro = document.getElementById("intro");
  if (intro) {
    var seen = sessionStorage.getItem("deweys-intro") === "1";
    if (seen || reduce) {
      intro.hidden = true;
    } else {
      var endIntro = function () {
        intro.hidden = true;
        sessionStorage.setItem("deweys-intro", "1");
      };
      intro.querySelector("button").addEventListener("click", endIntro);
      window.addEventListener("keydown", endIntro, { once: true });
      window.addEventListener("pointerdown", endIntro, { once: true });
      window.addEventListener("scroll", endIntro, { once: true, passive: true });
      setTimeout(endIntro, 2200);
    }
  }

  /* Mobile menu */
  var menuBtn = document.getElementById("menu-btn");
  var panel = document.getElementById("mobile-panel");
  var lastFocus = null;
  function closeMenu() {
    if (!panel) return;
    panel.classList.remove("is-open");
    panel.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
    if (menuBtn) menuBtn.setAttribute("aria-expanded", "false");
    if (lastFocus) lastFocus.focus();
  }
  function openMenu() {
    lastFocus = document.activeElement;
    panel.classList.add("is-open");
    panel.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    menuBtn.setAttribute("aria-expanded", "true");
    var closeBtn = document.getElementById("menu-close");
    if (closeBtn) closeBtn.focus();
  }
  if (menuBtn && panel) {
    menuBtn.addEventListener("click", openMenu);
    document.getElementById("menu-close").addEventListener("click", closeMenu);
    panel.addEventListener("keydown", function (e) {
      if (e.key === "Escape") closeMenu();
      if (e.key !== "Tab") return;
      var focusables = panel.querySelectorAll("a, button");
      var first = focusables[0];
      var last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    });
  }

  /* Road pip + header */
  var pip = document.querySelector(".road-pip");
  var header = document.querySelector(".site-header");
  var toTop = document.querySelector(".to-top");
  function onScroll() {
    var max = document.documentElement.scrollHeight - window.innerHeight;
    var p = max > 0 ? window.scrollY / max : 0;
    if (pip) pip.style.left = (p * 100) + "%";
    if (header) header.classList.toggle("is-solid", window.scrollY > 8);
    if (toTop) toTop.classList.toggle("is-on", window.scrollY > 500);
    var launch = document.querySelector(".chat-launch");
    if (launch && window.innerWidth < 860) {
      launch.classList.toggle("is-tucked", window.scrollY > lastY + 8 && window.scrollY > 120);
    }
    lastY = window.scrollY;
  }
  var lastY = 0;
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
  if (toTop) toTop.addEventListener("click", function () { window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" }); });

  /* Mile rail */
  var rail = document.querySelector(".mile-rail");
  if (rail && "IntersectionObserver" in window) {
    var mileIo = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var mile = entry.target.getAttribute("data-mile");
        rail.querySelectorAll("span").forEach(function (s) {
          s.classList.toggle("is-on", s.getAttribute("data-mile") === mile);
        });
      });
    }, { threshold: 0.35 });
    document.querySelectorAll("[data-mile]").forEach(function (el) { mileIo.observe(el); });
  }

  /* Reveals */
  if (!reduce && "IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-in");
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08, rootMargin: "0px 0px -8% 0px" });
    document.querySelectorAll(".reveal").forEach(function (el) { io.observe(el); });
  } else {
    document.querySelectorAll(".reveal").forEach(function (el) { el.classList.add("is-in"); });
  }

  /* FAQ: one open at a time */
  document.querySelectorAll(".faq").forEach(function (group) {
    group.addEventListener("toggle", function (e) {
      if (e.target.tagName !== "DETAILS" || !e.target.open) return;
      group.querySelectorAll("details").forEach(function (d) {
        if (d !== e.target) d.open = false;
      });
    }, true);
  });

  /* Finder */
  var finder = document.getElementById("rolling-finder");
  if (finder) {
    var vehicle = "";
    var problem = "";
    var stepEls = finder.querySelectorAll("[data-step]");
    var result = finder.querySelector(".finder-result");
    var summaries = {
      "car|new": "Dewey's sells and mounts car tires. Call with the size on the sidewall if you can read it.",
      "car|flat": "Flat tire repair is a regular shop service. Call and tell them you have a flat.",
      "car|tpms": "We handle TPMS service and adjustments. Call the shop.",
      "car|balance": "We do computer spin balancing and tire rotations.",
      "car|road": "During shop hours call the shop. After hours mobile or roadside, call Duane.",
      "car|unsure": "Call the shop and describe what the car is doing. They can tell you the next step.",
      "truck|new": "Truck and SUV tires are part of the regular work. Call with the size if you have it.",
      "truck|flat": "They repair flats. Call the shop line, or Duane after hours if you need roadside help.",
      "truck|tpms": "We handle TPMS, including on larger trucks. Call to confirm we can see yours.",
      "truck|balance": "We balance and rotate tires.",
      "truck|road": "We offer roadside help. Shop hours: (608) 348-5456. After hours: Duane at (608) 778-0625.",
      "truck|unsure": "Call with the truck or SUV details and they can point you.",
      "trailer|new": "Trailer tires are on the list of things they will try to find. Call the shop.",
      "trailer|flat": "If a trailer tire is flat, call the shop. After hours roadside goes to Duane.",
      "trailer|tpms": "Ask the shop whether TPMS applies to that trailer. They can tell you on the phone.",
      "trailer|balance": "Ask the shop what tire care they can do on that trailer.",
      "trailer|road": "Call the shop during hours, or Duane after hours for roadside help.",
      "trailer|unsure": "Call and describe the trailer. They have said they will try to find the tire.",
      "farm|new": "Farm tires are a named service. Call with the tractor or implement.",
      "farm|flat": "Call the shop for a farm tire problem. After hours, Duane handles mobile or roadside calls.",
      "farm|tpms": "Ask the shop what they can check on that machine.",
      "farm|balance": "Ask the shop what tire care fits that farm equipment.",
      "farm|road": "We offer mobile and roadside help. Call the shop, or Duane after hours.",
      "farm|unsure": "Call with the tractor or implement details.",
      "skid|new": "Skid steer tires are on the list. Call the shop.",
      "skid|flat": "Call the shop for a skid steer tire problem.",
      "skid|tpms": "Ask the shop what applies to that machine.",
      "skid|balance": "Ask the shop what they can do for that skid steer.",
      "skid|road": "Call the shop or Duane after hours.",
      "skid|unsure": "Call and describe the skid steer.",
      "atv|new": "ATV tires are on the list. Call the shop.",
      "atv|flat": "Call the shop if an ATV tire is flat.",
      "atv|tpms": "Ask the shop what applies to that ATV.",
      "atv|balance": "Ask the shop what they can do.",
      "atv|road": "Call the shop or Duane after hours.",
      "atv|unsure": "Call and describe the ATV.",
      "semi|new": "Semi and dump truck tires are on the list. Call with the vehicle.",
      "semi|flat": "Call the shop for a semi or dump truck tire problem.",
      "semi|tpms": "Ask the shop what they can check.",
      "semi|balance": "Ask the shop what tire care they can do on that truck.",
      "semi|road": "We offer roadside help. Shop line during hours, Duane after hours.",
      "semi|unsure": "Call with the truck details.",
      "camper|new": "Campers and motor homes are on the list. Call the shop.",
      "camper|flat": "Call the shop for a camper or motor home flat.",
      "camper|tpms": "Ask the shop about TPMS on that vehicle.",
      "camper|balance": "Ask the shop about balancing or rotation.",
      "camper|road": "Call the shop during hours, or Duane after hours.",
      "camper|unsure": "Call and describe the camper or motor home.",
      "mower|new": "Lawn mower tires are on the list. Call the shop.",
      "mower|flat": "Call the shop if a mower tire is flat.",
      "mower|tpms": "Ask the shop what applies.",
      "mower|balance": "Ask the shop what they can do.",
      "mower|road": "Call the shop.",
      "mower|unsure": "Call and describe the mower."
    };

    function showStep(name) {
      stepEls.forEach(function (el) { el.hidden = el.getAttribute("data-step") !== name; });
      finder.querySelectorAll(".finder-steps span").forEach(function (s) {
        s.classList.toggle("is-on", s.getAttribute("data-label") === name);
      });
    }

    finder.querySelectorAll("[data-vehicle]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        vehicle = btn.getAttribute("data-vehicle");
        finder.querySelectorAll("[data-vehicle]").forEach(function (b) { b.setAttribute("aria-pressed", b === btn ? "true" : "false"); });
        showStep("problem");
      });
    });
    finder.querySelectorAll("[data-problem]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        problem = btn.getAttribute("data-problem");
        var key = vehicle + "|" + problem;
        var text = summaries[key] || "Call the shop and describe the vehicle and the problem.";
        var after = problem === "road";
        result.innerHTML = "<h3>Here is the next step</h3><p>" + text + "</p><p>Call for a quote. No prices online.</p>";
        var actions = document.createElement("div");
        actions.className = "actions";
        var call = document.createElement("a");
        call.className = "btn btn-call";
        call.href = after ? "tel:6087780625" : "tel:6083485456";
        call.textContent = after ? "Call Duane (608) 778-0625" : "Call (608) 348-5456";
        var form = document.createElement("a");
        form.className = "btn btn-blue";
        var base = finder.getAttribute("data-visit") || "visit/";
        form.href = base + "?vehicle=" + encodeURIComponent(vehicle) + "&problem=" + encodeURIComponent(problem) + "#request";
        form.textContent = "Prefill a request";
        actions.appendChild(call);
        actions.appendChild(form);
        result.appendChild(actions);
        showStep("result");
      });
    });
    finder.querySelector("[data-back]").addEventListener("click", function () {
      showStep(problem ? "problem" : "vehicle");
      if (finder.querySelector("[data-step='result']").hidden === false) showStep("problem");
    });
    finder.querySelector("[data-reset]").addEventListener("click", function () {
      vehicle = "";
      problem = "";
      showStep("vehicle");
    });
    showStep("vehicle");
  }

  /* Request form */
  var form = document.getElementById("request-form");
  if (form) {
    var draftKey = "deweys-request-draft";
    var params = new URLSearchParams(location.search);
    var vehicleMap = { car: "Car", truck: "Truck or SUV", trailer: "Trailer", farm: "Farm tractor or implement", skid: "Skid steer", atv: "ATV", semi: "Semi or dump truck", camper: "Camper or motor home", mower: "Lawn mower" };
    var problemMap = { new: "New tires", flat: "Flat or leak", tpms: "TPMS light", balance: "Balance or rotation", road: "Roadside or after hours", unsure: "Not sure" };
    try {
      var saved = JSON.parse(sessionStorage.getItem(draftKey) || "null");
      if (saved) {
        Object.keys(saved).forEach(function (k) {
          if (form.elements[k]) form.elements[k].value = saved[k];
        });
      }
    } catch (e) {}
    if (params.get("vehicle") && form.elements.vehicle) form.elements.vehicle.value = vehicleMap[params.get("vehicle")] || params.get("vehicle");
    if (params.get("problem") && form.elements.problem) form.elements.problem.value = problemMap[params.get("problem")] || params.get("problem");
    if (params.get("name") && form.elements.name) form.elements.name.value = params.get("name");
    if (params.get("phone") && form.elements.phone) form.elements.phone.value = params.get("phone");

    form.addEventListener("input", function () {
      var data = {};
      ["name", "phone", "email", "vehicle", "size", "problem", "day", "message"].forEach(function (k) {
        if (form.elements[k]) data[k] = form.elements[k].value;
      });
      sessionStorage.setItem(draftKey, JSON.stringify(data));
      suggestEmail();
    });

    function setError(id, msg) {
      var el = document.getElementById(id);
      if (el) el.textContent = msg || "";
    }
    function suggestEmail() {
      var email = form.elements.email;
      var box = document.getElementById("email-suggest");
      if (!email || !box) return;
      var v = email.value.trim();
      var m = v.match(/^(.*)@(gmial|gmal|gamil|yahooo|hotmial)\.com$/i);
      if (m) {
        var fix = { gmial: "gmail", gmal: "gmail", gamil: "gmail", yahooo: "yahoo", hotmial: "hotmail" }[m[2].toLowerCase()];
        box.innerHTML = "Did you mean <button type='button' id='email-fix'>" + m[1] + "@" + fix + ".com</button>?";
        document.getElementById("email-fix").addEventListener("click", function () {
          email.value = m[1] + "@" + fix + ".com";
          box.textContent = "";
        });
      } else box.textContent = "";
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var ok = true;
      setError("err-name", "");
      setError("err-phone", "");
      setError("err-vehicle", "");
      setError("err-problem", "");
      setError("err-email", "");
      if (form.elements.company && form.elements.company.value) return;
      if (!form.elements.name.value.trim()) { setError("err-name", "Enter your name."); ok = false; }
      var phone = form.elements.phone.value.replace(/\D/g, "");
      if (phone.length < 10) { setError("err-phone", "Enter a 10 digit phone number."); ok = false; }
      if (!form.elements.vehicle.value) { setError("err-vehicle", "Choose the vehicle or equipment."); ok = false; }
      if (!form.elements.problem.value) { setError("err-problem", "Choose what you need."); ok = false; }
      if (form.elements.email.value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.elements.email.value)) {
        setError("err-email", "Enter a valid email, or leave it blank.");
        ok = false;
      }
      var status = document.getElementById("form-status");
      if (!ok) {
        status.classList.remove("is-on");
        return;
      }
      status.classList.add("is-on");
      status.textContent = "This is a preview. Nothing was sent to Dewey's Tire Repair. Call (608) 348-5456 for real help.";
      sessionStorage.removeItem(draftKey);
    });
  }
})();
