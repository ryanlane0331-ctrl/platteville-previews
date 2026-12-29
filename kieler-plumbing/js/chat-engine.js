/* In-browser answer engine. A later server model can replace KielerAnswerEngine.reply
   without changing the chat panel. No network calls, no keys. */
(function (global) {
  "use strict";

  var PHONE = "(608) 330-2485";
  var EMAIL = "kielerhvac@outlook.com";

  function norm(s) {
    return String(s || "")
      .toLowerCase()
      .replace(/['’]/g, "")
      .replace(/[^a-z0-9+\s]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function lev(a, b) {
    if (a === b) return 0;
    if (!a.length) return b.length;
    if (!b.length) return a.length;
    var prev = [], i, j;
    for (j = 0; j <= b.length; j++) prev[j] = j;
    for (i = 1; i <= a.length; i++) {
      var cur = [i];
      for (j = 1; j <= b.length; j++) {
        var cost = a[i - 1] === b[j - 1] ? 0 : 1;
        cur[j] = Math.min(cur[j - 1] + 1, prev[j] + 1, prev[j - 1] + cost);
      }
      prev = cur;
    }
    return prev[b.length];
  }

  function tokens(s) {
    return norm(s).split(" ").filter(Boolean);
  }

  function hasFuzzy(text, word) {
    var t = tokens(text);
    var w = norm(word);
    if (!w) return false;
    if (norm(text).indexOf(w) !== -1) return true;
    for (var i = 0; i < t.length; i++) {
      if (t[i] === w) return true;
      if (w.length >= 5 && t[i].length >= 4 && lev(t[i], w) <= (w.length > 7 ? 2 : 1)) return true;
    }
    return false;
  }

  function scoreIntent(text, intent) {
    var n = 0;
    var i, k;
    for (i = 0; i < intent.keys.length; i++) {
      k = intent.keys[i];
      if (norm(text).indexOf(norm(k)) !== -1) n += k.indexOf(" ") !== -1 ? 3 : 2;
      else if (hasFuzzy(text, k)) n += 1;
    }
    if (intent.need) {
      var ok = false;
      for (i = 0; i < intent.need.length; i++) if (hasFuzzy(text, intent.need[i]) || norm(text).indexOf(intent.need[i]) !== -1) ok = true;
      if (!ok) n = 0;
    }
    return n;
  }

  var intents = [
    { id: "gas", keys: ["gas smell", "smell gas", "gas leak", "rotten egg", "propane smell", "i smell gas"], safety: true,
      answer: "If you smell gas, leave the building, do not use switches or flames, and call 911 or your gas utility from outside. After you are safe, you can call Kieler at " + PHONE + "." },
    { id: "co", keys: ["carbon monoxide", "co alarm", "co detector", "monoxide", "co2 alarm"], safety: true,
      answer: "If a carbon monoxide alarm is sounding, get everyone outside and call 911. Do not go back in until responders say it is safe. Kieler can be reached at " + PHONE + " after that." },
    { id: "emergency", keys: ["emergency", "urgent", "asap", "right now", "tonight", "after hours", "24 hour", "24/7", "middle of the night"],
      answer: "Call " + PHONE + " and ask what we can do today. If anyone is in danger, call 911 first." },
    { id: "services", keys: ["services", "what do you do", "what do you offer", "help with", "specialize"],
      answer: "We do new plumbing and repair, and new heating and cooling systems and repair. We also do home and business HVAC. I can open a page or start a request." },
    { id: "plumbing", keys: ["plumbing", "plumber", "pipes", "pipe work"],
      answer: "We do new plumbing and plumbing repair. I can open the plumbing page or start a request for a leak, fixture, or water heater question." },
    { id: "plumbing_new", keys: ["new plumbing", "install plumbing", "rough in", "new pipes", "repipe", "remodel plumbing"],
      answer: "We do new plumbing. Call " + PHONE + " to talk through a new install or remodel. I can also start a request form." },
    { id: "plumbing_repair", keys: ["repair plumbing", "plumbing repair", "fix plumbing", "broken pipe", "pipe repair"],
      answer: "Yes, we repair plumbing. Tell me what you are seeing, or call " + PHONE + " and we can talk it through." },
    { id: "leak", keys: ["leak", "leaking", "dripping", "drip", "water on the floor", "puddle"],
      answer: "A leak is a plumbing repair question. If water is spreading, shut off the fixture valve or the main if you can do that safely, then call " + PHONE + ". I can start a request with leak noted." },
    { id: "drain", keys: ["drain", "clog", "clogged", "backed up", "slow drain", "snake"],
      answer: "A slow or backed-up drain is a plumbing repair. Call " + PHONE + ", or send a request and say which drain is giving you trouble." },
    { id: "fixture", keys: ["faucet", "fixture", "sink", "shower", "tub", "p trap", "ptrap"],
      answer: "Fixtures, faucets, and sink drains sit with plumbing repair. Tell me which fixture, or open the request form." },
    { id: "toilet", keys: ["toilet", "commode", "running toilet", "clogged toilet"],
      answer: "Toilet repair is a plumbing question. Call " + PHONE + " or start a request and name the toilet issue." },
    { id: "water_heater", keys: ["water heater", "hot water tank", "hwt", "water tank"],
      answer: "A water heater is part of household hot water. Call " + PHONE + " to ask about repair or replacement, or send a request." },
    { id: "no_hot_water", keys: ["no hot water", "cold water only", "water not hot", "lukewarm"],
      answer: "No hot water is worth a call to " + PHONE + ". If you also smell gas, leave and call 911 or the gas utility first. I can start a request that says there is no hot water." },
    { id: "hvac_repair", keys: ["heating or cooling repair", "heating and cooling repair"],
      answer: "We repair heating systems and cooling systems. Tell me which one is acting up, or call " + PHONE + "." },
    { id: "heating", keys: ["heating", "heat", "hvac heat"],
      answer: "We install and repair heating systems. I can open the heating page or start a request." },
    { id: "heating_new", keys: ["new furnace", "new heating", "install furnace", "replace furnace", "heating system"],
      answer: "We install new heating systems. Call " + PHONE + " for an estimate." },
    { id: "heating_repair", keys: ["furnace repair", "heater repair", "heating repair", "fix furnace", "furnace broken"],
      answer: "We repair heating systems. Call " + PHONE + " and describe what the furnace is doing. If you smell gas or a CO alarm is sounding, follow the safety steps first." },
    { id: "furnace", keys: ["furnace", "boiler", "heater"],
      answer: "Furnace and heating work is part of what we do. I can open the heating page, the seasonal check, or a request." },
    { id: "no_heat", keys: ["no heat", "furnace not working", "house is cold", "not heating", "heat is out"],
      answer: "If the house has no heat, call " + PHONE + " and ask about availability. Call and ask what we can do today. If anyone is unsafe in the cold, contact local emergency services." },
    { id: "cooling", keys: ["cooling", "air conditioning", "a/c"],
      answer: "We install and repair cooling systems. I can open the cooling page or start a request." },
    { id: "cooling_new", keys: ["new ac", "install ac", "new cooling", "central air", "replace ac"],
      answer: "We install new cooling systems. Call " + PHONE + " to talk about a new install, or start a request and we will follow up from there." },
    { id: "cooling_repair", keys: ["ac repair", "cooling repair", "fix ac", "air conditioner repair"],
      answer: "We repair cooling systems. Call " + PHONE + " or send a request that says the AC needs repair." },
    { id: "ac", keys: [" ac", "air conditioner", "condenser", "a c unit"],
      answer: "Air conditioning is part of our cooling work. I can open the cooling page or the 4-Season Comfort Planner." },
    { id: "ac_not", keys: ["ac not", "not cooling", "blowing warm", "ac warm", "no cold air"],
      answer: "If the AC is not cooling, call " + PHONE + ". I can also start a request with that note so the shop has the details." },
    { id: "business", keys: ["business", "commercial", "shop", "office hvac", "business hvac"],
      answer: "We do business HVAC as well as home HVAC. Call " + PHONE + " for a shop, office, or farm building." },
    { id: "focus", keys: ["focus on energy", "trade ally", "focus energy", "rebate"],
      answer: "Yes. Kieler is a Focus on Energy Trade Ally for residential and business HVAC. Ask us about efficient system options when you plan a replacement, or call " + PHONE + "." },
    { id: "area", keys: ["area", "serve", "service area", "where do you work", "grant county", "platteville"],
      answer: "We work around Platteville and Grant County, southwest Wisconsin. Call " + PHONE + " to confirm a specific town or farm." },
    { id: "rural", keys: ["farm", "rural", "country", "acreage", "out of town"],
      answer: "We work around Platteville and Grant County, including rural homes. Call " + PHONE + " to confirm we can come to your place." },
    { id: "phone", keys: ["phone", "number", "call you", "telephone", "reach you"],
      answer: "Call " + PHONE + ". Hours are easiest to confirm on that call." },
    { id: "email", keys: ["email", "e-mail", "outlook", "write you"],
      answer: "Email " + EMAIL + " or call " + PHONE + "." },
    { id: "location", keys: ["address", "located", "location", "where are you", "directions", "map"],
      answer: "We serve Platteville and Grant County. Call if you need directions. Call " + PHONE + " if you need directions." },
    { id: "request", keys: ["request", "appointment", "schedule", "book", "come out", "service call", "estimate visit"],
      answer: "I can start a request form. For a real request, call " + PHONE + " or email " + EMAIL + "." },
    { id: "cost", keys: ["cost", "price", "how much", "quote", "estimate", "charge", "fee"],
      answer: "Call " + PHONE + " for an estimate. I can also start a request so the shop has your note." },
    { id: "furnace_when", keys: ["when furnace", "furnace check", "before winter", "heating season", "fall furnace"],
      answer: "A common homeowner habit is to have the furnace looked at before heating season, often in early fall. That is general advice, not a Kieler schedule. Call " + PHONE + " to ask." },
    { id: "ac_when", keys: ["when ac", "ac check", "before summer", "cooling season", "spring ac"],
      answer: "A common habit is to have cooling equipment looked at before summer. That is general advice. Call " + PHONE + " to ask what they offer." },
    { id: "years", keys: ["how long", "years", "started", "since when", "established", "2016"],
      answer: "The shop started in 2016." },
    { id: "reviews", keys: ["review", "reviews", "rating", "recommend", "facebook review"],
      answer: "Facebook shows 94 percent recommend from 12 reviews." },
    { id: "bbb", keys: ["bbb", "better business"],
      answer: "BBB rates the shop A+." },
    { id: "message", keys: ["send a message", "contact form", "website message", "write a note"],
      answer: "You can use the request form, or email " + EMAIL + ", or call " + PHONE + "." },
    { id: "hours", keys: ["hours", "open", "when are you", "what time", "saturday", "sunday", "weekend", "weekday"],
      answer: "Call " + PHONE + " to confirm hours, including Saturday." },
    { id: "heat_pump", keys: ["heat pump", "heatpump", "mini split", "minisplit", "cold climate"],
      answer: "Call " + PHONE + " and ask whether we take on heat pump work." },
    { id: "brands", keys: ["brand", "carrier", "trane", "lennox", "rheem", "goodman", "dealer"],
      answer: "Call and ask which equipment we install or repair. Call " + PHONE + " and ask what they install or repair." },
    { id: "financing", keys: ["financ", "payment plan", "loan", "pay over time"],
      answer: "Call and ask about financing. Call " + PHONE + " and ask." },
    { id: "warranty", keys: ["warranty", "guarantee", "warrant"],
      answer: "Call and ask about warranty terms. Ask Kieler directly at " + PHONE + "." },
    { id: "license", keys: ["license", "licensed", "master plumber", "insured"],
      answer: "Call " + PHONE + " if you need license details." },
    { id: "comfort", keys: ["comfort check", "checklist", "seasonal check", "home check"],
      answer: "The 4-Season Comfort Planner lets you pick a season, tick what you want to look at, and carry that list into the request form." },
    { id: "seasons", keys: ["seasons", "seasonal", "almanac", "spring", "summer", "fall", "autumn", "winter"],
      answer: "The seasons follow the work: winter heating, spring plumbing, summer cooling, and year-round system planning. I can open the planner or the seasons page." },
    { id: "about", keys: ["about", "who are you", "company", "small company", "employees"],
      answer: "Kieler Plumbing, Heating and Cooling LLC is a Grant County company. We are a small Grant County shop. I can open the About page." },
    { id: "contact_page", keys: ["contact page", "contact you", "how do i contact"],
      answer: "The Contact page has the phone, the email, and a request form. Call " + PHONE + " for a real conversation." },
    { id: "facebook", keys: ["facebook", "fb page"],
      answer: "Facebook shows 94 percent recommend from 12 reviews. Call " + PHONE + " if you want the shop." },
    { id: "frozen", keys: ["frozen pipe", "froze", "pipes frozen", "ice in pipe"],
      answer: "Frozen pipes are a winter plumbing worry. If a pipe has burst, shut water off if you can do it safely, then call " + PHONE + ". Call and ask what we can do." },
    { id: "thermostat", keys: ["thermostat", "not turning on"],
      answer: "A thermostat problem can sit with heating or cooling. Call " + PHONE + " and describe what the system is doing." },
    { id: "filter", keys: ["filter", "furnace filter", "air filter"],
      answer: "Checking a filter is general home care. Call " + PHONE + " if you want us to look at the system." },
    { id: "new_build", keys: ["new construction", "new house", "building a house", "new build"],
      answer: "We do new plumbing and new heating and cooling systems. Call " + PHONE + " to talk about a new build or addition." },
    { id: "towns", keys: ["lancaster", "cuba city", "fennimore", "cassville", "boscobel", "dickeya", "dickeyville", "hazel green", "livingston", "muscoda"],
      answer: "We work around Platteville and Grant County. Call " + PHONE + " to confirm your town." },
    { id: "thanks", keys: ["thank", "thanks", "appreciate"],
      answer: "Glad to help. Call " + PHONE + " when you want the shop, or keep asking me." },
    { id: "bye", keys: ["bye", "goodbye", "that's all", "thats all"],
      answer: "Take care. The number to keep is " + PHONE + "." },
    { id: "hello", keys: ["hello", "hi ", "hey", "good morning", "good afternoon"],
      answer: "Hello. Ask about plumbing, heating, cooling, the service area, or how to call." },
    { id: "who", keys: ["who am i talking", "your name", "are you a person", "june"],
      answer: "I am the Kieler Home Comfort Assistant. I can answer from what the shop shares here, and I can start a request or point you to the phone." },
    { id: "photo", keys: ["photo", "picture", "send a picture"],
      answer: "Describe the issue on a call, or use the request form. You can describe the issue, or call " + PHONE + "." },
    { id: "privacy", keys: ["privacy", "do you store", "what happens to my"],
      answer: "Chat stays in this browser tab. The request form on this site does not send your details. Read the privacy page for the short version." }
  ];

  var pages = {
    plumbing: { href: "plumbing/", label: "Open plumbing" },
    heating: { href: "heating/", label: "Open heating" },
    cooling: { href: "cooling/", label: "Open cooling" },
    business: { href: "business/", label: "Open business HVAC" },
    seasons: { href: "seasons/", label: "Open the seasons" },
    contact: { href: "contact/", label: "Open contact" },
    about: { href: "about/", label: "Open about" },
    area: { href: "service-area/", label: "Open service area" }
  };

  function pageActions(id, base) {
    var map = {
      plumbing: ["plumbing"], plumbing_new: ["plumbing"], plumbing_repair: ["plumbing"], leak: ["plumbing"],
      drain: ["plumbing"], fixture: ["plumbing"], toilet: ["plumbing"], water_heater: ["plumbing"],
      heating: ["heating"], heating_new: ["heating"], heating_repair: ["heating"], furnace: ["heating"],
      cooling: ["cooling"], cooling_new: ["cooling"], cooling_repair: ["cooling"], ac: ["cooling"],
      business: ["business"], seasons: ["seasons"], comfort: ["seasons"], area: ["area"], about: ["about"],
      contact_page: ["contact"], request: ["contact"]
    };
    var ids = map[id] || [];
    return ids.map(function (k) {
      return { type: "link", href: base + pages[k].href, label: pages[k].label };
    });
  }

  function defaultActions(base) {
    return [
      { type: "call", href: "tel:6083302485", label: "Call " + PHONE },
      { type: "form", label: "Start a request" }
    ];
  }

  function intakeStep(ctx, text) {
    var n = norm(text);
    if (!ctx.intake) return null;
    if (ctx.intake.step === "service") {
      ctx.intake.service = n;
      ctx.intake.step = "town";
      return { text: "Which town or area is the home or building in?", actions: defaultActions(ctx.base) };
    }
    if (ctx.intake.step === "town") {
      ctx.intake.town = text.trim();
      ctx.intake.step = "name";
      return { text: "What name should go on the request?", actions: [] };
    }
    if (ctx.intake.step === "name") {
      ctx.intake.name = text.trim();
      ctx.intake.step = "phone";
      return { text: "What phone number should they use if this were a real request?", actions: [] };
    }
    if (ctx.intake.step === "phone") {
      ctx.intake.phone = text.trim();
      var summary = "Preview request: " + (ctx.intake.service || "service") + " in " + (ctx.intake.town || "the area") + ". Name: " + (ctx.intake.name || "") + ". Phone: " + (ctx.intake.phone || "") + ".";
      var payload = {
        name: ctx.intake.name || "",
        phone: ctx.intake.phone || "",
        town: ctx.intake.town || "",
        message: summary,
        service: ctx.intake.service || ""
      };
      ctx.intake = null;
      ctx.prefill = payload;
      return {
        text: "I can put that on the request form. For real help, call " + PHONE + ".",
        actions: [
          { type: "form", label: "Open the prefilled form", prefill: payload },
          { type: "call", href: "tel:6083302485", label: "Call " + PHONE }
        ]
      };
    }
    return null;
  }

  function reply(message, context) {
    var ctx = context || {};
    var base = ctx.base || "";
    var text = String(message || "");
    var n = norm(text);

    if (ctx.intake) {
      var stepped = intakeStep(ctx, text);
      if (stepped) return stepped;
    }

    if (n === "heating or cooling repair") {
      ctx.last = "hvac_repair";
      return {
        text: "We repair heating systems and cooling systems. Tell me which one is acting up, or call " + PHONE + ".",
        actions: defaultActions(base),
        intent: "hvac_repair"
      };
    }
    if (n === "new hvac system quote") {
      ctx.last = "heating_new";
      return {
        text: "We install new heating and cooling systems. Call " + PHONE + " for an estimate, or start a request and tell us what you are replacing.",
        actions: defaultActions(base).concat([{ type: "form", label: "Start a request" }]),
        intent: "heating_new"
      };
    }
    if (n === "new plumbing or leak repair") {
      ctx.last = "plumbing";
      return {
        text: "We do new plumbing and plumbing repair, including leaks. Tell me what you are seeing, or call " + PHONE + ".",
        actions: defaultActions(base).concat(pageActions("plumbing", base)),
        intent: "plumbing"
      };
    }
    if (n === "focus on energy info") {
      ctx.last = "focus";
      return {
        text: "Yes. Kieler is a Focus on Energy Trade Ally for residential and business HVAC. Ask us about efficient system options when you plan a replacement.",
        actions: defaultActions(base),
        intent: "focus"
      };
    }

    if (/^(start|begin).*(request|intake|form)/.test(n) || n === "start a request" || n === "guided request") {
      ctx.intake = { step: "service" };
      return { text: "I can collect a few details for the request form. What kind of work is it: plumbing, heating, cooling, or business HVAC?", actions: [] };
    }

    if ((n.indexOf("saturday") !== -1 || n.indexOf("sunday") !== -1 || n.indexOf("weekend") !== -1) && (ctx.last === "hours" || n.indexOf("hour") !== -1 || n.indexOf("open") !== -1 || ctx.last === "saturday")) {
      ctx.last = "hours";
      return { text: "Call " + PHONE + " and ask about Saturday or Sunday.", actions: defaultActions(base) };
    }

    var ranked = intents.map(function (intent) {
      return { intent: intent, score: scoreIntent(n, intent) };
    }).filter(function (r) { return r.score > 0; }).sort(function (a, b) { return b.score - a.score; });

    if (!ranked.length && ctx.last) {
      var follow = intents.filter(function (it) { return it.id === ctx.last; })[0];
      if (follow && (n.split(" ").length <= 4)) {
        ranked = [{ intent: follow, score: 1 }];
      }
    }

    if (!ranked.length) {
      return {
        text: "I am not sure I caught that. I can talk about plumbing, heating, cooling, the service area, or how to call. You can also call " + PHONE + ".",
        actions: defaultActions(base).concat([{ type: "link", href: base + "contact/", label: "Contact page" }])
      };
    }

    var top = ranked[0].intent;
    var second = ranked[1] && ranked[1].score >= ranked[0].score - 1 ? ranked[1].intent : null;
    ctx.last = top.id;
    var answer = top.answer;
    ctx.turns = (ctx.turns || 0) + 1;
    var actions = defaultActions(base).concat(pageActions(top.id, base));
    if (top.id === "comfort" || top.id === "seasons") {
      actions.push({ type: "link", href: base + "seasons/", label: "Open the planner" });
    }
    if (top.id === "request" || top.id === "message") {
      actions.unshift({ type: "form", label: "Open the request form" });
    }
    return { text: answer, actions: actions.slice(0, 4), intent: top.id };
  }

  global.KielerAnswerEngine = {
    reply: reply,
    intents: intents.map(function (i) { return i.id; }),
    version: "1.0-browser"
  };
})(window);
