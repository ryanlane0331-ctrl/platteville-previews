(function () {
  "use strict";
  var KEY = "kieler-request-draft";

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  function suggestEmail(value) {
    var parts = value.split("@");
    if (parts.length !== 2) return "";
    var domain = parts[1].toLowerCase();
    var known = ["gmail.com", "yahoo.com", "outlook.com", "hotmail.com", "icloud.com"];
    var best = "", dist = 99;
    known.forEach(function (d) {
      var n = levenshtein(domain, d);
      if (n > 0 && n < dist && n <= 2) { dist = n; best = d; }
    });
    return best ? parts[0] + "@" + best : "";
  }
  function levenshtein(a, b) {
    var m = [], i, j;
    for (i = 0; i <= b.length; i++) m[i] = [i];
    for (j = 0; j <= a.length; j++) m[0][j] = j;
    for (i = 1; i <= b.length; i++) {
      for (j = 1; j <= a.length; j++) {
        m[i][j] = b[i - 1] === a[j - 1] ? m[i - 1][j - 1] : Math.min(m[i - 1][j - 1] + 1, m[i][j - 1] + 1, m[i - 1][j] + 1);
      }
    }
    return m[b.length][a.length];
  }

  function setError(field, msg) {
    var err = document.getElementById(field.id + "-error");
    if (!err) return;
    err.textContent = msg || "";
    field.setAttribute("aria-invalid", msg ? "true" : "false");
  }

  function readForm(form) {
    var data = {};
    $all("input, select, textarea", form).forEach(function (el) {
      if (!el.name || el.name === "company_website") return;
      if (el.type === "checkbox") {
        if (el.name === "service") {
          data.service = data.service || [];
          if (el.checked) data.service.push(el.value);
        } else data[el.name] = el.checked;
      } else data[el.name] = el.value;
    });
    return data;
  }

  function fillForm(form, data) {
    if (!data) return;
    Object.keys(data).forEach(function (k) {
      var els = $all("[name='" + k + "']", form);
      els.forEach(function (el) {
        if (el.type === "checkbox") {
          if (k === "service" && Array.isArray(data.service)) el.checked = data.service.indexOf(el.value) !== -1;
          else el.checked = !!data[k];
        } else if (data[k] != null) el.value = data[k];
      });
    });
  }

  function saveDraft(form) {
    try { sessionStorage.setItem(KEY, JSON.stringify(readForm(form))); } catch (e) {}
  }

  function validate(form) {
    var ok = true;
    var name = form.elements.name;
    var phone = form.elements.phone;
    var email = form.elements.email;
    var town = form.elements.town;
    var message = form.elements.message;
    setError(name, ""); setError(phone, ""); setError(email, ""); setError(town, ""); setError(message, "");
    if (!name.value.trim()) { setError(name, "Please add your name."); ok = false; }
    var digits = phone.value.replace(/\D/g, "");
    if (digits.length < 10) { setError(phone, "Please add a phone number with area code."); ok = false; }
    if (email.value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value)) { setError(email, "That email does not look complete."); ok = false; }
    if (!town.value.trim()) { setError(town, "Please add a town or area."); ok = false; }
    if (!message.value.trim() || message.value.trim().length < 8) { setError(message, "Please add a short note about the work."); ok = false; }
    var services = $all("input[name=service]:checked", form);
    if (!services.length) {
      var box = form.querySelector("[data-service-error]");
      if (box) box.textContent = "Pick at least one kind of work, or Not sure yet.";
      ok = false;
    } else {
      var box2 = form.querySelector("[data-service-error]");
      if (box2) box2.textContent = "";
    }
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
    var email = form.elements.email;
    if (email) {
      email.addEventListener("blur", function () {
        var hint = form.querySelector("[data-email-hint]");
        var sug = suggestEmail(email.value.trim());
        if (hint) hint.textContent = sug ? "Did you mean " + sug + "?" : "";
      });
    }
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
        status.textContent = "This is a preview for Kieler Plumbing, Heating and Cooling. Nothing was sent. To reach the shop, call (608) 732-7772 or email kielerhvac@outlook.com.";
      }
      form.reset();
    });
  }

  function openRequest(prefill) {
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
    var first = dlg.querySelector("input, select, textarea");
    if (first) first.focus();
  }

  document.addEventListener("DOMContentLoaded", function () {
    $all("form[data-request-form]").forEach(bindForm);
    $all("[data-open-request]").forEach(function (btn) {
      btn.addEventListener("click", function () { openRequest(); });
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
