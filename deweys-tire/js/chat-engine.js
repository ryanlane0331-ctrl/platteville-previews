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
    { id: "hours", keys: ["hours", "open", "close", "when are you", "saturday service", "hours saturday"], answer: "We're open Monday to Friday 8:00 AM to 5:00 PM, Saturday 8:00 AM to 12:00 PM, and closed Sunday. Call us if you're heading over near closing.", actions: ["visit"] },
    { id: "saturday", keys: ["saturday", "sat", "weekend"], answer: "We're open Saturday 8:00 AM to 12:00 PM, and closed Sunday. After hours, call Duane at " + AFTER + ".", actions: ["after"] },
    { id: "sunday", keys: ["sunday", "sun"], answer: "We're closed Sunday. For after-hours mobile or roadside help, call Duane at " + AFTER + ".", actions: ["after"] },
    { id: "phone", keys: ["phone", "number", "call you"], answer: "Call us at " + SHOP + ". After hours for mobile or roadside, call Duane at " + AFTER + ".", actions: ["call", "after"] },
    { id: "address", keys: ["address", "located", "where are you", "location"], answer: "We're at " + ADDR + ".", actions: ["visit", "directions"] },
    { id: "directions", keys: ["directions", "map", "how do i get", "gps"], answer: "We're on Highway 81 West in Platteville, at " + ADDR + ".", actions: ["directions", "visit"] },
    { id: "flat", keys: ["flat", "leak", "nail", "puncture", "plug"], answer: "Yep, we fix flats. What are you driving? Call us or send the details.", actions: ["flat", "form"] },
    { id: "new-tires", keys: ["new tires", "sell tires", "buy tires", "replace tires"], answer: "Yes, we sell and mount tires for cars, trucks, SUVs, and a long list of other equipment. Call us with the size if you have it.", actions: ["tires", "finder"] },
    { id: "brands", keys: ["brands", "michelin", "goodyear", "what tires"], answer: "We work with Hankook, Firestone, BFGoodrich, Bridgestone, Continental, Cooper, Dunlop, Falken, General, Goodyear, Hemisphere, Kelly, Kumho, Mastercraft, Michelin, Mickey Thompson, Pirelli, Toyo, and Uniroyal. Call us and we'll check what we can get for your vehicle.", actions: ["tires"] },
    { id: "truck", keys: ["truck", "suv", "pickup", "f350"], answer: "Yes, we work on car, truck, and SUV tires, including larger trucks. Call us with the size if you have it.", actions: ["tires"] },
    { id: "farm", keys: ["farm", "tractor", "implement", "farm or commercial"], answer: "Yes, we do farm tires, including tractor and implement work, plus commercial tires for semis and dump trucks. Call us at " + SHOP + ".", actions: ["farm"] },
    { id: "semi", keys: ["semi", "dump truck", "dump"], answer: "Yes, we work with semi tractor trailers and dump trucks. Call us and tell us about the vehicle.", actions: ["farm"] },
    { id: "small-equipment", keys: ["trailer", "skid", "atv", "camper", "motor home", "lawn", "mower"], answer: "We work with trailers, farm implements, skid steers, ATVs, semis, dump trucks, campers, motor homes, lawn mowers, and just about anything with a tire. Call us and we'll try to find it.", actions: ["finder"] },
    { id: "tpms", keys: ["tpms", "sensor", "tire light"], answer: "Yes, we handle TPMS service and adjustments. Call us at " + SHOP + ".", actions: ["flat"] },
    { id: "balance", keys: ["balance", "balancing", "vibration", "shake"], answer: "Yes, we do computer spin balancing. Call us if you want that checked.", actions: ["flat"] },
    { id: "rotate", keys: ["rotate", "rotation"], answer: "Yes, we rotate tires. Call us if you want that done with other tire work.", actions: ["flat"] },
    { id: "wheels", keys: ["wheels", "rims"], answer: "Yes, we sell wheels. Call us and we'll see what we can get for your vehicle.", actions: ["tires"] },
    { id: "roadside", keys: ["roadside", "mobile", "stranded"], answer: "We offer mobile and roadside help. During shop hours call us at " + SHOP + ". After hours, call Duane at " + AFTER + ".", actions: ["after", "roadside"] },
    { id: "after-hours", keys: ["after hours", "afterhours", "duane", "night"], answer: "After hours, call Duane at " + AFTER + " for mobile or roadside help. During posted hours, call us at " + SHOP + ".", actions: ["after"] },
    { id: "appointment", keys: ["appointment", "walk in", "need to book"], answer: "Call ahead if you can. People also stop in with flats, and we can tell you what the day looks like.", actions: ["form"] },
    { id: "speed", keys: ["how fast", "how long", "20 minutes", "in and out", "wait time"], answer: "Customers tell us we often get a flat fixed or new tires mounted in around 20 minutes. Call us and we'll tell you what today looks like.", actions: ["call"] },
    { id: "passing", keys: ["passing through", "traveler", "out of town", "just driving"], answer: "If you're passing through with a tire problem, call us at " + SHOP + ". After hours, call Duane at " + AFTER + ".", actions: ["after"] },
    { id: "area", keys: ["cuba city", "lancaster", "surrounding", "service area"], answer: "We've served drivers from Platteville, Cuba City, Lancaster, and the surrounding area since 2010.", actions: ["visit"] },
    { id: "waiting", keys: ["waiting", "wifi", "wi-fi", "television", "tv"], answer: "Yes, the waiting area has free Wi-Fi and a television.", actions: ["visit"] },
    { id: "parking", keys: ["parking", "curbside", "wheelchair", "accessible"], answer: "We have free parking and curbside pickup, and the shop is wheelchair accessible.", actions: ["visit"] },
    { id: "price", keys: ["price", "cost", "how much", "quote"], answer: "Call us at " + SHOP + " and we'll quote your tire or repair. If you know the size on the sidewall, have that handy.", actions: ["form"] },
    { id: "hiring", keys: ["hiring", "job", "apply"], answer: "Call us at " + SHOP + " and ask whether we're hiring right now.", actions: ["call"] },
    { id: "since", keys: ["since", "how long", "2010", "years"], answer: "We've been serving drivers from Platteville, Cuba City, and Lancaster since 2010.", actions: ["visit"] },
    { id: "commercial", keys: ["commercial", "industrial", "otr"], answer: "Yes, we handle commercial, industrial, and OTR tires. Call us with the machine or vehicle.", actions: ["farm"] },
    { id: "auto-repair", keys: ["auto repair", "brakes", "alignment", "oil change", "mechanic"], answer: "Call us at " + SHOP + " and ask if we can take on that repair.", actions: ["call"] },
    { id: "finder", keys: ["what are you rolling", "finder", "which service", "help me choose"], answer: "Use the vehicle finder. Pick what you're rolling on, then what you need, and we'll show the number to call.", actions: ["finder"] },
    { id: "form", keys: ["request", "form", "leave a message", "contact"], answer: "You can send the details in the form, or call us at " + SHOP + ".", actions: ["form"] },
    { id: "reviews", keys: ["reviews", "rating", "stars"], answer: "Drivers rate us 4.9 from 65 reviews. Call us at " + SHOP + " if you want to talk.", actions: ["reviews"] },
    { id: "tagline", keys: ["leak", "best place", "tagline"], answer: "The Best Place To Take A Leak. That's our shop line. Call us at " + SHOP + " if you have a flat.", actions: ["call"] },
    { id: "safety-road", keys: ["gas smell", "smoke", "fire", "crash", "accident", "hurt", "injured", "911"], answer: "If anyone is hurt, you smell fuel, or the vehicle is unsafe, get to a safe spot and call 911 first. For a tire problem after that, call us at " + SHOP + " or Duane after hours at " + AFTER + ".", actions: ["after"] },
    { id: "safety-stranded", keys: ["stuck on highway", "on the shoulder", "cannot drive", "can't drive"], answer: "If you're on the shoulder, stay as far from traffic as you can and turn on hazards. Call us at " + SHOP + " during shop hours, or Duane at " + AFTER + " after hours. If anyone is in danger, call 911.", actions: ["after"] },
    { id: "hello", keys: ["hello", "hi", "hey", "good morning"], answer: "Hey, this is Dewey's Tire Counter. What are you driving, or what do you need?", actions: ["finder", "form"] },
    { id: "thanks", keys: ["thanks", "thank you", "appreciate"], answer: "You bet. Call us at " + SHOP + ", or Duane at " + AFTER + " after hours.", actions: ["call"] },
    { id: "who", keys: ["who are you", "your name", "are you a bot"], answer: "We're Dewey's Tire Counter. Ask us about the shop, and call us at " + SHOP + " when you want the crew.", actions: ["call"] },
    { id: "wifi", keys: ["wifi", "wi-fi", "internet"], answer: "Yes, we have free Wi-Fi in the waiting area.", actions: ["visit"] },
    { id: "six-days", keys: ["six days", "6 days", "open saturday"], answer: "We're open 6 days a week: weekdays 8 to 5, Saturday 8 to noon, closed Sunday.", actions: ["visit"] },
    { id: "visit-page", keys: ["visit", "stop by", "come in"], answer: "Come see us at " + ADDR + ". Call first if you can, especially near closing.", actions: ["visit"] },
    { id: "tire-size", keys: ["tire size", "sidewall", "what size"], answer: "If you can read the size on the sidewall, have that ready when you call. The form has a spot for it too.", actions: ["form"] },
    { id: "otr", keys: ["otr", "off the road"], answer: "Yes, we handle OTR tires. Call us at " + SHOP + " with the machine details.", actions: ["farm"] },
    { id: "industrial", keys: ["industrial"], answer: "Yes, we handle industrial tires. Call us with the equipment type.", actions: ["farm"] },
    { id: "camper", keys: ["camper", "motor home", "rv"], answer: "Yes, we work with campers and motor homes. Call us at " + SHOP + ".", actions: ["call"] },
    { id: "atv", keys: ["atv", "four wheeler"], answer: "Yes, ATV tires are on our list. Call us and we'll try to find what you need.", actions: ["call"] },
    { id: "mower", keys: ["lawn mower", "lawnmower", "mower"], answer: "Yes, lawn mower tires are on our list. Give us a call.", actions: ["call"] },
    { id: "skid", keys: ["skid steer", "skidsteer", "skid"], answer: "Yes, skid steer tires are on our list. Call us at " + SHOP + ".", actions: ["farm"] },
    { id: "trailer", keys: ["trailer"], answer: "Yes, trailer tires are on our list. Call us with the trailer type and size if you have it.", actions: ["call"] },
    { id: "mount", keys: ["mount", "mounting", "install tire"], answer: "Yes, we mount tires. Call us with the vehicle and size.", actions: ["tires"] },
    { id: "closed-now", keys: ["closed now", "are you closed", "after 5", "after five"], answer: "If it's outside posted hours, call Duane at " + AFTER + " for mobile or roadside help. Otherwise call us at " + SHOP + ".", actions: ["after"] }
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
        text: "Thanks. We can open the form with those details filled in. For real help, call us at " + SHOP + ".",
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
      return { text: "Ask us about hours, a flat, farm tires, or after-hours help.", actions: ["form"], state: state };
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
        text: "We didn't quite catch that. Call us at " + SHOP + ", or ask about hours, flats, farm tires, or after-hours help.",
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
