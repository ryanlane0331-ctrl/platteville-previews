(function () {
  "use strict";

  var root = document.querySelector("[data-triage]");
  if (!root) return;

  var stepLabel = root.querySelector("[data-triage-step]");
  var body = root.querySelector("[data-triage-body]");
  var result = root.querySelector("[data-triage-result]");
  var prefix = root.getAttribute("data-prefix") || "";

  var issues = [
    { id: "heat", title: "No heat", detail: "Furnace, boiler, or cold rooms", urgent: true, page: "heating/", system: "Heating" },
    { id: "leak", title: "Burst or leaking pipe", detail: "Active water where it should not be", urgent: true, page: "plumbing/", system: "Plumbing" },
    { id: "nowater", title: "No water", detail: "House or building has lost water", urgent: true, page: "wells-septic/", system: "Wells and septic" },
    { id: "whleak", title: "Water heater leaking", detail: "Water at the tank or nearby", urgent: true, page: "water/", system: "Water heaters" },
    { id: "sewage", title: "Sewage backup", detail: "Drains or fixtures backing up", urgent: true, page: "plumbing/", system: "Plumbing" },
    { id: "nohot", title: "No hot water", detail: "Tank or heater not making hot water", urgent: false, page: "water/", system: "Water heaters" },
    { id: "ac", title: "AC not cooling", detail: "Air conditioning not keeping up", urgent: false, page: "cooling/", system: "Cooling" },
    { id: "plan", title: "Replacement or remodel", detail: "Planning work, not an active failure", urgent: false, page: "contact/", system: "Not sure yet" },
    { id: "other", title: "Something else", detail: "Wells, softeners, gas, or unsure", urgent: false, page: "contact/", system: "Not sure yet" }
  ];

  var picked = null;

  function renderChoices() {
    stepLabel.textContent = "Step 1 of 2";
    result.hidden = true;
    body.innerHTML = "<p>What is happening?</p><div class='choice-grid'></div>";
    var grid = body.querySelector(".choice-grid");
    issues.forEach(function (issue) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "choice";
      btn.innerHTML = "<strong></strong><span></span>";
      btn.querySelector("strong").textContent = issue.title;
      btn.querySelector("span").textContent = issue.detail;
      btn.addEventListener("click", function () {
        picked = issue;
        renderSafety();
      });
      grid.appendChild(btn);
    });
  }

  function renderSafety() {
    stepLabel.textContent = "Step 2 of 2";
    body.innerHTML = "";
    var p = document.createElement("p");
    p.textContent = "Any of these safety signs right now?";
    body.appendChild(p);
    var note = document.createElement("div");
    note.className = "safety-note";
    note.innerHTML = "<strong>Gas smell or CO alarm:</strong> leave the building. Call 911 or the gas utility from outside. Do not use switches or flames inside.";
    body.appendChild(note);
    var grid = document.createElement("div");
    grid.className = "choice-grid";
    [
      { id: "gas", title: "I smell gas", danger: true },
      { id: "co", title: "CO alarm is sounding", danger: true },
      { id: "none", title: "No gas smell or CO alarm", danger: false }
    ].forEach(function (opt) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "choice";
      btn.innerHTML = "<strong></strong>";
      btn.querySelector("strong").textContent = opt.title;
      btn.addEventListener("click", function () {
        showResult(opt);
      });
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
    result.hidden = false;
    var html = "";
    if (safety.danger) {
      html = "<h3>Leave and call for help</h3><p>Get outside. Call 911 or the gas utility from a safe place. After everyone is safe, Ingersoll can be reached at 608-348-5555.</p>";
    } else if (picked.urgent) {
      html = "<h3>Call now</h3><p>This is the kind of problem to put on the 24 hour line. Call 608-348-5555. This tool does not promise an arrival time.</p>";
    } else if (picked.id === "nohot" || picked.id === "ac") {
      html = "<h3>Call or request service</h3><p>If anyone is unsafe, call 608-348-5555. Otherwise you can request a visit. Arrival times are not promised here.</p>";
    } else {
      html = "<h3>Request a free in home estimate</h3><p>Planned work can start with a call or the request form. The shop offers free in home estimates. This preview form does not send.</p>";
    }
    html += "<div class='stack-actions'>";
    html += "<a class='btn btn-amber' href='tel:6083485555'>Call 608-348-5555</a>";
    html += "<a class='btn' href='" + prefix + picked.page + "'>Open matching page</a>";
    html += "<button type='button' class='btn btn-cobalt' data-open-form data-prefill='{\"system\":\"" + picked.system + "\",\"urgency\":\"" + (picked.urgent || safety.danger ? "urgent" : "planned") + "\",\"message\":\"" + picked.title + "\"}'>Start request form</button>";
    html += "<button type='button' class='btn' data-triage-reset>Start over</button>";
    html += "</div>";
    result.innerHTML = html;
    result.querySelector("[data-triage-reset]").addEventListener("click", renderChoices);
    result.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  renderChoices();
})();
