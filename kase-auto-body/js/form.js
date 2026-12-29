(function () {
  const DRAFT = "kase-estimate-draft";

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.from((root || document).querySelectorAll(sel)); }

  function fields(form) {
    return {
      name: form.elements.namedItem("name"),
      phone: form.elements.namedItem("phone"),
      email: form.elements.namedItem("email"),
      vehicle: form.elements.namedItem("vehicle"),
      damage: form.elements.namedItem("damage"),
      insurance: form.elements.namedItem("insurance"),
      message: form.elements.namedItem("message"),
      panels: form.elements.namedItem("panels"),
      website: form.elements.namedItem("website")
    };
  }

  function setErr(form, name, msg) {
    const el = form.querySelector("[data-err='" + name + "']");
    if (el) el.textContent = msg || "";
    const input = form.elements.namedItem(name);
    if (input) input.setAttribute("aria-invalid", msg ? "true" : "false");
  }

  function validEmail(v) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
  }

  function suggestEmail(v) {
    const map = { "gmial.com": "gmail.com", "gamil.com": "gmail.com", "yahooo.com": "yahoo.com", "hotmial.com": "hotmail.com" };
    const parts = v.split("@");
    if (parts.length !== 2) return "";
    const fix = map[parts[1].toLowerCase()];
    return fix ? parts[0] + "@" + fix : "";
  }

  function saveDraft(form) {
    const data = {};
    ["name", "phone", "email", "vehicle", "damage", "insurance", "message", "panels"].forEach(function (k) {
      const el = form.elements.namedItem(k);
      if (el) data[k] = el.value;
    });
    sessionStorage.setItem(DRAFT, JSON.stringify(data));
  }

  function restoreDraft(form) {
    try {
      const data = JSON.parse(sessionStorage.getItem(DRAFT) || "{}");
      Object.keys(data).forEach(function (k) {
        const el = form.elements.namedItem(k);
        if (el && !el.value) el.value = data[k];
      });
    } catch (e) {}
  }

  function applyMap(form, extra) {
    const panels = form.elements.namedItem("panels");
    const message = form.elements.namedItem("message");
    let lines = extra;
    if (!lines && window.KaseHailMap) lines = window.KaseHailMap.summaryLines().join("\n");
    if (!lines) {
      try {
        const saved = JSON.parse(sessionStorage.getItem("kase-hail-map") || "null");
        if (saved && saved.panels) {
          lines = Object.keys(saved.panels).map(function (k) { return k + ": " + saved.panels[k]; }).join("\n");
          if (saved.cause) lines += "\nCause: " + saved.cause;
          if (saved.insurance) lines += "\nInsurance claim: " + saved.insurance;
        }
      } catch (e) {}
    }
    if (lines && panels) panels.value = lines;
    if (lines && message && message.value.indexOf(lines) === -1) {
      message.value = (message.value ? message.value + "\n\n" : "") + "Hail map summary:\n" + lines;
    }
    try {
      const saved = JSON.parse(sessionStorage.getItem("kase-hail-map") || "null");
      if (saved && saved.cause && form.elements.namedItem("damage") && !form.elements.namedItem("damage").value) {
        form.elements.namedItem("damage").value = saved.cause;
      }
      if (saved && saved.insurance && form.elements.namedItem("insurance")) {
        form.elements.namedItem("insurance").value = saved.insurance;
      }
    } catch (e) {}
  }

  function applyPrefill(form, data) {
    if (!data) return;
    if (data.name && form.elements.namedItem("name")) form.elements.namedItem("name").value = data.name;
    if (data.phone && form.elements.namedItem("phone")) form.elements.namedItem("phone").value = data.phone;
    if (data.vehicle && form.elements.namedItem("vehicle")) form.elements.namedItem("vehicle").value = data.vehicle;
    if (data.damage && form.elements.namedItem("damage")) form.elements.namedItem("damage").value = data.damage;
    if (data.insurance && form.elements.namedItem("insurance")) form.elements.namedItem("insurance").value = data.insurance;
  }

  function bindForm(form) {
    if (!form || form.dataset.bound) return;
    form.dataset.bound = "1";
    restoreDraft(form);
    applyMap(form);
    form.addEventListener("input", function () { saveDraft(form); });
    const email = form.elements.namedItem("email");
    if (email) {
      email.addEventListener("blur", function () {
        const hint = form.querySelector("[data-suggest]");
        const s = suggestEmail(email.value.trim());
        if (hint) hint.textContent = s ? "Did you mean " + s + "?" : "";
        if (hint && s) {
          hint.style.cursor = "pointer";
          hint.onclick = function () { email.value = s; hint.textContent = ""; saveDraft(form); };
        }
      });
    }
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      const f = fields(form);
      let ok = true;
      setErr(form, "name", "");
      setErr(form, "phone", "");
      setErr(form, "email", "");
      setErr(form, "vehicle", "");
      if (!f.name.value.trim()) { setErr(form, "name", "Enter your name."); ok = false; }
      if (!f.phone.value.trim() || f.phone.value.replace(/\D/g, "").length < 10) { setErr(form, "phone", "Enter a 10-digit phone number."); ok = false; }
      if (f.email.value.trim() && !validEmail(f.email.value.trim())) { setErr(form, "email", "Enter a valid email, or leave it blank."); ok = false; }
      if (!f.vehicle.value.trim()) { setErr(form, "vehicle", "Enter the year, make, and model."); ok = false; }
      if (f.website && f.website.value) { ok = false; }
      const status = form.querySelector(".form-status");
      if (!ok) {
        if (status) { status.classList.remove("show"); }
        return;
      }
      sessionStorage.removeItem(DRAFT);
      form.reset();
      if (status) {
        status.classList.add("show");
        status.textContent = "This is a preview, so nothing was sent. Call (608) 778-7926 to reach the shop.";
      }
    });
  }

  function open(extra, prefill) {
    const dlg = $("#estimate-dialog");
    const form = dlg ? dlg.querySelector("form") : $("#estimate-form");
    if (form) {
      bindForm(form);
      applyMap(form, extra);
      applyPrefill(form, prefill);
    }
    if (dlg && typeof dlg.showModal === "function") dlg.showModal();
    else if (form) form.scrollIntoView({ behavior: "smooth", block: "start" });
    const first = form && form.querySelector("input, select, textarea");
    if (first) first.focus();
  }

  document.addEventListener("DOMContentLoaded", function () {
    $all("form.estimate").forEach(bindForm);
    $all("[data-open-estimate]").forEach(function (btn) {
      btn.addEventListener("click", function (ev) {
        ev.preventDefault();
        open();
      });
    });
    const dlg = $("#estimate-dialog");
    if (dlg) {
      dlg.addEventListener("click", function (ev) {
        if (ev.target === dlg) dlg.close();
      });
      const close = dlg.querySelector("[data-close-dialog]");
      if (close) close.addEventListener("click", function () { dlg.close(); });
    }
  });

  window.KaseForm = { open: open, applyPrefill: applyPrefill };
})();
