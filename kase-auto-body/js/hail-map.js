(function () {
  const PANELS = [
    { id: "hood", label: "Hood" },
    { id: "bumper", label: "Front Bumper & Grille" },
    { id: "glass", label: "Windshield / Glass" },
    { id: "roof", label: "Cab Roof" },
    { id: "fenderD", label: "Driver Front Fender" },
    { id: "fenderP", label: "Passenger Front Fender" },
    { id: "doorsD", label: "Driver Side Doors" },
    { id: "doorsP", label: "Passenger Side Doors" },
    { id: "bedD", label: "Driver Bed Side" },
    { id: "bedP", label: "Passenger Bed Side" },
    { id: "tail", label: "Tailgate & Rear Bumper" }
  ];

  const state = { selected: {}, damage: "", insurance: "" };

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.from((root || document).querySelectorAll(sel)); }

  function save() { sessionStorage.setItem("kase-hail-map", JSON.stringify(state)); }
  function load() {
    try {
      const raw = sessionStorage.getItem("kase-hail-map");
      if (raw) Object.assign(state, JSON.parse(raw));
    } catch (e) {}
  }

  function summaryLines() {
    const lines = PANELS.filter(function (p) { return state.selected[p.id]; }).map(function (p) { return p.label; });
    if (state.damage) lines.push("Damage type: " + state.damage);
    if (state.insurance) lines.push("Insurance: " + state.insurance);
    return lines;
  }

  function render() {
    $all("[data-panel]").forEach(function (btn) {
      const on = !!state.selected[btn.getAttribute("data-panel")];
      btn.setAttribute("aria-pressed", on ? "true" : "false");
      btn.classList.toggle("hail", state.damage === "Hail Dents");
    });
    const box = $("#picked-panels");
    if (box) {
      const labels = PANELS.filter(function (p) { return state.selected[p.id]; }).map(function (p) { return "<span>" + p.label + "</span>"; });
      box.innerHTML = labels.length ? labels.join("") : "<span>No panels marked yet</span>";
    }
    $all("[data-damage]").forEach(function (btn) {
      btn.setAttribute("aria-pressed", btn.getAttribute("data-damage") === state.damage ? "true" : "false");
    });
    $all("[data-ins]").forEach(function (btn) {
      btn.setAttribute("aria-pressed", btn.getAttribute("data-ins") === state.insurance ? "true" : "false");
    });
  }

  function toggle(id) {
    if (state.selected[id]) delete state.selected[id];
    else state.selected[id] = true;
    render();
    save();
  }

  function bind() {
    if (!$("#hail-map")) return;
    load();
    render();
    $all("[data-panel]").forEach(function (btn) {
      btn.addEventListener("click", function () { toggle(btn.getAttribute("data-panel")); });
    });
    $all("[data-damage]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.damage = btn.getAttribute("data-damage");
        render(); save();
      });
    });
    $all("[data-ins]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.insurance = btn.getAttribute("data-ins");
        render(); save();
      });
    });
    const clear = $("#clear-panels");
    if (clear) clear.addEventListener("click", function () {
      state.selected = {};
      render(); save();
    });
    const send = $("#send-panel-map");
    if (send) send.addEventListener("click", function () {
      save();
      const form = document.getElementById("estimate-form");
      if (form) {
        const panels = form.elements.namedItem("panels");
        if (panels) panels.value = summaryLines().join("\n");
        form.scrollIntoView({ behavior: "smooth", block: "start" });
        const name = form.elements.namedItem("name");
        if (name) name.focus();
      } else if (window.KaseForm) {
        window.KaseForm.open(summaryLines().join("\n"));
      }
    });
  }

  window.KaseHailMap = { summaryLines: summaryLines, state: state };
  document.addEventListener("DOMContentLoaded", bind);
})();
