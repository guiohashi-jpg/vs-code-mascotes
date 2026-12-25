// Cookie & Millie: os dois gatinhos em pixel art na tela inicial
const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const system = ({ ground = { light: "#FFFFFF", dark: "#1F1F1F" }, well = { light: "#F4F4F4", dark: "#2C2C2C" }, ink = { light: "#1A1A1A", dark: "#EFEFEF" }, gray = { light: "#1A1A1AB3", dark: "#EFEFEFB3" }, accent = ink, muted = { light: "#1A1A1A9E", dark: "#EFEFEF8C" } } = {}) => {
  const t = (s, font, weight, o = {}) => Text(String(s), { font, weight, color: ink, lineLimit: 1, ...o }), pill = (label, color, { icon, font = 15, ...o }) => HStack({ spacing: 6, clip: "capsule", ...o }, icon ? Icon(icon, { font: 17, weight: "semibold", color }) : null, t(label, font, "semibold", { color, padding: { trailing: icon ? 4 : 0 } }));
  return { ground, well, ink, gray, accent, muted, t, second: (s, font = 15, o = {}) => t(s, font, "regular", { color: gray, ...o }),
    main: (label, action, args, o = {}) => Button({ action, args }, pill(label, ground, { height: 40, padding: { horizontal: 16 }, background: ink, ...o })),
    quiet: (label, action, args, o = {}) => Button({ action, args }, pill(label, ink, { height: 32, padding: { horizontal: 12 }, border: { color: { color: ink, opacity: 0.2 }, width: 1 }, ...o })),
    round: (icon, label, action, args, o = {}) => Button({ action, args }, Icon(icon, { label, font: 17, color: gray, width: 32, height: 32, ...o })),
    tile: (name, o = {}) => Icon(name, { font: 20, color: accent, width: 36, height: 36, background: well, cornerRadius: 12, ...o }),
    hero: (label, value, font = 34, o = {}) => VStack({ align: "leading", spacing: 2 }, t(label, 15, "regular", { color: gray }), t(value, font, "bold", { contentTransition: "numericText", accentable: true, ...o })),
    pair: (title, line, font = 15, o = {}) => VStack({ align: "leading", spacing: font > 13 ? 6 : 4, maxWidth: "infinity", frameAlign: "leading" }, t(title, font, "semibold", o), line ? t(line, font, "regular", { color: gray, ...o }) : null),
    chip: (value, font = 15, o = {}) => t(value, font, "bold", { color: ground, background: accent, cornerRadius: 10, height: 36, padding: { horizontal: 8 }, ...o }),
    box: (o, ...kids) => VStack({ align: "leading", spacing: 6, padding: 12, background: well, cornerRadius: 16, ...o }, kids),
    root: { containerBackground: { linear: [ground, ground] }, tint: accent, color: ink, lineGap: 3, padding: 4, ...FULL } }; };
const DAY = 86400000;
const dayAt = (year, month, day) => Date.UTC(year, month - 1, day) / DAY;
const FORMATS = new Map(), formatOf = (locale, options) => { const key = locale + JSON.stringify(options); if (!FORMATS.has(key)) FORMATS.set(key, new Intl.DateTimeFormat(locale, options)); return FORMATS.get(key); };
const dayOf = (when, zone) => {
  if (typeof when === "string" && /^\d{4}-\d{2}-\d{2}([T ][\d:.]+)?$/.test(when)) return dayAt(+when.slice(0, 4), +when.slice(5, 7), +when.slice(8, 10));
  if (typeof when === "number" && Math.abs(when) < 1e7) return when;
  const date = new Date(typeof when === "number" && when >= 1e9 && when < 4e9 ? when * 1000 : when ?? NaN), p = {};
  if (isNaN(date)) return NaN;
  for (const { type, value } of formatOf("en-US", { timeZone: zone, year: "numeric", month: "numeric", day: "numeric" }).formatToParts(date)) p[type] = +value;
  return dayAt(p.year, p.month, p.day);
};
const partsOf = day => { const d = new Date(day * DAY); return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, n: d.getUTCDate(), weekday: d.getUTCDay() }; };
const sayDay = (day, locale, options = { weekday: "short", month: "short", day: "numeric" }) => formatOf(locale, { ...options, timeZone: "UTC" }).format(new Date(day * DAY));
const daysFrom = (first, n) => Array.from({ length: n }, (_, i) => first + i);
const dice = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

const P = (light, dark) => ({ light, dark }), LEFT = { maxWidth: "infinity", frameAlign: "leading" };
const GROUND = P("#D6E8F6", "#18213A"), INK = P("#0F2238", "#F2F5FA"), LOVE = P("#B0124A", "#FF8FB0"), INK25 = P("#0F223840", "#F2F5FA40");
const { t, second, main, quiet, root: base } = system({ ground: GROUND, well: P("#C2DAEE", "#243052"), ink: INK, gray: P("#0F2238B3", "#F2F5FAB3"), accent: LOVE, muted: P("#0F22389E", "#F2F5FA8C") });
const SPR = {
  cookie: {
    sit: "................................................o.....o..........................oRo...oRo.........................oRRoooRRo.........................oIRHHHRIo........................oRHHHHHHHRo.......................oHHHHHHHHHo.......................oHHGHHHGHHo.......................oHHEHHHEHHo......................oHHHHHHHHHHHo......................oHHHHNHHHHo.......................oHHHMMMHHHo......................oBBCHHMHHCo......................oBBBCCCCCCCBo.....................oBBBCCCCCCCBo.....oo.............oBBBBCCCCCCCBBo...oTTo............oBBBBCCCCCCCBBo...oTTo............oSSSSSCCCCCBBBo...oTo............oBSSSSSLLoLLBBo...oTTo............oSSSSSSLLoLLBBooooTTTo.............oSSSSSLLoLLBoTTTTTTo...............oSSSSPPoPPoTTTTTTo.................ooBBPPoPPooTTooo....................ooooooo..oo..........",
    walk: "......................o......o.........................oRo....oRo......oo................oRRo..oRRo.....oTTo...............oIRRooRRIo.....oTTo...............oRHHHHHHRo....oTTo................oHHHHHHHHo....oTTo................oHHHHHHHHo....oTTo...............oHHGHHHHGHHo...oTTo.......ooooooo.oHHEHHHHEHHo...oTTTo...oooBBBBBBBoCHHHHHNHHHHo....oTTooooBBBBBBBBBBCCHHHHMMMHHHo....oTTTTBBBBBBBBBBBBCCCCHHHMHHoo......oTTBBBBBBBBBBBBBCCCCCCCooo.........ooBBBBBBBBBBBBBCCCCCCCo............oBBBBBBSSSSSSSCCCCCCCo.............oBLLSSSSSSSSSSCLLCCo...............oLLSSSSSSSSSSSLLCo................oLLFoSSSSSSSooLLFo................oLLFoooooooo.oLLFo................oLLFo........oLLFo................oLLFo........oLLFo................oPPFo........oPPFo................oPPo.........oPPo..................oo...........oo...........",
    sleep: "......................................................................................................................................................................................................................................................................................................................................oo....oo.........................oRRo..oRRo........................oRRooooRRo...............ooooooooooIRRHHRRIo............oooSBBBBBBBBBRHHHHHHRo...........oSSSSSBBBBBBBBHHHHHHHHo..........oSSSSSSSBBBBBBBHHHHHHHHo.........oSSSSSSSSBBBBBBHKKHHHHKKHo........oBSSSSSSBBBBBBBHHHHHHHHHHo.......oTTBSSSSBBBBBBBBHHHHHNHHHHo.......oTTTBSSSSSSSSSSBBHHHMMMHHo.........oTTTTSSSSSSSSSSSCCHHMHoo...........oTTTTTTTTTTTTTTPPPPoo..............oooTTTTTTTTTTToooo...................ooooooooooo..............",
  },
  millie: {
    sit: "................................................o.....o..........................oRo...oRo.........................oIRoooRIo........................oRRRHHHRRRo.......................oRHHHHHHHRo.......................oHHHHHHHHHo.......................oHHGHHHGHHo.......................oHHEHHHEHHo......................oHHHHHHHHHHHo.....................oHHHHHNHHHHHo.....................ooHHHHHHHHHo.....................oBCCCHHHHHCCCo...................oBBCCCCCCCCCCCo....oo.............oBBBBCCCCCCCBBo...oTTo............oBBBBCCCCCCCBBo...oTTo............oBBBBCCCCCCCBBo..oTTTo...........oBSSSSSCCCCCBBBo..oTTTo..........oBBSSSSSLLoLLBBBo.oTTTTo..........oBSSSSSSLLoLLBBBooTTTTo............oBSSSSSLLoLLBBTTTTTTTo.............oSSSSSPPoPPTTTTTTTTo...............oooBBPPoPPoTTTTToo...................ooooooo.ooooo........",
    walk: "......................o......o.......ooo...............oRo....oRo.....oTTTo..............oRRo..oRRo.....oTTTo..............oIRRooRRIo....oTTTTo..............oRHHHHHHRo....oTTTo...............oHHHHHHHHo....oTTTo..............oHHHHHHHHHHo..oTTTTo..............oHHGHHHHGHHo..oTTTTo....ooooooooooCHHEHHHHEHHo...oTTTo..ooBBBBBBBBBCCHHHHHHHHHHo...oTTTTooBBBBBBBBBBCCCHHHHHNHHHHo....oTTTTBBBBBBBBBBBCCCCHHHHHHHHo.....oTTTBBBBBBBBBBBBCCCCCCCCCooo.......ooTBBBBBBBBBBBBCCCCCCCCCo...........oBBBBBBBBBBBBBCCCCCCCo.............oBLLSSSSSSSSSSCLLCCo...............oLLSSSSSSSSSSSLLCo................oLLSSSSSSSSSSSLLFo................oLLFooooooooooLLFo................oLLFo........oLLFo................oLLFo........oLLFo................oPPFo........oPPFo................oPPo.........oPPo..................oo...........oo...........",
    sleep: "....................................................................................................................................................................................................................................................................................................o......o.........................oRo....oRo........................oRRo..oRRo........................oIRRooRRIo...............ooooooooooRRHHHHRRo............oooSBBBBBBBBBRHHHHHHRo...........oSSSSSBBBBBBBBHHHHHHHHo..........oSSSSSSSBBBBBBHHHHHHHHHHo........oSSSSSSSSBBBBBBHKKHHHHKKHo.......oTTSSSSSSBBBBBBBHHHHHHHHHHo......oTTTTSSSSBBBBBBBBHHHHHNHHHHo......oTTTTTSSSSSSSSSSBCHHHHHHHHo........oTTTTTTTSSSSSSSSTCHHHHHHo..........oTTTTTTTTTTTTTTTPPPPooo............ooTTTTTTTTTTTTTTToo.................oooTTTTTTTToooo............",
  },
};const PAL = {
  cookie: { o: "#1C1310", R: "#3A2A22", I: "#6B4A3E", H: "#3D2C24", E: "#9FD4F5", G: "#4F86B0", K: "#A08068", N: "#22160F", M: "#F7F2EA", C: "#F7F2EA", B: "#B0845A", S: "#94693F", F: "#8A6242", T: "#3D2C24", L: "#B0845A", P: "#F7F2EA" },
  millie: { o: "#1C1310", R: "#33241D", I: "#6B4A3E", H: "#3A2A22", E: "#9FD4F5", G: "#4F86B0", K: "#A08068", N: "#22160F", M: "#3A2A22", C: "#E3CDA9", B: "#C29D76", S: "#A17C58", F: "#2E211B", T: "#3A2A22", L: "#4A362B", P: "#3A2A22" },
};
const CW = 34, CH = 24;
const HEART = [".oo...oo.", "oppo.oppo", "opppppppo", "opppppppo", ".opppppo.", "..opppo..", "...opo...", "....o...."];
const WORDS = { cookie: { sit: "sentadinho", walk: "brincando", sleep: "cochilando" }, millie: { sit: "acordada", walk: "passeando", sleep: "dormindo" } };
const SHORT = { cookie: { sit: "sentado", walk: "brinca", sleep: "cochila" }, millie: { sit: "acordada", walk: "passeia", sleep: "dorme" } };
const NAMES = { cookie: "Cookie", millie: "Millie" };
const LOG = { cookie: "Carinho no Cookie", millie: "Carinho na Millie", play: "Brincou com o Cookie", treat: "Petisco pros dois" };
const SAY_MS = 120000, SECRET_MS = 90000;
const pick = list => list[Math.floor(Math.random() * list.length)];

// um gato como UMA grade de pontos coloridos
const cat = (who, pose, cell, flip, label) => {
  const s = SPR[who][pose], pal = PAL[who], data = [];
  for (let r = 0; r < CH; r++) for (let c = 0; c < CW; c++) data.push(pal[s[r * CW + (flip ? CW - 1 - c : c)]] || null);
  return Dots({ data, columns: CW, gap: 0, shape: "square", empty: "clear", width: CW * cell, height: CH * cell, label });
};
const heart = cell => Dots({ data: HEART.join("").split("").map(k => (k === "p" ? 1 : k === "o" ? "#5A0A24" : null)), columns: 9, gap: 0, shape: "square", color: LOVE, empty: "clear", width: 9 * cell, height: 8 * cell, label: "Coração" });

const hourOf = ctx => Number(formatOf("en-US", { timeZone: ctx.timeZone, hour: "numeric", hourCycle: "h23" }).format(new Date(ctx.now)));
const isNight = ctx => { const h = hourOf(ctx); return h >= 22 || h < 7; };
const secretOn = ctx => ctx.now - (ctx.state.secret || 0) < SECRET_MS;
const poseOf = (ctx, who) => {
  const s = ctx.state;
  if (secretOn(ctx) || ctx.now < (s.treat || 0)) return "sit";
  if (who === "cookie" && ctx.now < (s.play || 0)) return "walk";
  if (isNight(ctx)) return "sleep";
  const roll = dice(Math.floor(ctx.now / 7200000) * 2 + (who === "cookie" ? 1 : 2)); roll(); const r = roll();
  return who === "cookie" ? (r < 0.35 ? "sit" : r < 0.7 ? "walk" : "sleep") : (r < 0.72 ? "sleep" : r < 0.9 ? "sit" : "walk");
};
const lineOf = (ctx, who, short) => { const q = ctx.state.say?.[who]; return q && ctx.now - q.at < SAY_MS ? "\u201C" + q.t + "\u201D" : (short ? SHORT : WORDS)[who][poseOf(ctx, who)]; };
const todayCount = ctx => ctx.state.days?.[dayOf(ctx.now, ctx.timeZone)] || 0;
const note = (ctx, k) => {
  const s = ctx.state, d = dayOf(ctx.now, ctx.timeZone);
  s.log = [{ k, at: ctx.now }, ...(s.log || [])].slice(0, 30);
  if (k === "cookie" || k === "millie") { s.days = { ...(s.days || {}) }; s.days[d] = (s.days[d] || 0) + 1; for (const key of Object.keys(s.days)) if (+key < d - 40) delete s.days[key]; }
};
const say = (ctx, who, text) => { ctx.state.say = { ...(ctx.state.say || {}), [who]: { t: text, at: ctx.now } }; };

widget = {
  layout: 2,
  initialState: { log: [], days: {}, say: {}, play: 0, treat: 0, taps: [], secret: 0 },
  refreshMinutes: 240,
  leftOut: { small: ["play", "treat"], medium: ["treat"] },
  timeline(ctx) {
    const s = ctx.state, out = [], slot = 7200000, next = Math.floor(ctx.now / slot) * slot + slot;
    for (let i = 0; i < 5; i++) out.push(next + i * slot + 1000);
    for (const q of Object.values(s.say || {})) out.push(q.at + SAY_MS + 1000);
    out.push((s.play || 0) + 1000, (s.treat || 0) + 1000, (s.secret || 0) + SECRET_MS + 1000);
    return [...new Set(out)].filter(at => at > ctx.now).sort((a, b) => a - b).slice(0, 7).map(at => ({ at, state: {} }));
  },
  actions: {
    petCookie(ctx) {
      const s = ctx.state;
      s.taps = [...(s.taps || []).filter(at => ctx.now - at < 120000), ctx.now].slice(-7);
      note(ctx, "cookie");
      if (s.taps.length >= 7) { s.taps = []; s.secret = ctx.now; s.say = {}; return; }
      say(ctx, "cookie", pick(["miau!", "mrrp!", "prrr"]));
    },
    petMillie(ctx) { const asleep = poseOf(ctx, "millie") === "sleep"; note(ctx, "millie"); say(ctx, "millie", asleep ? pick(["zzz...", "mrrr..."]) : pick(["prrr", "miau"])); },
    play(ctx) { const asleep = poseOf(ctx, "millie") === "sleep"; ctx.state.play = ctx.now + 15 * 60000; ctx.state.treat = 0; note(ctx, "play"); say(ctx, "cookie", "mrrp!"); if (asleep) say(ctx, "millie", "hmpf!"); },
    treat(ctx) { ctx.state.treat = ctx.now + 10 * 60000; ctx.state.play = 0; note(ctx, "treat"); say(ctx, "cookie", "nhac!"); say(ctx, "millie", "nhac!"); },
  },
  extraWide: ctx => widget.render(ctx),
  render(ctx) {
    const f = ctx.family, s = ctx.state, W = ctx.width - 40, secret = secretOn(ctx), n = todayCount(ctx), night = isNight(ctx);
    const root = { ...base, design: "rounded" };
    const pc = poseOf(ctx, "cookie"), pm = poseOf(ctx, "millie");
    const catBtn = (who, cell) => Button({ action: who === "cookie" ? "petCookie" : "petMillie", style: "plain" }, cat(who, who === "cookie" ? pc : pm, cell, who === "millie", NAMES[who] + ", " + WORDS[who][who === "cookie" ? pc : pm]));
    // a fileira dos dois gatos (no segredo: de frente um pro outro, com o coração no meio)
    const pair = (w, spacing) => { const cell = (w - spacing) / (CW * 2), hc = Math.round(cell * 1.3);
      return ZStack({ align: "top", width: w, height: CH * cell }, HStack({ spacing }, catBtn("cookie", cell), catBtn("millie", cell)), secret ? heart(hc) : null); };
    const labels = (w, spacing, font, short) => secret && short ? t("te amo", 15, "semibold", { color: LOVE, height: 34 })
      : HStack({ spacing, width: w }, ["cookie", "millie"].map(who => VStack({ align: "center", spacing: font > 13 ? 6 : 4, width: (w - spacing) / 2, height: font * 2.4 + (font > 13 ? 6 : 4) },
        t(NAMES[who], font, "semibold"), secret ? t(who === "cookie" ? "te amo" : "eu também", font, "semibold", { color: LOVE, minScale: 0.75 }) : second(lineOf(ctx, who, short), font, { minScale: 0.75 }))));
    const clock = at => formatOf(ctx.locale, { ...(dayOf(at, ctx.timeZone) === dayOf(ctx.now, ctx.timeZone) ? {} : { weekday: "short" }), hour: "numeric", minute: "2-digit", hour12: ctx.units.hours === 12, timeZone: ctx.timeZone }).format(new Date(at));
    const diary = (room) => { const rows = Math.max(1, Math.floor((room - 32) / 32)), rh = Math.floor((room - 32) / rows) - 0.5; return (s.log || []).length
      ? List({ id: "diario", spacing: 0 }, Header({ height: 32 }, t(n === 1 ? "1 carinho hoje" : n + " carinhos hoje", 17, "semibold", { ...LEFT, minScale: 0.8 })),
        s.log.map(e => HStack({ spacing: 8, height: rh, maxWidth: "infinity" }, Icon(e.k === "play" ? "tennis-ball" : e.k === "treat" ? "fish" : "heart", { font: 17, style: "fill", color: e.k === "cookie" || e.k === "millie" ? LOVE : INK }), t(LOG[e.k], 15, "regular", LEFT), second(clock(e.at), 15, { fixedSize: true }))))
      : VStack({ spacing: 6, ...FULL }, Icon("paw-print", { font: 28, style: "duotone", color: INK, fill: LOVE }), second("Nenhum carinho ainda", 15)); };
    const buttons = (w) => HStack({ spacing: 8, width: w + 8, margin: { horizontal: -4 } }, main("Brincar", "play", undefined, { icon: "tennis-ball", maxWidth: "infinity" }), quiet("Petisco", "treat", undefined, { icon: "fish", maxWidth: "infinity" }));
    const week = (w) => {
      const today = dayOf(ctx.now, ctx.timeZone), days = daysFrom(today - 6, 7), vals = days.map(d => s.days?.[d] || 0), max = Math.max(1, ...vals), bw = 14, bh = 56, col = (w - 6 * 8) / 7;
      return VStack({ align: "leading", spacing: 8, width: w }, t("Carinhos da semana", 15, "semibold"),
        HStack({ spacing: 8, align: "bottom" }, days.map((d, i) => VStack({ spacing: 4, width: col },
          t(String(vals[i]), 13, "semibold", { color: vals[i] ? INK : INK25 }),
          ZStack({ align: "bottom", width: bw, height: bh }, Capsule({ fill: vals[i] > 0 || d === today ? LOVE : INK25, width: bw, height: Math.max(bw, (vals[i] / max) * bh) })),
          t(sayDay(d, ctx.locale, { weekday: "narrow" }), 13, d === today ? "bold" : "regular", { color: d === today ? INK : P("#0F2238B3", "#F2F5FAB3") })))));
    };

    if (f === "small")
      return VStack({ ...root, spacing: 8 }, Spacer({ minLength: 0 }), pair(W, 2), labels(W, 2, 13, true), Spacer({ minLength: 0 }));
    if (f === "medium") {
      const left = 212;
      return HStack({ ...root, spacing: 12 },
        VStack({ spacing: 6, width: left }, pair(left, 4), labels(left, 4, 13)),
        VStack({ align: "leading", spacing: 2, ...FULL, frameAlign: "leading" }, second("Hoje", 15), t(String(n), 28, "bold", { contentTransition: "numericText", accentable: true }), second(n === 1 ? "carinho" : "carinhos", 15), Spacer({ minLength: 4 }),
          main("Brincar", "play", undefined, { font: 13, height: 36, padding: { horizontal: 10 }, maxWidth: "infinity", margin: { trailing: -4, bottom: -4 } })));
    }
    const catsH = (w) => CH * (w - 8) / (CW * 2), topH = w => catsH(w) + 10 + 42 + 10 + 40, weekH = 122, H = ctx.height - 40;
    const top = VStack({ spacing: 10 }, pair(W, 8), labels(W, 8, 15), buttons(W));
    if (f === "extraWide") {
      const col = (ctx.width - 40 - 32) / 2;
      return HStack({ ...root, spacing: 32, align: "top" },
        VStack({ spacing: 10, width: col, maxHeight: "infinity" }, pair(col, 8), labels(col, 8, 15), Spacer({ minLength: 0 }), buttons(col)),
        VStack({ spacing: 16, width: col, maxHeight: "infinity" }, week(col), diary(H - weekH - 16)));
    }
    if (f === "extraLarge") return VStack({ ...root, spacing: 16 }, top, week(W), diary(H - topH(W) - weekH - 32));
    return VStack({ ...root, spacing: 16 }, top, diary(H - topH(W) - 16));
  },
};
