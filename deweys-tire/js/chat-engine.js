/* In-browser answer engine for Dewey's counter.
   Isolated so a server-side model can replace reply() later.
   No network calls. Answers stay inside verified shop facts. */
(function (global) {
  "use strict";

  var SHOP = "(608) 348-5456";
  var AFTER = "(608) 778-0625";
  var ADDR = "6934 Highway 81 West, Platteville, WI 53818";

  var SYNONYMS = {
    hours: ["hour", "hours", "open", "close", "closed", "closing", "opening", "when"],
    saturday: ["saturday", "sat", "weekend"],
    sunday: ["sunday", "sun"],
    phone: ["phone", "number", "call", "telephone", "ring"],
    address: ["address", "located", "location", "where", "directions", "map", "find"],
    flat: ["flat", "flats", "leak", "leaking", "nail", "puncture", "plug", "patch", "low tire"],
    tires: ["tire", "tires", "tyre", "tyres", "rubber"],
    brands: ["brand", "brands", "make", "michelin", "goodyear", "firestone", "hankook", "cooper"],
    farm: ["farm", "tractor", "implement", "ag", "agriculture", "combine"],
    heavy: ["semi", "dump", "commercial", "otr", "industrial", "heavy"],
    small: ["trailer", "skid", "skidsteer", "atv", "camper", "motorhome", "motor home", "lawn", "mower", "lawnmower"],
    tpms: ["tpms", "sensor", "sensors", "pressure light", "tire light"],
    balance: ["balance", "balancing", "balanced", "shake", "vibration", "shimmy"],
    rotate: ["rotate", "rotation", "rotations"],
    wheels: ["wheel", "wheels", "rim", "rims"],
    roadside: ["roadside", "mobile", "stranded", "shoulder", "after hours", "afterhours"],
    appointment: ["appointment", "walk in", "walk-in", "wait"],
    price: ["price", "prices", "cost", "quote", "how much", "expensive", "cheap"],
    hiring: ["hiring", "job", "jobs", "work there", "employment"],
    area: ["cuba", "lancaster", "platteville", "surrounding"],
    wait: ["waiting", "wifi", "wi-fi", "television", "tv", "lobby"],
    parking: ["parking", "curbside", "wheelchair", "accessible"],
    repair: ["auto repair", "mechanic", "brakes", "alignment", "oil"]
  };

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function normalize(text) {
    return String(text || "")
      .toLowerCase()
      .replace(/['’]/g, "")
      .replace(/[^a-z0-9+\s]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function levenshtein(a, b) {
    if (a === b) return 0;
    if (!a.length) return b.length;
    if (!b.length) return a.length;
    var row = [];
    for (var i = 0; i <= b.length; i++) row[i] = i;
    for (var j = 1; j <= a.length; j++) {
      var prev = j - 1;
      row[0] = j;
      for (var k = 1; k <= b.length; k++) {
        var cur = row[k];
        var cost = a[j - 1] === b[k - 1] ? 0 : 1;
        row[k] = Math.min(row[k] + 1, row[k - 1] + 1, prev + cost);
        prev = cur;
      }
    }
    return row[b.length];
  }

  function tokens(text) {
    return normalize(text).split(" ").filter(Boolean);
  }

  function fuzzyHas(hayTokens, needle) {
    var n = normalize(needle);
    if (!n) return false;
    if (hayTokens.join(" ").indexOf(n) !== -1) return true;
    var parts = n.split(" ");
    if (parts.length > 1) {
      return parts.every(function (p) { return fuzzyHas(hayTokens, p); });
    }
    return hayTokens.some(function (t) {
      if (t === n) return true;
      if (n.length >= 6 && t[0] === n[0] && levenshtein(t, n) <= 1) return true;
      if (n.length >= 8 && t[0] === n[0] && levenshtein(t, n) <= 2) return true;
      return false;
    });
  }

  function hasAny(text, list) {
    var toks = tokens(text);
    return list.some(function (item) { return fuzzyHas(toks, item) || normalize(text).indexOf(normalize(item)) !== -1; });
  }

  function expand(text) {
    var n = normalize(text);
    Object.keys(SYNONYMS).forEach(function (key) {
      SYNONYMS[key].forEach(function (word) {
        if (fuzzyHas(tokens(n), word) || n.indexOf(word) !== -1) n += " " + key;
      });
    });
    return n;
  }

  var INTENTS = [
    { id: "hours", keys: ["hours", "open", "close", "when are you", "saturday service", "hours saturday"], answer: "We are open Monday to Friday 8:00 AM to 5:00 PM, Saturday 8:00 AM to 12:00 PM, and closed Sunday. Call if you are heading over near closing.", actions: ["call", "visit"] },
    { id: "saturday", keys: ["saturday", "sat", "weekend"], answer: "Saturday hours are 8:00 AM to 12:00 PM. Sunday the shop is closed. If you need help after hours, call Duane at " + AFTER + ".", actions: ["call", "after"] },
    { id: "sunday", keys: ["sunday", "sun"], answer: "The shop is closed Sunday. For after hours mobile or roadside help, call Duane at " + AFTER + ".", actions: ["after"] },
    { id: "phone", keys: ["phone", "number", "call you"], answer: "The shop line is " + SHOP + ". After hours mobile or roadside, call Duane at " + AFTER + ".", actions: ["call", "after"] },
    { id: "address", keys: ["address", "located", "where are you", "location"], answer: "Dewey's Tire Repair is at " + ADDR + ".", actions: ["visit", "directions"] },
    { id: "directions", keys: ["directions", "map", "how do i get", "gps"], answer: "Use maps for " + ADDR + ". The shop sits on Highway 81 West in Platteville.", actions: ["directions", "visit"] },
    { id: "flat", keys: ["flat", "leak", "nail", "puncture", "plug"], answer: "Yes. Flat tire repairs are a regular part of the work here. Call " + SHOP + " and tell them what you are driving.", actions: ["call", "flat", "form"] },
    { id: "new-tires", keys: ["new tires", "sell tires", "buy tires", "replace tires"], answer: "Yes. Dewey's sells and mounts tires for cars, trucks, SUVs, and a long list of other equipment. Call for what is on hand for your size.", actions: ["call", "tires", "finder"] },
    { id: "brands", keys: ["brands", "michelin", "goodyear", "what tires"], answer: "We work with Hankook, Firestone, BFGoodrich, Bridgestone, Continental, Cooper, Dunlop, Falken, General, Goodyear, Hemisphere, Kelly, Kumho, Mastercraft, Michelin, Mickey Thompson, Pirelli, Toyo, and Uniroyal. Call to confirm what we can get for your vehicle.", actions: ["call", "tires"] },
    { id: "truck", keys: ["truck", "suv", "pickup", "f350"], answer: "Yes. Car, truck, and SUV tires are part of the regular work, including larger truck fitments. Call with the size if you have it.", actions: ["call", "tires"] },
    { id: "farm", keys: ["farm", "tractor", "implement", "farm or commercial"], answer: "Yes. We do farm tires, including tractor and implement work, plus commercial tires for semis and dump trucks. Call " + SHOP + ".", actions: ["call", "farm"] },
    { id: "semi", keys: ["semi", "dump truck", "dump"], answer: "Yes. Semi tractor trailers and dump trucks are on the list of equipment they work with. Call the shop so they can tell you how they can help with that vehicle.", actions: ["call", "farm"] },
    { id: "small-equipment", keys: ["trailer", "skid", "atv", "camper", "motor home", "lawn", "mower"], answer: "The shop has said they work with trailers, farm implements, skid steers, ATVs, semis, dump trucks, campers, motor homes, lawn mowers, and just about anything with a tire. Call and they will try to find it.", actions: ["call", "finder"] },
    { id: "tpms", keys: ["tpms", "sensor", "tire light"], answer: "Yes. We handle TPMS service and adjustments. Call " + SHOP + ".", actions: ["call", "flat"] },
    { id: "balance", keys: ["balance", "balancing", "vibration", "shake"], answer: "Yes. We do computer spin balancing.", actions: ["call", "flat"] },
    { id: "rotate", keys: ["rotate", "rotation"], answer: "Yes. We rotate tires. Call if you want that done with other tire work.", actions: ["call", "flat"] },
    { id: "wheels", keys: ["wheels", "rims"], answer: "Yes, we sell wheels. Call and ask what we can get for your vehicle.", actions: ["call", "tires"] },
    { id: "roadside", keys: ["roadside", "mobile", "stranded"], answer: "The shop lists mobile and roadside assistance. During shop hours call " + SHOP + ". After hours, call Duane at " + AFTER + ".", actions: ["call", "after", "roadside"] },
    { id: "after-hours", keys: ["after hours", "afterhours", "duane", "night"], answer: "After hours mobile or roadside help goes to Duane at " + AFTER + ". The shop line is " + SHOP + " during posted hours.", actions: ["after", "call"] },
    { id: "appointment", keys: ["appointment", "walk in", "need to book"], answer: "Call ahead if you can. People also stop in with flats. We can tell you what the day looks like.", actions: ["call", "form"] },
    { id: "speed", keys: ["how fast", "how long", "20 minutes", "in and out", "wait time"], answer: "Folks often get a flat fixed or new tires mounted in around 20 minutes, sometimes without an appointment. Call " + SHOP + " and they can tell you what today looks like.", actions: ["call"] },
    { id: "passing", keys: ["passing through", "traveler", "out of town", "just driving"], answer: "If you are passing through with a tire problem, call " + SHOP + ". After hours, call Duane at " + AFTER + ".", actions: ["call", "after"] },
    { id: "area", keys: ["cuba city", "lancaster", "surrounding", "service area"], answer: "Dewey's has served drivers from Platteville, Cuba City, Lancaster, and the surrounding area since 2010.", actions: ["visit"] },
    { id: "waiting", keys: ["waiting", "wifi", "wi-fi", "television", "tv"], answer: "The waiting area has free Wi-Fi and a television.", actions: ["visit"] },
    { id: "parking", keys: ["parking", "curbside", "wheelchair", "accessible"], answer: "The lot has free parking. We offer curbside pickup, and the shop is wheelchair accessible.", actions: ["visit"] },
    { id: "price", keys: ["price", "cost", "how much", "quote"], answer: "Call the shop at " + SHOP + " and they will quote your tire or repair. If you know the size on the sidewall, have that handy.", actions: ["call", "form"] },
    { id: "hiring", keys: ["hiring", "job", "apply"], answer: "Call the shop at " + SHOP + " to ask whether they are hiring right now.", actions: ["call"] },
    { id: "since", keys: ["since", "how long", "2010", "years"], answer: "Dewey's has been serving drivers from Platteville, Cuba City, and Lancaster since 2010.", actions: ["visit"] },
    { id: "commercial", keys: ["commercial", "industrial", "otr"], answer: "We handle commercial, industrial, and OTR tires. Call with the machine or vehicle.", actions: ["call", "farm"] },
    { id: "auto-repair", keys: ["auto repair", "brakes", "alignment", "oil change", "mechanic"], answer: "Call " + SHOP + " and ask if we can take on that repair.", actions: ["call"] },
    { id: "finder", keys: ["what are you rolling", "finder", "which service", "help me choose"], answer: "Open the vehicle finder, pick what you are rolling on, then what you need. It will point you to the shop line or Duane after hours.", actions: ["finder"] },
    { id: "form", keys: ["request", "form", "leave a message", "contact"], answer: "You can fill the request form, or call " + SHOP + " and we will take it from there.", actions: ["form", "call"] },
    { id: "reviews", keys: ["reviews", "rating", "stars"], answer: "Drivers rate the shop 4.9 from 65 reviews. Call " + SHOP + " if you want to talk with us directly.", actions: ["reviews"] },
    { id: "tagline", keys: ["leak", "best place", "tagline"], answer: "The Best Place To Take A Leak! That is the shop line. Call " + SHOP + " if you have a flat.", actions: ["call"] },
    { id: "safety-road", keys: ["gas smell", "smoke", "fire", "crash", "accident", "hurt", "injured", "911"], answer: "If anyone is hurt, you smell fuel, or the vehicle is unsafe, get to a safe spot and call 911 first. For a tire problem after that, call the shop at " + SHOP + " or Duane after hours at " + AFTER + ".", actions: ["call", "after"] },
    { id: "safety-stranded", keys: ["stuck on highway", "on the shoulder", "cannot drive", "can't drive"], answer: "If you are on the shoulder, stay as far from traffic as you can and turn on hazards. Call " + SHOP + " during shop hours, or Duane at " + AFTER + " after hours. If anyone is in danger, call 911.", actions: ["call", "after"] },
    { id: "hello", keys: ["hello", "hi", "hey", "good morning"], answer: "Hey, this is Dewey's Tire Counter. Ask about a flat, farm tires, hours, or after-hours help.", actions: ["call", "finder"] },
    { id: "thanks", keys: ["thanks", "thank you", "appreciate"], answer: "You bet. Call " + SHOP + " if you want the shop, or Duane at " + AFTER + " after hours.", actions: ["call"] },
    { id: "who", keys: ["who are you", "your name", "are you a bot"], answer: "I am Dewey's Tire Counter. I can help with shop questions, and the fastest real answer is still a call to " + SHOP + ".", actions: ["call"] },
    { id: "wifi", keys: ["wifi", "wi-fi", "internet"], answer: "Yes. Free Wi-Fi in the waiting area.", actions: ["visit"] },
    { id: "six-days", keys: ["six days", "6 days", "open saturday"], answer: "The shop is open 6 days a week: weekdays 8 to 5, Saturday 8 to noon, closed Sunday.", actions: ["call"] },
    { id: "visit-page", keys: ["visit", "stop by", "come in"], answer: "Come to " + ADDR + ". Call first if you can, especially near closing.", actions: ["visit", "call"] },
    { id: "tire-size", keys: ["tire size", "sidewall", "what size"], answer: "If you can read the size on the sidewall, have that ready when you call. The request form has a spot for it too.", actions: ["form", "call"] },
    { id: "otr", keys: ["otr", "off the road"], answer: "Yes, we handle OTR tires. Call " + SHOP + " with the machine details.", actions: ["call", "farm"] },
    { id: "industrial", keys: ["industrial"], answer: "Yes, we handle industrial tires. Call with the equipment type.", actions: ["call", "farm"] },
    { id: "camper", keys: ["camper", "motor home", "rv"], answer: "Campers and motor homes are on the list of things they will try to help with. Call " + SHOP + ".", actions: ["call"] },
    { id: "atv", keys: ["atv", "four wheeler"], answer: "ATV tires are on the list. Call the shop and they will try to find what you need.", actions: ["call"] },
    { id: "mower", keys: ["lawn mower", "lawnmower", "mower"], answer: "Lawn mower tires are on the list. Give the shop a call.", actions: ["call"] },
    { id: "skid", keys: ["skid steer", "skidsteer", "skid"], answer: "Skid steer tires are on the list. Call " + SHOP + ".", actions: ["call", "farm"] },
    { id: "trailer", keys: ["trailer"], answer: "Trailer tires are on the list. Call with the trailer type and size if you have it.", actions: ["call"] },
    { id: "mount", keys: ["mount", "mounting", "install tire"], answer: "They mount tires as part of tire sales and service. Call with the vehicle and size.", actions: ["call", "tires"] },
    { id: "closed-now", keys: ["closed now", "are you closed", "after 5", "after five"], answer: "If it is outside posted hours, call Duane at " + AFTER + " for mobile or roadside help. Otherwise call the shop at " + SHOP + ".", actions: ["after", "call"] }
  ];

  function scoreIntent(intent, expanded, raw) {
    var score = 0;
    intent.keys.forEach(function (key) {
      if (expanded.indexOf(normalize(key)) !== -1) score += key.split(" ").length > 1 ? 4 : 2;
      else if (hasAny(raw, [key])) score += 2;
    });
    return score;
  }

  function followUp(text, state) {
    var n = normalize(text);
    if (!state || !state.lastIntent) return null;
    if (/^(what about|and|how about|same for)\b/.test(n) || n.split(" ").length <= 4) {
      if (hasAny(n, ["saturday", "sat"])) return INTENTS.filter(function (i) { return i.id === "saturday"; })[0];
      if (hasAny(n, ["sunday", "sun"])) return INTENTS.filter(function (i) { return i.id === "sunday"; })[0];
      if (hasAny(n, ["after hours", "night", "duane"])) return INTENTS.filter(function (i) { return i.id === "after-hours"; })[0];
      if (hasAny(n, ["price", "cost"])) return INTENTS.filter(function (i) { return i.id === "price"; })[0];
    }
    return null;
  }

  function intakeStep(text, state) {
    var intake = state.intake;
    if (!intake || !intake.active) return null;
    var n = text.trim();
    if (intake.step === "vehicle") {
      intake.vehicle = n;
      intake.step = "problem";
      return { text: "Got it. What is going on with it? Flat, new tires, TPMS, or something else?", actions: [], state: state };
    }
    if (intake.step === "problem") {
      intake.problem = n;
      intake.step = "name";
      return { text: "What name should I put on the request?", actions: [], state: state };
    }
    if (intake.step === "name") {
      intake.name = n;
      intake.step = "phone";
      return { text: "And a phone number the shop could use?", actions: [], state: state };
    }
    if (intake.step === "phone") {
      intake.phone = n;
      intake.active = false;
      intake.step = "done";
      return {
        text: "Thanks. I can open the request form with those details filled in. For real help, call " + SHOP + ".",
        actions: ["prefill", "call"],
        prefill: intake,
        state: state
      };
    }
    return null;
  }

  function reply(utterance, state) {
    state = state || {};
    state.intake = state.intake || { active: false };
    var raw = String(utterance || "").trim();
    if (!raw) {
      return { text: "Ask me about hours, a flat, farm tires, or after-hours help.", actions: ["call"], state: state };
    }

    if (/start (a )?request|take my details|guided/.test(normalize(raw))) {
      state.intake = { active: true, step: "vehicle" };
      return { text: "Sure. What are you rolling on? A car, truck, tractor, trailer, or something else?", actions: [], state: state };
    }

    var guided = intakeStep(raw, state);
    if (guided) return guided;

    var follow = followUp(raw, state);
    var expanded = expand(raw);
    var ranked = INTENTS.map(function (intent) {
      return { intent: intent, score: scoreIntent(intent, expanded, raw) };
    }).sort(function (a, b) { return b.score - a.score; });

    var best = follow ? { intent: follow, score: 9 } : ranked[0];
    var second = ranked[1];

    if (!best || best.score < 2) {
      return {
        text: "I did not quite catch that. Call the shop at " + SHOP + ", or ask about hours, flats, farm tires, or after-hours help.",
        actions: ["call", "visit"],
        state: state
      };
    }

    var text = best.intent.answer;
    if (!follow && second && second.score >= 3 && second.score >= best.score - 1 && second.intent.id !== best.intent.id) {
      text += " Also: " + second.intent.answer;
    }

    state.lastIntent = best.intent.id;
    return { text: text, actions: best.intent.actions.slice(), state: state, intent: best.intent.id };
  }

  global.DeweysAnswerEngine = {
    reply: reply,
    escapeHtml: escapeHtml,
    intents: INTENTS.map(function (i) { return i.id; }),
    shopPhone: SHOP,
    afterPhone: AFTER
  };
})(window);
