/* In-browser answer engine. A later server model can replace KielerAnswerEngine.reply
   without changing the chat panel. No network calls, no keys. */
(function (global) {
  "use strict";

  var PHONE = "(608) 732-7772";
  var PHONE2 = "(608) 330-2485";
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
      answer: "If you smell gas, leave the building, do not use switches or flames, and call 911 or your gas utility from outside. After you are safe, you can call Kieler at " + PHONE + " to ask about next steps. This preview cannot dispatch anyone." },
    { id: "co", keys: ["carbon monoxide", "co alarm", "co detector", "monoxide", "co2 alarm"], safety: true,
      answer: "If a carbon monoxide alarm is sounding, get everyone outside and call 911. Do not go back in until responders say it is safe. Kieler can be reached at " + PHONE + " after that. This site cannot send help." },
    { id: "emergency", keys: ["emergency", "urgent", "asap", "right now", "tonight", "after hours", "24 hour", "24/7", "middle of the night"],
      answer: "Public listings do not confirm 24 hour or emergency service. Call " + PHONE + " and ask what they can do today. If anyone is in danger, call 911 first." },
    { id: "services", keys: ["services", "what do you do", "what do you offer", "help with", "specialize"],
      answer: "Kieler Plumbing, Heating and Cooling lists new plumbing and repair, plus new heating and cooling systems and repair. Focus on Energy lists residential HVAC and business HVAC. I can open a page or start a request." },
    { id: "plumbing", keys: ["plumbing", "plumber", "pipes", "pipe work"],
      answer: "They list new plumbing and plumbing repair. I can open the plumbing page or start a request for a leak, fixture, or water heater question." },
    { id: "plumbing_new", keys: ["new plumbing", "install plumbing", "rough in", "new pipes", "repipe", "remodel plumbing"],
      answer: "New plumbing is one of the services they state. Call " + PHONE + " to talk through a new install or remodel. I can also start a request form." },
    { id: "plumbing_repair", keys: ["repair plumbing", "plumbing repair", "fix plumbing", "broken pipe", "pipe repair"],
      answer: "Plumbing repair is listed. Describe the problem on a request, or call " + PHONE + ". I cannot quote a price or a time." },
    { id: "leak", keys: ["leak", "leaking", "dripping", "drip", "water on the floor", "puddle"],
      answer: "A leak is a plumbing repair question. If water is spreading, shut off the fixture valve or the main if you can do that safely, then call " + PHONE + ". I can start a request with leak noted." },
    { id: "drain", keys: ["drain", "clog", "clogged", "backed up", "slow drain", "snake"],
      answer: "Drain trouble falls under plumbing repair. I do not have a listed method or price. Call " + PHONE + " or send a request that says the drain is slow or backed up." },
    { id: "fixture", keys: ["faucet", "fixture", "sink", "shower", "tub", "p trap", "ptrap"],
      answer: "Fixtures, faucets, and sink drains sit with plumbing repair. Tell me which fixture, or open the request form." },
    { id: "toilet", keys: ["toilet", "commode", "running toilet", "clogged toilet"],
      answer: "Toilet repair is a plumbing question. Call " + PHONE + " or start a request and name the toilet issue." },
    { id: "water_heater", keys: ["water heater", "hot water tank", "hwt", "water tank"],
      answer: "A water heater is part of household plumbing and hot water. Public pages do not list brands or prices. Call " + PHONE + " to ask about repair or replacement, or send a request." },
    { id: "no_hot_water", keys: ["no hot water", "cold water only", "water not hot", "lukewarm"],
      answer: "No hot water is worth a call to " + PHONE + ". If you also smell gas, leave and call 911 or the gas utility first. I can start a request that says there is no hot water." },
    { id: "heating", keys: ["heating", "heat", "hvac heat"],
      answer: "They list new heating systems and heating repair. I can open the heating page or start a request." },
    { id: "heating_new", keys: ["new furnace", "new heating", "install furnace", "replace furnace", "heating system"],
      answer: "New heating systems are listed. Call " + PHONE + " for an estimate conversation. This preview cannot schedule the visit." },
    { id: "heating_repair", keys: ["furnace repair", "heater repair", "heating repair", "fix furnace", "furnace broken"],
      answer: "Heating repair is listed. Call " + PHONE + " and describe what the furnace is doing. If you smell gas or a CO alarm is sounding, follow the safety steps first." },
    { id: "furnace", keys: ["furnace", "boiler", "heater"],
      answer: "Furnace and heating work is part of what they list. I can open the heating page, the seasonal check, or a request." },
    { id: "no_heat", keys: ["no heat", "furnace not working", "house is cold", "not heating", "heat is out"],
      answer: "If the house has no heat, call " + PHONE + " and ask about availability. Public listings do not confirm emergency hours. If anyone is unsafe in the cold, contact local emergency services." },
    { id: "cooling", keys: ["cooling", "air conditioning", "a/c"],
      answer: "They list new cooling systems and cooling repair. I can open the cooling page or start a request." },
    { id: "cooling_new", keys: ["new ac", "install ac", "new cooling", "central air", "replace ac"],
      answer: "New cooling systems are listed. Call " + PHONE + " to talk about a new install. I cannot quote equipment or price." },
    { id: "cooling_repair", keys: ["ac repair", "cooling repair", "fix ac", "air conditioner repair"],
      answer: "Cooling repair is listed. Call " + PHONE + " or send a request that says the AC needs repair." },
    { id: "ac", keys: [" ac", "air conditioner", "condenser", "a c unit"],
      answer: "Air conditioning sits with their cooling work. I can open the cooling page or the seasonal comfort check." },
    { id: "ac_not", keys: ["ac not", "not cooling", "blowing warm", "ac warm", "no cold air"],
      answer: "If the AC is not cooling, call " + PHONE + ". I can also start a request with that note. I cannot diagnose it from here." },
    { id: "business", keys: ["business", "commercial", "shop", "office hvac", "business hvac"],
      answer: "Focus on Energy lists business HVAC offerings for Kieler, along with residential HVAC. Call " + PHONE + " for a business heating or cooling question." },
    { id: "focus", keys: ["focus on energy", "trade ally", "focus energy", "rebate"],
      answer: "Kieler Plumbing, Heating and Cooling LLC is listed as a Focus on Energy Trade Ally, with residential HVAC and business HVAC offerings. I cannot confirm a rebate amount. Ask them, or check Focus on Energy." },
    { id: "area", keys: ["area", "serve", "service area", "where do you work", "grant county", "platteville"],
      answer: "This concept lists the service area as Platteville and Grant County, southwest Wisconsin. Call " + PHONE + " to confirm a specific town or farm." },
    { id: "rural", keys: ["farm", "rural", "country", "acreage", "out of town"],
      answer: "The work is framed around Platteville and Grant County, including rural homes. Call " + PHONE + " to confirm they can come to your place." },
    { id: "phone", keys: ["phone", "number", "call you", "telephone", "reach you"],
      answer: "Two numbers are published. Focus on Energy lists " + PHONE + ". Facebook lists " + PHONE2 + ". Call to confirm hours." },
    { id: "email", keys: ["email", "e-mail", "outlook", "write you"],
      answer: "The published email is " + EMAIL + ". This preview form does not send mail. Use that address, or call " + PHONE + "." },
    { id: "location", keys: ["address", "located", "location", "where are you", "directions", "map"],
      answer: "This concept does not show a street address, because the addresses online may be homes. The service area is Platteville and Grant County. Call " + PHONE + " if you need directions." },
    { id: "request", keys: ["request", "appointment", "schedule", "book", "come out", "service call", "estimate visit"],
      answer: "I can start a request on this preview. It will not send to the shop. For a real request, call " + PHONE + " or email " + EMAIL + "." },
    { id: "cost", keys: ["cost", "price", "how much", "quote", "estimate", "charge", "fee"],
      answer: "I do not have prices. Call " + PHONE + " for an estimate. This site will not invent a number." },
    { id: "furnace_when", keys: ["when furnace", "furnace check", "before winter", "heating season", "fall furnace"],
      answer: "A common homeowner habit is to have the furnace looked at before heating season, often in early fall. That is general advice, not a Kieler schedule. Call " + PHONE + " to ask." },
    { id: "ac_when", keys: ["when ac", "ac check", "before summer", "cooling season", "spring ac"],
      answer: "A common habit is to have cooling equipment looked at before summer. That is general advice. Call " + PHONE + " to ask what they offer." },
    { id: "years", keys: ["how long", "years", "started", "since when", "established", "2016"],
      answer: "BBB research notes a 2016 start. That should be confirmed with the owner before anyone treats it as final. I will not add years beyond that note." },
    { id: "reviews", keys: ["review", "reviews", "rating", "recommend", "facebook review"],
      answer: "Facebook shows 94 percent recommend from 12 reviews. I do not have verified review text, so I will not read quotes." },
    { id: "bbb", keys: ["bbb", "better business"],
      answer: "A BBB search capture listed an A+ rating. The BBB page itself was not reloaded for this concept, so treat that as something to confirm." },
    { id: "message", keys: ["send a message", "contact form", "website message", "write a note"],
      answer: "The request form on this preview checks your details, then tells you nothing was sent. For a real message, email " + EMAIL + " or call " + PHONE + "." },
    { id: "hours", keys: ["hours", "open", "when are you", "what time", "saturday", "sunday", "weekend", "weekday"],
      answer: "Hours are not published in the sources used for this concept. Call " + PHONE + " to confirm hours, including Saturday." },
    { id: "heat_pump", keys: ["heat pump", "heatpump", "mini split", "minisplit", "cold climate"],
      answer: "Heat pumps are not listed as a confirmed Kieler service in the sources for this concept. Call " + PHONE + " and ask whether that work is offered. I will not present it as something they do." },
    { id: "brands", keys: ["brand", "carrier", "trane", "lennox", "rheem", "goodman", "dealer"],
      answer: "No equipment brands or dealer lines were verified. Call " + PHONE + " and ask what they install or repair." },
    { id: "financing", keys: ["financ", "payment plan", "loan", "pay over time"],
      answer: "Financing is not listed in the verified sources. Call " + PHONE + " and ask." },
    { id: "warranty", keys: ["warranty", "guarantee", "warrant"],
      answer: "No warranty terms were verified. Ask Kieler directly at " + PHONE + "." },
    { id: "license", keys: ["license", "licensed", "master plumber", "insured"],
      answer: "A public listing names a plumber license holder, but this concept does not publish license numbers or claim a master plumber title. Call " + PHONE + " if you need that confirmed." },
    { id: "comfort", keys: ["comfort check", "checklist", "seasonal check", "home check"],
      answer: "The Seasonal Home Comfort Check lets you pick a season and home type, tick what you want to look at, and carry that list into the request form. It is general homeowner education, not a diagnosis." },
    { id: "seasons", keys: ["seasons", "seasonal", "almanac", "spring", "summer", "fall", "autumn", "winter"],
      answer: "The Seasons page walks through water, warmth, and cool air across the year, and it holds the comfort check. I can open it." },
    { id: "about", keys: ["about", "who are you", "company", "small company", "employees"],
      answer: "Kieler Plumbing, Heating and Cooling LLC is a Grant County company. A public listing reported 3 employees in 2020 to 2021. I can open the About page." },
    { id: "contact_page", keys: ["contact page", "contact you", "how do i contact"],
      answer: "The Contact page lists both phones, the email, and the preview request form. Call " + PHONE + " for a real conversation." },
    { id: "facebook", keys: ["facebook", "fb page"],
      answer: "The business has a Facebook page under Kieler Plumbing and HVAC. That page lists " + PHONE2 + " and 94 percent recommend from 12 reviews." },
    { id: "frozen", keys: ["frozen pipe", "froze", "pipes frozen", "ice in pipe"],
      answer: "Frozen pipes are a winter plumbing worry. If a pipe has burst, shut water off if you can do it safely, then call " + PHONE + ". I cannot say they offer emergency thawing." },
    { id: "thermostat", keys: ["thermostat", "not turning on"],
      answer: "A thermostat problem can sit with heating or cooling. Call " + PHONE + " and describe what the system is doing." },
    { id: "filter", keys: ["filter", "furnace filter", "air filter"],
      answer: "Checking a filter is general home care. This concept does not list a filter service. Call " + PHONE + " if you want them to look at the system." },
    { id: "new_build", keys: ["new construction", "new house", "building a house", "new build"],
      answer: "New plumbing and new heating and cooling systems are listed. Call " + PHONE + " to talk about a new build or addition." },
    { id: "towns", keys: ["lancaster", "cuba city", "fennimore", "cassville", "boscobel", "dickeya", "dickeyville", "hazel green", "livingston", "muscoda"],
      answer: "This concept names Platteville and Grant County, not a town by town list. Call " + PHONE + " to confirm your town." },
    { id: "thanks", keys: ["thank", "thanks", "appreciate"],
      answer: "Glad to help. Call " + PHONE + " when you want the shop, or keep asking me." },
    { id: "bye", keys: ["bye", "goodbye", "that's all", "thats all"],
      answer: "Take care. The number to keep is " + PHONE + "." },
    { id: "hello", keys: ["hello", "hi ", "hey", "good morning", "good afternoon"],
      answer: "Hello. I am June, the almanac helper for this Kieler concept. Ask about plumbing, heating, cooling, the service area, or how to call." },
    { id: "who", keys: ["who am i talking", "your name", "are you a person", "june"],
      answer: "I am June, a helper written for this preview. I only use facts gathered for the concept. I cannot book a real visit." },
    { id: "photo", keys: ["photo", "picture", "send a picture"],
      answer: "The preview form can note that you have a photo, but it does not upload files or send anything. You can describe the issue, or call " + PHONE + "." },
    { id: "privacy", keys: ["privacy", "do you store", "what happens to my"],
      answer: "Chat stays in this browser tab. The preview form does not send your details to Kieler. Read the privacy page for the short version." }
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
      { type: "call", href: "tel:6087327772", label: "Call " + PHONE },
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
        text: "I can put that on the request form. Remember, this preview will not send it. For real help, call " + PHONE + ".",
        actions: [
          { type: "form", label: "Open the prefilled form", prefill: payload },
          { type: "call", href: "tel:6087327772", label: "Call " + PHONE }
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

    if (/^(start|begin).*(request|intake|form)/.test(n) || n === "start a request" || n === "guided request") {
      ctx.intake = { step: "service" };
      return { text: "I can collect a few details for the preview form. What kind of work is it: plumbing, heating, cooling, or business HVAC?", actions: [] };
    }

    if ((n.indexOf("saturday") !== -1 || n.indexOf("sunday") !== -1 || n.indexOf("weekend") !== -1) && (ctx.last === "hours" || n.indexOf("hour") !== -1 || n.indexOf("open") !== -1 || ctx.last === "saturday")) {
      ctx.last = "hours";
      return { text: "Weekend hours are not published. Call " + PHONE + " and ask about Saturday or Sunday.", actions: defaultActions(base) };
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
      actions.push({ type: "link", href: base + "seasons/#comfort-check", label: "Open the comfort check" });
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
