(function () {
  "use strict";
  var KEY = "kieler-request-draft";

  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  function setError(field, msg) {
    if (!field) return;
    var err = document.getElementById(field.id + "-error");
    if (err) err.textContent = msg || "";
    field.setAttribute("aria-invalid", msg ? "true" : "false");
  }

  function readForm(form) {
    var data = {};
    $all("input, select, textarea", form).forEach(function (el) {
      if (!el.name || el.name === "company_website") return;
      data[el.name] = el.value;
    });
    return data;
  }

  function fillForm(form, data) {
    if (!form || !data) return;
    Object.keys(data).forEach(function (k) {
      var el = form.elements[k];
      if (!el || data[k] == null) return;
      if (k === "service") {
        var value = Array.isArray(data.service) ? data.service[0] : data.service;
        var mapped = mapService(value);
        if (mapped) el.value = mapped;
        else if (value) el.value = value;
      } else {
        el.value = data[k];
      }
    });
  }

  function mapService(value) {
    var n = String(value || "").toLowerCase();
    if (!n) return "";
    if (n.indexOf("new plumbing") !== -1) return "New Plumbing";
    if (n.indexOf("plumb") !== -1 || n.indexOf("leak") !== -1) return "Plumbing Repair";
    if (n.indexOf("new hvac") !== -1 || n.indexOf("new heat") !== -1 || n.indexOf("new cool") !== -1 || n.indexOf("install") !== -1) return "New HVAC System";
    if (n.indexOf("heat") !== -1 || n.indexOf("cool") !== -1 || n.indexOf("furnace") !== -1 || n.indexOf("ac") !== -1) return "Heating or Cooling Repair";
    var options = ["New Plumbing", "Plumbing Repair", "New HVAC System", "Heating or Cooling Repair"];
    return options.indexOf(value) !== -1 ? value : "";
  }

  function saveDraft(form) {
    try { sessionStorage.setItem(KEY, JSON.stringify(readForm(form))); } catch (e) {}
  }

  function validate(form) {
    var ok = true;
    var name = form.elements.name;
    var phone = form.elements.phone;
    var town = form.elements.town;
    var message = form.elements.message;
    var service = form.elements.service;
    setError(name, ""); setError(phone, ""); setError(town, ""); setError(message, ""); setError(service, "");
    if (!name.value.trim()) { setError(name, "Please add your name."); ok = false; }
    var digits = phone.value.replace(/\D/g, "");
    if (digits.length < 10) { setError(phone, "Please add a phone number with area code."); ok = false; }
    if (!town.value.trim()) { setError(town, "Please add a town in Grant County."); ok = false; }
    if (!service || !service.value) { setError(service, "Please choose the kind of work."); ok = false; }
    if (!message.value.trim() || message.value.trim().length < 8) { setError(message, "Please add a short note about the work."); ok = false; }
    return ok;
  }

  function bindForm(form) {
    if (!form || form.dataset.bound) return;
    form.dataset.bound = "1";
    try {
      var draft = JSON.parse(sessionStorage.getItem(KEY) || "null");
      if (draft) fillForm(form, draft);
    } catch (e) {}
    var pending = sessionStorage.getItem("kieler-prefill");
    if (pending) {
      try { fillForm(form, JSON.parse(pending)); } catch (e) {}
      sessionStorage.removeItem("kieler-prefill");
    }
    form.addEventListener("input", function () { saveDraft(form); });
    form.addEventListener("change", function () { saveDraft(form); });
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var honey = form.elements.company_website;
      var status = form.querySelector("[data-form-status]");
      if (honey && honey.value) {
        if (status) status.textContent = "This is a preview. Nothing was sent.";
        return;
      }
      if (!validate(form)) {
        if (status) status.textContent = "Please fix the marked fields.";
        var bad = form.querySelector("[aria-invalid=true]");
        if (bad) bad.focus();
        return;
      }
      try { sessionStorage.removeItem(KEY); } catch (e) {}
      if (status) {
        status.textContent = "This is a preview. Nothing was sent. To reach the shop, call (608) 330-2485 or email kielerhvac@outlook.com.";
      }
      form.reset();
    });
  }

  function openRequest(prefill) {
    var home = document.querySelector("form[data-home-request]");
    if (home && prefill) {
      fillForm(home, prefill);
      saveDraft(home);
      var card = document.getElementById("request") || home;
      card.scrollIntoView({ behavior: "smooth", block: "start" });
      var first = home.elements.name;
      if (first) first.focus();
      return;
    }
    var dlg = document.getElementById("request-dialog");
    if (!dlg) {
      if (prefill) sessionStorage.setItem("kieler-prefill", JSON.stringify(prefill));
      var base = document.body.getAttribute("data-base") || "";
      location.href = base + "contact/";
      return;
    }
    var form = dlg.querySelector("form");
    if (prefill && form) fillForm(form, prefill);
    if (typeof dlg.showModal === "function") dlg.showModal();
    else dlg.setAttribute("open", "");
    var focusEl = dlg.querySelector("input, select, textarea");
    if (focusEl) focusEl.focus();
  }

  document.addEventListener("DOMContentLoaded", function () {
    $all("form[data-request-form]").forEach(bindForm);
    $all("[data-open-request]").forEach(function (btn) {
      btn.addEventListener("click", function (ev) {
        ev.preventDefault();
        var service = btn.getAttribute("data-service");
        openRequest(service ? { service: service, message: btn.getAttribute("data-note") || "" } : null);
      });
    });
    var dlg = document.getElementById("request-dialog");
    if (dlg) {
      dlg.addEventListener("click", function (ev) {
        if (ev.target === dlg) dlg.close();
      });
      var closer = dlg.querySelector("[data-close-dialog]");
      if (closer) closer.addEventListener("click", function () { dlg.close(); });
    }
  });

  window.KielerForm = { openRequest: openRequest, fillForm: fillForm };
})();
