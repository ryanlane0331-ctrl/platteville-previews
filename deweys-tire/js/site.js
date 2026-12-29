(function () {
  "use strict";

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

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

  document.querySelectorAll(".faq").forEach(function (group) {
    group.addEventListener("toggle", function (e) {
      if (e.target.tagName !== "DETAILS" || !e.target.open) return;
      group.querySelectorAll("details").forEach(function (d) {
        if (d !== e.target) d.open = false;
      });
    }, true);
  });

  var track = document.getElementById("bay-track");
  var stripe = document.querySelector(".stripe span");
  function updateStripe() {
    if (!track || !stripe) return;
    var max = track.scrollWidth - track.clientWidth;
    var p = max > 0 ? track.scrollLeft / max : 0;
    stripe.style.width = (25 + p * 75) + "%";
  }
  if (track) {
    track.addEventListener("scroll", updateStripe, { passive: true });
    updateStripe();
    var prev = document.getElementById("bay-prev");
    var next = document.getElementById("bay-next");
    function scrollBay(dir) {
      var card = track.querySelector(".bay-card");
      var amount = card ? card.getBoundingClientRect().width + 16 : track.clientWidth * 0.8;
      track.scrollBy({ left: dir * amount, behavior: reduce ? "auto" : "smooth" });
    }
    if (prev) prev.addEventListener("click", function () { scrollBay(-1); });
    if (next) next.addEventListener("click", function () { scrollBay(1); });
  }

  var finder = document.getElementById("rolling-finder");
  if (finder) {
    var vehicle = "pickup";
    var need = "flat";
    var cards = {
      pickup: { label: "Pickups", form: "Pickups" },
      passenger: { label: "Cars, SUVs, Campers & Trailers", form: "Cars, SUVs, Campers & Trailers" },
      farm: { label: "Farm, Ag & OTR Equipment", form: "Farm, Ag & OTR Equipment" },
      commercial: { label: "Commercial & Dump Trucks", form: "Commercial & Dump Trucks" }
    };
    var needs = {
      new: "New Tires",
      flat: "Flat Tire Repair",
      care: "Spin Balance / TPMS / Rotation",
      road: "Mobile / Roadside Call"
    };
    var sentences = {
      "pickup|new": "We sell and mount pickup tires. Call us with the size if you can read it on the sidewall.",
      "pickup|flat": "Yep, we fix pickup flats. Call us and tell us what you are driving.",
      "pickup|care": "We spin balance, service TPMS, and rotate pickup tires. Call us to set that up.",
      "pickup|road": "If the pickup cannot make it in, call the shop during posted hours.",
      "passenger|new": "We sell and mount tires for cars, SUVs, campers, and trailers. Call us with the size if you have it.",
      "passenger|flat": "Yep, we fix flats on cars, SUVs, campers, and trailers. Call us and tell us what you are driving.",
      "passenger|care": "We spin balance, service TPMS, and rotate these tires. Call us and we will tell you what we can do today.",
      "passenger|road": "If you cannot get the vehicle to the shop, call us during posted hours.",
      "farm|new": "We sell and mount farm, implement, skidsteer, industrial, and OTR tires. Call us with the machine.",
      "farm|flat": "Call us about a farm or equipment tire problem and tell us what you are running.",
      "farm|care": "Call us and tell us the machine. We will say what tire care we can do on it.",
      "farm|road": "If the equipment is stuck in the field, call the shop during posted hours.",
      "commercial|new": "We sell and mount commercial tires for semi tractor trailers and dump trucks. Call us with the truck.",
      "commercial|flat": "Call us about a semi or dump truck tire problem and tell us what you are driving.",
      "commercial|care": "Call us with the truck details and we will say what tire care we can do.",
      "commercial|road": "If the truck cannot make it in, call the shop during posted hours."
    };
    var result = finder.querySelector(".finder-result");

    function render() {
      var card = cards[vehicle];
      var road = need === "road";
      var html = "<h3>" + card.label + " · " + needs[need] + "</h3>";
      html += "<p>" + sentences[vehicle + "|" + need] + "</p>";
      if (road) {
        html += "<p>After hours, call Duane at <a href=\"tel:6087780625\">(608) 778-0625</a>.</p>";
      }
      var base = finder.getAttribute("data-visit") || "#request";
      var href;
      if (base.charAt(0) === "#") href = "?vehicle=" + encodeURIComponent(card.form) + "&problem=" + encodeURIComponent(needs[need]) + "#request";
      else href = base + "?vehicle=" + encodeURIComponent(card.form) + "&problem=" + encodeURIComponent(needs[need]) + "#request";
      html += '<div class="actions">';
      html += '<a class="btn btn-call" href="tel:6083485456">Call (608) 348-5456</a>';
      html += '<a class="btn btn-ghost" href="' + href + '">Ask about tires</a>';
      html += "</div>";
      result.innerHTML = html;
    }

    finder.querySelectorAll("[data-vehicle]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        vehicle = btn.getAttribute("data-vehicle");
        finder.querySelectorAll("[data-vehicle]").forEach(function (b) {
          b.setAttribute("aria-pressed", b === btn ? "true" : "false");
        });
        render();
      });
    });
    finder.querySelectorAll("[data-need]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        need = btn.getAttribute("data-need");
        finder.querySelectorAll("[data-need]").forEach(function (b) {
          b.setAttribute("aria-pressed", b === btn ? "true" : "false");
        });
        render();
      });
    });
    render();
  }

  var form = document.getElementById("request-form");
  if (form) {
    var draftKey = "deweys-request-draft";
    var params = new URLSearchParams(location.search);
    try {
      var saved = JSON.parse(sessionStorage.getItem(draftKey) || "null");
      if (saved) {
        Object.keys(saved).forEach(function (k) {
          if (form.elements[k]) form.elements[k].value = saved[k];
        });
      }
    } catch (e) {}
    if (params.get("vehicle") && form.elements.vehicle) form.elements.vehicle.value = params.get("vehicle");
    if (params.get("problem") && form.elements.problem) form.elements.problem.value = params.get("problem");
    if (params.get("name") && form.elements.name) form.elements.name.value = params.get("name");
    if (params.get("phone") && form.elements.phone) form.elements.phone.value = params.get("phone");
    if (params.get("size") && form.elements.size) form.elements.size.value = params.get("size");
    if (location.hash === "#request") {
      var target = document.getElementById("request");
      if (target) target.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    }

    form.addEventListener("input", function () {
      var data = {};
      ["name", "phone", "email", "vehicle", "size", "problem", "message"].forEach(function (k) {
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
      if (!form.elements.vehicle.value) { setError("err-vehicle", "Choose the vehicle category."); ok = false; }
      if (!form.elements.problem.value) { setError("err-problem", "Choose the service you need."); ok = false; }
      if (form.elements.email && form.elements.email.value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.elements.email.value)) {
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
