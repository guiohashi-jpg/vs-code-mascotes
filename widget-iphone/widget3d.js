// Cookie & Millie: os dois gatinhos em 3D na tela inicial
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

const P = (light, dark) => ({ light, dark });
const LOVE = P("#B0124A", "#FF8FB0");
// as fotos 3D dos gatos (repositório do projeto) e o lugar de cada uma em células: x do meio do gato, y do chão, largura, altura
const BASE = "https://raw.githubusercontent.com/guiohashi-jpg/vs-code-mascotes/2d1f640173c5c902a26f9a12a466a43b9b643864/widget-iphone/gatos/";
const PIC = {"cookie-senta":[-17.5,-43.2,34.0,46.3],"cookie-senta2":[-17.5,-42.7,34.2,45.3],"cookie-anda":[-17.2,-38.5,39.3,41.2],"cookie-anda2":[-16.3,-38.5,38.5,40.7],"cookie-pao":[-19.0,-33.0,39.2,36.0],"cookie-dorme":[-21.2,-20.2,48.0,23.3],"cookie-feliz":[-17.5,-44.0,33.8,47.2],"cookie-banho":[-17.5,-40.2,34.0,43.0],"cookie-bola":[-14.7,-30.3,44.5,33.5],"cookie-corre":[-23.5,-40.8,56.3,43.3],"cookie-borboleta":[-14.7,-32.8,42.5,36.0],"cookie-caixa":[-23.5,-36.2,49.2,38.3],"cookie-estica":[-15.5,-31.3,38.8,34.5],"millie-senta":[-18.3,-43.3,34.8,48.5],"millie-anda":[-20.2,-38.7,42.5,41.3],"millie-caixa":[-23.5,-36.5,49.2,38.7],"millie-dorme":[-21.7,-27.2,47.5,30.7],"millie-dorme2":[-21.7,-27.0,47.5,30.5],"millie-feliz":[-18.3,-44.2,34.8,49.5],"millie-banho":[-18.3,-40.3,35.0,45.7],"millie-brava":[-21.7,-50.2,47.5,53.7],"millie-estica":[-19.0,-32.5,42.3,35.7],"os2-petisco":[-45.3,-23.7,91.5,26.8],"os2-segredo":[-33.5,-52.0,67.8,57.3],"os2-briga":[-37.7,-32.5,79.5,35.7]};
const SAY_MS = 120000, SECRET_MS = 90000, SLOT = 30 * 60000, HOUR = 3600000, HUNGRY_MS = 6 * HOUR, GRUMPY_MS = 40 * 60000;
const NAMES = { cookie: "Cookie", millie: "Millie" };
const WORDS = { sit: "de olho em tudo", walk: "passeando", loaf: "virou pãozinho", sleep: "dormindo", eat: "comendo", groom: "tomando banho", stretch: "se espreguiçando" };
const SHORT = { sit: "de olho", walk: "passeia", loaf: "pãozinho", sleep: "dorme", eat: "comendo", groom: "no banho", stretch: "estica" };
// datas especiais, "MM/DD". Para pôr aniversários, acrescente aqui: "03/14": "Feliz aniversário, Cookie!"
const SPECIAL = { "12/24": "Feliz Natal!", "12/25": "Feliz Natal!", "12/31": "Feliz Ano Novo!", "01/01": "Feliz Ano Novo!", "06/12": "Feliz Dia dos Namorados!" };
const TOYS = ["ball", "yarn", "fly", "box", "fight"];
const TOY_WORD = { ball: "com a bolinha", yarn: "com o novelo", fly: "caça borboleta", box: "na caixa", fight: "brigando" };
const TOY_SHORT = { ball: "bolinha", yarn: "novelo", fly: "borboleta", box: "na caixa", fight: "briga" };
// a cor de cada hora: o céu (de cima para baixo), a colcha, a estampa e as tintas
const SKY = {
  dawn: [P("#8FA8DC", "#2B3563"), P("#F3B9B4", "#6B5480"), P("#FFE0B8", "#A87A86")], day: [P("#7DBDF0", "#1C4A78"), P("#A9D7F8", "#2F6796"), P("#DDF1FD", "#5B90B8")],
  dusk: [P("#7A78C4", "#30305F"), P("#EE9A92", "#74496F"), P("#FFC98A", "#A9695F")], night: [P("#141C42", "#0F1636"), P("#2A376F", "#232F62"), P("#5668A6", "#48599A")] };
const BED = { dawn: P("#FFF6EE", "#3A3352"), day: P("#F7F6F1", "#2A3552"), dusk: P("#FFF1E8", "#3B2C45"), night: P("#2E3966", "#222B50") };
// a colcha perto da janela, um pouco mais escura: dá profundidade
const FAR = { dawn: P("#E9CFCB", "#2C2740"), day: P("#D5DDE6", "#1E2740"), dusk: P("#E8C4BC", "#2A1F33"), night: P("#1F2850", "#161C3B") };
const SKY_INK = { dawn: P("#231634", "#FFFFFF"), day: P("#0B2138", "#FFFFFF"), dusk: P("#1E1030", "#FFFFFF"), night: P("#FFFFFF", "#FFFFFF") };
const BED_INK = { dawn: P("#2A1830", "#F2F5FA"), day: P("#0F2238", "#F2F5FA"), dusk: P("#2A1020", "#F2F5FA"), night: P("#F2F5FA", "#F2F5FA") };
const fade = (c, a) => ({ light: c.light + a, dark: c.dark + a });
const pick = list => list[Math.floor(Math.random() * list.length)];
const rand = seed => { const r = dice(Math.abs(Math.floor(seed)) % 2147483646 + 1); r(); r(); return r(); };

const hourOf = ctx => Number(formatOf("en-US", { timeZone: ctx.timeZone, hour: "numeric", hourCycle: "h23" }).format(new Date(ctx.now)));
const phaseOf = ctx => { const h = hourOf(ctx); return h >= 5 && h < 7 ? "dawn" : h >= 7 && h < 17 ? "day" : h >= 17 && h < 19 ? "dusk" : "night"; };
const isNight = ctx => { const h = hourOf(ctx); return h >= 22 || h < 7; };
const mdOf = ctx => formatOf("en-US", { timeZone: ctx.timeZone, month: "2-digit", day: "2-digit" }).format(new Date(ctx.now));
const specialOf = ctx => SPECIAL[mdOf(ctx)] || null;
const xmasOf = ctx => { const md = mdOf(ctx); return md >= "12/01" && md <= "12/26"; };
const toyOf = ctx => TOYS[(ctx.state.toy || 0) % TOYS.length];
const playingOn = ctx => ctx.now < (ctx.state.play || 0);
const eatingOn = ctx => ctx.now < (ctx.state.treat || 0);
const grumpyOn = ctx => ctx.now < (ctx.state.grumpy || 0);
const secretOn = ctx => ctx.now - (ctx.state.secret || 0) < SECRET_MS;
const hungryOn = ctx => !isNight(ctx) && ctx.now - (ctx.state.fed || 0) > HUNGRY_MS && !eatingOn(ctx);
const fresh = (ctx, who) => { const q = ctx.state.say?.[who]; return q && ctx.now - q.at < SAY_MS ? q : null; };
// o que cada um está fazendo agora
const poseOf = (ctx, who) => {
  if (secretOn(ctx)) return "sit";
  if (eatingOn(ctx)) return "eat";
  if (playingOn(ctx) && (who === "cookie" || toyOf(ctx) === "fight")) return "play";
  if (isNight(ctx)) return "sleep";
  if (who === "millie" && grumpyOn(ctx)) return "sit";
  const r = rand(Math.floor(ctx.now / HOUR) * 2 + (who === "cookie" ? 1 : 2));
  return who === "cookie" ? (r < 0.2 ? "sit" : r < 0.58 ? "walk" : r < 0.7 ? "groom" : r < 0.8 ? "stretch" : r < 0.9 ? "loaf" : "sleep") : (r < 0.5 ? "sleep" : r < 0.78 ? "loaf" : r < 0.85 ? "groom" : r < 0.9 ? "stretch" : r < 0.96 ? "sit" : "walk");
};
const lineOf = (ctx, who, short) => {
  const q = fresh(ctx, who), pose = poseOf(ctx, who);
  if (secretOn(ctx)) return who === "cookie" ? "te amo" : "eu também";
  if (q) return "\u201C" + q.t + "\u201D";
  if (who === "millie" && grumpyOn(ctx)) return short ? "brava" : "emburrada";
  if (who === "millie" && pose === "loaf" && !(playingOn(ctx) && toyOf(ctx) === "box")) return short ? "na caixa" : "na caixa dela";
  if (pose === "play") return (short ? TOY_SHORT : TOY_WORD)[toyOf(ctx)];
  if (hungryOn(ctx) && pose !== "sleep") return "com fome";
  return (short ? SHORT : WORDS)[pose];
};
const todayCount = ctx => ctx.state.days?.[dayOf(ctx.now, ctx.timeZone)] || 0;
const note = (ctx, k) => {
  const s = ctx.state, d = dayOf(ctx.now, ctx.timeZone);
  s.log = [{ k, at: ctx.now }, ...(s.log || [])].slice(0, 30);
  if (k === "cookie" || k === "millie") { s.days = { ...(s.days || {}) }; s.days[d] = (s.days[d] || 0) + 1; for (const key of Object.keys(s.days)) if (+key < d - 40) delete s.days[key]; }
};
const say = (ctx, who, text) => { ctx.state.say = { ...(ctx.state.say || {}), [who]: { t: text, at: ctx.now } }; };

// ---- desenho ----
const box = (x, y, w, h, ...kids) => ZStack({ align: "topLeading", width: w, height: h, frameAlign: "topLeading", offset: { x, y } }, kids);
const face = (who, size) => Image(BASE + "rosto-" + who + ".png", { mode: "fit", media: true, width: size, height: size, label: "Carinho " + (who === "cookie" ? "no Cookie" : "na Millie") });

// quem está onde, em que pose e virado para que lado (x = meio do gato, em células a partir da esquerda)
const stage = (ctx, cols) => {
  const s = ctx.state, step = Math.floor(ctx.now / SLOT), toy = toyOf(ctx), n = todayCount(ctx), playing = playingOn(ctx), mid = cols / 2;
  if (secretOn(ctx)) return [{ who: "os2", pic: "segredo", x: mid }];
  if (eatingOn(ctx)) return [{ who: "os2", pic: "petisco", x: mid }];
  if (playing && toy === "fight") return [{ who: "os2", pic: "briga", x: mid }];
  const pc = poseOf(ctx, "cookie"), pm = poseOf(ctx, "millie"), right = rand(Math.floor(ctx.now / (3 * HOUR)) + 99) < 0.5, dir = right ? 1 : -1;   // Millie: de que lado ela se ajeitou
  const EDGE = 24, m = { who: "millie", x: right ? cols - EDGE : EDGE, flip: right }, c = { who: "cookie", flip: !right };   // sem flip, olha para a direita
  const touchedC = fresh(ctx, "cookie"), touchedM = fresh(ctx, "millie");
  m.pic = grumpyOn(ctx) ? "brava" : touchedM && (pm === "sit" || pm === "walk" || pm === "groom" || pm === "stretch") ? "feliz" : { sit: "senta", walk: "anda", loaf: playing && toy === "box" ? "dorme" : "caixa", sleep: step % 2 ? "dorme2" : "dorme", groom: "banho", stretch: "estica" }[pm];
  const near = m.x - dir * 45, far = right ? EDGE : cols - EDGE, at = q => near + (far - near) * q, r = rand(step + 7);
  if (playing) { c.pic = { ball: "bola", yarn: "corre", fly: "borboleta", box: "caixa" }[toy]; c.x = at(toy === "box" ? 1 : 0.8); }
  else if (pc === "sleep") { c.pic = touchedC && !isNight(ctx) ? "pao" : "dorme"; c.x = at(isNight(ctx) ? 0 : 0.5); }
  else { c.pic = touchedC ? "feliz" : pc === "sit" ? (n % 2 ? "senta2" : "senta") : pc === "walk" ? (step % 2 ? "anda" : "anda2") : { loaf: "pao", groom: "banho", stretch: "estica" }[pc]; c.x = at(pc === "walk" ? r : 0.3 + 0.4 * r); if (pc === "walk" && !touchedC) c.flip = r > rand(step + 6) ? right : !right; }
  return [m, c];
};

// a cena: o céu da hora, a colcha da cama e os dois (só desenho; os carinhos ficam nos botões)
const scene = (ctx, w, h, bed, cell, o = {}) => {
  const ph = phaseOf(ctx), night = ph === "night", xmas = xmasOf(ctx), hz = h - bed, floor = h - (o.foot ?? Math.round(bed * 0.42)), pad = 4, cols = (w - 2 * pad) / cell;
  const cat = k => {
    const [x, y, cw, ch] = PIC[k.who + "-" + k.pic], left = pad + (k.x + (k.flip ? -x - cw : x)) * cell, W = cw * cell, H = ch * cell;
    const url = BASE + k.who + "-" + k.pic + (xmas ? "-natal" : "") + (k.flip ? "-e" : "") + ".png", label = k.who === "os2" ? "Cookie, " + lineOf(ctx, "cookie") + ". Millie, " + lineOf(ctx, "millie") : NAMES[k.who] + ", " + lineOf(ctx, k.who);
    return box(Math.min(Math.max(left, 1), w - W - 1), floor + y * cell, W, H, Image(url, { mode: "fit", media: true, width: W, height: H, label }));
  };
  const R = o.sun, sx = w - o.sunX, sy = ph === "dawn" || ph === "dusk" ? hz - R * 0.3 : o.sunY, lamp = night ? P("#FFF3D0", "#FFF3D0") : ph === "day" ? P("#FFE27A", "#FFD75E") : P("#FFD9A0", "#FFC37A");
  const puff = (x, y, k) => [Ellipse, Ellipse, Capsule].map((S, i) => box(x + [6, 18, 0][i] * k, y + [2, -4, 9][i] * k, [18, 20, 44][i] * k, [16, 20, 12][i] * k, S({ fill: { color: "#FFFFFF", opacity: ph === "day" ? 0.75 : 0.45 } })));
  const stars = (n, seed, colors) => box(0, 0, w, hz, Array.from({ length: n }, (_, i) => { const q = 2 + 2.5 * rand(i * 7 + seed), x = 10 + rand(i * 31 + seed) * (w - 24), y = 8 + rand(i * 53 + seed) * (hz - 26); return o.quiet && y < 46 && x < w * 0.68 ? null : box(x, y, q, q, Circle({ fill: colors[i % colors.length] })); }));
  return ZStack({ align: "topLeading", width: w, height: h, frameAlign: "topLeading" },
    box(0, 0, w, h, Rectangle({ fill: { linear: SKY[ph], from: "top", to: "bottom" } })),
    night ? stars(o.lite ? 8 : 18, 5, ["#FFF6D5"]) : null,
    box(sx - 2 * R, sy - 2 * R, 4 * R, 4 * R, Circle({ fill: { radial: [{ color: lamp, opacity: 0.45 }, { color: lamp, opacity: 0 }], radius: 2 * R } })),
    box(sx - R, sy - R, 2 * R, 2 * R, Circle({ fill: lamp })),
    !night && !o.lite ? [puff(w * 0.5, o.sunY + 18, 0.8), puff(w * 0.12, hz * 0.6, 0.6)] : null,
    xmas && !o.lite && !night ? stars(16, 17, ["#FFFFFF"]) : null,
    specialOf(ctx) && !o.lite ? stars(16, 41, ["#FF6B8A", "#FFC53D", "#4FC48F", "#5AA0EE"]) : null,
    box(0, hz, w, bed, Rectangle({ fill: { linear: [FAR[ph], BED[ph]], from: "top", to: "bottom" } })),
    stage(ctx, cols).map(cat));
};

widget = {
  layout: 2,
  initialState: { log: [], days: {}, say: {}, play: 0, treat: 0, taps: [], secret: 0, ballX: 0, toy: 0, fed: 0, wakes: [], grumpy: 0 },
  refreshMinutes: 60,
  leftOut: { small: ["play", "treat", "petMillie"] },
  timeline(ctx) {
    const s = ctx.state, out = [], next = Math.floor(ctx.now / SLOT) * SLOT + SLOT;
    for (let i = 0; i < 2; i++) out.push(next + i * SLOT + 1000);
    for (const q of Object.values(s.say || {})) out.push(q.at + SAY_MS + 1000);
    out.push((s.play || 0) + 1000, (s.treat || 0) + 1000, (s.secret || 0) + SECRET_MS + 1000, (s.grumpy || 0) + 1000, (s.fed || 0) + HUNGRY_MS + 1000);
    return [...new Set(out)].filter(at => at > ctx.now).sort((a, b) => a - b).slice(0, 2).map(at => ({ at, state: {} }));   // poucas de cada vez: cada cena traz até 2 fotos
  },
  actions: {
    petCookie(ctx) {   // 7 carinhos em 2 minutos = segredo
      const s = ctx.state;
      s.taps = [...(s.taps || []).filter(at => ctx.now - at < 120000), ctx.now].slice(-7);
      note(ctx, "cookie");
      if (s.taps.length >= 7) { s.taps = []; s.secret = ctx.now; s.say = {}; return; }
      say(ctx, "cookie", pick(["miau!", "mrrp!", "prrr"]));
    },
    petMillie(ctx) {
      const s = ctx.state, asleep = poseOf(ctx, "millie") === "sleep";
      note(ctx, "millie");
      if (grumpyOn(ctx)) return say(ctx, "millie", "hmpf!");
      if (asleep) {   // acordar a Millie 3 vezes em meia hora deixa ela brava
        s.wakes = [...(s.wakes || []).filter(at => ctx.now - at < 30 * 60000), ctx.now];
        if (s.wakes.length >= 3) { s.wakes = []; s.grumpy = ctx.now + GRUMPY_MS; return say(ctx, "millie", "hmpf!!"); }
      }
      say(ctx, "millie", asleep ? pick(["zzz...", "mrrr..."]) : pick(["prrr", "miau"]));
    },
    play(ctx) {   // cada toque traz outra brincadeira: bolinha, novelo, borboleta, caixa, briga
      const s = ctx.state;
      s.toy = ((s.toy || 0) + (playingOn(ctx) ? 1 : 0)) % TOYS.length;
      if (toyOf(ctx) === "fight" && grumpyOn(ctx)) s.toy = 0;
      s.play = ctx.now + 15 * 60000; s.treat = 0; s.secret = 0; note(ctx, "play");
      const toy = toyOf(ctx);
      say(ctx, "cookie", toy === "fight" ? "rawr!" : toy === "box" ? "!!!" : "mrrp!");
      if (toy === "fight") say(ctx, "millie", "hss!");
    },
    treat(ctx) { const s = ctx.state; s.treat = ctx.now + 10 * 60000; s.fed = ctx.now; s.play = 0; s.secret = 0; s.grumpy = 0; s.wakes = []; note(ctx, "treat"); say(ctx, "cookie", "nhac!"); say(ctx, "millie", "nhac!"); },
  },
  extraWide: ctx => widget.render(ctx),
  render(ctx) {
    const f = ctx.family, s = ctx.state, ph = phaseOf(ctx), secret = secretOn(ctx), n = todayCount(ctx), Wd = ctx.width, Ht = ctx.height, sk = SKY_INK[ph], bk = BED_INK[ph], party = specialOf(ctx);
    const root = { containerBackground: { linear: [BED[ph], BED[ph]] }, tint: LOVE, color: bk, design: "rounded", lineGap: 3, fullBleed: true, padding: 0, ...FULL };
    const { t, second, main, quiet } = system({ ground: BED[ph], ink: bk, gray: fade(bk, "C0"), accent: LOVE });
    const say2 = (who, short, font) => secret ? t(lineOf(ctx, who, short), font, "semibold", { color: LOVE }) : second(lineOf(ctx, who, short), font);
    const count = font => Text(party || (n === 1 ? "1 carinho hoje" : n + " carinhos hoje"), { font, weight: "semibold", color: sk, lineLimit: 1, contentTransition: "numericText" });
    const pet = who => who === "cookie" ? "petCookie" : "petMillie", CARD = fade(bk, ph === "night" ? "2B" : "1F");
    const card = (who, o) => Button({ action: pet(who), style: "plain", maxWidth: "infinity" },
      HStack({ spacing: o.gap, padding: { leading: o.lead, trailing: 8 }, height: o.h, maxWidth: "infinity", background: CARD, cornerRadius: 14 },
        face(who, o.face),
        VStack({ align: "leading", spacing: 2, maxWidth: "infinity", frameAlign: "leading" }, t(NAMES[who], o.font, "semibold"), say2(who, o.short, o.font))));

    if (f === "small")   // a cena em cima e um botão só: carinho no Cookie
      return VStack({ spacing: 0, ...root }, scene(ctx, Wd, 98, 30, 1.45, { lite: true, sun: 9, sunX: 28, sunY: 26, foot: 9 }),
        HStack({ spacing: 8, height: 64, padding: { leading: 20, trailing: 16, bottom: 12 }, maxWidth: "infinity" },
          VStack({ align: "leading", spacing: 4, maxWidth: "infinity", frameAlign: "leading" }, t("Cookie", 13, "semibold"), say2("cookie", true, 13)),
          Button({ action: "petCookie", style: "plain" }, ZStack({ width: 40, height: 40, background: CARD, clip: "circle" }, face("cookie", 34)))));
    if (f === "medium") {
      const pw = 144, sw = Wd - pw, icon = (name, label, action) => Button({ action, style: "plain", maxWidth: "infinity" }, Icon(name, { label, font: 17, style: "fill", color: bk, height: 32, maxWidth: "infinity", background: CARD, cornerRadius: 12 }));
      return HStack({ spacing: 0, ...root },
        ZStack({ align: "topLeading", width: sw, height: Ht, frameAlign: "topLeading" }, scene(ctx, sw, Ht, 50, 1.9, { sun: 11, sunX: 28, sunY: 56, quiet: true }), VStack({ align: "leading", padding: { top: 20, leading: 20 } }, count(15))),
        VStack({ spacing: 8, width: pw, padding: { leading: 10, trailing: 16 }, maxHeight: "infinity" },
          card("cookie", { h: 40, face: 32, font: 13, gap: 6, lead: 5, short: true }), card("millie", { h: 40, face: 32, font: 13, gap: 6, lead: 5, short: true }),
          HStack({ spacing: 8, maxWidth: "infinity" }, icon("tennis-ball", "Brincar com o Cookie", "play"), icon("fish", "Dar petisco", "treat"))));
    }
    const cards = HStack({ spacing: 8, maxWidth: "infinity" }, ["cookie", "millie"].map(who => card(who, { h: 56, face: 44, font: 15, gap: 8, lead: 8, short: true })));
    const buttons = HStack({ spacing: 8, maxWidth: "infinity" }, main("Brincar", "play", undefined, { icon: "tennis-ball", maxWidth: "infinity" }), quiet("Petisco", "treat", undefined, { icon: "fish", maxWidth: "infinity", height: 40 }));
    const week = w => {
      const today = dayOf(ctx.now, ctx.timeZone), days = daysFrom(today - 6, 7), vals = days.map(d => s.days?.[d] || 0), max = Math.max(1, ...vals), bh = 48, col = (w - 6 * 8) / 7;
      return VStack({ align: "leading", spacing: 8, width: w, margin: { horizontal: 4 } }, t("Carinhos da semana", 15, "semibold"),
        HStack({ spacing: 8, align: "bottom" }, days.map((d, i) => VStack({ spacing: 4, width: col },
          t(String(vals[i]), 13, "semibold", { color: vals[i] ? bk : fade(bk, "A0") }),
          ZStack({ align: "bottom", width: 14, height: bh }, Capsule({ fill: vals[i] > 0 || d === today ? LOVE : fade(bk, "33"), width: 14, height: Math.max(14, (vals[i] / max) * bh) })),
          t(sayDay(d, ctx.locale, { weekday: "narrow" }), 13, d === today ? "bold" : "regular", { color: d === today ? bk : fade(bk, "C0") })))));
    };
    const top = (w, h, bed, cell, o) => ZStack({ align: "topLeading", width: w, height: h, frameAlign: "topLeading" }, scene(ctx, w, h, bed, cell, { quiet: true, top: 48, ...o }), VStack({ align: "leading", padding: { top: 20, leading: 20 } }, count(17)));
    if (f === "extraWide") {
      const sw = Math.round(Wd * 0.56), pw = Wd - sw - 32;
      return HStack({ spacing: 0, align: "top", ...root }, top(sw, Ht, 110, 3.4, { sun: 20, sunX: 52, sunY: 72 }),
        VStack({ align: "leading", spacing: 16, maxWidth: "infinity", maxHeight: "infinity", padding: { vertical: 20, horizontal: 16 } }, cards, week(pw - 8), Spacer({ minLength: 0 }), buttons));
    }
    const xl = f === "extraLarge", w = Wd - 32, sh = Ht - 138 - (xl ? 134 : 0);
    return VStack({ spacing: 0, ...root }, top(Wd, sh, xl ? 84 : 70, xl ? 3 : 2.75, { sun: 16, sunX: 46, sunY: 66 }),
      VStack({ align: "leading", spacing: 12, padding: { top: 14, horizontal: 16, bottom: 16 }, maxHeight: "infinity" }, cards, xl ? week(w - 8) : null, Spacer({ minLength: 0 }), buttons));
  },
};
