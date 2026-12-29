(function () {
  "use strict";

  var root = document.querySelector("[data-triage]");
  if (!root) return;

  var stepLabel = root.querySelector("[data-triage-step]");
  var body = root.querySelector("[data-triage-body]");
  var result = root.querySelector("[data-triage-result]");
  var prefix = root.getAttribute("data-prefix") || "";

  var issues = [
    { id: "heat", title: "No heat", detail: "Furnace, boiler, or cold rooms", urgent: true, page: "heating/", system: "Heating", zone: "heat" },
    { id: "leak", title: "Burst or leaking pipe", detail: "Active water where it should not be", urgent: true, page: "plumbing/", system: "Plumbing", zone: "drain" },
    { id: "nowater", title: "No water", detail: "House or building has lost water", urgent: true, page: "wells-septic/", system: "Wells and septic", zone: "well" },
    { id: "whleak", title: "Water heater leaking", detail: "Water at the tank or nearby", urgent: true, page: "water/", system: "Water heaters", zone: "water" },
    { id: "sewage", title: "Sewage backup", detail: "Drains or fixtures backing up", urgent: true, page: "plumbing/", system: "Plumbing", zone: "drain" },
    { id: "nohot", title: "No hot water", detail: "Tank not making hot water", urgent: false, page: "water/", system: "Water heaters", zone: "water" },
    { id: "ac", title: "AC not cooling", detail: "Air conditioning not keeping up", urgent: false, page: "cooling/", system: "Cooling", zone: "cool" },
    { id: "plan", title: "Replacement or remodel", detail: "Planning work, not an active failure", urgent: false, page: "contact/", system: "Not sure yet", zone: "water" },
    { id: "other", title: "Something else", detail: "Wells, softeners, gas, or unsure", urgent: false, page: "contact/", system: "Not sure yet", zone: "well" }
  ];

  var picked = null;

  function icon() {
    return '<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="12" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M16 16V9M16 16h5" stroke="currentColor" stroke-width="1.6"/></svg>';
  }

  function light(zone) {
    root.querySelectorAll(".house-zone").forEach(function (el) {
      el.classList.toggle("is-hot", el.getAttribute("data-zone") === zone);
    });
  }

  function renderChoices() {
    stepLabel.textContent = "Step 1 of 2";
    result.hidden = true;
    light("");
    body.hidden = false;
    body.innerHTML = "<div class='choice-list'></div>";
    var grid = body.querySelector(".choice-list");
    issues.forEach(function (issue) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "choice";
      btn.innerHTML = icon() + "<span><strong></strong><span></span></span>";
      btn.querySelector("strong").textContent = issue.title;
      btn.querySelector("span span").textContent = issue.detail;
      btn.addEventListener("mouseenter", function () { light(issue.zone); });
      btn.addEventListener("focus", function () { light(issue.zone); });
      btn.addEventListener("click", function () {
        picked = issue;
        light(issue.zone);
        renderSafety();
      });
      grid.appendChild(btn);
    });
  }

  function renderSafety() {
    stepLabel.textContent = "Step 2 of 2";
    body.innerHTML = "";
    var note = document.createElement("div");
    note.className = "safety-note";
    note.innerHTML = "<strong>Gas smell or CO alarm:</strong> leave the building. Call 911 or the gas utility from outside.";
    body.appendChild(note);
    var grid = document.createElement("div");
    grid.className = "choice-list";
    [
      { id: "gas", title: "I smell gas", danger: true },
      { id: "co", title: "CO alarm is sounding", danger: true },
      { id: "none", title: "No gas smell or CO alarm", danger: false }
    ].forEach(function (opt) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "choice";
      btn.innerHTML = icon() + "<span><strong></strong></span>";
      btn.querySelector("strong").textContent = opt.title;
      btn.addEventListener("click", function () { showResult(opt); });
      grid.appendChild(btn);
    });
    body.appendChild(grid);
    var back = document.createElement("button");
    back.type = "button";
    back.className = "btn";
    back.textContent = "Back";
    back.addEventListener("click", renderChoices);
    body.appendChild(back);
  }

  function showResult(safety) {
    stepLabel.textContent = "Result";
    body.hidden = true;
    body.innerHTML = "";
    result.hidden = false;
    var html = "";
    if (safety.danger) {
      html = "<h3>Leave and call for help</h3><p>Get outside. Call 911 or the gas utility from a safe place. After everyone is safe, call us.</p>";
    } else if (picked.urgent) {
      html = "<h3>Call now</h3><p>This is the kind of problem for the 24 hour line. We do not promise an arrival time on this page.</p>";
    } else if (picked.id === "nohot" || picked.id === "ac") {
      html = "<h3>Call or request service</h3><p>If anyone is unsafe, call now. Otherwise you can request a visit.</p>";
    } else {
      html = "<h3>Request a free in home estimate</h3><p>Planned work can start with a call or the request form.</p>";
    }
    html += "<div class='stack-actions'>";
    html += "<a class='btn btn-blue' href='tel:6083485555'>Call now</a>";
    html += "<a class='btn' href='" + prefix + picked.page + "'>Matching service</a>";
    html += "<button type='button' class='btn' data-open-form data-prefill='{\"system\":\"" + picked.system + "\",\"urgency\":\"" + (picked.urgent || safety.danger ? "urgent" : "planned") + "\",\"message\":\"" + picked.title + "\"}'>Start request</button>";
    html += "<button type='button' class='btn' data-triage-reset>Start over</button>";
    html += "</div>";
    result.innerHTML = html;
    result.querySelector("[data-triage-reset]").addEventListener("click", renderChoices);
  }

  renderChoices();
})();
