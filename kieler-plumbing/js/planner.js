(function () {
  "use strict";

  var seasons = {
    winter: {
      title: "Winter Freeze",
      focus: "Heating Core",
      note: "Check furnace airflow and filter; watch for uneven room temperatures or short cycling; protect exposed plumbing lines in subzero cold.",
      service: "Heating or Cooling Repair",
      items: [
        "Check furnace airflow and filter",
        "Watch for uneven room temperatures or short cycling",
        "Protect exposed plumbing lines in subzero cold"
      ],
      spot: { left: "53%", top: "51%" },
      callout: { left: "4%", top: "46%", text: "Heating Core" }
    },
    spring: {
      title: "Spring Thaw",
      focus: "Copper Plumbing Manifold",
      note: "Inspect outdoor spigots after thaw; check basement pipes and fixtures for leaks; plan new plumbing upgrades.",
      service: "Plumbing Repair",
      items: [
        "Inspect outdoor spigots after thaw",
        "Check basement pipes and fixtures for leaks",
        "Plan new plumbing upgrades"
      ],
      spot: { left: "70%", top: "40%" },
      callout: { left: "74%", top: "18%", text: "Copper Plumbing Manifold" }
    },
    summer: {
      title: "Summer Humidity",
      focus: "Cooling Coil",
      note: "Clear grass and debris around your outdoor cooling unit; check for warm air or muggy rooms; schedule A/C repair early.",
      service: "Heating or Cooling Repair",
      items: [
        "Clear grass and debris around your outdoor cooling unit",
        "Check for warm air or muggy rooms",
        "Schedule A/C repair early"
      ],
      spot: { left: "49%", top: "24%" },
      callout: { left: "6%", top: "16%", text: "Cooling Coil" }
    },
    fall: {
      title: "Fall Tune-Up",
      focus: "Full Comfort System",
      note: "Check heating performance before winter arrives; ask about Focus on Energy residential or business HVAC upgrades.",
      service: "New HVAC System",
      items: [
        "Check heating performance before winter arrives",
        "Ask about Focus on Energy residential or business HVAC upgrades"
      ],
      spot: { left: "52%", top: "50%", wide: true },
      callout: { left: "58%", top: "78%", text: "Full Comfort System" }
    }
  };

  function currentMonthSeason() {
    var m = new Date().getMonth();
    if (m === 11 || m <= 1) return "winter";
    if (m <= 4) return "spring";
    if (m <= 7) return "summer";
    return "fall";
  }

  document.addEventListener("DOMContentLoaded", function () {
    var root = document.querySelector("[data-planner]");
    if (!root) return;
    var tabs = Array.prototype.slice.call(root.querySelectorAll("[data-season]"));
    var list = root.querySelector("[data-check-list]");
    var title = root.querySelector("[data-check-title]");
    var summary = root.querySelector("[data-check-summary]");
    var spot = root.querySelector("[data-hotspot]");
    var callout = root.querySelector("[data-callout]");
    var active = currentMonthSeason();
    var checked = {};

    function render() {
      var season = seasons[active];
      title.textContent = season.title;
      list.innerHTML = "";
      season.items.forEach(function (item, i) {
        var id = active + "-" + i;
        var li = document.createElement("li");
        var label = document.createElement("label");
        var input = document.createElement("input");
        input.type = "checkbox";
        input.checked = !!checked[id];
        input.addEventListener("change", function () {
          checked[id] = input.checked;
          updateSummary();
        });
        label.appendChild(input);
        label.appendChild(document.createTextNode(item));
        li.appendChild(label);
        list.appendChild(li);
      });
      tabs.forEach(function (tab) {
        tab.setAttribute("aria-selected", tab.getAttribute("data-season") === active ? "true" : "false");
      });
      spot.classList.add("is-on");
      spot.classList.toggle("is-wide", !!season.spot.wide);
      spot.style.left = season.spot.left;
      spot.style.top = season.spot.top;
      callout.textContent = season.callout.text;
      callout.style.left = season.callout.left;
      callout.style.top = season.callout.top;
      callout.classList.add("is-on");
      updateSummary();
    }

    function selectedItems() {
      var out = [];
      Object.keys(seasons).forEach(function (key) {
        seasons[key].items.forEach(function (item, i) {
          if (checked[key + "-" + i]) out.push(seasons[key].title + ": " + item);
        });
      });
      return out;
    }

    function updateSummary() {
      var items = selectedItems();
      summary.textContent = items.length ? items.length + " noted. " + seasons[active].note : seasons[active].note;
    }

    tabs.forEach(function (tab) {
      tab.addEventListener("click", function () {
        active = tab.getAttribute("data-season");
        render();
      });
    });

    root.querySelector("[data-send-check]").addEventListener("click", function () {
      var items = selectedItems();
      var note = items.length
        ? "4-Season Comfort Planner. " + items.join(" ")
        : "4-Season Comfort Planner. " + seasons[active].title + ". " + seasons[active].note;
      if (window.KielerForm) {
        window.KielerForm.openRequest({
          service: seasons[active].service,
          message: note
        });
      }
    });

    render();
  });
})();
