(function () {
  "use strict";
  var roots = document.querySelectorAll("[data-comfort-check]");
  if (!roots.length) return;

  var lists = {
    spring: [
      "Look under the sinks for a drip or a loose trap.",
      "Run each faucet and notice a slow drain.",
      "Check the water heater area for moisture.",
      "Note any plumbing repair you have been putting off."
    ],
    summer: [
      "Notice whether rooms cool evenly.",
      "Look at the outdoor condenser for debris.",
      "Listen for a unit that rattles or will not start.",
      "Note any cooling repair you want to ask about."
    ],
    fall: [
      "Think about the furnace before heating season.",
      "Find the filter and see if it looks loaded.",
      "Confirm vents are open in the rooms you use.",
      "List any heating repair or a new system to ask about."
    ],
    winter: [
      "Know where the main water shutoff is.",
      "Watch for a room that never quite warms up.",
      "Keep snow from packing against outdoor equipment.",
      "If a carbon monoxide alarm sounds, leave and call 911."
    ]
  };

  function seasonFromMonth() {
    var m = new Date().getMonth();
    if (m <= 1 || m === 11) return "winter";
    if (m <= 4) return "spring";
    if (m <= 7) return "summer";
    return "fall";
  }

  roots.forEach(function (root) {
    var state = { season: seasonFromMonth(), home: "rural", ticked: {} };
    var stage = root.querySelector(".house-stage");

    function homeLabel() {
      if (state.home === "town") return "in town home";
      if (state.home === "business") return "business";
      return "farmhouse or rural home";
    }

    function updateSummary() {
      var picked = lists[state.season].filter(function (_, i) { return state.ticked[i]; });
      var lines = ["Seasonal Home Comfort Check", "Season: " + state.season, "Place: " + homeLabel(), "Noted:"];
      if (!picked.length) lines.push("Nothing ticked yet.");
      picked.forEach(function (item) { lines.push(item); });
      root.querySelector("[data-summary]").textContent = lines.join("\n");
      root.querySelector("[data-count]").textContent = picked.length + " noted";
      if (stage) stage.setAttribute("data-season", state.season);
    }

    function render() {
      root.querySelectorAll("[data-season]").forEach(function (btn) {
        if (btn.classList.contains("house-stage")) return;
        btn.setAttribute("aria-pressed", btn.getAttribute("data-season") === state.season ? "true" : "false");
      });
      root.querySelectorAll("[data-home]").forEach(function (btn) {
        btn.setAttribute("aria-pressed", btn.getAttribute("data-home") === state.home ? "true" : "false");
      });
      var list = root.querySelector("[data-check-list]");
      list.innerHTML = "";
      lists[state.season].forEach(function (text, i) {
        var li = document.createElement("li");
        var id = root.id + "-chk-" + state.season + "-" + i;
        li.innerHTML = "<label for='" + id + "'><input id='" + id + "' type='checkbox'><span></span></label>";
        li.querySelector("span").textContent = text;
        var input = li.querySelector("input");
        input.checked = !!state.ticked[i];
        input.addEventListener("change", function () {
          state.ticked[i] = input.checked;
          updateSummary();
        });
        list.appendChild(li);
      });
      updateSummary();
    }

    root.querySelectorAll("button[data-season]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.season = btn.getAttribute("data-season");
        state.ticked = {};
        render();
      });
    });
    root.querySelectorAll("[data-home]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.home = btn.getAttribute("data-home");
        updateSummary();
      });
    });
    var send = root.querySelector("[data-send-check]");
    if (send) {
      send.addEventListener("click", function () {
        var prefill = {
          message: root.querySelector("[data-summary]").textContent,
          service: state.home === "business" ? ["business"] : (state.season === "summer" ? ["cooling"] : state.season === "spring" ? ["plumbing"] : ["heating"])
        };
        try { sessionStorage.setItem("kieler-prefill", JSON.stringify(prefill)); } catch (e) {}
        if (window.KielerForm) window.KielerForm.openRequest(prefill);
      });
    }
    render();
  });
})();
