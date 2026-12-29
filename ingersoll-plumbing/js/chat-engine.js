/* Isolated in-browser answer engine. A server model can replace reply() later. */
(function (global) {
  "use strict";

  var PHONE = "608-348-5555";
  var TEL = "tel:6083485555";

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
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
    var prev = [];
    var i, j;
    for (j = 0; j <= b.length; j++) prev[j] = j;
    for (i = 1; i <= a.length; i++) {
      var cur = [i];
      for (j = 1; j <= b.length; j++) {
        var cost = a.charAt(i - 1) === b.charAt(j - 1) ? 0 : 1;
        cur[j] = Math.min(cur[j - 1] + 1, prev[j] + 1, prev[j - 1] + cost);
      }
      prev = cur;
    }
    return prev[b.length];
  }

  function tokens(text) {
    return normalize(text).split(" ").filter(Boolean);
  }

  function fuzzyHas(hayTokens, needle) {
    var n = normalize(needle);
    if (!n) return false;
    if (hayTokens.join(" ").indexOf(n) !== -1) return true;
    var parts = n.split(" ");
    return parts.every(function (part) {
      if (part.length < 4) return hayTokens.indexOf(part) !== -1;
      return hayTokens.some(function (tok) {
        if (tok === part) return true;
        var max = part.length > 7 ? 2 : 1;
        return Math.abs(tok.length - part.length) <= max && levenshtein(tok, part) <= max;
      });
    });
  }

  var INTENTS = [
    {
      id: "emergency",
      keys: ["emergency", "24 hour", "24hour", "after hours", "night", "urgent", "asap", "right now", "help now"],
      answer: "Yes. Ingersoll lists 24 hour emergency service for plumbing and heating. Call " + PHONE + ". I cannot promise an arrival time.",
      actions: [{ type: "call", label: "Call " + PHONE }, { type: "page", href: "emergency/", label: "Emergency page" }]
    },
    {
      id: "phone",
      keys: ["phone", "number", "call you", "telephone", "contact number", "emergency number"],
      answer: "The phone and 24 hour emergency line is " + PHONE + ".",
      actions: [{ type: "call", label: "Call " + PHONE }]
    },
    {
      id: "hours",
      keys: ["hours", "open", "office hours", "when are you", "what time", "saturday", "sunday", "weekend", "closed"],
      answer: "Office hours are not published on the current site. Call " + PHONE + " to confirm when the office is open. The 24 hour emergency line is the same number.",
      actions: [{ type: "call", label: "Call to confirm hours" }]
    },
    {
      id: "location",
      keys: ["where", "located", "address", "broadway", "directions", "office", "find you"],
      answer: "Ingersoll Plumbing and Heating Inc is at 50 Broadway St., Platteville, WI 53818.",
      actions: [{ type: "page", href: "contact/", label: "Contact page" }]
    },
    {
      id: "email",
      keys: ["email", "e-mail", "gmail", "write you"],
      answer: "The listed email is ingerplumb@gmail.com. For urgent problems, call " + PHONE + ".",
      actions: [{ type: "page", href: "contact/", label: "Request form" }]
    },
    {
      id: "furnace",
      keys: ["furnace", "furnaces", "heater repair", "heating system", "no heat", "heat out", "furnace install"],
      answer: "They install and repair furnaces. The shop says they install Champion furnace equipment and can work on any heating system you may have.",
      actions: [{ type: "page", href: "heating/", label: "Heating page" }, { type: "form", label: "Request service" }]
    },
    {
      id: "champion",
      keys: ["champion", "what brand", "furnace brand", "which furnace"],
      answer: "Their services page says they install the best quality Champion furnace equipment.",
      actions: [{ type: "page", href: "heating/", label: "Heating page" }]
    },
    {
      id: "boiler",
      keys: ["boiler", "boilers", "hydronic", "radiant", "baseboard heat"],
      answer: "Yes. Their FAQ lists water heaters, boilers and furnaces among the systems they work on. They also say they can work on any heating system you may have.",
      actions: [{ type: "page", href: "heating/", label: "Heating page" }]
    },
    {
      id: "anyheat",
      keys: ["any heating", "other brand", "not champion", "old furnace", "whatever system"],
      answer: "The services page says: We can work on any heating system you may have.",
      actions: [{ type: "page", href: "heating/", label: "Heating page" }]
    },
    {
      id: "ac",
      keys: ["air conditioning", "a/c", " ac", "ac ", "cooling", "no cool", "not cooling", "central air"],
      answer: "Yes. They list A/C installation and repair for residential and commercial work.",
      actions: [{ type: "page", href: "cooling/", label: "Cooling page" }]
    },
    {
      id: "waterheater",
      keys: ["water heater", "hot water tank", "ao smith", "a o smith", "hwt"],
      answer: "They install AO Smith water heaters and service or repair any unit.",
      actions: [{ type: "page", href: "water/", label: "Water heaters page" }]
    },
    {
      id: "softener",
      keys: ["softener", "water softener", "hard water", "capital softener", "brine"],
      answer: "They install Capital water softeners and service or repair any unit.",
      actions: [{ type: "page", href: "water/", label: "Softeners page" }]
    },
    {
      id: "whsigns",
      keys: ["need a new water heater", "water heater signs", "rusty tank", "runs out of hot", "noises from tank"],
      answer: "Their FAQ says signs a water heater may need replacement include rust or corrosion, leaks around the base, unusual noises, and inconsistent hot water or running out quickly.",
      actions: [{ type: "page", href: "water/", label: "Water page" }, { type: "form", label: "Request an estimate" }]
    },
    {
      id: "well",
      keys: ["well pump", "well", "pressure tank", "no water", "well repair"],
      answer: "Yes. They list well pump repair and installation.",
      actions: [{ type: "page", href: "wells-septic/", label: "Wells and septic" }]
    },
    {
      id: "septic",
      keys: ["septic", "septic system", "drain field", "septic install"],
      answer: "Yes. They list septic system repair and installation.",
      actions: [{ type: "page", href: "wells-septic/", label: "Wells and septic" }]
    },
    {
      id: "remodel",
      keys: ["remodel", "bathroom", "kitchen", "tub", "shower", "vanity"],
      answer: "They do bathroom and kitchen remodels. Call to schedule a free in home estimate.",
      actions: [{ type: "page", href: "remodels/", label: "Remodels page" }, { type: "form", label: "Request estimate" }]
    },
    {
      id: "sump",
      keys: ["sump", "sump pump", "basement water", "wet basement"],
      answer: "Their FAQ lists sump pump installation and replacement, plus waterproofing.",
      actions: [{ type: "page", href: "plumbing/", label: "Plumbing page" }]
    },
    {
      id: "waterproof",
      keys: ["waterproof", "waterproofing", "foundation leak"],
      answer: "Their FAQ lists waterproofing among the services they provide.",
      actions: [{ type: "page", href: "plumbing/", label: "Plumbing page" }]
    },
    {
      id: "gasline",
      keys: ["gas line", "gasline", "gas pipe", "gas piping"],
      answer: "Their FAQ lists gas line installation, repair and maintenance. If you smell gas, leave the building and call 911 or your gas utility from outside.",
      actions: [{ type: "page", href: "plumbing/", label: "Plumbing page" }]
    },
    {
      id: "radon",
      keys: ["radon", "radon test", "radon mitigation"],
      answer: "Their FAQ lists radon testing and installation.",
      actions: [{ type: "page", href: "commercial/", label: "Specialty services" }]
    },
    {
      id: "generator",
      keys: ["generator", "standby generator", "backup power"],
      answer: "Their FAQ lists generator installation and maintenance.",
      actions: [{ type: "page", href: "commercial/", label: "Specialty services" }]
    },
    {
      id: "backflow",
      keys: ["backflow", "back flow", "backflow test"],
      answer: "Their FAQ lists backflow prevention testing and installation.",
      actions: [{ type: "page", href: "plumbing/", label: "Plumbing page" }]
    },
    {
      id: "commercial",
      keys: ["commercial", "business", "rental", "property owner", "office building"],
      answer: "They do residential and commercial plumbing, heating and cooling.",
      actions: [{ type: "page", href: "commercial/", label: "Commercial page" }]
    },
    {
      id: "estimate",
      keys: ["estimate", "free estimate", "quote", "bid", "in home"],
      answer: "The home page says to call to schedule a free in home estimate. This preview form does not send a request to the shop.",
      actions: [{ type: "form", label: "Open estimate form" }, { type: "call", label: "Call " + PHONE }]
    },
    {
      id: "tuneup",
      keys: ["service heating", "tune up", "tuneup", "once a year", "maintenance", "before heating season"],
      answer: "Their FAQ says a heating system should be serviced at least once a year, preferably before heating season.",
      actions: [{ type: "page", href: "heating/", label: "Heating page" }, { type: "form", label: "Request service" }]
    },
    {
      id: "founded",
      keys: ["how long", "since when", "1986", "founded", "started", "years in business"],
      answer: "Kelly and Jill Ingersoll founded the business in 1986. Kelly started in his father's small detached garage.",
      actions: [{ type: "page", href: "story/", label: "Our story" }]
    },
    {
      id: "owner",
      keys: ["owner", "who owns", "steve wetter", "wetter", "handed down"],
      answer: "In 2016 the business was handed down to long time employee Steve Wetter, who began working for Kelly and Jill in 1992.",
      actions: [{ type: "page", href: "story/", label: "Our story" }]
    },
    {
      id: "licensed",
      keys: ["licensed", "insured", "license", "insurance"],
      answer: "Their site describes a licensed and insured team.",
      actions: [{ type: "page", href: "story/", label: "Our story" }]
    },
    {
      id: "cost",
      keys: ["cost", "price", "how much", "pricing", "expensive", "rate"],
      answer: "I cannot quote prices. Call " + PHONE + " or ask for a free in home estimate.",
      actions: [{ type: "call", label: "Call " + PHONE }, { type: "form", label: "Request estimate" }]
    },
    {
      id: "plumbing",
      keys: ["plumber", "plumbing", "pipe", "pipes", "fixture", "faucet", "toilet", "drain", "clog", "leak"],
      answer: "They handle residential and commercial plumbing, including leaks, drains and fixtures.",
      actions: [{ type: "page", href: "plumbing/", label: "Plumbing page" }]
    },
    {
      id: "drains",
      keys: ["clogged drain", "slow drain", "backed up drain", "snake"],
      answer: "Drain problems fall under their plumbing work. If sewage is backing up, call " + PHONE + ".",
      actions: [{ type: "call", label: "Call " + PHONE }, { type: "page", href: "plumbing/", label: "Plumbing page" }]
    },
    {
      id: "leak",
      keys: ["leaking", "burst", "pipe burst", "water leak", "dripping"],
      answer: "For an active leak or burst pipe, call the 24 hour line at " + PHONE + ". Shut off water if you can do so safely.",
      actions: [{ type: "call", label: "Call now" }, { type: "tool", label: "Emergency or Not?" }]
    },
    {
      id: "noheat",
      keys: ["no heat", "heat is out", "furnace died", "cold house", "freezing"],
      answer: "No heat is an emergency call. Use " + PHONE + ". If anyone is unsafe or you suspect carbon monoxide, leave and call 911.",
      actions: [{ type: "call", label: "Call " + PHONE }]
    },
    {
      id: "nowater",
      keys: ["no water", "water is out", "lost water"],
      answer: "No water is urgent. Call " + PHONE + ". If you are on a well, mention the well pump.",
      actions: [{ type: "call", label: "Call " + PHONE }]
    },
    {
      id: "sewage",
      keys: ["sewage", "sewer backup", "backup", "toilet overflow"],
      answer: "Sewage backup needs a call to " + PHONE + ". Keep people away from the water if you can.",
      actions: [{ type: "call", label: "Call " + PHONE }]
    },
    {
      id: "nohot",
      keys: ["no hot water", "cold water only", "water heater out"],
      answer: "No hot water can wait for a service call unless water is leaking. If the tank is leaking, call " + PHONE + ".",
      actions: [{ type: "tool", label: "Emergency or Not?" }, { type: "page", href: "water/", label: "Water heaters" }]
    },
    {
      id: "gassmell",
      keys: ["gas smell", "smell gas", "rotten egg", "gas leak", "natural gas"],
      answer: "If you smell gas, leave the building now. Do not use switches, flames or phones inside. From outside, call 911 or your gas utility. After you are safe, you can call Ingersoll at " + PHONE + ".",
      actions: [{ type: "call", label: "Call Ingersoll after you are safe" }]
    },
    {
      id: "co",
      keys: ["carbon monoxide", "co alarm", "co detector", "monoxide"],
      answer: "If a carbon monoxide alarm sounds, get everyone outside and call 911. Do not go back in until responders say it is safe. After that, Ingersoll can look at heating equipment at " + PHONE + ".",
      actions: [{ type: "call", label: "Call after you are safe" }]
    },
    {
      id: "focus",
      keys: ["focus on energy", "trade ally", "rebate"],
      answer: "Focus on Energy lists Ingersoll Plumbing and Heating Inc as a Trade Ally for residential HVAC, and for business geothermal, industrial piping insulation, and mechanical and pump systems.",
      actions: [{ type: "page", href: "commercial/", label: "Commercial and specialty" }]
    },
    {
      id: "geo",
      keys: ["geothermal", "geo thermal", "ground source"],
      answer: "Focus on Energy lists geothermal renewable energy among Ingersoll's business Trade Ally work. Call to ask whether it fits your building.",
      actions: [{ type: "page", href: "commercial/", label: "Commercial page" }]
    },
    {
      id: "residential",
      keys: ["residential", "home", "house", "farmhouse"],
      answer: "Yes. They do residential and commercial plumbing, heating and cooling.",
      actions: [{ type: "form", label: "Request service" }]
    },
    {
      id: "triage",
      keys: ["emergency or not", "triage", "is this an emergency", "service finder"],
      answer: "Use the Emergency or Not? tool. It asks what is happening, then points you to the 24 hour line or a free in home estimate. It never promises an arrival time.",
      actions: [{ type: "tool", label: "Open the tool" }]
    },
    {
      id: "form",
      keys: ["request form", "contact form", "schedule", "book", "appointment"],
      answer: "You can open the request form. This concept preview will not send anything to the shop. For real work, call " + PHONE + ".",
      actions: [{ type: "form", label: "Open request form" }]
    },
    {
      id: "story",
      keys: ["history", "story", "about", "family", "garage"],
      answer: "The shop started in 1986 from a garage, moved to the Mineral Street side in 2001, and to today's office at 50 Broadway Street in 2010. Steve Wetter took over in 2016.",
      actions: [{ type: "page", href: "story/", label: "Our story" }]
    },
    {
      id: "faq",
      keys: ["faq", "questions", "common questions"],
      answer: "The FAQ page uses answers from Ingersoll's own site, including heating service timing and water heater warning signs.",
      actions: [{ type: "page", href: "faq/", label: "Open FAQ" }]
    },
    {
      id: "coolingrepair",
      keys: ["ac repair", "ac install", "air conditioner broken"],
      answer: "They list A/C installation and repair. If the building is unsafe from heat, call " + PHONE + ".",
      actions: [{ type: "page", href: "cooling/", label: "Cooling page" }]
    },
    {
      id: "furnaceinstall",
      keys: ["new furnace", "replace furnace", "furnace replacement"],
      answer: "They install furnaces, including Champion equipment, and offer free in home estimates. Call to schedule.",
      actions: [{ type: "form", label: "Request estimate" }]
    },
    {
      id: "whleak",
      keys: ["water heater leaking", "tank leaking", "puddle under heater"],
      answer: "A leaking water heater is a call-now problem. Use " + PHONE + ". If you can, shut off water to the tank.",
      actions: [{ type: "call", label: "Call " + PHONE }]
    },
    {
      id: "area",
      keys: ["platteville", "service area", "nearby", "do you come to"],
      answer: "The office is in Platteville at 50 Broadway Street. Call " + PHONE + " to confirm they can come to your town.",
      actions: [{ type: "call", label: "Call " + PHONE }]
    },
    {
      id: "thanks",
      keys: ["thanks", "thank you", "appreciate"],
      answer: "Glad to help. Call " + PHONE + " if you need the shop, day or night.",
      actions: [{ type: "call", label: "Call " + PHONE }]
    },
    {
      id: "persona",
      keys: ["who are you", "your name", "are you a person", "broadway street desk"],
      answer: "I am the Broadway Street desk, a guide on this concept site. I only use facts from Ingersoll's public pages. I cannot dispatch a truck.",
      actions: [{ type: "call", label: "Call the shop" }]
    },
    {
      id: "preview",
      keys: ["preview", "concept", "passing lane", "who built"],
      answer: "This is a concept preview by Passing-Lane Digital. It is not the live shop website. Forms here do not send.",
      actions: [{ type: "page", href: "contact/", label: "Contact page" }]
    },
    {
      id: "hello",
      keys: ["hello", "hi", "hey", "good morning", "good evening"],
      answer: "Hello. Tell me what is going on, or ask for the 24 hour number.",
      actions: [{ type: "tool", label: "Emergency or Not?" }]
    }
  ];

  function scoreIntent(intent, text, toks) {
    var score = 0;
    intent.keys.forEach(function (key) {
      if (fuzzyHas(toks, key) || normalize(text).indexOf(normalize(key)) !== -1) {
        score += key.split(" ").length > 1 ? 3 : 2;
      }
    });
    return score;
  }

  function followUp(text, state) {
    var n = normalize(text);
    if (!state || !state.lastIntent) return null;
    if (/^(what about|and|also|how about)\b/.test(n) || n.split(" ").length <= 4) {
      if (state.lastIntent === "hours" && /(saturday|sunday|weekend|night|today)/.test(n)) {
        return INTENTS.filter(function (i) { return i.id === "hours"; })[0];
      }
      if (state.lastIntent === "furnace" && /(brand|champion)/.test(n)) {
        return INTENTS.filter(function (i) { return i.id === "champion"; })[0];
      }
      if (state.lastIntent === "waterheater" && /(sign|replace|new)/.test(n)) {
        return INTENTS.filter(function (i) { return i.id === "whsigns"; })[0];
      }
    }
    return null;
  }

  function startIntake(state) {
    state.intake = { step: "name", data: {} };
    return {
      text: "I can start a request note for the form. What name should I put on it?",
      actions: [],
      state: state
    };
  }

  function continueIntake(text, state) {
    var intake = state.intake;
    if (!intake) return null;
    if (/^(cancel|stop|never mind)$/i.test(text.trim())) {
      state.intake = null;
      return { text: "Stopped. Ask me anything else, or call " + PHONE + ".", actions: [], state: state };
    }
    if (intake.step === "name") {
      intake.data.name = text.trim();
      intake.step = "issue";
      return { text: "Thanks, " + intake.data.name + ". What is happening with the plumbing or heating?", actions: [], state: state };
    }
    if (intake.step === "issue") {
      intake.data.message = text.trim();
      intake.step = "place";
      return { text: "What town or street address should I note?", actions: [], state: state };
    }
    if (intake.step === "place") {
      intake.data.address = text.trim();
      var urgent = /(leak|burst|no heat|no water|sewage|gas|emergency|flood)/i.test(intake.data.message);
      intake.data.urgency = urgent ? "urgent" : "planned";
      var prefill = {
        name: intake.data.name,
        message: intake.data.message,
        address: intake.data.address,
        urgency: intake.data.urgency
      };
      state.intake = null;
      state.prefill = prefill;
      var line = urgent
        ? "This sounds urgent. Call " + PHONE + " now. I also filled the preview form if you want a written note."
        : "I filled the preview form with those details. It will not send from this concept site. Call " + PHONE + " to reach the shop.";
      return {
        text: line,
        actions: [
          { type: "call", label: "Call " + PHONE },
          { type: "form", label: "Open filled form", prefill: prefill }
        ],
        state: state
      };
    }
    return null;
  }

  function reply(text, state) {
    state = state || {};
    var safe = String(text || "").trim();
    if (!safe) {
      return { text: "Type a question, or tap a suggestion.", actions: [], state: state };
    }
    if (state.intake) {
      var cont = continueIntake(safe, state);
      if (cont) return cont;
    }
    if (/\b(start a request|take my details|intake|leave a note)\b/i.test(safe)) {
      return startIntake(state);
    }

    var followed = followUp(safe, state);
    var toks = tokens(safe);
    var ranked = INTENTS.map(function (intent) {
      return { intent: intent, score: scoreIntent(intent, safe, toks) };
    }).sort(function (a, b) { return b.score - a.score; });

    var best = followed || (ranked[0] && ranked[0].score > 0 ? ranked[0].intent : null);
    if (!followed && ranked[0] && ranked[1] && ranked[0].score > 0 && ranked[0].score === ranked[1].score) {
      best = ranked[0].intent;
    }
    if (!best) {
      return {
        text: "I do not have a firm answer for that from the shop notes. Call " + PHONE + " and the desk can sort it. Office hours are not posted online, so calling is the sure path.",
        actions: [{ type: "call", label: "Call " + PHONE }, { type: "page", href: "contact/", label: "Contact" }],
        state: state
      };
    }
    state.lastIntent = best.id;
    var extra = "";
    if (ranked[1] && ranked[1].score >= 3 && ranked[1].intent.id !== best.id && !followed) {
      extra = " I also heard a second topic. Ask that next if you want.";
    }
    return {
      text: best.answer + extra,
      actions: best.actions || [],
      state: state,
      intent: best.id
    };
  }

  global.IngersollAnswerEngine = {
    reply: reply,
    escapeHtml: escapeHtml,
    intents: INTENTS,
    phone: PHONE,
    tel: TEL
  };
})(window);
