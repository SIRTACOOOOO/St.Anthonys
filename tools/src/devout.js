/* ===== Devotions, notes, fasting/holy days, parish times, offline and reminders ===== */
(function(){
  const DV_KEY = "sa_dv", NT_KEY = "sa_notes";
  const dvGet = () => jparse(load(DV_KEY), {}); const dvSet = (o) => store(DV_KEY, JSON.stringify(o));
  const pad2 = (n) => String(n).padStart(2, "0");
  const addPage = (id, label, icon, group, after) => { if(PAGES.some((p) => p[0] === id)) return; const i = PAGES.findIndex((p) => p[0] === after); PAGES.splice(i < 0 ? PAGES.length : i + 1, 0, [id, label, icon, group]);
    if(!$("p-" + id)){ const s = document.createElement("section"); s.className = "page"; s.id = "p-" + id; const ft = document.querySelector("main > footer"), pg0 = document.querySelector(".page"); if(ft) ft.parentNode.insertBefore(s, ft); else (pg0 || document.body).parentNode.appendChild(s); } };
  addPage("devotions", "Devotions", "heart", "Pray & Read", "prayers");
  addPage("notes", "My Notes", "bookmark", "Pray & Read", "devotions");

  /* ---------------- prayers added to the prayer book ---------------- */
  PRAYERS.push(
    { id:"before-confession", t:"Prayer before Confession", en:"Come, Holy Spirit, enlighten my mind that I may see my sins as You see them. Give me an honest heart to name them, sorrow to hate them, and courage to turn from them. Mary, refuge of sinners, pray for me, that I may make a good confession and begin again. Amen." },
    { id:"after-confession", t:"Prayer after Confession", en:"Lord Jesus, I thank You for Your mercy. You have forgiven me and raised me up. Give me strength to keep my resolutions, to avoid the near occasions of sin, and to love You more each day. Mary, my Mother, keep me close to your Son. Amen." },
    { id:"how-to-confess", t:"Going to Confession — step by step", en:"1. Prepare: ask the Holy Spirit for light and make an examination of conscience (see Devotions).\n2. Begin: make the Sign of the Cross and say, “Bless me, Father, for I have sinned. It has been ___ since my last confession.”\n3. Confess your sins simply and honestly, by kind and, as best you can, by number. Mortal sins must be confessed.\n4. Listen to the priest’s counsel and accept the penance he gives you.\n5. Say an Act of Contrition aloud.\n6. The priest gives absolution. Answer “Amen.”\n7. Do your penance soon, and give thanks." }
  );
  PRAYERS.push(
    { id:"ec-jesus-prayer", t:"The Jesus Prayer", en:"Lord Jesus Christ, Son of God, have mercy on me, a sinner." },
    { id:"ec-trisagion", t:"The Trisagion (Thrice-Holy Hymn)", en:"Holy God, Holy Mighty, Holy Immortal, have mercy on us.\n(three times)\nGlory to the Father and to the Son and to the Holy Spirit, now and ever and unto ages of ages. Amen.\nHoly Immortal, have mercy on us." },
    { id:"ec-heavenly-king", t:"O Heavenly King", en:"O Heavenly King, the Comforter, the Spirit of truth, who art everywhere present and fillest all things, Treasury of blessings and Giver of life: come and abide in us, and cleanse us from every stain, and save our souls, O Good One." },
    { id:"ec-ephrem", t:"Prayer of St. Ephrem (Great Lent)", en:"O Lord and Master of my life, take from me the spirit of sloth, despair, lust of power and idle talk.\nBut give rather the spirit of chastity, humility, patience and love to Thy servant.\nYea, O Lord and King, grant me to see my own transgressions and not to judge my brother, for blessed art Thou, unto ages of ages. Amen." },
    { id:"ec-paschal-troparion", t:"Paschal Troparion", en:"Christ is risen from the dead, trampling down death by death, and upon those in the tombs bestowing life." },
    { id:"ec-meal-before", t:"Prayer before Meals (Eastern)", en:"The eyes of all look to Thee, O Lord, and Thou givest them their food in due season. Thou openest Thy hand and fillest every living thing with Thy favor.\n\nGlory to the Father, and to the Son, and to the Holy Spirit, now and ever, and unto ages of ages. Amen.\n\nO Christ our God, bless the food and drink of Thy servants, for Thou art holy, always, now and ever and unto ages of ages. Amen." },
    { id:"ec-meal-after", t:"Thanksgiving after Meals (Eastern)", en:"We thank Thee, O Christ our God, for Thou hast satisfied us with Thine earthly gifts. Deprive us not of Thy heavenly kingdom; but as Thou camest among Thy disciples, O Savior, and gavest them peace, come among us and save us." },
    { id:"ec-theotokos", t:"It Is Truly Meet", en:"It is truly meet to bless thee, O Theotokos, ever blessed and most pure and the Mother of our God. More honorable than the Cherubim and beyond compare more glorious than the Seraphim, without corruption thou gavest birth to God the Word. True Theotokos, we magnify thee." },
    { id:"ec-before-communion", t:"Prayer before Holy Communion (Eastern)", en:"I believe, O Lord, and I confess that Thou art truly the Christ, the Son of the living God, who camest into the world to save sinners, of whom I am first. Moreover I believe that this is truly Thine own most pure Body, and that this is truly Thine own precious Blood. Therefore I pray Thee: have mercy upon me and forgive my transgressions, voluntary and involuntary, of word and of deed, of knowledge and of ignorance. And make me worthy to partake without condemnation of Thy most pure Mysteries, unto the remission of my sins and unto life everlasting. Amen." }
  );
  if(window.PRAYER_CAT){ ["ec-jesus-prayer", "ec-trisagion", "ec-heavenly-king", "ec-ephrem", "ec-paschal-troparion", "ec-theotokos", "ec-before-communion", "ec-meal-before", "ec-meal-after"].forEach((k) => PRAYER_CAT[k] = "eastern"); if(!PRAYER_GROUPS.some((g) => g[0] === "eastern")) PRAYER_GROUPS.push(["eastern", "Byzantine Catholic prayers"]); }
  if(window.PRAYER_CAT){ ["before-confession", "after-confession", "how-to-confess", "contrition"].forEach((k) => PRAYER_CAT[k] = "confession"); if(!PRAYER_GROUPS.some((g) => g[0] === "confession")) PRAYER_GROUPS.push(["confession", "Confession and contrition"]); }

  /* ---------------- Rosary ---------------- */
  const MYST = {
    joyful:["The Joyful Mysteries", [["The Annunciation", "Luke 1:26–38"], ["The Visitation", "Luke 1:39–56"], ["The Nativity", "Luke 2:1–20"], ["The Presentation in the Temple", "Luke 2:22–38"], ["The Finding of Jesus in the Temple", "Luke 2:41–52"]]],
    luminous:["The Luminous Mysteries", [["The Baptism of Jesus", "Matthew 3:13–17"], ["The Wedding at Cana", "John 2:1–12"], ["The Proclamation of the Kingdom", "Mark 1:14–15"], ["The Transfiguration", "Matthew 17:1–8"], ["The Institution of the Eucharist", "Matthew 26:26–29"]]],
    sorrowful:["The Sorrowful Mysteries", [["The Agony in the Garden", "Luke 22:39–46"], ["The Scourging at the Pillar", "John 19:1"], ["The Crowning with Thorns", "Matthew 27:27–31"], ["The Carrying of the Cross", "John 19:17"], ["The Crucifixion", "Luke 23:33–46"]]],
    glorious:["The Glorious Mysteries", [["The Resurrection", "John 20:1–18"], ["The Ascension", "Acts 1:6–11"], ["The Descent of the Holy Spirit", "Acts 2:1–13"], ["The Assumption of Mary", "Revelation 12:1"], ["The Coronation of Mary", "Revelation 12:1"]]]
  };
  function mysterySetFor(d, f){
    const wd = d.getUTCDay();
    if(f === "ef"){
      if(wd === 0){ const E = Liturgy.easter(d.getUTCFullYear()), adv = Liturgy.advent1(d.getUTCFullYear()), sept = Liturgy.add(E, -63); return d >= adv || d < Liturgy.add(E, -63) ? (d >= Liturgy.add(E, -42) && d < E ? "sorrowful" : "joyful") : d >= Liturgy.add(E, -63) && d < E ? (d >= Liturgy.add(E, -42) ? "sorrowful" : "joyful") : "glorious"; }
      return ["", "joyful", "sorrowful", "glorious", "joyful", "sorrowful", "glorious"][wd];
    }
    return ["glorious", "joyful", "sorrowful", "glorious", "luminous", "sorrowful", "joyful"][wd];
  }
  const P_ = (id) => { const p = PRAYERS.find((x) => x.id === id); return p ? p.en : ""; };
  const ORD = ["First", "Second", "Third", "Fourth", "Fifth"];
  function rosarySteps(set){
    const S1 = [], m = MYST[set][1];
    S1.push({ h:"Sign of the Cross", t:P_("cross") }, { h:"Apostles’ Creed", t:P_("apostles") }, { h:"Our Father", t:P_("our-father") });
    ["for faith", "for hope", "for charity"].forEach((x, i) => S1.push({ h:"Hail Mary " + (i + 1) + "/3", sub:"Offered " + x, t:P_("hail-mary") }));
    S1.push({ h:"Glory Be", t:P_("glory-be") });
    m.forEach((mm, d) => {
      S1.push({ h:ORD[d] + " mystery: " + mm[0], sub:mm[1], t:"Think on this mystery.", dec:d + 1 }, { h:"Our Father", sub:ORD[d] + " decade", t:P_("our-father"), dec:d + 1 });
      for(let i = 1; i <= 10; i++) S1.push({ h:"Hail Mary " + i + "/10", sub:ORD[d] + " decade — " + mm[0], t:P_("hail-mary"), dec:d + 1 });
      S1.push({ h:"Glory Be", sub:ORD[d] + " decade", t:P_("glory-be"), dec:d + 1 }, { h:"Fatima Prayer", sub:ORD[d] + " decade", t:P_("fatima"), dec:d + 1 });
    });
    S1.push({ h:"Hail, Holy Queen", t:P_("salve") }, { h:"Sign of the Cross", t:P_("cross"), sub:"Rosary finished" });
    return S1;
  }
  const RS = { set:null, step:0 };
  function drawRosary(box){
    const f = form(), today = todayUTC(); const st = dvGet().rosary || {};
    const sugg = mysterySetFor(today, f);
    if(!RS.set){ RS.set = st.date === Liturgy.ymd(today) && st.set ? st.set : sugg; RS.step = st.date === Liturgy.ymd(today) && st.set === RS.set ? st.step || 0 : 0; }
    const steps = rosarySteps(RS.set); RS.step = Math.min(Math.max(RS.step, 0), steps.length - 1); const s = steps[RS.step];
    const sets = f === "ef" ? ["joyful", "sorrowful", "glorious"] : ["joyful", "luminous", "sorrowful", "glorious"];
    const pct = Math.round(RS.step / (steps.length - 1) * 100);
    const m = MYST[RS.set][1];
    box.innerHTML = '<div class="chips">' + sets.map((k) => '<button class="chip" data-set="' + k + '" aria-pressed="' + (k === RS.set) + '">' + esc(MYST[k][0].replace(/^The /, "").replace(" Mysteries", "")) + "</button>").join("") + "</div>" +
      '<div class="card rosary"><div class="kicker">' + esc(MYST[RS.set][0]) + (s.dec ? " · Decade " + s.dec + " of 5" : "") + '</div><h2>' + esc(s.h) + '</h2>' + (s.sub ? '<div class="meta">' + esc(s.sub) + "</div>" : "") +
      '<div class="bar" role="progressbar" aria-valuenow="' + pct + '" style="height:6px;background:var(--surface2);border-radius:6px;margin:10px 0"><div style="height:6px;width:' + pct + '%;background:var(--gold);border-radius:6px"></div></div>' +
      '<p style="white-space:pre-line;font-size:1.05em">' + esc(s.t) + '</p><div class="row"><button class="ghost" id="rsPrev"' + (RS.step ? "" : " disabled") + '>' + ic("prev") + ' Back</button><button class="primary" id="rsNext">' + (RS.step >= steps.length - 1 ? "Finish" : "Next prayer " ) + ic("next") + '</button><button class="ghost" id="rsReset">Start over</button></div></div>' +
      '<details class="card"><summary><b>The five mysteries</b></summary><ol>' + m.map((x) => "<li>" + esc(x[0]) + ' <span class="meta">' + esc(x[1]) + "</span></li>").join("") + "</ol></details>" +
      '<p class="meta">Today (' + (f === "ef" ? "Traditional" : "New order") + ') the mysteries are the <b>' + esc(MYST[sugg][0].replace(/^The /, "")) + "</b>. Your place is saved on this device.</p>";
    const save = () => { const o = dvGet(); o.rosary = { date:Liturgy.ymd(today), set:RS.set, step:RS.step }; dvSet(o); };
    box.querySelectorAll("[data-set]").forEach((b) => b.onclick = () => { RS.set = b.dataset.set; RS.step = 0; save(); drawRosary(box); });
    $("rsNext").onclick = () => { if(RS.step >= steps.length - 1){ const o = dvGet(); o.rosaryLog = (o.rosaryLog || []).concat([Liturgy.ymd(today)]).slice(-400); o.rosary = null; dvSet(o); RS.set = null; RS.step = 0; toast("Rosary complete. God bless you."); drawRosary(box); return; } RS.step++; save(); drawRosary(box); };
    $("rsPrev").onclick = () => { RS.step--; save(); drawRosary(box); };
    $("rsReset").onclick = () => { RS.step = 0; save(); drawRosary(box); };
    const log = dvGet().rosaryLog || []; if(log.length){ const week = log.filter((d) => (+todayUTC() - Date.parse(d + "T00:00:00Z")) / 864e5 < 7).length; box.insertAdjacentHTML("beforeend", '<p class="meta">Rosaries finished: ' + log.length + " in total, " + week + " in the last 7 days.</p>"); }
  }

  /* ---------------- Novenas ---------------- */
  const DM = ["all mankind, especially sinners", "priests and religious", "devout and faithful souls", "those who do not believe in God and those who do not yet know Jesus", "those who have separated from the Church", "meek and humble souls and little children", "souls who especially venerate and glorify the mercy of Jesus", "souls in Purgatory", "lukewarm souls"];
  const NOVENAS = [
    { id:"hs", name:"Novena to the Holy Spirit", days:9, start:(y) => Liturgy.add(Liturgy.easter(y), 40), note:"Nine days from the day after the Ascension to the eve of Pentecost.", pr:"Come, Holy Spirit, fill the hearts of Your faithful and kindle in them the fire of Your love. Send forth Your Spirit and they shall be created, and You shall renew the face of the earth." },
    { id:"dm", name:"Divine Mercy Novena", days:9, start:(y) => Liturgy.add(Liturgy.easter(y), -2), note:"Begins on Good Friday and ends on the eve of Divine Mercy Sunday.", day:(i) => "Today bring to Jesus " + DM[i] + ".", pr:"Most Merciful Jesus, whose very nature it is to have compassion on us and to forgive, do not look upon our sins but upon our trust in Your infinite goodness. Jesus, I trust in You." },
    { id:"xmas", name:"Christmas Novena", days:9, start:(y) => Liturgy.U(y, 12, 16), note:"December 16–24, the traditional preparation for the Nativity.", pr:"Hail and blessed be the hour and moment in which the Son of God was born of the most pure Virgin Mary, at midnight, in Bethlehem, in the piercing cold. In that hour vouchsafe, I beseech Thee, O my God, to hear my prayer and grant my desires, through the merits of our Saviour Jesus Christ, and of His blessed Mother. Amen." },
    { id:"ic", name:"Novena to the Immaculate Conception", days:9, start:(y) => Liturgy.U(y, 11, 29), note:"November 29 – December 7, before the feast of December 8.", pr:"O Immaculate Virgin, conceived without sin, pray for us who have recourse to thee." },
    { id:"gu", name:"Novena to Our Lady of Guadalupe", days:9, start:(y) => Liturgy.U(y, 12, 3), note:"December 3–11, before the feast of December 12.", pr:"Holy Mary of Guadalupe, Mother of the true God, pray for us, and show us your Son." },
    { id:"sh", name:"Novena to the Sacred Heart", days:9, start:(y) => Liturgy.add(Liturgy.easter(y), 51), note:"Nine days before the Solemnity of the Sacred Heart (the Friday after Corpus Christi week).", pr:"Sacred Heart of Jesus, I place my trust in Thee." },
    { id:"jo", name:"Novena to St. Joseph", days:9, start:(y) => Liturgy.U(y, 3, 10), note:"March 10–18, before the feast of March 19.", pr:"St. Joseph, guardian of the Holy Family and patron of the Universal Church, pray for us." },
    { id:"ju", name:"Novena to St. Jude", days:9, start:(y) => Liturgy.U(y, 10, 19), note:"October 19–27, before the feast of October 28.", pr:"St. Jude, apostle and martyr, helper in desperate cases, pray for us." },
    { id:"own", name:"My own novena", days:9, start:() => todayUTC(), note:"Start any nine-day prayer today.", pr:"" }
  ];
  const NV = () => dvGet().novenas || [];
  function nvDay(n, today){ return Math.floor((+today - Date.parse(n.start + "T00:00:00Z")) / 864e5) + 1; }
  function drawNovenas(box){
    const today = todayUTC(), y = today.getUTCFullYear(), act = NV();
    const nameOf = (id) => NOVENAS.find((x) => x.id === id) || NOVENAS[NOVENAS.length - 1];
    let h = "";
    if(act.length) h += act.map((n, idx) => { const N = nameOf(n.id), day = nvDay(n, today), done = n.done || []; const cur = Math.min(Math.max(day, 1), N.days);
      return '<div class="card"><div class="kicker">' + (day < 1 ? "Begins " + n.start : day > N.days ? "Finished" : "Day " + day + " of " + N.days) + "</div><h3>" + esc(N.name) + (n.intention ? " — " + esc(n.intention) : "") + "</h3>" +
        (day >= 1 && day <= N.days ? "<p>" + esc(N.day ? N.day(day - 1) : "") + '</p><p style="font-style:italic">' + esc(N.pr) + "</p>" : "") +
        '<div class="row" style="flex-wrap:wrap;gap:6px">' + Array.from({ length:N.days }, (_, i) => '<button class="chip" data-nd="' + idx + ":" + (i + 1) + '" aria-pressed="' + done.includes(i + 1) + '"' + (i + 1 > day ? " disabled" : "") + ">" + (i + 1) + "</button>").join("") + '</div><div class="row" style="margin-top:10px"><button class="ghost" data-ndel="' + idx + '">Remove</button></div></div>'; }).join("");
    h += '<h2 style="margin-top:22px">Start a novena</h2><div class="list">' + NOVENAS.map((N) => { const st = N.start(y); const st2 = st < Liturgy.add(today, -(N.days - 1)) ? N.start(y + 1) : st; return '<button class="item" data-nstart="' + N.id + '"><span><b>' + esc(N.name) + '</b><small>' + esc(N.note) + " Next start: " + Liturgy.ymd(st2) + '</small></span><span class="go">' + ic("add") + "</span></button>"; }).join("") + '</div><p class="meta" style="margin-top:14px">Track a nine-day novena. Each day, pray the novena prayer, an Our Father, a Hail Mary and a Glory Be, then tick the day.</p>';
    box.innerHTML = h;
    box.querySelectorAll("[data-nstart]").forEach((b) => b.onclick = () => { const N = nameOf(b.dataset.nstart); let st = N.start(y); if(st < Liturgy.add(today, -(N.days - 1))) st = N.start(y + 1); const when = prompt("First day of the novena (YYYY-MM-DD):", N.id === "own" ? Liturgy.ymd(today) : Liturgy.ymd(st)); if(!when || !/^\d{4}-\d{2}-\d{2}$/.test(when)) return; const intent = prompt("Intention (optional, kept only on this device):", "") || ""; const o = dvGet(); o.novenas = (o.novenas || []).concat([{ id:N.id, start:when, intention:intent.slice(0, 120), done:[] }]); dvSet(o); drawNovenas(box); });
    box.querySelectorAll("[data-nd]").forEach((b) => b.onclick = () => { const [i, d] = b.dataset.nd.split(":").map(Number); const o = dvGet(); const n = o.novenas[i]; n.done = n.done || []; const k = n.done.indexOf(d); if(k >= 0) n.done.splice(k, 1); else n.done.push(d); dvSet(o); drawNovenas(box); });
    box.querySelectorAll("[data-ndel]").forEach((b) => b.onclick = () => { const o = dvGet(); o.novenas.splice(+b.dataset.ndel, 1); dvSet(o); drawNovenas(box); });
  }

  /* ---------------- Examination of conscience and Confession ---------------- */
  const EXAM = [
    ["I am the Lord your God: you shall have no other gods before me", ["Have I put anything — money, work, pleasure, people — ahead of God?", "Have I neglected daily prayer, or prayed carelessly?", "Have I doubted or denied the faith, or been ashamed of it?", "Have I dabbled in superstition, horoscopes, the occult or New Age practices?", "Have I despaired of God’s mercy, or presumed on it?"]],
    ["You shall not take the name of the Lord in vain", ["Have I used God’s name, Jesus’ name, or holy things carelessly or in anger?", "Have I broken a vow or promise made to God?", "Have I cursed, or spoken of the Church and sacred things with contempt?"]],
    ["Keep holy the Lord’s day", ["Have I missed Mass on a Sunday or holy day through my own fault?", "Have I arrived late or left early without good reason?", "Have I received Holy Communion in a state of mortal sin, or broken the Eucharistic fast?", "Have I done unnecessary work, or made Sunday a day of shopping and entertainment only?"]],
    ["Honor your father and your mother", ["Have I disobeyed, dishonored or neglected my parents, or those in lawful authority?", "Have I neglected the faith formation and good example of my children?", "Have I failed in my duties at work, school or home?"]],
    ["You shall not kill", ["Have I harbored hatred, anger or a desire for revenge?", "Have I been involved in abortion, or encouraged it? (If so, God’s mercy is greater: please go to Confession.)", "Have I harmed my own body through drunkenness, drugs, gluttony or recklessness?", "Have I led others into sin, or given scandal?", "Have I contemplated or encouraged euthanasia or suicide?"]],
    ["You shall not commit adultery, and you shall not covet your neighbor’s wife", ["Have I deliberately entertained impure thoughts or desires?", "Have I deliberately looked at explicit images or videos, or been unchaste alone or with others?", "Have I used contraception, or been unfaithful in thought or deed?", "Have I lived as if married without the Church’s blessing, or encouraged others to?", "Have I been immodest in dress or speech, or dishonored my vocation?"]],
    ["You shall not steal, and you shall not covet your neighbor’s goods", ["Have I stolen, cheated, or damaged what belongs to others?", "Have I failed to pay a debt or a just wage, or wasted time at work?", "Have I been envious, greedy, or neglected the poor and the Church’s needs?", "Have I gambled beyond my means?"]],
    ["You shall not bear false witness against your neighbor", ["Have I lied, or exaggerated to deceive?", "Have I gossiped, slandered, or revealed secrets without need?", "Have I judged others rashly?", "Have I refused to forgive, or held a grudge?"]],
    ["The duties of the Church", ["Have I gone to Confession at least once a year, and received Communion at Easter?", "Have I kept the days of fasting and abstinence?", "Have I supported the Church and obeyed her teaching?", "Have I failed in the particular duties of my state of life?"]],
    ["The seven deadly sins", ["Pride: have I been vain, boastful, or unwilling to admit I was wrong?", "Greed, lust, envy, gluttony, anger, sloth: which of these most often rules me?", "What good have I failed to do?"]]
  ];

  const EXAM_KIDS = [
    ["Loving God above everything", ["Did I pray today, or did I forget God?", "Did I put games, screens, friends or treats ahead of God?", "Was I ever embarrassed to show that I am Catholic?", "Did I do something I knew God didn’t want because I wanted my own way?"]],
    ["Using God’s name with respect", ["Did I say “God” or “Jesus” as a joke or when I was angry?", "Did I make fun of church, priests, or holy things?", "Did I break a promise I made to God?"]],
    ["Sundays and holy days", ["Did I skip Mass on Sunday when I could have gone?", "Did I misbehave or daydream on purpose at Mass?", "Did I help at home on Sunday, or did I only think about myself?"]],
    ["Honoring my parents and family", ["Did I disobey my mom, dad, or the grown-ups taking care of me?", "Did I talk back, whine, or slam doors?", "Was I mean to my brothers and sisters?", "Did I do my chores and homework, or put them off?"]],
    ["Being kind and gentle", ["Did I hit, push, or hurt someone on purpose?", "Did I say mean things or call people names?", "Did I stay angry and not forgive someone?", "Did I leave someone out or help others be unkind?"]],
    ["Keeping my heart and body pure", ["Did I look at, watch, or share things I knew I shouldn’t, the kind that make me feel uncomfortable or ashamed?", "Did I use words or jokes that aren’t clean?", "Did I treat my body, and other people’s, with respect?", "If something made me feel strange or unsafe, did I tell a trusted grown-up? (You are never in trouble for telling.)"]],
    ["Being honest and sharing", ["Did I take something that wasn’t mine?", "Did I cheat on a game or schoolwork?", "Did I break or ruin something that belongs to someone else?", "Was I selfish, or did I forget to share?"]],
    ["Telling the truth", ["Did I tell a lie, or fib to stay out of trouble?", "Did I tell tales to get someone in trouble, or gossip?", "Did I make up stories about other people?"]],
    ["Being thankful and not jealous", ["Did I want what my friends have so much that it made me unhappy or unkind?", "Was I grumpy about what I was given?", "Did I forget to say thank you to God and to others?"]],
    ["Doing good", ["What good did I forget to do?", "Who could I have helped today?", "Is there someone I need to say sorry to?"]]
  ];
  const CONF_STEPS = [["Examine your conscience", "Ask the Holy Spirit for light. Go through the commandments honestly."], ["Greet the priest", "Make the Sign of the Cross. Say: “Bless me, Father, for I have sinned. It has been ___ since my last confession.”"], ["Confess your sins", "Name them simply, with their kind and, as best you can, how often. All mortal sins must be confessed."], ["Listen and accept your penance", "The priest may counsel you. Accept the penance he gives."], ["Say the Act of Contrition", "Pray it aloud, from the heart (see Prayers)."], ["Receive absolution", "The priest absolves you in the name of the Father, and of the Son, and of the Holy Spirit. Answer “Amen.”"], ["Give thanks and do your penance", "Thank God for His mercy. Do your penance as soon as you can."]];
  function drawExam(box){
    const ck = (dvGet().exam || {}); const kidMode = dvGet().examKids !== false; const LIST = kidMode ? EXAM_KIDS : EXAM;
    let h = '<div class="chips"><button class="chip" data-em="kids" aria-pressed="' + kidMode + '">For children</button><button class="chip" data-em="adult" aria-pressed="' + !kidMode + '">For teens and adults</button></div>' + (kidMode ? '<div class="note">God loves you and always forgives. Think about your day, tick what you remember, and tell it to the priest.</div>' : "");
    h += LIST.map((c, i) => '<details class="card"' + (i === 0 ? " open" : "") + "><summary><b>" + (!kidMode && i < 9 ? (i + 1) + ". " : "") + esc(c[0]) + "</b></summary>" + c[1].map((q, j) => '<label class="sw" style="display:flex;gap:10px;margin:8px 0;align-items:flex-start"><input type="checkbox" data-ex="' + i + "-" + j + '"' + (ck[i + "-" + j] ? " checked" : "") + "><span>" + esc(q) + "</span></label>").join("") + "</details>").join("");
    h += '<div class="row" style="margin:14px 0"><button class="ghost" id="exClear">Clear</button></div><p class="meta">This list stays on this device and is never sent anywhere. Tick what applies to help you remember, then take it to Confession. <b>Clear</b> wipes it.</p><h2>How to go to Confession</h2><ol>' + CONF_STEPS.map((x) => "<li><b>" + esc(x[0]) + "</b> — " + esc(x[1]) + "</li>").join("") + '</ol><p><button class="ghost" data-go2="prayers">' + ic("heart") + ' Act of Contrition and other prayers</button> <button class="ghost" data-go2="mass">' + ic("church") + " Find Confession times</button></p>";
    box.innerHTML = h;
    box.querySelectorAll("[data-em]").forEach((b) => b.onclick = () => { const o = dvGet(); o.examKids = b.dataset.em === "kids"; o.exam = {}; dvSet(o); drawExam(box); });
    box.querySelectorAll("[data-ex]").forEach((c) => c.onchange = () => { const o = dvGet(); o.exam = o.exam || {}; if(c.checked) o.exam[c.dataset.ex] = 1; else delete o.exam[c.dataset.ex]; dvSet(o); });
    $("exClear").onclick = () => { const o = dvGet(); o.exam = {}; dvSet(o); drawExam(box); };
    box.querySelectorAll("[data-go2]").forEach((b) => b.onclick = () => { if(b.dataset.go2 === "mass"){ MFK.v = "confession"; } go(b.dataset.go2); });
  }

  const DV = { tab:"rosary" };
  inits.devotions = () => {
    const root = $("p-devotions"); const tabs = [["rosary", "Rosary"], ["novena", "Novenas"], ["exam", "Examination of conscience"]];
    root.innerHTML = '<h1>Devotions</h1><p class="lead">A Rosary you can pray bead by bead, nine-day novena tracking, and help preparing for Confession. Everything is saved only on this device.</p><div class="chips" id="dvTabs">' + tabs.map((t) => '<button class="chip" data-t="' + t[0] + '" aria-pressed="' + (DV.tab === t[0]) + '">' + t[1] + "</button>").join("") + '</div><div id="dvBody"></div>';
    const draw = () => { const b = $("dvBody"); ({ rosary:drawRosary, novena:drawNovenas, exam:drawExam })[DV.tab](b); };
    root.querySelectorAll("#dvTabs [data-t]").forEach((b) => b.onclick = () => { DV.tab = b.dataset.t; root.querySelectorAll("#dvTabs [data-t]").forEach((x) => x.setAttribute("aria-pressed", x === b)); draw(); });
    draw();
  };

  /* ---------------- Notes and bookmarks ---------------- */
  const NT = () => jparse(load(NT_KEY), []); const ntSave = (a) => store(NT_KEY, JSON.stringify(a.slice(0, 500)));
  const ntKey = (x) => x.k + "|" + x.id;
  function ntToggle(item){ const a = NT(); const i = a.findIndex((x) => ntKey(x) === ntKey(item)); if(i >= 0) a.splice(i, 1); else a.unshift(Object.assign({ t:Date.now(), note:"" }, item)); ntSave(a); ntPaint(); return i < 0; }
  const ntHas = (item) => NT().some((x) => ntKey(x) === ntKey(item));
  function ntBtn(item){ const b = document.createElement("button"); b.type = "button"; b.className = "ghost ntb"; b.dataset.nk = ntKey(item); b.dataset.item = JSON.stringify(item);
    b.onclick = (e) => { e.preventDefault(); e.stopPropagation(); const on = ntToggle(item); toast(on ? "Saved to My Notes" : "Removed from My Notes"); }; return b; }
  function ntPaint(){ document.querySelectorAll(".ntb").forEach((b) => { const on = ntHas(JSON.parse(b.dataset.item)); b.setAttribute("aria-pressed", on); b.innerHTML = ic("bookmark") + (on ? " Saved" : " Save"); }); }
  function ntDecorate(){
    if(!tabOn("notes")){ document.querySelectorAll(".ntb").forEach((b) => b.remove()); return; }
    document.querySelectorAll('.reader[id^="pr-"]').forEach((c) => { if(c.dataset.nt) return; const h = c.querySelector("h2"); if(!h) return; c.dataset.nt = "1"; const id = c.id.slice(3); h.after(ntBtn({ k:"prayer", id, title:h.textContent.trim(), hash:"prayer:" + id })); });
    const bo = $("bibleOut"); if(bo){ const r = bo.querySelector(".reader"); if(r && !r.dataset.nt && typeof SEL !== "undefined" && SEL.ref){ r.dataset.nt = "1"; const h = r.querySelector("h2"); const ref = SEL.ref; const id = ref.src + "|" + ref.name + " " + ref.ch; h.after(ntBtn({ k:"bible", id, title:ref.name + " " + ref.ch + (SEL.tr ? " (" + SEL.tr + ")" : ""), hash:"bible:" + ref.name + " " + ref.ch + "|" + ref.src })); } }
    const av = $("avBack"); if(av && typeof ART !== "undefined" && ART.open){ const r = av.closest("p").nextElementSibling; if(r && !r.dataset.nt){ r.dataset.nt = "1"; const h = r.querySelector("h2"); if(h) h.after(ntBtn({ k:"article", id:ART.open.id, title:ART.open.title, hash:"articles", link:ART.open.link || "" })); } }
    const sv = $("svBack"); if(sv){ const r = sv.closest("p").nextElementSibling; if(r && !r.dataset.nt){ const h = r.querySelector("h2"); if(h){ r.dataset.nt = "1"; h.after(ntBtn({ k:"saint", id:h.textContent.trim(), title:h.textContent.trim(), hash:"saint:" + encodeURIComponent(h.textContent.trim()) })); } } }
    ntPaint();
  }
  new MutationObserver(() => { clearTimeout(ntDecorate.t); ntDecorate.t = setTimeout(ntDecorate, 150); }).observe(document.body, { childList:true, subtree:true });
  const NT_LABEL = { prayer:"Prayer", bible:"Bible", article:"Article", saint:"Saint" };
  async function ntOpen(x){
    if(x.k === "article"){ const items = await loadAllArticles(); const a = items.find((q) => q.id === x.id); if(a){ openArticle(a); return; } if(x.link){ window.open(x.link, "_blank", "noopener"); return; } go("articles"); return; }
    location.hash = "#" + x.hash;
  }
  inits.notes = () => {
    const root = $("p-notes"); const a = NT();
    root.innerHTML = '<h1>My Notes</h1><p class="lead">Prayers, Bible chapters, articles and saints you saved, with a private note on each. Saved on this device only.</p>' +
      (a.length ? '<div class="row" style="margin-bottom:10px"><input id="ntQ" type="search" placeholder="Search your notes" style="flex:1"><button class="ghost" id="ntExp">Export</button></div>' : "") +
      '<div id="ntList">' + (a.length ? "" : '<div class="card"><h3>Nothing saved yet</h3><p>Open a prayer, Bible chapter, article or saint and press <b>Save</b> next to its title.</p></div>') + "</div>";
    const draw = () => { const q = ($("ntQ") ? $("ntQ").value : "").toLowerCase(); const l = NT().filter((x) => !q || (x.title + " " + x.note).toLowerCase().includes(q));
      $("ntList").innerHTML = l.map((x) => '<div class="card" data-id="' + esc(ntKey(x)) + '"><div class="kicker">' + esc(NT_LABEL[x.k] || x.k) + "</div><h3>" + esc(x.title) + '</h3><textarea rows="2" placeholder="Add a private note…" style="width:100%">' + esc(x.note || "") + '</textarea><div class="row"><button class="ghost" data-o="1">Open</button><button class="ghost" data-r="1">Remove</button></div></div>').join("");
      $("ntList").querySelectorAll(".card[data-id]").forEach((c) => { const k = c.dataset.id; const get = () => NT(); const idx = () => get().findIndex((x) => ntKey(x) === k);
        c.querySelector("textarea").oninput = (e) => { const arr = get(), i = idx(); if(i >= 0){ arr[i].note = e.target.value.slice(0, 2000); ntSave(arr); } };
        c.querySelector("[data-o]").onclick = () => { const i = idx(); if(i >= 0) ntOpen(get()[i]); };
        c.querySelector("[data-r]").onclick = () => { const arr = get(), i = idx(); if(i >= 0){ arr.splice(i, 1); ntSave(arr); draw(); } }; }); };
    draw(); if($("ntQ")) $("ntQ").oninput = draw;
    if($("ntExp")) $("ntExp").onclick = () => { const txt = NT().map((x) => "# " + x.title + " (" + (NT_LABEL[x.k] || x.k) + ")\n" + (x.note || "") + "\n").join("\n"); const u = URL.createObjectURL(new Blob([txt], { type:"text/plain" })); const l = document.createElement("a"); l.href = u; l.download = "my-notes.txt"; l.click(); setTimeout(() => URL.revokeObjectURL(u), 3000); };
  };

  /* ---------------- Fasting, abstinence, holy days ---------------- */
  function easterDays(y){ const E = Liturgy.easter(y); return { E, ash:Liturgy.add(E, -46), gf:Liturgy.add(E, -2), asc:Liturgy.add(E, 39), pent:Liturgy.add(E, 49), cc:Liturgy.add(E, 60) }; }
  const same = (a, b) => +a === +b;
  function emberDays(y){ const E = Liturgy.easter(y), out = [Liturgy.add(E, -39), Liturgy.add(E, -37), Liturgy.add(E, -36), Liturgy.add(E, 52), Liturgy.add(E, 54), Liturgy.add(E, 55)];
    const s1 = Liturgy.U(y, 9, 1); const firstSun = Liturgy.add(s1, (7 - s1.getUTCDay()) % 7); const third = Liturgy.add(firstSun, 14); out.push(Liturgy.add(third, 3), Liturgy.add(third, 5), Liturgy.add(third, 6));
    const adv = Liturgy.advent1(y); out.push(Liturgy.add(adv, 17), Liturgy.add(adv, 19), Liturgy.add(adv, 20)); return out; }
  function obligations(d, f){
    const y = d.getUTCFullYear(), D = easterDays(y), md = (d.getUTCMonth() + 1) * 100 + d.getUTCDate(), wd = d.getUTCDay(); const out = { fast:"", abst:"", holy:"" };
    const inLent = d >= D.ash && d < D.E;
    if(f === "of"){
      if(same(d, D.ash) || same(d, D.gf)){ out.fast = "Fast day (ages 18–59)"; out.abst = "Abstinence from meat (age 14 and up)"; }
      else if(wd === 5 && inLent) out.abst = "Abstinence from meat (age 14 and up)";
      else if(wd === 5 && !(d >= D.E && d < Liturgy.add(D.E, 7))) out.abst = "Friday: abstain from meat, or do another penance (US)";
      const hd = { 101:"Mary, Mother of God", 815:"The Assumption", 1101:"All Saints", 1225:"The Nativity of the Lord" };
      if(hd[md]){ const lifted = md !== 1225 && (wd === 6 || wd === 1); out.holy = "Holy day of obligation: " + hd[md] + (lifted ? " (obligation lifted this year, since it falls on a " + (wd === 6 ? "Saturday" : "Monday") + " — US bishops)" : ""); }
      if(same(d, D.asc)) out.holy = "Holy day of obligation: The Ascension (in many US dioceses transferred to the following Sunday — check your diocese)";
      const ic8 = Liturgy.U(y, 12, 8); const icDay = ic8.getUTCDay() === 0 ? Liturgy.add(ic8, 1) : ic8; if(same(d, icDay)) out.holy = "Holy day of obligation: The Immaculate Conception" + (ic8.getUTCDay() === 0 ? " (transferred from Sunday)" : "");
    } else {
      /* Traditional rules (1917 Code, canons 1250-1254, as kept in 1962). Full fish = complete abstinence; half fish = partial abstinence (meat once a day, at the principal meal). */
      const ember = emberDays(y).some((e) => same(e, d)), pentVig = same(d, Liturgy.add(D.pent, -1)), fullVig = md === 1224 || md === 814;
      const FULL = "Abstinence from meat (complete)", PART = "Partial abstinence: meat once a day, at the principal meal";
      if(wd !== 0){
        if(same(d, D.ash)){ out.fast = "Fast and abstinence"; out.abst = FULL; }
        else if(same(d, D.gf)){ out.fast = "Fast and abstinence"; out.abst = FULL; }
        else if(same(d, Liturgy.add(D.E, -1))){ out.fast = "Fast day (Holy Saturday)"; out.abst = PART; out.part = true; }
        else if(inLent){ out.fast = "Fast day (Lent)"; if(wd === 5) out.abst = FULL; else { out.abst = PART; out.part = true; } }
        else if(ember){ out.fast = "Ember day — fast"; if(wd === 5) out.abst = FULL; else { out.abst = PART; out.part = true; } }
        else if(fullVig){ out.fast = "Vigil — fast"; out.abst = FULL; }
        else if(pentVig){ out.fast = "Vigil of Pentecost — fast"; out.abst = PART; out.part = true; }
        else if(wd === 5){ out.abst = FULL; }
      }
      const holy = { 1225:"The Nativity", 101:"The Circumcision", 106:"The Epiphany", 319:"St. Joseph", 629:"Sts. Peter and Paul", 815:"The Assumption", 1101:"All Saints", 1208:"The Immaculate Conception" }[md]; if(holy) out.holy = "Holy day of obligation: " + holy; if(same(d, D.asc)) out.holy = "Holy day of obligation: The Ascension"; if(same(d, D.cc)) out.holy = "Holy day of obligation: Corpus Christi";
      if(wd === 0) out.holy = out.holy || "Sunday — Mass obligation";
    }
    /* Solemnities (New order) and first-class feasts (Traditional) lift fast and abstinence, except Ash Wednesday, Holy Week, Good Friday and vigils. */
    try{ const r = Liturgy.compute(d, f), l = r.label || "", nm = r.name || "";
      const first = (f === "of" ? l === "Solemnity" : l === "I Class" && !/^(Lent|Passiontide|Holy Week)$/.test(r.season || "")) && !/Ash Wednesday|Holy (Mon|Tues|Wednes|Thurs|Satur)|Maundy|Good Friday|Vigil/i.test(nm);
      if(first && wd !== 0 && (out.fast || out.abst)){ out.fast = ""; out.abst = ""; out.part = false; out.dispensed = "No fast or abstinence today: " + (f === "of" ? "a solemnity" : "a first-class feast") + " (Code of Canon Law, canons 1244–1253)."; }
    }catch(e){}
    return out;
  }
  window.obligations = obligations;
  function yearList(y, f){ const L = []; for(let d = Liturgy.U(y, 1, 1); d.getUTCFullYear() === y; d = Liturgy.add(d, 1)){ const o = obligations(d, f); if(o.dispensed || o.holy && !/^Sunday/.test(o.holy) || (o.fast && (f === "ef" ? !/Lent/.test(o.fast) : true)) ) L.push([d, o]); } return L; }

  function julianPascha(y){ const a = y % 4, b = y % 7, c = y % 19, dd = (19 * c + 15) % 30, e = (2 * a + 4 * b - dd + 34) % 7, mo = Math.floor((dd + e + 114) / 31), da = ((dd + e + 114) % 31) + 1; return Liturgy.add(Liturgy.U(y, mo, da), 13); }
  const MEL_FEASTS = { "1-1":["Circumcision of the Lord; St. Basil the Great","Major feast"], "1-6":["Theophany of Our Lord (Holy Baptism)","Great Feast (class 1)"], "1-7":["Synaxis of St. John the Baptist",""], "1-17":["St. Anthony the Great",""], "1-18":["Sts. Athanasius and Cyril of Alexandria",""], "1-25":["St. Gregory the Theologian",""], "1-30":["Three Great Hierarchs: Basil, Gregory, John Chrysostom",""], "2-2":["Encounter (Presentation) of Our Lord in the Temple","Great Feast (class 1)"], "3-25":["Annunciation to the Theotokos","Great Feast (class 1)"], "4-23":["Great Martyr George",""], "4-25":["St. Mark the Evangelist",""], "4-30":["St. James, brother of St. John",""], "5-21":["Sts. Constantine and Helen",""], "6-24":["Nativity of St. John the Baptist","Major feast"], "6-29":["Holy Apostles Peter and Paul","Major feast"], "8-6":["Transfiguration of Our Lord","Great Feast (class 1)"], "8-15":["Dormition (Falling Asleep) of the Theotokos","Great Feast (class 1)"], "8-29":["Beheading of St. John the Baptist",""], "9-1":["Beginning of the Church Year (Indiction)",""], "9-8":["Nativity of the Theotokos","Great Feast (class 1)"], "9-14":["Universal Exaltation of the Precious and Life-giving Cross","Great Feast (class 1)"], "9-26":["St. John the Theologian",""], "10-1":["Protection of the Theotokos",""], "10-18":["St. Luke the Evangelist",""], "10-23":["St. James, brother of the Lord",""], "10-26":["Great Martyr Demetrius",""], "11-8":["Synaxis of the Archangel Michael and the Angelic Powers",""], "11-13":["St. John Chrysostom",""], "11-14":["St. Philip the Apostle",""], "11-21":["Entrance of the Theotokos into the Temple","Great Feast (class 1)"], "11-25":["Great Martyr Catherine",""], "11-30":["St. Andrew the First-Called",""], "12-4":["Great Martyr Barbara",""], "12-6":["St. Nicholas of Myra",""], "12-12":["St. Spyridon",""], "12-25":["Nativity of Our Lord Jesus Christ","Great Feast (class 1)"], "12-26":["Synaxis of the Theotokos",""], "12-27":["Protomartyr and Archdeacon Stephen",""] };
  function melPascha(y, how){ return how === "julian" ? julianPascha(y) : Liturgy.easter(y); }
  function melHow(){ if(S.byz !== "mel") return "latin"; try { return localStorage.getItem("sa_pasch") === "julian" ? "julian" : "latin"; } catch(e){ return "latin"; } }
  const MEL_MOV = { "-70":["Sunday of the Publican and the Pharisee",""], "-63":["Sunday of the Prodigal Son",""], "-57":["Saturday of Souls (Meatfare)",""], "-56":["Meatfare Sunday — the Last Judgment",""], "-49":["Cheesefare Sunday — Forgiveness Sunday",""], "-48":["Clean Monday — the Great Fast begins",""], "-42":["First Sunday of the Great Fast — Triumph of Orthodoxy",""], "-35":["Second Sunday of the Great Fast — St. Gregory Palamas",""], "-28":["Third Sunday of the Great Fast — Veneration of the Cross",""], "-21":["Fourth Sunday of the Great Fast — St. John Climacus",""], "-14":["Fifth Sunday of the Great Fast — St. Mary of Egypt",""], "-8":["Lazarus Saturday",""], "-7":["Palm Sunday — Entrance of the Lord into Jerusalem","Great Feast"], "-3":["Great and Holy Thursday",""], "-2":["Great and Holy Friday",""], "-1":["Great and Holy Saturday",""], "0":["HOLY PASCHA — the Resurrection of Our Lord","Feast of Feasts"], "7":["Thomas Sunday (Antipascha)",""], "14":["Sunday of the Myrrh-bearing Women",""], "21":["Sunday of the Paralytic",""], "24":["Mid-Pentecost",""], "28":["Sunday of the Samaritan Woman",""], "35":["Sunday of the Man Born Blind",""], "39":["Ascension of Our Lord","Great Feast"], "42":["Sunday of the Holy Fathers of the First Council of Nicaea",""], "48":["Saturday of Souls (Pentecost eve)",""], "49":["Pentecost — Descent of the Holy Spirit","Great Feast"], "50":["Monday of the Holy Spirit",""], "56":["Sunday of All Saints",""] };
  const MEL_FIX = { "1-5":["Vigil of Theophany (fast day)",""], "12-24":["Vigil of the Nativity (fast day)",""], "8-1":["Dormition Fast begins; Procession of the Cross",""], "8-14":["Dormition Fast ends (Forefeast of the Dormition)",""], "11-15":["Nativity Fast (St. Philip’s Fast) begins",""], "6-28":["Apostles’ Fast ends",""] };
  function melFast(y, how){ const P = melPascha(y, how); return [["Great Fast (Holy Forty Days)", Liturgy.add(P, -48), Liturgy.add(P, -1)], ["Apostles’ Fast", Liturgy.add(P, 57), Liturgy.U(y, 6, 28)], ["Dormition Fast", Liturgy.U(y, 8, 1), Liturgy.U(y, 8, 14)], ["Nativity Fast (St. Philip’s Fast)", Liturgy.U(y, 11, 15), Liturgy.U(y, 12, 24)]].filter((r) => r[2] >= r[1]); }
  /* Byzantine church-year feed (Byzantine Catholic Louisiana): saved copy first, then the live feed */
  const BYZ_ICS = "https://byzantineoutreachofacadiana-art.github.io/liturgy-music/calendar/church-year.ics";
  let BYZP = null;
  function loadByz(){
    return BYZP || (BYZP = (async () => {
      try{ const j = JSON.parse(await getText("data/byz-calendar.json", { direct:true, ms:12000 })); if(j && j.days && Object.keys(j.days).length > 30) return j; }catch(e){}
      try{ const j = parseIcs(await getText(BYZ_ICS, { direct:true, ms:30000 })); if(j.count > 30) return j; }catch(e){}
      return null;
    })());
  }
  const byzKeyOf = (d) => Liturgy.ymd(d);
  function byzHTML(list){
    return list.map((e, i) => '<details class="rdg"' + (i === 0 ? " open" : "") + '><summary><b>' + esc(e.t) + '</b></summary><div class="para">' + esc(e.d || "No details for this day.").replace(/\n/g, "<br>") + "</div></details>").join("");
  }
  const byzNorm = (r) => String(r).replace(/[–—]/g, "-").replace(/\s+/g, " ").trim();
  function byzReadings(desc){
    const out = []; let grp = "";
    String(desc || "").split("\n").forEach((ln) => { ln = ln.trim(); if(!ln) return;
      let m = ln.match(/^((?:Matins )?(?:Epistle|Gospel|Old Testament|Reading|Prokeimenon|Vespers[^:]*)[^:]{0,30}):\s*(.+)$/i);
      if(m && /\d/.test(m[2])) out.push({ g:grp, label:m[1], ref:byzNorm(m[2]) });
      else if(/:$/.test(ln) && !/^readings:$/i.test(ln)) grp = ln.replace(/:$/, ""); });
    return out;
  }
  const byzNotes = (desc) => String(desc || "").split("\n").map((x) => x.trim()).filter((x) => x && !/^readings:$/i.test(x) && !/:$/.test(x) && !/^(Matins )?(Epistle|Gospel|Old Testament|Reading)/i.test(x) && !/^Readings, saints, feasts/i.test(x)).join("\n");
  window.byzFeed = () => loadByz();
  const byzMel = () => S.byz === "mel";
  window.byzChurch = () => byzMel() ? "mel" : "ru";
  window.byzLabel = () => "Byzantine Catholic (" + (byzMel() ? "Melkite" : "Ruthenian") + ")";
  window.byzTitle = async function(d){
    const j = await loadByz(); const L = j && j.days[byzKeyOf(d)], feed = L && L.length ? L : null;
    if(!byzMel()) return feed;
    const m = melDay(d, melHow()).filter((x) => !x.fast).map((x) => ({ t:x.name, d:"" }));
    if(m.length) return m;
    return melHow() === "julian" ? null : feed;
  };
  window.byzDayCard = async function(d, el, full){
    if(!el) return; el.innerHTML = '<div class="meta">Loading the Byzantine calendar…</div>';
    const j = await loadByz(); let L = j && j.days[byzKeyOf(d)];
    const julianMel = byzMel() && melHow() === "julian";
    if(julianMel) L = null;
    const typ = "https://melkitetypikon.org/calendar/" + d.getUTCFullYear() + "/" + (d.getUTCMonth() + 1);
    const links = '<p class="meta">More: ' + (byzMel() ? '<a href="' + typ + '" target="_blank" rel="noopener">Melkite Typikon, this month (readings) ↗</a> · ' : "") + '<a href="https://www.byzantinecatholiclouisiana.com/pray.html" target="_blank" rel="noopener">Byzantine Catholic Louisiana: Pray ↗</a> · <a href="https://mci.archpitt.org/Lectionary.html" target="_blank" rel="noopener">Cantor Institute lectionary ↗</a> · <a href="https://mci.archpitt.org/LiturgicalCalendar.html" target="_blank" rel="noopener">Cantor Institute calendar ↗</a> · <a href="https://ssjc.uk/liturgical-calendar/" target="_blank" rel="noopener">SSJC calendar ↗</a></p>';
    const src = '<p class="meta">' + (byzMel() ? "Readings follow the Byzantine lectionary the Melkite and Ruthenian churches share (from the Byzantine Catholic Louisiana calendar, Pascha by the Latin date). Feast names and fasts are the Melkite calendar computed in this app." : "From the church-year calendar of Byzantine Catholic Louisiana (Ruthenian usage, Pascha by the Latin date)") + (j && j.updated ? ", saved " + esc(String(j.updated).slice(0, 10)) : "") + ".</p>";
    if(julianMel){
      const q = encodeURIComponent("Melkite daily readings " + longDate(d)), jl = '<a class="ghost" target="_blank" rel="noopener" href="https://melkitetypikon.org/calendar/' + d.getUTCFullYear() + "/" + (d.getUTCMonth() + 1) + '">Melkite Typikon, this month ↗</a> <a class="ghost" target="_blank" rel="noopener" href="https://www.google.com/search?q=' + q + '">Search Melkite readings ↗</a> <a class="ghost" target="_blank" rel="noopener" href="https://www.mliles.com/melkite/readingsyear.shtml">Gospel order for the year ↗</a>';
      el.innerHTML = full === "short" ? '<div class="meta">Pascha is set to the Julian date, so readings aren’t filled in here. ' + jl + "</div>" : '<div class="card" style="margin-bottom:16px"><div class="kicker">' + esc(window.byzLabel()) + '</div><div class="meta">Pascha is set to the Julian date (Settings → Byzantine church). The readings in this app follow the Latin-date calendar, so they would be wrong for this day. Switch Pascha to the Latin date in Settings, or look them up here.</div><div class="row" style="margin-top:8px">' + jl + "</div></div>"; return;
    }
    if(!(L && L.length)){ el.innerHTML = '<div class="card" style="margin-bottom:16px"><div class="kicker">Byzantine Catholic</div><div class="meta">The day-by-day Byzantine calendar has no entry for this date' + (j ? "" : " (it couldn’t be loaded right now)") + ". The feasts and fasts in the Byzantine card on the Calendar page are computed in this app.</div>" + links + "</div>"; return; }
    if(full === "short"){
      let h = ""; L.forEach((e) => { let g = null; byzReadings(e.d).forEach((r) => { if(r.g !== g){ g = r.g; if(g) h += '<div class="meta" style="margin-top:8px">' + esc(g) + "</div>"; } h += "<div><b>" + esc(r.label) + ':</b> <button class="ghost" data-ref="' + esc(r.ref) + '">' + esc(r.ref) + "</button></div>"; }); });
      el.innerHTML = h || '<span class="meta">No readings are listed for today. Open “All readings”.</span>'; el.querySelectorAll("[data-ref]").forEach((b) => b.onclick = () => go("bible", b.dataset.ref)); return;
    }
    if(!full){ el.innerHTML = '<div class="card" style="margin-bottom:16px"><div class="kicker">' + esc(window.byzLabel()) + ' · day by day</div>' + byzHTML(L) + src + links + "</div>"; return; }
    let h = "";
    L.forEach((e) => { const rd = byzReadings(e.d), note = byzNotes(e.d); if(note) h += '<div class="card" style="margin-bottom:16px"><div class="kicker">' + esc(e.t) + '</div><p style="margin:0">' + esc(note).replace(/\n/g, "<br>") + "</p></div>";
      let g = null; rd.forEach((r) => { if(r.g !== g){ g = r.g; if(g) h += '<h3 style="margin:14px 0 4px">' + esc(g) + "</h3>"; } h += readingBlock(r.label, { reference:r.ref }); }); });
    el.innerHTML = h + '<p class="meta">Byzantine readings and fasting from the church-year calendar of Byzantine Catholic Louisiana. Scripture text: Douay-Rheims (or King James as a backup), so wording and verse numbering can differ from the Byzantine lectionary. Check your parish’s lectionary.</p>' + links; fillReadingText(el);
  };
  function melDay(d, how){
    const y = d.getUTCFullYear(), P = melPascha(y, how), off = Math.round((d - P) / 864e5), k = (d.getUTCMonth() + 1) + "-" + d.getUTCDate(), out = [];
    if(MEL_MOV[off]) out.push({ name:MEL_MOV[off][0], cls:MEL_MOV[off][1] });
    if(MEL_FEASTS[k]) out.push({ name:MEL_FEASTS[k][0], cls:MEL_FEASTS[k][1] ? "Great Feast" : "" });
    if(MEL_FIX[k]) out.push({ name:MEL_FIX[k][0], cls:"" });
    if(MEL_FEASTS[k] && /Major/.test(MEL_FEASTS[k][1])) out[out.length - 1 - (MEL_FIX[k] ? 1 : 0)].cls = "Major feast";
    if(!out.length && d.getUTCDay() === 0){ const sun = Liturgy.add(d, 0); if(d.getUTCMonth() === 0 && d.getUTCDate() >= 2 && d.getUTCDate() <= 5) out.push({ name:"Sunday before Theophany", cls:"" }); else if(d.getUTCMonth() === 0 && d.getUTCDate() >= 7 && d.getUTCDate() <= 13) out.push({ name:"Sunday after Theophany", cls:"" }); }
    const fa = melFast(y, how).find((r) => d >= r[1] && d <= r[2]); if(fa) out.push({ name:"Fast: " + fa[0], cls:"", fast:1 });
    return out;
  }
  window.melDay = melDay; window.melHow = melHow; window.melFast = melFast;
  function easternCard(y){
    const how = melHow(), P = melPascha(y, how), PJ = julianPascha(y), PL = Liturgy.easter(y), f = (d) => Liturgy.DOWN[d.getUTCDay()].slice(0, 3) + " " + Liturgy.MON[d.getUTCMonth()].slice(0, 3) + " " + d.getUTCDate();
    const fasts = melFast(y, how).map((r) => '<div class="item" style="cursor:default"><span><b>' + esc(r[0]) + "</b><small>" + f(r[1]) + " – " + f(r[2]) + "</small></span></div>").join("");
    let months = "";
    for(let m = 0; m < 12; m++){
      let rows = ""; for(let d = Liturgy.U(y, m + 1, 1); d.getUTCMonth() === m; d = Liturgy.add(d, 1)){ const L = melDay(d, how).filter((x) => !x.fast); if(!L.length) continue;
        rows += '<div class="item" style="cursor:default"><span><b>' + L.map((x) => (x.cls === "Great Feast" || x.cls === "Feast of Feasts" ? "<strong>" + esc(x.name) + "</strong> (" + esc(x.cls) + ")" : esc(x.name) + (x.cls ? " (" + esc(x.cls) + ")" : ""))).join("; ") + "</b><small>" + f(d) + "</small></span></div>"; }
      months += '<details' + (m === new Date().getMonth() && y === new Date().getFullYear() ? " open" : "") + '><summary><b>' + Liturgy.MON[m] + "</b></summary><div class=\"list\">" + (rows || '<div class="meta">No major observances listed.</div>') + "</div></details>";
    }
    return '<details class="card" style="margin-top:16px"><summary><b>' + esc(window.byzLabel()) + ' liturgical calendar — ' + y + '</b></summary>' +
      (S.byz !== "mel" ? '<p class="meta" style="margin-top:8px">Ruthenian usage counts Pascha by the Latin date (' + f(PL) + '). To use the Melkite calendar, or to count Pascha by the Julian date, change Settings → Byzantine church.</p>' : '<p class="meta" style="margin-top:8px">Pascha counted by: <button class="chip" id="melLat" aria-pressed="' + (how === "latin") + '">Latin (Gregorian) date — ' + f(PL) + '</button> <button class="chip" id="melJul" aria-pressed="' + (how === "julian") + '">Julian date — ' + f(PJ) + '</button></p>') +
      '<h4 style="margin:12px 0 4px">Fasts</h4><div class="list">' + fasts + '</div>' +
      '<h4 style="margin:14px 0 4px">The year, month by month</h4><p class="meta">Pascha and the twelve Great Feasts are in bold. Fixed feasts use the Revised Julian calendar, so they fall on the same dates as the Roman calendar.</p>' + months +
      '<p class="meta" style="margin-top:12px">Compare with the <a href="https://www.byzcath.org/index.php/resources/2025-liturgical-calendar" target="_blank" rel="noopener">byzcath calendar ↗</a> and the <a href="https://ephx.org/byzantine-catholic-liturgical-calendar" target="_blank" rel="noopener">Eparchy of Phoenix calendar ↗</a>. Saints’ days are a short list written from memory; your eparchy’s calendar is the authority.</p>' +
      '<div class="row"><a class="ghost" target="_blank" rel="noopener" href="https://www.byzcath.org/index.php/bible/byzantine-lectionary">Byzantine lectionary ' + ic("external") + '</a><a class="ghost" target="_blank" rel="noopener" href="https://akroasis.org/byzantine-daily-lectionary/">Daily lectionary (Akroasis) ' + ic("external") + '</a><a class="ghost" target="_blank" rel="noopener" href="https://dailyorthodox.com/calendar/index.html">Daily Orthodox calendar ' + ic("external") + '</a><a class="ghost" target="_blank" rel="noopener" href="https://parma.org/liturgical-calendar">Eparchy of Parma ' + ic("external") + '</a></div></details>';
  }
  function calExtras(root){
    const f = form(); const sel = calSel; const o = obligations(sel, f); const card = root.querySelector(".card .kicker") && root.querySelector("#cRead").closest(".card");
    if(card){ const lines = [o.fast && "<b>Fast:</b> " + esc(o.fast), o.abst && o.abst.trim() && "<b>Abstinence:</b> " + esc(o.abst), o.holy && "<b>" + esc(o.holy) + "</b>", o.dispensed && "<i>" + esc(o.dispensed) + "</i>"].filter(Boolean); if(lines.length) card.querySelector("h2").insertAdjacentHTML("afterend", '<div class="note" style="margin:8px 0">' + (kind() !== "ec" ? '<div style="margin-bottom:4px">' + obligBadge(o, 18) + "</div>" : "") + lines.join("<br>") + "</div>"); }
    const y = calMon.getUTCFullYear();
    root.insertAdjacentHTML("beforeend", '<details class="card" style="margin-top:16px"><summary><b>Fasting, abstinence and holy days — ' + y + " (" + (f === "ef" ? "Traditional" : "New order, US") + ')</b></summary><div class="list" style="margin-top:8px">' + yearList(y, f).map((x) => '<div class="item" style="cursor:default"><span><b>' + Liturgy.MON[x[0].getUTCMonth()].slice(0, 3) + " " + x[0].getUTCDate() + "</b> <small>" + obligBadge(x[1], 13) + " " + esc([x[1].holy, x[1].fast, x[1].abst && x[1].abst.trim(), x[1].dispensed && x[1].dispensed.replace(" (Code of Canon Law, canons 1244–1253).", " (canons 1244–1253)")].filter(Boolean).join(" · ")) + "</small></span></div>").join("") + '</div><p class="meta">Every Friday outside Lent is also a day of penance (abstain from meat in the Traditional calendar). Sundays are never fast days. Please check your diocese for local rules; these dates were compiled from the general law and may need proofreading.</p></details>' +
      '<div class="card" style="margin-top:16px"><h3>Print this month</h3><p class="meta">A one-page printable list of every day in ' + Liturgy.MON[calMon.getUTCMonth()] + " " + y + ", with both the New order and Traditional calendars.</p><div class=\"row\"><button class=\"ghost\" id=\"cPrint\">" + ic("article") + " Print month (both calendars)</button><button class=\"ghost\" id=\"cPrintY\">Print the whole year</button></div></div>");
    root.insertAdjacentHTML("beforeend", easternCard(y));
    const pc = (v) => { try { localStorage.setItem("sa_pasch", v); } catch(e){} drawCal(root); };
    if($("melLat")) { $("melLat").onclick = () => pc("latin"); $("melJul").onclick = () => pc("julian"); }
    if(kind() === "ec" && card){ window.byzTitle(sel).then((L) => { if(L) return; const md = melDay(sel, melHow()); const h2 = card.querySelector("h2"); if(h2 && md.length) h2.insertAdjacentHTML("afterend", '<div class="note" style="margin:8px 0"><b>Byzantine (computed):</b> ' + md.map((x) => esc(x.name) + (x.cls ? " <i>(" + esc(x.cls) + ")</i>" : "")).join("<br>") + "</div>"); }); }
    $("cPrint").onclick = () => printCal(y, calMon.getUTCMonth()); $("cPrintY").onclick = () => printCal(y, -1);
  }
  function printCal(y, m){
    let pa = $("printArea"); if(!pa){ pa = document.createElement("div"); pa.id = "printArea"; document.body.appendChild(pa); }
    const months = m < 0 ? [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] : [m]; let h = "";
    months.forEach((mm) => { h += '<h1 class="pm">' + Liturgy.MON[mm] + " " + y + "</h1><table><thead><tr><th>Date</th><th>New order</th><th>Traditional (1962)</th></tr></thead><tbody>";
      for(let d = Liturgy.U(y, mm + 1, 1); d.getUTCMonth() === mm; d = Liturgy.add(d, 1)){ const a = dayInfo(d, "of"), b = dayInfo(d, "ef"); const oa = obligations(d, "of"), ob = obligations(d, "ef");
        const note = (o) => [o.holy && !/^Sunday/.test(o.holy) ? "◆ " + o.holy.replace("Holy day of obligation: ", "Holy day: ") : "", o.fast ? "Fast" : "", o.abst && o.abst.trim() ? "Abstain" : "", o.dispensed ? "No fast or abstinence (canons 1244–1253)" : ""].filter(Boolean).join("; ");
        h += "<tr><td>" + Liturgy.DOWN[d.getUTCDay()].slice(0, 3) + " " + d.getUTCDate() + "</td><td><b>" + esc(a.name) + "</b> <i>(" + esc(a.color) + ")</i><br><small>" + esc(note(oa)) + "</small></td><td><b>" + esc(b.name) + "</b> <i>(" + esc(b.color) + ")</i><br><small>" + esc(note(ob)) + "</small></td></tr>"; }
      h += "</tbody></table>"; });
    pa.innerHTML = h; document.body.classList.add("printing"); setTimeout(() => { window.print(); setTimeout(() => document.body.classList.remove("printing"), 500); }, 60);
  }
  const _dc = drawCal; drawCal = function(root){ _dc(root); try{ calExtras(root); }catch(e){} };

  /* ---------------- Parishes you list yourself ---------------- */
  let PAR = null;
  async function loadParishes(){ if(PAR) return PAR; try{ const j = await getJSON("parishes.json", { direct:true, ms:5000 }); PAR = (j.parishes || []).filter((p) => p && p.name); }catch(e){ PAR = []; } return PAR; }
  function drawParishes(box){
    const k = MFK.v, key = { mass:"mass", confession:"confession", adoration:"adoration" }[k], title = { mass:"Mass times", confession:"Confession times", adoration:"Adoration times" }[k];
    loadParishes().then((l) => {
      if(!l.length){ box.innerHTML = ""; return; }
      const f = form(); const ls = l.filter((p) => !p.form || p.form === "both" || p.form === f || k !== "mass");
      box.innerHTML = '<h2>Our local parishes — ' + title + "</h2>" + (ls.length ? '<div class="list">' + ls.map((p) => { const t = [].concat(p[key] || []); return '<div class="card"><h3>' + esc(p.name) + (p.form === "ef" ? ' <span class="meta">· Traditional Latin Mass</span>' : "") + "</h3>" + (p.address ? '<div class="meta">' + esc(p.address) + (p.phone ? " · " + esc(p.phone) : "") + "</div>" : "") + (t.length ? "<ul>" + t.map((x) => "<li>" + esc(x) + "</li>").join("") + "</ul>" : '<p class="meta">No ' + title.toLowerCase() + " listed. Call the parish.</p>") + (p.notes ? '<p class="meta">' + esc(p.notes) + "</p>" : "") + '<div class="row">' + (p.url ? '<a class="ghost" target="_blank" rel="noopener" href="' + esc(p.url) + '">Website ' + ic("external") + "</a>" : "") + (p.address ? '<a class="ghost" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(p.name + " " + p.address) + '">Map ' + ic("external") + "</a>" : "") + "</div></div>"; }).join("") + "</div>" : '<p class="meta">None of your listed parishes offer this in the current calendar form.</p>') + '<p class="meta">Times come from <code>parishes.json</code>, kept up to date by the site owner. Confirm with the parish before travelling.</p>';
    });
  }
  const _mm = mountMass; mountMass = function(root){ _mm(root); const lead = root.querySelector(".lead"); if(!lead) return; lead.insertAdjacentHTML("afterend", '<div id="myPar"><div class="card" id="csBox"><h3>Search for a church</h3><p class="meta" style="margin-top:0">Type a parish name and town to see all its Mass, Confession and Adoration times.</p><form class="row" id="csForm"><input id="csQ" type="search" placeholder="e.g. St. Mary, Lansing MI" style="flex:1;min-width:0"><button class="primary" type="submit">Search</button></form><div id="csOut"></div></div><div id="parBox"></div></div>'); $("csForm").onsubmit = (e) => { e.preventDefault(); const q = $("csQ").value.trim(); if(q) churchSearch(q); }; drawParishes($("parBox")); root.querySelectorAll("#mfKind [data-k]").forEach((b) => b.addEventListener("click", () => setTimeout(() => drawParishes($("parBox")), 0))); };


  /* ---------------- Live times near you (MassTimes data) ---------------- */
  const LIVE = { cache:{} };
  const gk = (o, ks) => { for(const k of ks){ for(const kk in o){ if(kk.toLowerCase() === k && o[kk] != null && o[kk] !== "") return o[kk]; } } return ""; };
  const pickArr = (j, depth) => { depth = depth || 0; if(Array.isArray(j)) return j; if(!j || typeof j !== "object" || depth > 3) return null; for(const k in j){ const v = j[k]; if(Array.isArray(v) && v.length && typeof v[0] === "object") return v; } for(const k in j){ const r = pickArr(j[k], depth + 1); if(r) return r; } return null; };
  const TIMEY = /\d{1,2}:\d{2}/;
  const hasTime = (o) => o && typeof o === "object" && Object.keys(o).some((k) => typeof o[k] === "string" && TIMEY.test(o[k]));
  const svcOf = (c) => { const found = []; const walk = (v, depth) => { if(depth > 3 || !v || typeof v !== "object") return; if(Array.isArray(v)){ if(v.length && typeof v[0] === "object" && v.some(hasTime)){ v.forEach((x) => { if(hasTime(x)) found.push(x); }); return; } v.forEach((x) => walk(x, depth + 1)); return; } for(const k in v) walk(v[k], depth + 1); }; walk(c, 0);
    if(found.length) return found; for(const k in c){ const v = c[k]; if(Array.isArray(v) && v.length && typeof v[0] === "object" && v[0] && (/^services?$/i.test(k) || "starttime" in v[0] || "weekday" in v[0] || "day" in v[0] || "time" in v[0] || "currentDay" in v[0] || "serviceType" in v[0])) return v; } return []; };
  const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const DAYFULL = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
  function fmtSvc(s){ let wd = gk(s, ["weekday", "day", "dayofweek", "currentday"]);
    if(wd === ""){ for(const k in s){ const v = s[k]; if(typeof v === "string" && /^(sun|mon|tue|wed|thu|fri|sat)[a-z]*\.?$/i.test(v.trim())){ wd = v.trim(); break; } if(/day/i.test(k) && typeof v === "number" && v >= 0 && v <= 7){ wd = v % 7; break; } } } let st = String(gk(s, ["starttime", "time", "start", "servicetime", "timestart"]));
    if(!/\d{1,2}:\d{2}/.test(st)){ for(const k in s){ const v = s[k]; if(typeof v === "string" && /\d{1,2}:\d{2}/.test(v) && !/end|update|date/i.test(k)){ st = v; break; } } }
    let t = ""; const am = st.match(/(\d{1,2}):(\d{2})\s*([ap]m)?/i); if(am){ let h = +am[1]; let ap = h >= 12 ? "pm" : "am"; if(am[3]){ ap = am[3].toLowerCase(); h = h % 12 || 12; } else h = h % 12 || 12; t = h + (am[2] === "00" ? "" : ":" + am[2]) + " " + ap; }
    const lang = gk(s, ["languagename", "language"]), cm = gk(s, ["comment", "comments", "notes"]);
    let wdn = +wd; if(isNaN(wdn) || wd === ""){ wdn = DAYFULL.indexOf(String(wd).toLowerCase()); if(wdn < 0) wdn = 0; }
    const day = wd === "" ? "" : (/^\d+$/.test(String(wd)) ? (DAYS[+wd] || String(wd)) : String(wd));
    return { day, t, extra:[lang, cm].filter((x) => x && typeof x === "string").join(", "), wd:wdn, key:t }; }
  function classify(s){ let txt = String(gk(s, ["eventtypename", "typename", "servicetype", "eventtype", "type", "description", "name"])).toLowerCase(); if(!txt){ txt = Object.keys(s).map((k) => (typeof s[k] === "string" && !TIMEY.test(s[k]) ? k + " " + s[k] : (/type|kind|category/i.test(k) ? k + " " + s[k] : ""))).join(" ").toLowerCase(); } if(/confess|reconcil/.test(txt)) return "confession"; if(/adorat|exposition|benediction|holy hour/.test(txt)) return "adoration"; if(/devotion|rosary|novena|stations/.test(txt)) return "devotion"; if(/mass|liturg|eucharist|communion service/.test(txt)) return "mass"; return ""; }
  async function liveFetch(lat, lon){
    const key = lat.toFixed(2) + "," + lon.toFixed(2); if(LIVE.cache[key]) return LIVE.cache[key]; let last = null;
    for(const u of ["https://apiv4.updateparishdata.org/Churchs/?lat=" + lat + "&long=" + lon, "https://apiv4.updateparishdata.org/Churchs/?lat=" + lat + "&long=" + lon + "&pg=1", "https://apiv4.updateparishdata.org/Churchs/?lat=" + lat + "&lng=" + lon]){
      try{ const j = await getJSON(u, { ms:20000 }); const arr = pickArr(j); if(arr && arr.length){ LIVE.cache[key] = { arr, raw:j }; window.liveWhy = ""; return LIVE.cache[key]; } last = j; window.liveWhy = "it answered, but with no parishes"; }catch(e){ window.liveWhy = "the request failed (" + String((e && e.message) || e).slice(0, 80) + ")"; }
    }
    LIVE.cache[key] = { arr:[], raw:last }; return LIVE.cache[key];
  }
  window.liveChurches = async (lat, lon) => { const r = await liveFetch(lat, lon); return (r.arr || []).map((c) => ({ name:gk(c, ["churchname", "name", "title"]), la:+gk(c, ["latitude", "lat"]), lo:+gk(c, ["longitude", "long", "lng", "lon"]), addr:[gk(c, ["address", "street", "address1"]), gk(c, ["city"]), gk(c, ["state", "stateprovince"])].filter(Boolean).join(", "), url:gk(c, ["website", "url", "web"]), sv:svcOf(c).map((s) => Object.assign(fmtSvc(s), { kind:classify(s) })) })).filter((x) => x.name); };
  async function drawLive(){
    if(MFK.lat == null) return; const live = $("liveBox"); if(!live) return;
    live.innerHTML = '<h2>Churches and Mass times near you</h2><div class="empty">Looking up parish schedules…</div>';
    const r = await liveFetch(+MFK.lat, +MFK.lon);
    const rows = (r.arr || []).map((c) => { const la = +gk(c, ["latitude", "lat"]), lo = +gk(c, ["longitude", "long", "lng", "lon"]); const sv = svcOf(c).map((s) => Object.assign(fmtSvc(s), { kind:classify(s) }));
      const dd = gk(c, ["distance"]) !== "" ? +gk(c, ["distance"]) : (la || lo ? dist(MFK.lat, MFK.lon, la, lo) : 1e9);
      return { name:gk(c, ["churchname", "name", "title"]), city:gk(c, ["city"]), st:gk(c, ["state", "stateprovince"]), street:gk(c, ["address", "street", "address1"]), zip:gk(c, ["zip", "zipcode", "postalcode"]), rite:gk(c, ["ritename", "rite"]), lang:gk(c, ["languagename", "language"]), dir:gk(c, ["directions"]), phone:gk(c, ["phone", "phone_number", "phonenumber"]), url:gk(c, ["website", "url", "web"]), upd:gk(c, ["lastupdated", "updated", "lastupdate", "dateupdated", "modified"]), sv, dd, la, lo }; }).filter((x) => x.name).sort((a, b) => a.dd - b.dd); const allRows = rows.length; if(MFK.miles){ const keep = rows.filter((x) => x.dd >= 1e8 || x.dd <= MFK.miles); rows.length = 0; keep.forEach((x) => rows.push(x)); }
    const byDay = (arr) => { const m = new Map(); arr.slice().sort((a, b) => a.wd - b.wd || a.t.localeCompare(b.t)).forEach((s) => { const k = s.day || "Other"; if(!m.has(k)) m.set(k, []); m.get(k).push(s.t + (s.extra ? " (" + s.extra + ")" : "")); }); return "<ul class=\"days\">" + [...m].map(([k, v]) => "<li><b>" + esc(k) + "</b> " + esc([...new Set(v)].join(", ")) + "</li>").join("") + "</ul>"; };
    const sect = (x, k, t) => { const l = x.sv.filter((s) => (s.kind || "mass") === k); return l.length ? "<h4>" + t + "</h4>" + byDay(l) : ""; };
    if(window.mtPins) window.mtPins(+MFK.lat, +MFK.lon, rows.slice(0, 40).map((x) => ({ name:x.name, la:x.la, lo:x.lo, addr:[x.street, x.city].filter(Boolean).join(", "), html:(x.phone ? "<br>" + esc(x.phone) : "") + sect(x, "mass", "Mass times") + sect(x, "adoration", "Adoration") + sect(x, "confession", "Confession") })));
    let h = '<h2>Churches and Mass times near you</h2>'; const fb = $("osmFallback"); if(fb) fb.hidden = !!rows.length;
    if(!rows.length && allRows) h += '<div class="note">MassTimes.org has no churches within ' + MFK.miles + ' miles of that place. Try a larger number of miles.</div>';
    else if(!rows.length) h += '<div class="note">The church and Mass-time list from MassTimes.org could not be loaded' + (window.liveWhy ? " (" + esc(window.liveWhy) + ")" : "") + '. The map above is MassTimes.org itself and still shows its times, and the list of nearby churches below comes from OpenStreetMap. If this keeps happening, press “Copy raw data” below and send it to me.</div>';
    else h += '<div class="list">' + rows.slice(0, 40).map((x) => { const body = sect(x, "mass", "Mass times") + sect(x, "adoration", "Adoration") + sect(x, "confession", "Confession") + sect(x, "devotion", "Devotions");
      const addr = [x.street, [x.city, x.st].filter(Boolean).join(", ") + (x.zip ? " " + x.zip : "")].filter(Boolean).join(", ");
      return '<div class="card"><h3>' + esc(x.name) + '</h3><div class="meta">' + (x.dd < 1e8 ? x.dd.toFixed(1) + " mi" : "") + (x.city ? " · " + esc(x.city) : "") + ([x.rite, x.lang].filter(Boolean).length ? " · " + esc([x.rite ? x.rite + " rite" : "", x.lang ? "in " + x.lang : ""].filter(Boolean).join(", ")) : "") + (x.phone ? " · " + esc(x.phone) : "") + "</div>" + (addr ? '<div class="meta">' + esc(addr) + "</div>" : "") + (x.dir ? '<div class="meta">' + esc(x.dir) + "</div>" : "") + (body || '<p class="meta">No times listed. Call the parish.</p>') + (x.upd ? '<div class="meta">Updated ' + esc(String(x.upd).slice(0, 10)) + "</div>" : "") + '<div class="row">' + (/^https?:/i.test(x.url) ? '<a class="ghost" target="_blank" rel="noopener" href="' + esc(x.url) + '">Parish website ' + ic("external") + "</a>" : "") + (x.la ? '<a class="ghost" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination=' + x.la + "," + x.lo + '">Directions ' + ic("external") + "</a>" : "") + "</div></div>"; }).join("") + "</div>";
    h += '<p class="meta">Church and Mass-time data: MassTimes.org (Mass Times Trust), kept by parishes and dioceses. Confirm with the parish. <button class="ghost" id="liveRaw">Copy raw data (for troubleshooting)</button></p>';
    live.innerHTML = h; if($("liveRaw")) $("liveRaw").onclick = () => { const t = JSON.stringify(r.arr && r.arr.length ? r.arr.slice(0, 2) : r.raw, null, 1).slice(0, 6000); (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => toast("Copied"), () => prompt("Copy this:", t)); };
  }

  /* ---------------- Search one church by name: every kind of time ---------------- */
  async function churchSearch(q){
    const out = $("csOut"); out.innerHTML = '<div class="empty">Searching…</div>';
    try{
      const d = await politeJSON(NOM + "?format=json&limit=1&countrycodes=us,ca,gb,ie,au,nz,ph,mx&q=" + encodeURIComponent(q + " church")); if(!d.length) throw new Error("nf");
      const lat = +d[0].lat, lon = +d[0].lon; const r = await liveFetch(lat, lon); const toks = q.toLowerCase().replace(/\b(st|saint|catholic|church|parish|of|the|our|lady)\b\.?/g, " ").split(/[^a-z0-9]+/).filter((t) => t.length > 2);
      const rows = (r.arr || []).map((c) => { const sv = svcOf(c).map((s) => Object.assign(fmtSvc(s), { kind:classify(s) })); const nm = String(gk(c, ["churchname", "name", "title"])); const la = +gk(c, ["latitude", "lat"]), lo = +gk(c, ["longitude", "long", "lng", "lon"]);
        return { nm, sv, la, lo, addr:[gk(c, ["address", "street", "address1"]), gk(c, ["city"]), gk(c, ["state", "stateprovince"])].filter(Boolean).join(", "), phone:gk(c, ["phone", "phone_number", "phonenumber"]), url:gk(c, ["website", "url", "web"]), dd:la || lo ? dist(lat, lon, la, lo) : 1e9, hit:toks.length && toks.every((t) => nm.toLowerCase().includes(t)) }; }).filter((x) => x.nm).sort((a, b) => (b.hit - a.hit) || a.dd - b.dd);
      const best = rows.slice(0, rows.some((x) => x.hit) ? rows.filter((x) => x.hit).length : 3).slice(0, 4);
      const byDayK = (arr) => { const m = new Map(); arr.slice().sort((a, b) => a.wd - b.wd).forEach((s) => { const k = s.day || "Other"; if(!m.has(k)) m.set(k, []); m.get(k).push(s.t + (s.extra ? " (" + s.extra + ")" : "")); }); return "<ul class=\"days\">" + [...m].map(([k, v]) => "<li><b>" + esc(k) + "</b> " + esc([...new Set(v)].join(", ")) + "</li>").join("") + "</ul>"; };
      const sect = (x, k, t) => { const l = x.sv.filter((s) => s.kind === k); return l.length ? "<h4>" + t + "</h4>" + byDayK(l) : ""; };
      const mtu = "https://masstimes.org/map?lat=" + lat.toFixed(6) + "&lng=" + lon.toFixed(6);
      out.innerHTML = (best.length ? best.map((x) => { const other = x.sv.filter((s) => !s.kind); const body = sect(x, "mass", "Mass") + sect(x, "confession", "Confession") + sect(x, "adoration", "Adoration") + (other.length ? "<h4>Other times</h4>" + byDayK(other) : "");
        return '<div class="card"><h3>' + esc(x.nm) + '</h3><div class="meta">' + (x.addr ? esc(x.addr) : "") + (x.phone ? " · " + esc(x.phone) : "") + "</div>" + (body || '<p class="meta">This database lists no times for this church. Try the other sites below or call the parish.</p>') + '<div class="row">' + (/^https?:/.test(x.url) ? '<a class="ghost" target="_blank" rel="noopener" href="' + esc(x.url) + '">Parish website ' + ic("external") + "</a>" : "") + "</div></div>"; }).join("") : '<div class="note">No parish data came back for that place. Try the other sites below.</div>') +
        '<p class="meta">Tip: add the town, like “St. Mary Lansing”. Times come from MassTimes.org data; if a church is missing times, check these:</p><div class="row" style="flex-wrap:wrap">' + [["MassTimes.org", mtu], ["Discover Mass", "https://www.discovermass.com/"], ["Catholic Church Times", "https://catholicchurchtimes.com/catholic-church-near-me"], ["CatholicMassTime.org", "https://www.catholicmasstime.org/"], ["Find a Mass", "https://www.findamass.org/"], ["Web search", gsearch(q + " Mass times confession adoration")]].map((x) => '<a class="ghost" target="_blank" rel="noopener" href="' + esc(x[1]) + '">' + esc(x[0]) + " " + ic("external") + "</a>").join("") + "</div>";
    }catch(e){ out.innerHTML = '<div class="err">I couldn’t find that church. Try adding the town and state, or use the sites below.</div><div class="row"><a class="ghost" target="_blank" rel="noopener" href="' + esc(gsearch(q + " Mass times confession adoration")) + '">Search the web ' + ic("external") + "</a></div>"; }
  }
  const _rf = runFinder; runFinder = async function(lat, lon, label, q){ MFK.lat = lat; MFK.lon = lon; await _rf(lat, lon, label, q); drawLive(); };
  document.addEventListener("click", (e) => { if(e.target.closest && e.target.closest("#mfKind [data-k]")) setTimeout(drawLive, 30); });

  /* ---------------- Settings: offline and reminders ---------------- */
  const RM = () => Object.assign({ angelus:false, saint:false, rosary:false, saintAt:"07:30", rosaryAt:"20:00" }, dvGet().remind || {});
  const NAMES = ["feeds", "shops", "readings", "books", "fe-saints", "miracles", "miracle-posters", "fe-saints-db", "manifest"];
  async function saveOffline(btn, out){
    btn.disabled = true; let ok = 0; const jobs = NAMES.map((n) => fetch("data/" + n + ".json").then((r) => { if(r.ok) ok++; }).catch(() => {}));
    jobs.push(fetch("parishes.json").catch(() => {})); const d0 = todayUTC();
    for(let i = 0; i < 8; i++){ const d = Liturgy.add(d0, i); jobs.push(Promise.resolve().then(() => loadDayOF(d)).catch(() => {})); }
    await Promise.all(jobs); btn.disabled = false; out.textContent = ok ? "Saved. The site, your prayers and the next week of readings now work without a connection (" + ok + " data files refreshed)." : "The site’s data files aren’t published yet, but the pages themselves are saved. The next week of readings was requested.";
  }
  function buildICS(){
    const ev = (name, h, m, desc) => ["BEGIN:VEVENT", "UID:sa-" + name.replace(/\W/g, "") + "@st-anthonys", "DTSTAMP:20260101T000000Z", "DTSTART;TZID=America/Detroit:20260101T" + pad2(h) + pad2(m) + "00", "RRULE:FREQ=DAILY", "SUMMARY:" + name, "DESCRIPTION:" + desc, "BEGIN:VALARM", "TRIGGER:PT0M", "ACTION:DISPLAY", "DESCRIPTION:" + name, "END:VALARM", "END:VEVENT"].join("\r\n");
    const r = RM(); const parts = [ev("Angelus", 6, 0, "The Angelus"), ev("Angelus", 12, 0, "The Angelus"), ev("Angelus", 18, 0, "The Angelus")];
    const [rh, rm] = r.rosaryAt.split(":").map(Number); parts.push(ev("Pray the Rosary", rh, rm, "Time for the Rosary"));
    return "BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//St. Anthony's//Prayer reminders//EN\r\n" + parts.join("\r\n") + "\r\nEND:VCALENDAR\r\n";
  }
  function devoutSettings(box){
    if(!box) return; const r = RM(); const sw2 = (id, t, d, on) => '<label class="sw"><input type="checkbox" id="' + id + '"' + (on ? " checked" : "") + '><span><b>' + esc(t) + "</b>" + (d ? "<small>" + esc(d) + "</small>" : "") + "</span></label>";
    box.insertAdjacentHTML("beforeend", '<h2 style="margin-top:24px">Offline use</h2><div class="card"><p class="meta" style="margin-top:0">Pages you open are kept for offline use automatically. Press the button to also save the data files and the next week of daily readings right now, for example before travelling.</p><div class="row"><button class="ghost" id="stOff">Save for offline use</button></div><p class="meta" id="stOffMsg" role="status"></p></div>' +
      '<h2 style="margin-top:24px">Prayer reminders</h2><div class="card"><p class="meta" style="margin-top:0">Reminders appear while the site is open (on an installed app or in a tab). They can’t wake a closed app, especially on iPhone. For reminders that always ring, add the calendar alarms below to your phone’s calendar.</p>' +
      sw2("rmAng", "The Angelus at 6 am, noon and 6 pm", "", r.angelus) + sw2("rmSaint", "Saint of the day", "A notification with today’s saint and feast.", r.saint) + '<div class="row"><label>Saint reminder at <input type="time" id="rmSaintAt" value="' + esc(r.saintAt) + '"></label></div>' + sw2("rmRos", "Rosary reminder", "", r.rosary) + '<div class="row"><label>Rosary reminder at <input type="time" id="rmRosAt" value="' + esc(r.rosaryAt) + '"></label></div>' +
      '<div class="row" style="margin-top:10px"><button class="ghost" id="rmAsk">Allow notifications</button><button class="ghost" id="rmIcs">Download calendar alarms (.ics)</button></div><p class="meta" id="rmMsg" role="status"></p></div>');
    $("stOff").onclick = () => saveOffline($("stOff"), $("stOffMsg")); diagUI(box);
    const sv = () => { const o = dvGet(); o.remind = { angelus:$("rmAng").checked, saint:$("rmSaint").checked, rosary:$("rmRos").checked, saintAt:$("rmSaintAt").value || "07:30", rosaryAt:$("rmRosAt").value || "20:00" }; dvSet(o); };
    ["rmAng", "rmSaint", "rmRos", "rmSaintAt", "rmRosAt"].forEach((id) => $(id).onchange = () => { sv(); if($(id).checked) askNotif(); });
    $("rmAsk").onclick = askNotif;
    $("rmIcs").onclick = () => { sv(); const u = URL.createObjectURL(new Blob([buildICS()], { type:"text/calendar" })); const l = document.createElement("a"); l.href = u; l.download = "prayer-reminders.ics"; l.click(); setTimeout(() => URL.revokeObjectURL(u), 3000); };
  }

  /* ---------------- Diagnostics: see exactly what each route returns ---------------- */
  async function probe(label, mk, url, ms){
    const ctl = new AbortController(), t0 = performance.now(), to = setTimeout(() => ctl.abort(), ms || 20000);
    try{ const r = await fetch(mk(url), { signal:ctl.signal }); const tx = await r.text(); return { label, ok:r.ok, status:r.status, ms:Math.round(performance.now() - t0), len:tx.length, head:tx.slice(0, 110).replace(/\s+/g, " "), text:tx }; }
    catch(e){ return { label, ok:false, status:e.name === "AbortError" ? "timeout" : "network/CORS error", ms:Math.round(performance.now() - t0), len:0, head:"", text:"" }; }
    finally{ clearTimeout(to); }
  }
  const routes = () => [{ id:"direct", f:(u) => u }].concat(proxyList());
  async function diagRun(kind, out){
    const log = []; const P = (s) => { log.push(s); out.textContent = log.join("\n"); };
    P("Site helper (config.json): " + (SITE.helper || "NOT SET") + "\nTime: " + new Date().toString() + "\nBrowser: " + navigator.userAgent.slice(0, 90) + "\n");
    if(SITE.helper){ try{ const r = await fetch(SITE.helper.replace(/\?.*$/, "") + "?version", { cache:"no-store" }); const t = (await r.text()).trim().slice(0, 120); P("Worker version: " + (/version/i.test(t) && !/bad url/i.test(t) ? t : "OLD or unknown (it answered “" + t + "”). Paste the newest cors-worker.js into Cloudflare and press Deploy.") + "\n"); }catch(e){ P("Worker version: couldn’t ask (" + e.message + ")\n"); } }
    const targets = kind === "miracles"
      ? [["Saved miracles list (this site)", "data/miracles.json", (t) => { try{ const j = JSON.parse(t); return j.items.length + " miracles, updated " + j.updated + ", parser mode " + j.parserMode; }catch(e){ return "not valid JSON"; } }], ["Saved poster index (this site)", "data/miracle-posters.json", (t) => { try{ const j = JSON.parse(t); return j.categories.length + " categories, " + j.categories.filter((c) => c.items.length).length + " with pictures listed"; }catch(e){ return "not valid JSON"; } }], ["miracolieucaristici.org list", MIR_URL, (t) => { try{ const d = parseMiracles(t, MIR_URL); return d.items.length + " miracles parsed (" + d.mode + ")"; }catch(e){ return "parse error: " + e.message; } }], ["miracolieucaristici.org gallery", GAL, (t) => (t.match(/wh=/g) || []).length + " category links found"]]
      : kind === "saints"
      ? [["Saved saints database (this site)", "data/fe-saints-db.json", (t) => { try{ const j = JSON.parse(t); return j.count + " saints, updated " + j.updated + "; " + j.items.filter((x) => x.pages).length + " with page links, " + j.items.filter((x) => x.patronage).length + " with patronage"; }catch(e){ return "not valid JSON"; } }], ["FishEaters sanctoral", FE + "sanctoral.html", (t) => { try{ const it = parseSanctoral(t); return it.length + " entries parsed" + (it.length ? "; first: " + it.slice(0, 4).map((x) => x.name + (x.href ? " [link]" : "")).join(" | ") : ""); }catch(e){ return "parse error: " + e.message; } }], ["FishEaters customs", FE + "customs.html", (t) => (t.match(/<a [^>]*href="[^"]+\.html"/g) || []).length + " .html links found"], ["New Advent letter C", "https://www.newadvent.org/cathen/c.htm", (t) => (t.match(/href="\d+\.htm"/g) || []).length + " article links found"]]
      : [["MassTimes data", "https://apiv4.updateparishdata.org/Churchs/?lat=42.73&long=-84.55", (t) => { try{ const arr = pickArr(JSON.parse(t)); return arr ? arr.length + " churches; fields: " + Object.keys(arr[0] || {}).slice(0, 14).join(", ") : "JSON but no list found"; }catch(e){ return "not JSON"; } }], ["Fr. Z podcast feed", "https://podcast.wdtprs.com/@wdtprs/feed.xml", (t) => (t.match(/<item>/g) || []).length + " episodes"], ["Nominatim (place search)", "https://nominatim.openstreetmap.org/search?format=json&limit=1&q=Lansing+Michigan", (t) => t.slice(0, 60)], ["Worker alone (should say bad url)", "", () => ""]];
    for(const [name, url, chk] of targets){
      if(!url){ const r = await probe("site helper root", () => SITE.helper.replace(/\?.*$/, ""), "", 12000); P("\n== " + name + " ==\n" + r.status + " (" + r.ms + " ms): " + r.head); continue; }
      P("\n== " + name + " ==\n" + url);
      for(const rt of (/^https?:/.test(url) ? routes() : routes().slice(0, 1))){ const r = await probe(rt.id, rt.f, url, 25000); let extra = ""; if(r.ok && chk) extra = " → " + chk(r.text); P("  " + rt.id.padEnd(12) + " " + String(r.status).padEnd(20) + " " + r.ms + " ms, " + r.len + " bytes" + extra + (r.ok ? "" : (r.head ? "  « " + r.head + " »" : ""))); }
    }
    if(kind === "miracles"){
      P("\n== The site's own miracles loader =="); MIR.data = null; try{ const d = await loadMiracles(); P("loadMiracles → source: " + MIR.source + ", " + d.items.length + " miracles" + (MIR.updated ? ", updated " + MIR.updated : "")); }catch(e){ P("loadMiracles FAILED: " + e.message); }
      MIR.errors.forEach((e) => P("  problem: " + e.stage + " · " + e.kind + " · " + e.msg));
    }
    if(kind === "saints"){
      P("\n== The site's own saints loader ==");
      SAINTDATA.items = null; try{ const s = await loadFESaints(); P("loadFESaints → source: " + SAINTDATA.source + ", " + s.length + " entries, " + s.filter((x) => x.href).length + " with FishEaters links" + (SAINTDATA.updated ? ", snapshot updated " + SAINTDATA.updated : "")); }catch(e){ P("loadFESaints FAILED: " + e.message); }
      SAINTDATA.errors.forEach((e) => P("  problem: " + e.stage + " · " + e.kind + " · " + e.msg));
      try{ const n = await searchNA("Circumcision"); P("New Advent search “Circumcision”: " + n.length + " hits" + (n[0] ? " (first: " + n[0].name + ")" : "")); }catch(e){ P("New Advent search FAILED: " + e.message); }
    }
    P("\nDone. Press Copy report and paste it to me."); return log.join("\n");
  }
  function diagUI(box){
    box.insertAdjacentHTML("beforeend", '<h2 style="margin-top:24px">Diagnostics</h2><div class="card"><p class="meta" style="margin-top:0">If something won’t load, run a test. It tries every route (direct, your Cloudflare helper, the public proxies) and shows exactly what each one answered. Then press Copy report and send it to the developer.</p><div class="row" style="flex-wrap:wrap"><button class="ghost" id="dgSaints">Test the Saints page</button><button class="ghost" id="dgMir">Test Eucharistic Miracles</button><button class="ghost" id="dgOther">Test Mass times and podcasts</button><button class="ghost" id="dgCopy">Copy report</button></div><pre id="dgOut" style="white-space:pre-wrap;word-break:break-word;font-size:12px;max-height:420px;overflow:auto;margin-top:10px"></pre></div>');
    const run = (k) => async () => { ["dgSaints", "dgMir", "dgOther"].forEach((i) => $(i).disabled = true); try{ await diagRun(k, $("dgOut")); }finally{ ["dgSaints", "dgMir", "dgOther"].forEach((i) => $(i).disabled = false); } };
    $("dgSaints").onclick = run("saints"); $("dgMir").onclick = run("miracles"); $("dgOther").onclick = run("other");
    $("dgCopy").onclick = () => { const t = $("dgOut").textContent; if(!t) return toast("Run a test first"); (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => toast("Copied"), () => prompt("Copy this:", t)); };
  }
  async function askNotif(){ const m = $("rmMsg"); if(!("Notification" in window)){ if(m) m.textContent = "This browser doesn’t support notifications. Use the calendar alarms instead."; return; } const p = Notification.permission === "default" ? await Notification.requestPermission() : Notification.permission; if(m) m.textContent = p === "granted" ? "Notifications are allowed." : "Notifications are blocked. Allow them in your browser settings, or use the calendar alarms."; }
  const _se = settingsExtras; settingsExtras = function(root){ _se(root); try{ devoutSettings(root.querySelector("#stExtra")); }catch(e){} };

  async function notify(title, body){ try{ if(!("Notification" in window) || Notification.permission !== "granted") return; const reg = navigator.serviceWorker && await navigator.serviceWorker.getRegistration(); if(reg) reg.showNotification(title, { body, icon:"icon-192.png", badge:"favicon-64.png", tag:title }); else new Notification(title, { body, icon:"icon-192.png" }); }catch(e){} }
  function tick(){
    const r = RM(); if(!(r.angelus || r.saint || r.rosary)) return; const n = new Date(), hm = pad2(n.getHours()) + ":" + pad2(n.getMinutes()), day = Liturgy.ymd(todayUTC()); const fired = jparse(load("sa_fired"), {});
    const once = (k, fn) => { const key = day + k; if(fired[key]) return; fired[key] = 1; Object.keys(fired).forEach((x) => { if(x.slice(0, 10) !== day) delete fired[x]; }); store("sa_fired", JSON.stringify(fired)); fn(); };
    if(r.angelus && ["06:00", "12:00", "18:00"].includes(hm)) once("ang" + hm, () => notify("The Angelus", "The Angel of the Lord declared unto Mary…"));
    if(r.saint && hm === r.saintAt) once("saint", () => { const i = dayInfo(todayUTC(), form()); notify("Today: " + i.name, i.season + " · " + cap(i.color)); });
    if(r.rosary && hm === r.rosaryAt) once("ros", () => notify("Time for the Rosary", "Today: " + MYST[mysterySetFor(todayUTC(), form())][0]));
  }
  setInterval(tick, 20000);
  window.addEventListener("online", () => document.body.classList.remove("offline")); window.addEventListener("offline", () => document.body.classList.add("offline"));
  if(!navigator.onLine) document.body.classList.add("offline");
})();
