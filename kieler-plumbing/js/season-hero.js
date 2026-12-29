(function () {
  "use strict";
  var hero = document.querySelector(".hero");
  if (!hero) return;

  var order = ["winter", "spring", "summer", "fall"];
  var copy = {
    winter: { kicker: "Winter in Grant County", title: "Keep the heat on and the water moving.", line: "Plumbing, heating, and cooling for homes and businesses around Platteville." },
    spring: { kicker: "Spring, water", title: "Catch the leak before the thaw hides it.", line: "New plumbing and repair, from a dripping trap to a line that needs to be run new." },
    summer: { kicker: "Summer, cool air", title: "When the rooms will not cool down.", line: "New cooling systems and repair, including the outdoor unit beside the house." },
    fall: { kicker: "Fall, furnace weather", title: "Get the furnace ready before the hard freeze.", line: "New heating systems and repair, so the house is ready when the cold settles in." }
  };

  function currentSeason() {
    var m = new Date().getMonth();
    if (m <= 1 || m === 11) return "winter";
    if (m <= 4) return "spring";
    if (m <= 7) return "summer";
    return "fall";
  }

  var season = currentSeason();
  var ring = hero.querySelector(".ring");
  var kicker = hero.querySelector("[data-hero-kicker]");
  var title = hero.querySelector("[data-hero-title]");
  var line = hero.querySelector("[data-hero-line]");
  var label = hero.querySelector("[data-dial-season]");

  function angle(name) {
    return { winter: 0, spring: 90, summer: 180, fall: 270 }[name];
  }

  function apply(name) {
    season = name;
    hero.setAttribute("data-season", name);
    hero.querySelectorAll(".hero-photo img").forEach(function (img) {
      img.classList.toggle("is-on", img.getAttribute("data-scene") === name);
    });
    if (ring) ring.style.transform = "rotate(" + angle(name) + "deg)";
    if (kicker) kicker.textContent = copy[name].kicker;
    if (title) title.textContent = copy[name].title;
    if (line) line.textContent = copy[name].line;
    if (label) label.textContent = name;
    hero.querySelectorAll("[data-pick-season]").forEach(function (btn) {
      btn.setAttribute("aria-pressed", btn.getAttribute("data-pick-season") === name ? "true" : "false");
    });
    var dial = hero.querySelector(".dial");
    if (dial) dial.setAttribute("aria-label", "Season dial, now " + name + ". Activate to turn to the next season.");
  }

  function next() {
    apply(order[(order.indexOf(season) + 1) % order.length]);
  }

  var dial = hero.querySelector(".dial");
  if (dial) dial.addEventListener("click", next);
  hero.querySelectorAll("[data-pick-season]").forEach(function (btn) {
    btn.addEventListener("click", function () { apply(btn.getAttribute("data-pick-season")); });
  });
  apply(season);

  if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    window.setInterval(function () {
      if (document.hidden || hero.matches(":hover") || hero.contains(document.activeElement)) return;
      next();
    }, 7000);
  }
})();
