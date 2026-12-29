/* In-browser estimate desk. Isolated so a server model can replace reply() later. */
(function (root) {
  const PHONE = "(608) 778-7926";
  const TEL = "tel:6087787926";

  const intents = [
    { id: "hours", keys: ["hours", "open", "opening", "close", "closing", "when are you", "what time", "horario"], answer: "We are open Monday to Friday and closed Saturday and Sunday. Call to confirm the opening time. We close at 5 PM." },
    { id: "saturday", keys: ["saturday", "sat", "weekend"], follow: "hours", answer: "We are closed Saturday. Call " + PHONE + " on a weekday and we will confirm a time." },
    { id: "sunday", keys: ["sunday", "sun"], follow: "hours", answer: "We are closed Sunday. Call on a weekday, or send an estimate request and we will follow up." },
    { id: "weekday", keys: ["monday", "tuesday", "wednesday", "thursday", "friday", "weekday"], follow: "hours", answer: "Weekdays are our open days. Call to confirm the opening time before you drive over." },
    { id: "location", keys: ["where", "located", "address", "location", "find you", "college farm"], answer: "Kase Auto Body is at 162 College Farm Road, Platteville, WI 53818." },
    { id: "directions", keys: ["directions", "map", "gps", "drive", "how do i get"], answer: "Use 162 College Farm Road, Platteville, WI 53818 in your maps app. If you are coming in after a storm, call first so the shop knows you are on the way." },
    { id: "phone", keys: ["phone", "number", "call", "telephone", "ring"], answer: "Call Kase Auto Body at " + PHONE + "." },
    { id: "old-phone", keys: ["348-2680", "3482680", "old number"], answer: "Call us at (608) 778-7926." },
    { id: "email", keys: ["email", "e-mail", "mail"], answer: "You can email ryan@kaseautobody.com. For a repair question, calling is usually faster." },
    { id: "facebook", keys: ["facebook", "fb", "social"], answer: "Find us on Facebook at facebook.com/KaseAutoBody." },
    { id: "hail", keys: ["hail", "hailstorm", "hail storm", "dents from hail", "storm damage"], answer: "Yes. We repair hail damage, including the kind of dents left after a storm like the one in 2025. Start with a free estimate. You can mark the panels on the hail map." },
    { id: "after-hail", keys: ["after a hail", "what should i do after", "just hailed", "storm hit"], answer: "If it is safe, take photos of the dents in good light, note the date, and call for a free estimate. We need to see the vehicle before we talk about the repair." },
    { id: "collision", keys: ["collision", "crash", "accident", "wreck", "fender bender", "hit", "rear ended", "front end"], answer: "Yes. We do collision and body repair. Bring the vehicle in, or call, for a free estimate. We cannot quote a repair from a chat." },
    { id: "pdr", keys: ["paintless", "pdr", "dent repair", "door ding", "ding"], answer: "We do paintless dent repair. It is often used when the paint is still intact. We have to see the panel to say whether it fits." },
    { id: "pdr-vs", keys: ["paintless vs", "pdr or paint", "when is paintless"], answer: "Paintless work keeps the factory paint when the metal can be moved back and the finish is not cracked. If paint is broken, conventional body and paint may be needed. The estimate is the place to sort that out." },
    { id: "estimate", keys: ["free estimate", "estimate", "quote", "look at it", "inspect"], answer: "Estimates are free. Call " + PHONE + " or start an estimate request." },
    { id: "online-estimate", keys: ["request an estimate online", "online estimate", "form", "submit"], answer: "You can fill the estimate request on this site. Call " + PHONE + " if you want to talk with us directly." },
    { id: "insurance", keys: ["insurance", "claim", "adjuster", "geico", "state farm", "progressive", "allstate"], answer: "We can help with insurance company paperwork and talk through the repair. We cannot promise a claim result, a rental, or a payment." },
    { id: "choose-shop", keys: ["choose my shop", "shop my insurance", "suggested shop", "have to use", "preferred shop"], answer: "In general, you can ask to use the shop you choose. Keep that conversation with your insurer, and let the estimate describe the damage. We can explain how we usually handle the paperwork." },
    { id: "deductible", keys: ["deductible", "out of pocket"], answer: "Deductibles depend on your policy. Ask your insurer, then talk with us about the repair plan." },
    { id: "warranty", keys: ["warranty", "guarantee", "lifetime"], answer: "Ask us about the warranty when you call so you know what it covers on your repair." },
    { id: "glass", keys: ["glass", "windshield", "window", "chip", "cracked glass"], answer: "We replace automotive glass. Call about your windshield or other glass and we will set up a look at the vehicle." },
    { id: "motorcycle", keys: ["motorcycle", "bike", "harley", "motorbike"], answer: "We work on motorcycles. Call with the year and model and we will tell you if we can take it in." },
    { id: "towing", keys: ["towing", "tow", "wrecker", "can't drive", "cannot drive"], answer: "We offer towing. If the vehicle is not safe to drive, call " + PHONE + " and ask about a tow. If anyone is hurt or you are in traffic, call emergency services first." },
    { id: "cost", keys: ["how much", "cost", "price", "pricing", "expensive", "dollar"], answer: "We cannot quote a repair price here. The damage has to be seen. Estimates are free. Call " + PHONE + "." },
    { id: "duration", keys: ["how long", "when will it be done", "turnaround", "days", "ready"], answer: "Repair time depends on the damage, parts, and the schedule. We cannot promise a date in chat. Ask when you call for the estimate." },
    { id: "owner", keys: ["owner", "who owns", "ryan", "who is the owner"], answer: "Ryan owns the shop and does the painting. Call if you want to talk with him about the vehicle." },
    { id: "paint", keys: ["paint", "refinish", "booth", "respray", "color match"], answer: "Paint and refinishing are part of the body work. Ryan does the painting. Color match and blend decisions belong in the estimate." },
    { id: "reviews", keys: ["reviews", "customers say", "rating", "stars", "reputation"], answer: "People come to us for hail work, careful estimates, and help with insurance paperwork. Every repair still starts with looking at the vehicle." },
    { id: "name", keys: ["kase", "autobody", "auto body", "who are you"], answer: "This is Kase Auto Body in Platteville, also written Kase Autobody." },
    { id: "services", keys: ["services", "what do you do", "what can you", "offer"], answer: "We do hail repair, collision repair, paintless dent repair, paint, glass replacement, motorcycle repair, and towing. Estimates are free." },
    { id: "photos", keys: ["photos", "pictures", "text photos", "send pictures"], answer: "Photos help, especially after hail. Bring them or text them when you call. The form on this site does not upload files." },
    { id: "appointment", keys: ["appointment", "book", "schedule", "drop off", "dropoff", "walk in"], answer: "Call " + PHONE + " to ask about dropping the vehicle off. We are open weekdays. Confirm the opening time." },
    { id: "multiple", keys: ["two vehicles", "both cars", "multiple", "truck and car"], answer: "We can look at more than one vehicle. Call and we will talk through scheduling." },
    { id: "deer", keys: ["deer", "animal", "hit a deer"], answer: "Deer hits are collision damage. If the vehicle is unsafe, do not drive it. Call the shop about a tow and a free estimate. If anyone is hurt, call emergency services." },
    { id: "bumper", keys: ["bumper", "grille", "headlight"], answer: "Bumper and front-end damage is collision work. The shop needs to see it. Hidden damage is common after a hit, which is why the estimate matters." },
    { id: "cracked-paint", keys: ["cracked paint", "paint cracked", "paint broken"], answer: "If the paint is cracked, paintless repair may not be the right path. Note it on the hail map and ask for a free estimate." },
    { id: "hail-map", keys: ["hail map", "damage map", "mark panels", "tool"], answer: "Open the hail damage map, tap the panels, set how they look, and send that summary into the estimate request." },
    { id: "platteville", keys: ["platteville", "wisconsin", "53818"], answer: "Yes. We are in Platteville, Wisconsin, at 162 College Farm Road." },
    { id: "safety-gas", keys: ["gas smell", "smell gas", "fuel leak", "gasoline"], answer: "If you smell gas, get away from the vehicle, avoid sparks, and call emergency services. Do not start the engine. After you are safe, the shop can talk about body damage." },
    { id: "safety-co", keys: ["carbon monoxide", "co alarm", "co detector"], answer: "If a CO alarm is sounding, get fresh air and call emergency services. That is not a body shop question until everyone is safe." },
    { id: "roadside", keys: ["roadside", "stranded", "on the highway", "shoulder"], answer: "If you are on a roadway, get to a safe spot if you can and call emergency services or roadside help. When the vehicle is safe to move, call the shop about towing and an estimate." },
    { id: "after-hours", keys: ["after hours", "night", "emergency tonight", "closed now"], answer: "We are closed nights and weekends. If anyone is in danger, call emergency services." },
    { id: "rental", keys: ["rental", "loaner", "courtesy car"], answer: "Ask us about a rental when you call, and ask your insurer what your policy covers." },
    { id: "parts", keys: ["oem", "aftermarket", "parts"], answer: "Parts choices belong in the estimate conversation. We will talk through that after we see the vehicle." },
    { id: "frame", keys: ["frame", "unibody", "structural"], answer: "Structural questions need an in-person inspection. Call for a free estimate." },
    { id: "rust", keys: ["rust", "corrosion"], answer: "Call and ask whether we can look at the rust. We will tell you after we see it." },
    { id: "privacy", keys: ["privacy", "what do you do with", "data"], answer: "Chat stays in your browser. If you want the shop, call " + PHONE + "." },
    { id: "concept", keys: ["concept", "preview", "passing lane", "who built", "website"], answer: "This website is a concept preview by Passing-Lane Digital." },
    { id: "human", keys: ["talk to someone", "real person", "human", "speak to"], answer: "Call us at " + PHONE + ". That is the direct line." },
    { id: "thanks", keys: ["thanks", "thank you", "appreciate"], answer: "Glad to help. Call the shop if you want a real estimate, or map the damage and open the request form." },
    { id: "hello", keys: ["hello", "hi", "hey", "good morning", "good afternoon"], answer: "Estimate desk here. Ask about hail, collision, hours, or a free estimate." },
    { id: "bye", keys: ["bye", "goodbye", "that's all"], answer: "Take care. The shop number is " + PHONE + " if you want to talk with them directly." },
    { id: "open-now", keys: ["open now", "are you open", "open today"], answer: "We are open Monday to Friday and closed weekends. Call " + PHONE + " to confirm today's opening time." }
  ];

  const synonyms = {
    hale: "hail",
    hailing: "hail",
    collison: "collision",
    colision: "collision",
    paintles: "paintless",
    estimat: "estimate",
    insurence: "insurance",
    insurnace: "insurance",
    plattevile: "platteville",
    platville: "platteville",
    windsheild: "windshield",
    motercycle: "motorcycle",
    warrenty: "warranty",
    qoute: "quote"
  };

  function normalize(text) {
    let t = String(text || "").toLowerCase();
    t = t.replace(/[^a-z0-9+\s-]/g, " ");
    Object.keys(synonyms).forEach(function (bad) {
      t = t.replace(new RegExp("\\b" + bad + "\\b", "g"), synonyms[bad]);
    });
    return t.replace(/\s+/g, " ").trim();
  }

  function scoreIntent(intent, text) {
    let score = 0;
    intent.keys.forEach(function (k) {
      if (text.indexOf(k) !== -1) score += k.split(" ").length + 1;
    });
    return score;
  }

  function actionsFor(id) {
    const call = { label: "Call the shop", href: TEL };
    const form = { label: "Estimate request", action: "form" };
    const map = { label: "Open hail map", href: root.KASE_BASE + "hail/#map" };
    const contact = { label: "Contact page", href: root.KASE_BASE + "contact/" };
    if (id === "hail" || id === "after-hail" || id === "hail-map" || id === "cracked-paint") return [map, form, call];
    if (id === "cost" || id === "estimate" || id === "online-estimate" || id === "collision" || id === "pdr") return [form, call];
    if (id === "phone" || id === "human" || id === "towing" || id === "appointment") return [call, contact];
    if (id === "location" || id === "directions") return [{ label: "Directions", href: "https://maps.google.com/?q=162+College+Farm+Road+Platteville+WI+53818" }, call];
    if (id === "facebook") return [{ label: "Facebook", href: "https://www.facebook.com/KaseAutoBody" }, call];
    return [call, form];
  }

  function greet() {
    return {
      text: "Estimate desk. Ask about hail, collision, hours, or a free estimate. I will not quote a price.",
      chips: ["What are your hours?", "Do you repair hail damage?", "Do you offer free estimates?", "Where are you located?"],
      actions: [{ label: "Call " + PHONE, href: TEL }]
    };
  }

  function intakeStep(state, text) {
    const intake = state.intake || { step: 0, data: {} };
    const t = text.trim();
    if (intake.step === 0) {
      intake.step = 1;
      state.intake = intake;
      return { text: "I can walk you through an estimate request. What is your name?", intake: true };
    }
    if (intake.step === 1) {
      intake.data.name = t;
      intake.step = 2;
      return { text: "Thanks. What phone number should the shop use?", intake: true };
    }
    if (intake.step === 2) {
      intake.data.phone = t;
      intake.step = 3;
      return { text: "What is the vehicle year, make, and model?", intake: true };
    }
    if (intake.step === 3) {
      intake.data.vehicle = t;
      intake.step = 4;
      return { text: "What happened? Hail, collision, deer, glass, or something else?", intake: true };
    }
    if (intake.step === 4) {
      intake.data.damage = t;
      intake.step = 5;
      return { text: "Is an insurance claim involved? Yes, no, or not sure.", intake: true };
    }
    intake.data.insurance = t;
    intake.step = 6;
    state.prefill = intake.data;
    return {
      text: "I have the details. Open the estimate request and I will fill what I can.",
      actions: [{ label: "Open prefilled form", action: "form" }, { label: "Call the shop", href: TEL }],
      prefill: intake.data
    };
  }

  function reply(raw, state) {
    state = state || {};
    const text = normalize(raw);
    if (!text) {
      return { text: "Ask a question, or call " + PHONE + ".", actions: [{ label: "Call the shop", href: TEL }] };
    }

    if (state.intake && state.intake.step < 6 && !/^(cancel|stop|never mind)$/.test(text)) {
      return intakeStep(state, raw);
    }

    if (/(start|begin).*(estimate|request)|help me (request|start)|walk me through/.test(text)) {
      state.intake = { step: 0, data: {} };
      return intakeStep(state, raw);
    }

    if (state.lastIntent === "hours" && /(saturday|sunday|weekend|monday|opening)/.test(text)) {
      const follow = intents.find(function (i) { return i.id === (text.indexOf("sunday") !== -1 ? "sunday" : text.indexOf("saturday") !== -1 || text.indexOf("weekend") !== -1 ? "saturday" : "weekday"); });
      state.lastIntent = follow.id;
      return { text: follow.answer, actions: actionsFor(follow.id) };
    }

    const ranked = intents
      .map(function (intent) { return { intent: intent, score: scoreIntent(intent, text) }; })
      .filter(function (row) { return row.score > 0; })
      .sort(function (a, b) { return b.score - a.score; });

    if (!ranked.length) {
      return {
        text: "I do not have that detail here. Call " + PHONE + " and ask us, or try hours, hail, insurance, or a free estimate.",
        actions: [{ label: "Call the shop", href: TEL }, { label: "Contact page", href: root.KASE_BASE + "contact/" }]
      };
    }

    const top = ranked[0].intent;
    state.lastIntent = top.id;
    let answer = top.answer;
    if (ranked[1] && ranked[1].score >= ranked[0].score - 1 && ranked[1].intent.id !== top.id) {
      answer += " " + ranked[1].intent.answer;
    }
    return { text: answer, actions: actionsFor(top.id), intent: top.id };
  }

  root.KaseChatEngine = {
    greet: greet,
    reply: reply,
    intents: intents,
    normalize: normalize
  };
})(window);
