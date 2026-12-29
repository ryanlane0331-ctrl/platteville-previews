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
    var vehicle = "";
    var need = "";
    var cards = {
      pickup: {
        label: "Pickups & Heavy Duty",
        form: "Pickups & Heavy Duty",
        copy: "Truck and SUV tires, heavy-duty pickups, computer spin balancing, TPMS service and adjustments, tire rotations, and flat repairs."
      },
      passenger: {
        label: "Cars, SUVs, Campers & Trailers",
        form: "Cars, SUVs, Campers & Trailers",
        copy: "Passenger car, SUV, trailer, camper, motor home, ATV, and lawnmower tires with fast flat repairs and spin balancing."
      },
      farm: {
        label: "Farm, Ag & OTR Equipment",
        form: "Farm, Ag & OTR Equipment",
        copy: "Farm tires, farm implements, skidsteers, industrial and OTR tires, backed by dedicated Farm Tire Service."
      },
      commercial: {
        label: "Commercial & Dump Trucks",
        form: "Commercial & Dump Trucks",
        copy: "Commercial tires for semi tractor trailers and dump trucks built to keep working fleets on schedule."
      }
    };
    var needs = {
      new: "New Tires",
      flat: "Flat Tire Repair",
      care: "Spin Balance / TPMS / Rotation",
      road: "Mobile / Roadside Call"
    };
    var result = finder.querySelector(".finder-result");

    function render() {
      if (!vehicle) {
        result.innerHTML = '<p class="finder-hint">Choose a vehicle category, then what you need.</p>';
        return;
      }
      var card = cards[vehicle];
      if (!need) {
        result.innerHTML = "<p>" + card.copy + "</p><p class=\"finder-hint\">Pick what you need to see the right number to call.</p>";
        return;
      }
      var road = need === "road";
      var html = "<p>" + card.copy + "</p>";
      html += "<p>For " + needs[need].toLowerCase() + ", call the shop at <a href=\"tel:6083485456\">(608) 348-5456</a> during posted hours.</p>";
      if (road) {
        html += "<p><strong>After-Hours Mobile/Roadside: Call Duane <a href=\"tel:6087780625\">(608) 778-0625</a></strong></p>";
      }
      html += '<div class="actions">';
      html += '<a class="btn btn-call" href="' + (road ? "tel:6087780625" : "tel:6083485456") + '">' + (road ? "Call Duane (608) 778-0625" : "Call (608) 348-5456") + "</a>";
      var base = finder.getAttribute("data-visit") || "#request";
      var href = base + (base.indexOf("?") === -1 ? "?" : "&") + "vehicle=" + encodeURIComponent(card.form) + "&problem=" + encodeURIComponent(needs[need]);
      if (base.charAt(0) === "#") href = "?" + "vehicle=" + encodeURIComponent(card.form) + "&problem=" + encodeURIComponent(needs[need]) + "#request";
      else href = base + "?vehicle=" + encodeURIComponent(card.form) + "&problem=" + encodeURIComponent(needs[need]) + "#request";
      html += '<a class="btn btn-dark" href="' + href + '">Send Tire Inquiry</a>';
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
