(function () {
  "use strict";

  var STORE = "ingersoll-form-draft-v1";
  var dialog = document.querySelector("[data-form-dialog]");
  var pageForm = document.querySelector("[data-request-form]");

  function $(form, name) {
    return form.querySelector("[name='" + name + "']");
  }

  function showError(form, name, message) {
    var field = form.querySelector("[data-field='" + name + "']");
    if (!field) return;
    var err = field.querySelector(".error");
    var input = field.querySelector("input, select, textarea");
    if (err) err.textContent = message || "";
    if (input) {
      if (message) input.setAttribute("aria-invalid", "true");
      else input.removeAttribute("aria-invalid");
    }
  }

  function validEmail(value) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
  }

  function suggestEmail(value) {
    var parts = value.split("@");
    if (parts.length !== 2) return "";
    var domain = parts[1].toLowerCase();
    var map = { "gmial.com": "gmail.com", "gmal.com": "gmail.com", "gmail.con": "gmail.com", "yahoo.con": "yahoo.com", "hotmial.com": "hotmail.com" };
    return map[domain] ? parts[0] + "@" + map[domain] : "";
  }

  function collect(form) {
    var systems = [];
    form.querySelectorAll("[data-system][aria-pressed='true']").forEach(function (btn) {
      systems.push(btn.getAttribute("data-system"));
    });
    return {
      name: $(form, "name").value.trim(),
      phone: $(form, "phone").value.trim(),
      email: $(form, "email").value.trim(),
      address: $(form, "address").value.trim(),
      urgency: $(form, "urgency").value,
      time: $(form, "time").value.trim(),
      message: $(form, "message").value.trim(),
      systems: systems,
      honey: $(form, "company_website") ? $(form, "company_website").value : ""
    };
  }

  function saveDraft(form) {
    try {
      sessionStorage.setItem(STORE, JSON.stringify(collect(form)));
    } catch (err) {}
  }

  function restoreDraft(form) {
    try {
      var raw = sessionStorage.getItem(STORE);
      if (!raw) return;
      applyPrefill(form, JSON.parse(raw));
    } catch (err) {}
  }

  function applyPrefill(form, data) {
    if (!data) return;
    ["name", "phone", "email", "address", "urgency", "time", "message"].forEach(function (key) {
      if (data[key] && $(form, key)) $(form, key).value = data[key];
    });
    if (data.systems && data.systems.length) {
      form.querySelectorAll("[data-system]").forEach(function (btn) {
        btn.setAttribute("aria-pressed", data.systems.indexOf(btn.getAttribute("data-system")) !== -1 ? "true" : "false");
      });
    }
    if (data.system) {
      form.querySelectorAll("[data-system]").forEach(function (btn) {
        if (btn.getAttribute("data-system") === data.system) btn.setAttribute("aria-pressed", "true");
      });
    }
  }

  function validate(form) {
    var data = collect(form);
    var ok = true;
    ["name", "phone", "email", "address", "message"].forEach(function (key) {
      showError(form, key, "");
    });
    if (data.honey) return false;
    if (data.name.length < 2) {
      showError(form, "name", "Enter your name.");
      ok = false;
    }
    if (!/^[0-9+().\-\s]{7,}$/.test(data.phone)) {
      showError(form, "phone", "Enter a phone number we could call back.");
      ok = false;
    }
    if (!validEmail(data.email)) {
      showError(form, "email", "Enter a valid email.");
      ok = false;
    }
    if (data.address.length < 2) {
      showError(form, "address", "Enter a town or street address.");
      ok = false;
    }
    if (data.message.length < 8) {
      showError(form, "message", "Tell us a bit more about the job.");
      ok = false;
    }
    if (!data.systems.length) {
      showError(form, "systems", "Pick at least one system, or Not sure yet.");
      ok = false;
    } else {
      showError(form, "systems", "");
    }
    var suggestion = suggestEmail(data.email);
    var hint = form.querySelector("[data-email-suggest]");
    if (hint) {
      hint.textContent = suggestion ? "Did you mean " + suggestion + "?" : "";
      hint.onclick = suggestion
        ? function () {
            $(form, "email").value = suggestion;
            hint.textContent = "";
          }
        : null;
    }
    return ok;
  }

  function bindForm(form) {
    if (!form || form.dataset.bound) return;
    form.dataset.bound = "1";
    restoreDraft(form);
    form.querySelectorAll("[data-system]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var on = btn.getAttribute("aria-pressed") === "true";
        if (btn.getAttribute("data-system") === "Not sure yet") {
          form.querySelectorAll("[data-system]").forEach(function (other) {
            other.setAttribute("aria-pressed", "false");
          });
        } else {
          var unsure = form.querySelector("[data-system='Not sure yet']");
          if (unsure) unsure.setAttribute("aria-pressed", "false");
        }
        btn.setAttribute("aria-pressed", on ? "false" : "true");
        saveDraft(form);
      });
    });
    form.addEventListener("input", function () {
      saveDraft(form);
    });
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var status = form.querySelector("[data-form-status]");
      if (!validate(form)) {
        if (status) {
          status.hidden = false;
          status.textContent = "Check the highlighted fields.";
        }
        return;
      }
      if (status) {
        status.hidden = false;
        status.textContent = "This is a concept preview. Nothing was sent to Ingersoll Plumbing and Heating. Call 608-348-5555 for real service.";
      }
      try {
        sessionStorage.removeItem(STORE);
      } catch (err) {}
    });
    var reset = form.querySelector("[data-form-reset]");
    if (reset) {
      reset.addEventListener("click", function () {
        form.reset();
        form.querySelectorAll("[data-system]").forEach(function (btn) {
          btn.setAttribute("aria-pressed", "false");
        });
        var status = form.querySelector("[data-form-status]");
        if (status) status.hidden = true;
        try {
          sessionStorage.removeItem(STORE);
        } catch (err) {}
      });
    }
  }

  function openDialog(prefill) {
    if (!dialog) {
      window.location.href = (document.body.getAttribute("data-prefix") || "") + "contact/";
      return;
    }
    var form = dialog.querySelector("form");
    bindForm(form);
    if (prefill) applyPrefill(form, prefill);
    if (typeof dialog.showModal === "function") dialog.showModal();
    else dialog.setAttribute("open", "");
    var first = dialog.querySelector("input, button");
    if (first) first.focus();
  }

  document.addEventListener("click", function (e) {
    var btn = e.target.closest("[data-open-form]");
    if (!btn) return;
    e.preventDefault();
    var prefill = {};
    try {
      prefill = JSON.parse(btn.getAttribute("data-prefill") || "{}");
    } catch (err) {}
    openDialog(prefill);
  });

  if (dialog) {
    dialog.addEventListener("click", function (e) {
      if (e.target === dialog) dialog.close();
    });
    var closer = dialog.querySelector("[data-close-dialog]");
    if (closer) closer.addEventListener("click", function () { dialog.close(); });
    bindForm(dialog.querySelector("form"));
  }
  if (pageForm) bindForm(pageForm);

  window.IngersollForm = { open: openDialog, applyPrefill: applyPrefill };
})();
