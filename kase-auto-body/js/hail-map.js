(function () {
  const PANELS = {
    hood: "Hood",
    roof: "Roof",
    windshield: "Windshield",
    rearGlass: "Rear glass",
    bed: "Bed",
    tailgate: "Tailgate",
    bumperF: "Front bumper",
    bumperR: "Rear bumper",
    fenderL: "Left front fender",
    fenderR: "Right front fender",
    doorFL: "Left front door",
    doorFR: "Right front door",
    doorRL: "Left rear door",
    doorRR: "Right rear door",
    quarterL: "Left quarter",
    quarterR: "Right quarter"
  };
  const SEV = { few: "A few dents", many: "Many dents", paint: "Paint cracked" };

  const state = {
    view: "top",
    selected: null,
    panels: {},
    cause: "",
    insurance: ""
  };

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.from((root || document).querySelectorAll(sel)); }

  function save() {
    sessionStorage.setItem("kase-hail-map", JSON.stringify(state));
  }

  function load() {
    try {
      const raw = sessionStorage.getItem("kase-hail-map");
      if (!raw) return;
      const data = JSON.parse(raw);
      Object.assign(state, data);
    } catch (e) {}
  }

  function summaryLines() {
    const lines = [];
    Object.keys(state.panels).forEach(function (id) {
      lines.push(PANELS[id] + ": " + SEV[state.panels[id]]);
    });
    if (state.cause) lines.push("Cause: " + state.cause);
    if (state.insurance) lines.push("Insurance claim: " + state.insurance);
    return lines;
  }

  function paintPanels() {
    $all(".panel-hit").forEach(function (el) {
      const id = el.getAttribute("data-panel");
      el.classList.remove("is-on", "sev-few", "sev-many", "sev-paint");
      if (state.selected === id) el.classList.add("is-on");
      if (state.panels[id]) el.classList.add("sev-" + state.panels[id]);
    });
  }

  function renderResult() {
    const box = $("#map-result");
    if (!box) return;
    const lines = summaryLines();
    if (!lines.length) {
      box.innerHTML = "<p class='hint'>Tap a panel on the truck, then choose how it looks. We will use this note on the estimate. We still need to see the vehicle.</p>";
      return;
    }
    box.innerHTML = "<h3>Damage summary</h3><ul>" + lines.map(function (l) { return "<li>" + l + "</li>"; }).join("") +
      "</ul><p>Estimates are free. This map is a note for the request, not a quote.</p>" +
      "<p class='hint'>Bring photos or text them when you call. The form cannot upload files.</p>" +
      "<button type='button' class='btn btn-light' id='map-to-form'>Put this on the estimate request</button>";
    const btn = $("#map-to-form");
    if (btn) btn.addEventListener("click", function () {
      save();
      if (window.KaseForm) window.KaseForm.open(summaryLines().join("\n"));
      else location.href = (window.KASE_BASE || "") + "contact/";
    });
  }

  function setView(view) {
    state.view = view;
    $all("[data-view]").forEach(function (btn) {
      btn.setAttribute("aria-pressed", btn.getAttribute("data-view") === view ? "true" : "false");
    });
    $all("[data-vehicle-view]").forEach(function (svg) {
      svg.hidden = svg.getAttribute("data-vehicle-view") !== view;
    });
    save();
  }

  function bind() {
    const root = $("#hail-map");
    if (!root) return;
    load();
    setView(state.view || "top");
    paintPanels();
    renderResult();

    $all("[data-view]").forEach(function (btn) {
      btn.addEventListener("click", function () { setView(btn.getAttribute("data-view")); });
    });

    $all(".panel-hit").forEach(function (el) {
      el.addEventListener("click", function () {
        state.selected = el.getAttribute("data-panel");
        $("#selected-panel").textContent = PANELS[state.selected] || "Panel";
        paintPanels();
      });
      el.addEventListener("keydown", function (ev) {
        if (ev.key === "Enter" || ev.key === " ") {
          ev.preventDefault();
          el.dispatchEvent(new Event("click"));
        }
      });
    });

    $all("[data-sev]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        if (!state.selected) {
          $("#selected-panel").textContent = "Tap a panel first";
          return;
        }
        state.panels[state.selected] = btn.getAttribute("data-sev");
        paintPanels();
        renderResult();
        save();
      });
    });

    const clearBtn = $("#clear-panel");
    if (clearBtn) clearBtn.addEventListener("click", function () {
      if (state.selected) delete state.panels[state.selected];
      paintPanels();
      renderResult();
      save();
    });

    $all("[data-cause]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.cause = btn.getAttribute("data-cause");
        $all("[data-cause]").forEach(function (b) { b.setAttribute("aria-pressed", b === btn ? "true" : "false"); });
        renderResult();
        save();
      });
      if (state.cause && btn.getAttribute("data-cause") === state.cause) btn.setAttribute("aria-pressed", "true");
    });

    $all("[data-ins]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.insurance = btn.getAttribute("data-ins");
        $all("[data-ins]").forEach(function (b) { b.setAttribute("aria-pressed", b === btn ? "true" : "false"); });
        renderResult();
        save();
      });
      if (state.insurance && btn.getAttribute("data-ins") === state.insurance) btn.setAttribute("aria-pressed", "true");
    });
  }

  window.KaseHailMap = { summaryLines: summaryLines, state: state };
  document.addEventListener("DOMContentLoaded", bind);
})();
