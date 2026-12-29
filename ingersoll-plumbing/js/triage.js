(function () {
  "use strict";

  var root = document.querySelector("[data-triage]");
  if (!root) return;

  var card = root.querySelector("[data-triage-card]");
  var prefix = root.getAttribute("data-prefix") || "";

  var zones = [
    {
      id: "01",
      title: "Furnace and boiler heating",
      copy: "We install Champion furnace equipment and work on any heating system you may have, including boilers. Have your heating system serviced at least once a year, preferably before heating season.",
      check: "Check thermostat mode and batteries, furnace power switch, breaker, and filter condition.",
      action: "No heat? Call <span class=\"tel\">608-348-5555</span>",
      href: "tel:6083485555",
      system: "Heating",
      urgent: true
    },
    {
      id: "02",
      title: "Water heater and softener",
      copy: "We install AO Smith water heaters and Capital water softeners, and we repair any unit. Watch for rust or corrosion, leaks around the base, unusual noises, or hot water running out quickly.",
      check: "Close the cold-water shutoff valve above the tank if you spot active leaking around the base.",
      action: "Book water heater service: <span class=\"tel\">608-348-5555</span>",
      href: "tel:6083485555",
      system: "Water heaters",
      urgent: false
    },
    {
      id: "03",
      title: "Well pump, pressure tank and sump",
      copy: "Well pump and septic system repair and installation, basement waterproofing, and sump pump installation and replacement.",
      check: "Check the pressure gauge and well pump breaker if household water pressure drops suddenly.",
      action: "Call about the well or pump: <span class=\"tel\">608-348-5555</span>",
      href: "tel:6083485555",
      system: "Wells and septic",
      urgent: true
    },
    {
      id: "04",
      title: "Kitchen plumbing and gas lines",
      copy: "Leaks, drains, fixtures, backflow prevention testing and installation, plus gas line installation, repair, and maintenance.",
      check: "If you smell gas, leave the building right away and call your gas utility first.",
      action: "Schedule a plumber: <span class=\"tel\">608-348-5555</span>",
      href: "tel:6083485555",
      system: "Plumbing",
      urgent: false
    },
    {
      id: "05",
      title: "Bathroom and kitchen remodels",
      copy: "Full bathroom and kitchen remodeling plumbing, from fixture replacements to clean rough-in piping.",
      check: "Call early in your remodel planning to schedule a free in-home estimate.",
      action: "Request free in-home estimate",
      href: "",
      system: "Remodel",
      urgent: false,
      form: true
    },
    {
      id: "06",
      title: "Central A/C and cooling",
      copy: "Residential and commercial air conditioning installation, seasonal service, and repair.",
      check: "Verify the outdoor disconnect switch is on and clear leaves away from the condenser fins.",
      action: "Schedule A/C service: <span class=\"tel\">608-348-5555</span>",
      href: "tel:6083485555",
      system: "Cooling",
      urgent: false
    }
  ];

  function render(zone) {
    root.querySelectorAll(".pin, [data-zone-pick]").forEach(function (el) {
      var on = el.getAttribute("data-zone") === zone.id;
      el.classList.toggle("is-active", on);
      if (el.hasAttribute("data-zone-pick")) el.setAttribute("aria-pressed", on ? "true" : "false");
    });
    var action = zone.form
      ? '<button type="button" class="btn btn-blue" data-open-form data-prefill=\'{"system":"Remodel","urgency":"planned","message":"Bathroom or kitchen remodel"}\'>' + zone.action + "</button>"
      : '<a class="btn btn-blue" href="' + zone.href + '">' + zone.action + "</a>";
    card.innerHTML =
      '<p class="zone-kicker">Zone ' + zone.id + "</p>" +
      "<h3>" + zone.title + "</h3>" +
      "<p>" + zone.copy + "</p>" +
      '<ul class="check-list"><li>' + zone.check + "</li></ul>" +
      '<div class="stack-actions">' + action +
      '<button type="button" class="btn" data-open-form data-prefill=\'{"system":"' + zone.system + '","urgency":"' + (zone.urgent ? "urgent" : "planned") + '","message":"' + zone.title + '"}\'>Start request</button>' +
      "</div>";
  }

  root.querySelectorAll(".pin, [data-zone-pick]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var zone = zones.filter(function (item) { return item.id === btn.getAttribute("data-zone"); })[0];
      if (zone) render(zone);
    });
  });

  render(zones[0]);
})();
