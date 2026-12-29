/* Isolated in-browser answer engine. A server-side model can replace PVCAnswerEngine.reply later. */
(function (global) {
  "use strict";

  var PHONE = "(608) 349-6726";
  var TEL = "tel:6083496726";
  var EMAIL = "Plattevillevet@gmail.com";
  var ADDRESS = "945 East Mineral Street, Platteville, WI 53818";

  var SYNONYMS = {
    hours: ["hour", "hours", "open", "close", "closed", "closing", "opening", "when"],
    weekend: ["weekend", "saturday", "sunday", "sat", "sun"],
    phone: ["phone", "call", "number", "telephone", "ring"],
    address: ["address", "located", "location", "where", "directions", "map", "find"],
    dog: ["dog", "dogs", "puppy", "pup", "canine", "retriever"],
    cat: ["cat", "cats", "kitten", "feline", "tabby"],
    farm: ["farm", "cattle", "cow", "cows", "calf", "calves", "horse", "horses", "livestock", "large", "bovine", "sheep", "goat", "herd"],
    smallpet: ["rabbit", "bunny", "ferret", "bird", "birds", "reptile", "iguana", "lizard", "4h", "4-h"],
    appointment: ["appointment", "appt", "book", "schedule", "visit", "request", "reserve"],
    price: ["price", "cost", "how much", "fee", "charge", "expensive", "pricing"],
    sick: ["sick", "ill", "hurt", "injured", "injury", "vomit", "vomiting", "diarrhea", "limp", "limping", "bleeding", "seizure", "collapse", "not eating", "won't eat", "emergency", "urgent", "dying", "poison", "hit by"],
    medicine: ["medicine", "medication", "dose", "dosage", "antibiotic", "pill", "prescribe", "diagnos", "what is wrong", "what's wrong", "symptom"],
    parking: ["parking", "park", "lot"],
    facebook: ["facebook", "fb", "website", "site", "online"],
    payment: ["payment", "pay", "card", "credit", "insurance", "carecredit"],
    surgery: ["surgery", "spay", "neuter", "operation"],
    review: ["review", "reviews", "rating", "stars", "clients say"],
    newpatient: ["new patient", "first visit", "new client", "register"],
    bring: ["bring", "records", "what should i bring", "paperwork"],
    help: ["help inside", "steps", "carry", "can't lift", "cannot lift", "assistance"]
  };

  var DIAGNOSE_GUARD = [
    "diagnos", "what is wrong", "what's wrong", "whats wrong", "do you think",
    "is it serious", "should i give", "how much medicine", "dosage", "dose of",
    "prescribe", "antibiotic", "ibuprofen", "tylenol", "aspirin", "benadryl",
    "is this normal", "will he be ok", "will she be ok", "treatment for",
    "home remedy", "what medicine", "which medicine"
  ];

  function escapeHtml(str) {
    return String(str)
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
      .replace(/[^a-z0-9+\s-]/g, " ")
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
        var cost = a[i - 1] === b[j - 1] ? 0 : 1;
        cur[j] = Math.min(cur[j - 1] + 1, prev[j] + 1, prev[j - 1] + cost);
      }
      prev = cur;
    }
    return prev[b.length];
  }

  function fuzzyHas(text, word) {
    if (text.indexOf(word) !== -1) return true;
    if (word.length < 4) return false;
    var tokens = text.split(" ");
    for (var i = 0; i < tokens.length; i++) {
      if (Math.abs(tokens[i].length - word.length) > 2) continue;
      if (levenshtein(tokens[i], word) <= (word.length > 6 ? 2 : 1)) return true;
    }
    return false;
  }

  function hasAny(text, list) {
    for (var i = 0; i < list.length; i++) {
      if (fuzzyHas(text, list[i]) || text.indexOf(list[i]) !== -1) return true;
    }
    return false;
  }

  function expand(text) {
    var extra = [];
    Object.keys(SYNONYMS).forEach(function (key) {
      if (hasAny(text, SYNONYMS[key])) extra.push(key);
    });
    return text + " " + extra.join(" ");
  }

  function actions() {
    var list = [];
    for (var i = 0; i < arguments.length; i++) list.push(arguments[i]);
    return list;
  }

  var A = {
    call: { type: "call", label: "Call " + PHONE, href: TEL },
    planner: { type: "link", label: "Open visit planner", href: "planner/" },
    request: { type: "form", label: "Start a request", href: "new-patients/" },
    visit: { type: "link", label: "Visiting the clinic", href: "visit/" },
    pets: { type: "link", label: "Pets and companions", href: "pets/" },
    farm: { type: "link", label: "Farm and large animals", href: "farm/" },
    contact: { type: "link", label: "Contact page", href: "contact/" },
    reviews: { type: "link", label: "Review themes", href: "reviews/" },
    about: { type: "link", label: "About the clinic", href: "about/" },
    newp: { type: "link", label: "New patients", href: "new-patients/" }
  };

  function diagnoseBlock() {
    return {
      intent: "no-diagnose",
      text: "A veterinarian needs to look at this with you. Please call us at " + PHONE + " and tell us what you are seeing. If an animal is in sudden distress and you cannot reach us, contact the nearest emergency veterinary service.",
      actions: actions(A.call, A.contact)
    };
  }

  var INTENTS = [
    { id: "hours", keys: ["hours", "open", "close", "when are you", "hours & free parking", "hours and free parking"], reply: "We are open Monday through Friday, 8 AM to 5 PM. We are closed Saturday and Sunday. There is a free parking lot at 945 East Mineral Street.", acts: [A.call, A.visit] },
    { id: "weekend", keys: ["weekend", "saturday", "sunday"], reply: "We are closed Saturday and Sunday. Call " + PHONE + " if you need to ask about care then.", acts: [A.call] },
    { id: "open-now", keys: ["open now", "are you open", "still open"], reply: "Our hours are Monday through Friday, 8 AM to 5 PM. Call " + PHONE + " to see if we can see you now.", acts: [A.call] },
    { id: "location", keys: ["address", "located", "where", "location"], reply: "You will find us at " + ADDRESS + ".", acts: [A.visit, A.contact] },
    { id: "phone", keys: ["phone", "number", "call you"], reply: "Call us at " + PHONE + ". You can also request a callback and reception will call you.", acts: [A.call, A.request] },
    { id: "email", keys: ["email", "gmail", "write"], reply: "You can email us at " + EMAIL + ". If an animal is sick, please call.", acts: [A.call, A.contact] },
    { id: "dogs", keys: ["dog", "puppy", "canine"], reply: "Yes, we see dogs. Call us to set up a visit and we will tell you what to bring.", acts: [A.pets, A.call] },
    { id: "cats", keys: ["cat", "kitten", "feline"], reply: "Yes, we see cats. Call us to set up a visit. A carrier helps if you have one.", acts: [A.pets, A.call] },
    { id: "pets-general", keys: ["pet", "companion", "small animal", "companion pet visit"], reply: "Companion pets are seen in the clinic at 945 East Mineral Street. Call us and tell us who is coming in.", acts: [A.pets, A.planner, A.call] },
    { id: "farm", keys: ["farm", "large animal", "livestock", "cattle", "cow"], reply: "Yes, we are a large and small animal clinic. Call us to arrange care for cattle and other farm animals.", acts: [A.farm, A.call] },
    { id: "farm-calls", keys: ["farm call", "large animal farm call", "come out", "come to the farm", "house call", "on the farm"], reply: "Much of our large animal work happens on the farm. Call " + PHONE + " and we will arrange the visit.", acts: [A.call, A.farm] },
    { id: "calves", keys: ["calf", "calves", "baby calf"], reply: "Call us before you load a calf. We will tell you whether to bring the calf in or have us come out.", acts: [A.farm, A.planner, A.call] },
    { id: "horses", keys: ["horse", "horses", "equine"], reply: "Call us and tell us about the horse. We will let you know how we can help and where the visit should happen.", acts: [A.farm, A.call] },
    { id: "sheep", keys: ["sheep", "goat", "lamb"], reply: "Call us about sheep or goats. We will tell you whether to bring the animal in or have us come to the farm.", acts: [A.call, A.farm] },
    { id: "smallpets", keys: ["rabbit", "ferret", "bird", "reptile", "iguana", "4-h", "4h"], reply: "Call us if you have a rabbit, ferret, bird, or reptile, including a 4-H animal. We will tell you if we can see that patient.", acts: [A.call, A.pets] },
    { id: "appointment", keys: ["appointment", "book", "schedule", "request a visit"], reply: "Call " + PHONE + " to request a visit. You can also use the request form on this site, then call us to confirm.", acts: [A.call, A.request, A.planner] },
    { id: "new-patient", keys: ["new patient", "first visit", "new client"], reply: "If you are new, call us and say so. Have the animal type, name, age if you know it, and the reason for the visit ready.", acts: [A.newp, A.call] },
    { id: "sick", keys: ["sick", "injured", "hurt", "emergency", "urgent", "vomit", "limp", "bleeding"], reply: "Please call us at " + PHONE + " and tell us what you are seeing. A veterinarian should hear this directly. If the animal is in sudden distress and you cannot reach us, contact the nearest emergency veterinary service. We are open weekdays, 8 AM to 5 PM.", acts: [A.call] },
    { id: "parking", keys: ["parking", "park", "lot"], reply: "There is a free parking lot at the clinic.", acts: [A.visit] },
    { id: "facebook", keys: ["facebook", "website", "online"], reply: "You can find us on Facebook. For a visit, calling is the surest way to reach the front desk.", acts: [{ type: "ext", label: "Open Facebook", href: "https://www.facebook.com/p/Platteville-Veterinary-Clinic-100063487394511/" }, A.contact] },
    { id: "price", keys: ["price", "cost", "how much", "fee"], reply: "The front desk can tell you what a visit costs. Call " + PHONE + " and ask about the visit you have in mind.", acts: [A.call] },
    { id: "payment", keys: ["payment", "pay", "card", "insurance"], reply: "Call us to ask what payment methods we accept.", acts: [A.call] },
    { id: "longevity", keys: ["how long", "years", "since when", "established"], reply: "We have cared for animals in Platteville for many years. Call us if you want to talk with the front desk.", acts: [A.about] },
    { id: "reviews", keys: ["review", "rating", "stars", "clients say"], reply: "Clients often tell us they leave understanding the visit, and that the clinic feels clean and the staff kind.", acts: [A.reviews] },
    { id: "help-inside", keys: ["help inside", "steps", "carry", "lift", "assistance"], reply: "Call ahead and ask if someone can help you get the animal inside.", acts: [A.call, A.visit] },
    { id: "bring", keys: ["bring", "records", "paperwork", "what should i"], reply: "Bring any records you have, a note of your concerns, and the animal's name and age if you know them.", acts: [A.visit, A.call] },
    { id: "surgery", keys: ["surgery", "spay", "neuter"], reply: "Call us to ask about surgery, including spay or neuter, and we will tell you what we can schedule.", acts: [A.call] },
    { id: "directions", keys: ["directions", "map", "how do i get"], reply: "Use " + ADDRESS + " in your maps app. The visit page also has a directions link.", acts: [A.visit, A.contact] },
    { id: "dental", keys: ["dental", "teeth", "cleaning"], reply: "Call us to ask about dental care for your animal.", acts: [A.call] },
    { id: "boarding", keys: ["board", "boarding", "kennel"], reply: "Call us to ask whether boarding is available.", acts: [A.call] },
    { id: "grooming", keys: ["groom", "grooming", "bath"], reply: "Call us to ask whether grooming is available.", acts: [A.call] },
    { id: "vaccines", keys: ["vaccine", "vaccination", "shots", "rabies"], reply: "Call us and we will talk through what your animal may need.", acts: [A.call] },
    { id: "diagnostics", keys: ["xray", "x-ray", "bloodwork", "lab", "ultrasound", "diagnos"], reply: "Please call us with that question so a veterinarian can help.", acts: [A.call] },
    { id: "euthanasia", keys: ["euthanasia", "put down", "put to sleep", "end of life"], reply: "Please call us so you can talk with the staff about this.", acts: [A.call] },
    { id: "walk-in", keys: ["walk in", "walk-in", "without appointment"], reply: "Please call before you come so we can tell you the best time.", acts: [A.call] },
    { id: "wait", keys: ["wait", "how soon", "same day"], reply: "Call us to ask about today. The front desk can tell you what is open.", acts: [A.call] },
    { id: "cancel", keys: ["cancel", "reschedule", "change appointment"], reply: "Call " + PHONE + " to cancel or change a visit.", acts: [A.call] },
    { id: "records", keys: ["transfer records", "previous vet", "records from"], reply: "Call us and ask how to send prior records. Bring what you already have if you are coming in.", acts: [A.call, A.newp] },
    { id: "refill", keys: ["refill", "prescription", "rx"], reply: "Please call us about a refill or prescription. The clinic team can help with that.", acts: [A.call] },
    { id: "planner", keys: ["planner", "who's coming", "whos coming", "which door"], reply: "The visit planner asks who is coming in and why, then tells you what to have ready when you call.", acts: [A.planner] },
    { id: "pets-page", keys: ["pets page", "companion page"], reply: "The pets page is for dogs, cats, and other companion animals.", acts: [A.pets] },
    { id: "farm-page", keys: ["farm page", "large animal page"], reply: "The farm page is for cattle, calves, and other large animals. Call us to arrange care.", acts: [A.farm] },
    { id: "visit-page", keys: ["visiting", "what to expect", "parking page"], reply: "The visit page has our hours, parking, address, and a few notes for the trip.", acts: [A.visit] },
    { id: "about-page", keys: ["about", "who are the vets", "staff"], reply: "We are a large and small animal clinic in Platteville. Call us if you want to speak with the front desk.", acts: [A.about] },
    { id: "contact-page", keys: ["contact", "reach you"], reply: "Call " + PHONE + " or email " + EMAIL + ". The contact page has the same details.", acts: [A.contact, A.call] },
    { id: "callback", keys: ["busy", "no answer", "can't get through", "cannot get through", "request callback", "callback"], reply: "Leave your name and number and reception can call you back. You can also call " + PHONE + ". If an animal is in sudden distress, contact the nearest emergency veterinary service.", acts: [A.call, A.request] },
    { id: "after-hours", keys: ["after hours", "night", "tonight", "closed now"], reply: "We close at 5 PM on weekdays, and we are closed on weekends. Call " + PHONE + ". If you cannot reach us and the animal is in distress, contact the nearest emergency veterinary service.", acts: [A.call] },
    { id: "hello", keys: ["hello", "hi", "hey", "good morning", "good afternoon"], reply: "Hello, this is the reception desk. I can help with hours, directions, a pet visit, or a farm call.", acts: [A.call, A.planner] },
    { id: "thanks", keys: ["thanks", "thank you", "appreciate"], reply: "You are welcome. Call " + PHONE + " if you still need us.", acts: [A.call] },
    { id: "bye", keys: ["bye", "goodbye", "that's all"], reply: "Take care. Our number is " + PHONE + ".", acts: [A.call] },
    { id: "who", keys: ["who are you", "are you a vet", "robot", "bot"], reply: "I am the front desk helper. I am not a veterinarian, and I do not diagnose.", acts: [A.about] },
    { id: "preview", keys: ["preview", "concept", "passing lane", "passing-lane"], reply: "For a real visit, please call us at " + PHONE + ".", acts: [A.contact] },
    { id: "privacy", keys: ["privacy", "data"], reply: "Chat stays in your browser. Nothing typed here is sent to the clinic.", acts: [{ type: "link", label: "Privacy", href: "privacy/" }] },
    { id: "human", keys: ["talk to a person", "real person", "receptionist"], reply: "Please call us at " + PHONE + " to speak with the front desk.", acts: [A.call] },
    { id: "address-email-both", keys: ["how can i reach"], reply: "Call " + PHONE + " or email " + EMAIL + ". We are at " + ADDRESS + ".", acts: [A.call, A.contact] },
    { id: "monday", keys: ["monday", "tuesday", "wednesday", "thursday", "friday"], reply: "We are open weekdays, 8 AM to 5 PM. Call us to confirm the day you have in mind.", acts: [A.call, A.visit] },
    { id: "saturday-follow", keys: ["what about saturday", "and saturday"], reply: "We are closed Saturday. Call us if you need to ask about care then.", acts: [A.call] },
    { id: "sunday-follow", keys: ["what about sunday", "and sunday"], reply: "We are closed Sunday. Call us if you need to ask about care then.", acts: [A.call] },
    { id: "intake-start", keys: ["help me request", "guide me", "intake"], reply: "I can collect a few details for a request. First, who is the patient: dog, cat, other small pet, calf, or large animal?", acts: [], intake: "patient" },
    { id: "emergency-farm", keys: ["cow down", "horse down", "farm emergency", "calf emergency"], reply: "Please call " + PHONE + " now and tell us the animal and location. If you cannot reach us, contact the nearest emergency veterinary service.", acts: [A.call, A.farm] }
  ];

  function scoreIntent(text, intent) {
    var score = 0;
    for (var i = 0; i < intent.keys.length; i++) {
      var key = intent.keys[i];
      if (text.indexOf(key) !== -1) score += key.split(" ").length > 1 ? 4 : 2;
      else if (fuzzyHas(text, key)) score += 1;
    }
    return score;
  }

  function prefixPath(href, depth) {
    if (!href || href.indexOf("http") === 0 || href.indexOf("tel:") === 0 || href.indexOf("mailto:") === 0) return href;
    var prefix = depth ? "../".repeat(depth) : "";
    return prefix + href;
  }

  function applyDepth(acts, depth) {
    return (acts || []).map(function (a) {
      return { type: a.type, label: a.label, href: prefixPath(a.href, depth || 0) };
    });
  }

  function intakeReply(text, state, depth) {
    var step = state.intake;
    if (step === "patient") {
      state.patient = text;
      state.intake = "reason";
      return { intent: "intake-reason", text: "Got it. What is the reason for the visit: a checkup, a sick or injured animal, a new patient, or a farm call?", actions: applyDepth([A.call], depth), state: state };
    }
    if (step === "reason") {
      state.reason = text;
      state.intake = "name";
      return { intent: "intake-name", text: "What is the animal's name, if it has one? You can also say skip.", actions: [], state: state };
    }
    if (step === "name") {
      state.animalName = text === "skip" ? "" : text;
      state.intake = null;
      try {
        sessionStorage.setItem("pvc-prefill", JSON.stringify({
          animalType: state.patient || "",
          reason: state.reason || "",
          animalName: state.animalName || ""
        }));
      } catch (e) {}
      return {
        intent: "intake-done",
        text: "I saved those details for the request form. Call " + PHONE + " to actually request the visit.",
        actions: applyDepth([A.call, A.request], depth),
        state: state
      };
    }
    return null;
  }

  function reply(message, state) {
    state = state || {};
    var depth = state.depth || 0;
    var raw = String(message || "");
    var text = expand(normalize(raw));
    if (!text) {
      return { intent: "empty", text: "Type a question, or tap a suggestion. For a health concern, call " + PHONE + ".", actions: applyDepth([A.call], depth), state: state };
    }

    for (var g = 0; g < DIAGNOSE_GUARD.length; g++) {
      if (text.indexOf(DIAGNOSE_GUARD[g]) !== -1) {
        var blocked = diagnoseBlock();
        blocked.actions = applyDepth(blocked.actions, depth);
        blocked.state = state;
        return blocked;
      }
    }

    if (state.intake) {
      var continued = intakeReply(normalize(raw), state, depth);
      if (continued) return continued;
    }

    if (state.lastIntent === "hours" && /saturday|sunday|weekend/.test(text)) {
      return { intent: "weekend", text: "We are closed Saturday and Sunday. Call us if you need to ask about care then.", actions: applyDepth([A.call], depth), state: Object.assign({}, state, { lastIntent: "weekend" }) };
    }

    var best = null;
    var bestScore = 0;
    var second = 0;
    var urgent = /(sick|injured|hurt|emergency|urgent|vomit|limp|bleeding|distress)/.test(text);
    for (var i = 0; i < INTENTS.length; i++) {
      var s = scoreIntent(text, INTENTS[i]);
      if (urgent && (INTENTS[i].id === "sick" || INTENTS[i].id === "emergency-farm")) s += 6;
      if (text.indexOf("hours") !== -1 && INTENTS[i].id === "hours") s += 6;
      if (text.indexOf("callback") !== -1 && INTENTS[i].id === "callback") s += 6;
      if (s > bestScore) {
        second = bestScore;
        bestScore = s;
        best = INTENTS[i];
      } else if (s > second) {
        second = s;
      }
    }

    if (!best || bestScore < 2) {
      return {
        intent: "fallback",
        text: "I am not sure I caught that. I can help with hours, directions, pets, farm calls, and visit requests. For anything about an animal's health, please call " + PHONE + ".",
        actions: applyDepth([A.call, A.contact, A.planner], depth),
        state: state
      };
    }

    if (best.id === "sick" || best.id === "emergency-farm" || best.id === "diagnostics" || best.id === "refill" || best.id === "vaccines") {
      // keep the safe, non-diagnostic wording already stored
    }

    var next = Object.assign({}, state, { lastIntent: best.id, intake: best.intake || state.intake || null });
    return {
      intent: best.id,
      text: best.reply,
      actions: applyDepth(best.acts, depth),
      state: next,
      score: bestScore,
      runnerUp: second
    };
  }

  global.PVCAnswerEngine = {
    version: 1,
    intentCount: INTENTS.length,
    escapeHtml: escapeHtml,
    reply: reply,
    greeting: function (depth) {
      return {
        intent: "greeting",
        text: "Hello, this is the reception desk at Platteville Veterinary Clinic. I can help with hours, directions, a companion pet visit, or a large animal farm call. How can I help?",
        actions: applyDepth([A.call, A.planner, A.request], depth || 0)
      };
    },
    suggestions: [
      "Companion pet visit",
      "Large animal farm call",
      "Hours & free parking",
      "Request a callback"
    ]
  };
})(window);
