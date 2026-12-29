(function () {
  "use strict";
  var root = document.getElementById("comfort-check");
  if (!root) return;

  var lists = {
    spring: [
      { id: "s1", text: "Look under sinks for drips, stains, or a loose P trap." },
      { id: "s2", text: "Run each faucet and notice slow drains or low flow." },
      { id: "s3", text: "Check the water heater area for moisture on the floor." },
      { id: "s4", text: "Walk the yard side of the house and note the outdoor cooling unit, if you have one, before summer." },
      { id: "s5", text: "Write down any plumbing repair or new plumbing you have been putting off." }
    ],
    summer: [
      { id: "u1", text: "Notice whether rooms cool evenly when the AC runs." },
      { id: "u2", text: "Look at the outdoor condenser for debris against the coil." },
      { id: "u3", text: "Listen for new rattles or a unit that will not start." },
      { id: "u4", text: "Check that condensate is draining and not pooling by the furnace or air handler." },
      { id: "u5", text: "Note any cooling repair or a plan for a new cooling system." }
    ],
    fall: [
      { id: "f1", text: "Have the furnace in mind before heating season, and note any odd smell or noise." },
      { id: "f2", text: "Find the furnace filter and see if it looks loaded." },
      { id: "f3", text: "Confirm supply vents are open in rooms you use." },
      { id: "f4", text: "Look at the water heater for rust streaks or a damp pan." },
      { id: "f5", text: "List heating repair or a new heating system you want to ask about." }
    ],
    winter: [
      { id: "w1", text: "Know where the main water shutoff is, in case a pipe leaks." },
      { id: "w2", text: "Watch for cold rooms that never quite warm up." },
      { id: "w3", text: "Keep snow and ice from packing against outdoor equipment." },
      { id: "w4", text: "If a carbon monoxide alarm sounds, leave and call 911. Do not treat that as a routine check." },
      { id: "w5", text: "Note frozen pipe worry, no heat, or no hot water so you can describe it on a call." }
    ]
  };

  function seasonFromMonth() {
    var m = new Date().getMonth();
    if (m <= 1 || m === 11) return "winter";
    if (m <= 4) return "spring";
    if (m <= 7) return "summer";
    return "fall";
  }

  var state = {
    season: seasonFromMonth(),
    home: "rural",
    ticked: {}
  };

  function render() {
    root.querySelectorAll("[data-season]").forEach(function (btn) {
      btn.setAttribute("aria-pressed", btn.getAttribute("data-season") === state.season ? "true" : "false");
    });
    root.querySelectorAll("[data-home]").forEach(function (btn) {
      btn.setAttribute("aria-pressed", btn.getAttribute("data-home") === state.home ? "true" : "false");
    });
    var list = root.querySelector("[data-check-list]");
    list.innerHTML = "";
    lists[state.season].forEach(function (item) {
      var li = document.createElement("li");
      var id = "chk-" + item.id;
      li.innerHTML = "<label for='" + id + "'><input id='" + id + "' type='checkbox'><span></span></label>";
      li.querySelector("span").textContent = item.text;
      var input = li.querySelector("input");
      input.checked = !!state.ticked[item.id];
      input.addEventListener("change", function () {
        state.ticked[item.id] = input.checked;
        updateSummary();
      });
      list.appendChild(li);
    });
    updateSummary();
  }

  function homeLabel() {
    if (state.home === "town") return "in town home";
    if (state.home === "business") return "business";
    return "farmhouse or rural home";
  }

  function updateSummary() {
    var picked = lists[state.season].filter(function (item) { return state.ticked[item.id]; });
    var lines = [
      "Seasonal Home Comfort Check",
      "Season: " + state.season,
      "Place: " + homeLabel(),
      "Items noted:"
    ];
    if (!picked.length) lines.push("(none ticked yet)");
    picked.forEach(function (item) { lines.push("- " + item.text); });
    lines.push("This is general homeowner education, not a diagnosis or a price.");
    var box = root.querySelector("[data-summary]");
    box.textContent = lines.join("\n");
    root.querySelector("[data-count]").textContent = picked.length + " of " + lists[state.season].length + " noted";
  }

  root.querySelectorAll("[data-season]").forEach(function (btn) {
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
      var summary = root.querySelector("[data-summary]").textContent;
      var prefill = {
        message: summary,
        town: "",
        service: state.home === "business" ? ["business"] : (state.season === "summer" ? ["cooling"] : state.season === "spring" ? ["plumbing"] : ["heating"])
      };
      try { sessionStorage.setItem("kieler-prefill", JSON.stringify(prefill)); } catch (e) {}
      if (window.KielerForm) window.KielerForm.openRequest(prefill);
    });
  }
  render();
})();
