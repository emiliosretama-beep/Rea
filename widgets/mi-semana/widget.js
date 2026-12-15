// Mi semana: los eventos de esta semana (lunes a domingo) de Google Calendar.
// Motivo: la tira de la semana. 7 días, hoy relleno en el acento, 1 punto por evento (hasta 3) bajo cada día.
const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const system = ({ ground = { light: "#FFFFFF", dark: "#1F1F1F" }, well = { light: "#F4F4F4", dark: "#2C2C2C" }, ink = { light: "#1A1A1A", dark: "#EFEFEF" }, gray = { light: "#1A1A1AB3", dark: "#EFEFEFB3" }, accent = ink, muted = { light: "#1A1A1A9E", dark: "#EFEFEF8C" } } = {}) => {
  const t = (s, font, weight, o = {}) => Text(String(s), { font, weight, color: ink, lineLimit: 1, ...o });
  return { ground, well, ink, gray, accent, muted, t, second: (s, font = 15, o = {}) => t(s, font, "regular", { color: gray, ...o }),
    round: (icon, label, action, args, o = {}) => Button({ action, args }, Icon(icon, { label, font: 17, color: gray, width: 32, height: 32, ...o })),
    tile: (name, o = {}) => Icon(name, { font: 20, color: accent, width: 36, height: 36, background: well, cornerRadius: 12, ...o }),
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
const daysFrom = (first, n) => Array.from({ length: n }, (_, i) => first + i);
const weekOf = (day, firstWeekday = 0) => daysFrom(day - (partsOf(day).weekday - firstWeekday + 7) % 7, 7);

const { ground, ink, gray, accent, muted, t, second, tile, round, root: base } = system({ ground: { light: "#E0F6E9", dark: "#0B2E21" }, well: { light: "#C8EDD8", dark: "#124331" }, ink: { light: "#06301E", dark: "#E6FAEF" }, gray: { light: "#06301EB3", dark: "#E6FAEFB3" }, accent: { light: "#0A7548", dark: "#5FE0A4" }, muted: { light: "#06301EAD", dark: "#E6FAEF96" } });
const LETTERS = "LMMJVSD", WD = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"], TEN = 600000, LEFT = { maxWidth: "infinity", frameAlign: "leading" }, P = { privacy: true };
const EVENT = /^https:\/\/www\.google\.com\/calendar\/event\?/, safe = u => (typeof u === "string" && EVENT.test(u) && !/[\\\s]/.test(u) ? u : "");
const iso = day => { const p = partsOf(day), z = n => String(n).padStart(2, "0"); return p.year + "-" + z(p.month) + "-" + z(p.n) + "T00:00:00"; };
// Google deja fuera la lista cuando no hay eventos: eso es "nada". Otra forma es un fallo.
const rowsOf = ({ data: d }, zone) => { if (d && d.timeZone && d.events === undefined && !d.nextPageToken) return [];
  if (!d || !Array.isArray(d.events)) throw new Error("list_events gave another shape");
  return d.events.filter(e => e && e.status !== "cancelled" && /^default$/i.test(e.eventType || "default") && !e.attendees?.some?.(p => p?.self && p.responseStatus === "declined"))
    .map(e => { const all = !!e.start?.date && !e.start?.dateTime, a = all ? null : Date.parse(e.start?.dateTime), b = all ? null : Date.parse(e.end?.dateTime);
      const d0 = all ? dayOf(e.start.date, zone) : dayOf(a, zone), d1 = all ? dayOf(e.end?.date, zone) - 1 : dayOf(b - 1, zone);
      return { t: String(e.summary || "Ocupado"), all, a, b, d0, d1: d1 >= d0 ? d1 : d0, open: safe(e.htmlLink) }; })
    .filter(e => !isNaN(e.d0) && (e.all || e.b > e.a)).sort((x, y) => x.d0 - y.d0 || (x.all ? -1 : y.all ? 1 : x.a - y.a)); };

widget = {
  layout: 2,
  initialState: { events: [], week: 0, more: false, at: 0 }, refreshMinutes: 30,
  leftOut: { small: ["refresh"] },
  async load(ctx) {
    const week = weekOf(dayOf(ctx.now, ctx.timeZone), 1)[0];   // la semana empieza el lunes
    const r = await connector.call("list_events", { calendarId: "primary", startTime: iso(week), endTime: iso(week + 7), timeZone: ctx.timeZone, orderBy: "startTime", pageSize: 50 });
    const all = rowsOf(r, ctx.timeZone);
    Object.assign(ctx.state, { events: all.slice(0, 40), week, more: all.length > 40 || !!r.data?.nextPageToken, at: ctx.now });
  },
  timeline(ctx) { const next = ctx.state.events.filter(e => !e.all && e.b > ctx.now).slice(0, 5).flatMap(e => [e.a - TEN, e.a, e.b]), d = new Date(ctx.now);
    return [...new Set([...next, new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1).getTime() + 1000])].filter(x => x > ctx.now).sort((x, y) => x - y).map(at => ({ at, state: {} })); },
  relevantNow(ctx) { return ctx.state.events.some(e => !e.all && ctx.now >= e.a - TEN && ctx.now < e.b); },
  actions: { async refresh(ctx) { await widget.load(ctx); } },
  render(ctx) {
    const f = ctx.family, s = ctx.state, now = ctx.now, zone = ctx.timeZone, today = dayOf(now, zone), days = weekOf(today, 1);
    const ev = s.week === days[0] ? s.events : [], count = d => ev.filter(e => e.d0 <= d && e.d1 >= d).length;
    const clock = formatOf(ctx.locale, { hour: "numeric", minute: "2-digit", hour12: ctx.units.hours === 12, timeZone: zone }), hm = x => clock.format(new Date(x));
    const isNow = e => (e.all ? e.d0 <= today && e.d1 >= today : e.a <= now && e.b > now);
    // Lo que no ha terminado: lo que está pasando (Ahora) y lo que sigue, hasta el domingo.
    const rows = ev.filter(e => (e.all ? e.d1 >= today : e.b > now));
    const dayWord = d => (d === today ? "Hoy" : d === today + 1 ? "Mañana" : WD[partsOf(d).weekday] + " " + partsOf(d).n);
    const when = e => (isNow(e) ? "Ahora" + (e.all ? "" : " · hasta " + hm(e.b)) : dayWord(Math.max(e.d0, today)) + " · " + (e.all ? "todo el día" : hm(e.a)));
    // Ficha del día: su número, hoy relleno en el acento (la tira de la semana, en cada fila).
    const chip = d => VStack({ spacing: 0, width: 36, height: 36, background: d === today ? accent : { color: ink, opacity: 0.08 }, cornerRadius: 10 },
      t(String(partsOf(d).n), 15, "bold", { color: d === today ? ground : ink, monospacedDigit: true }));
    const short = e => (isNow(e) ? "Ahora" : e.all ? (e.d0 <= today ? "Todo el día" : dayWord(e.d0).split(" ")[0]) : (e.d0 === today ? "Hoy" : e.d0 === today + 1 ? "Mañana" : WD[partsOf(e.d0).weekday]) + " " + hm(e.a));
    const left = rows.length + (s.more ? "+" : ""), word = rows.length === 1 && !s.more ? " evento" : " eventos";
    const again = () => round("arrow-clockwise", "Actualizar", "refresh", {}, { frameAlign: "trailing" });
    // La tira: letra, número del día (hoy relleno) y hasta 3 puntos, 1 por evento. Los días que ya pasaron, más tenues.
    const strip = (w, d, nf = 15) => HStack({ spacing: 0, maxWidth: "infinity" }, days.map((day, i) => { const n = count(day), on = day === today, past = day < today;
      return VStack({ spacing: 4, width: w },
        t(LETTERS[i], 13, "regular", { color: on ? ink : muted }),
        ZStack({ width: d, height: d }, Circle({ fill: on ? accent : "clear", width: d, height: d }), t(String(partsOf(day).n), nf, on ? "bold" : "semibold", { color: on ? ground : past ? muted : ink, monospacedDigit: true })),
        HStack({ spacing: 3, height: 5, ...P }, n ? Array.from({ length: Math.min(n, 3) }, () => Circle({ fill: accent, width: 5, height: 5, opacity: past ? 0.4 : 1 })) : Circle({ fill: { color: ink, opacity: 0.15 }, width: 5, height: 5 }))); }));
    // Fila: el título en 2 líneas y debajo cuándo. En mediano, cuándo y título comparten 2 líneas. En chico, el cuándo va abajo.
    const row = (h, kind) => e => { const W = { color: isNow(e) ? accent : gray, ...P, ...LEFT }, words = kind === "joined"
      ? VStack({ align: "leading", height: h, ...LEFT }, t(when(e) + " · " + e.t, f === "extraLarge" ? 15 : 13, "semibold", { ...P, lineLimit: 2, ...LEFT }))
      : kind === "chip" ? HStack({ spacing: 10, height: h, ...LEFT }, chip(Math.max(e.d0, today)), t((isNow(e) ? "Ahora" : (Math.max(e.d0, today) === today ? "Hoy" : WD[partsOf(e.d0).weekday]) + " " + (e.all ? "todo el día" : hm(e.a))) + " · " + e.t, 13, "semibold", { ...P, lineLimit: 2, ...LEFT }))
      : VStack({ align: "leading", spacing: 2, height: h, ...LEFT }, t(e.t, kind === "small" ? 15 : 13, "semibold", { ...P, lineLimit: kind === "small" ? 3 : 2, ...LEFT }),
          kind === "small" ? Spacer({ minLength: 0 }) : null, t(kind === "small" ? short(e) : when(e), 13, isNow(e) ? "semibold" : "regular", W));
      return e.open && kind !== "small" ? Link(e.open, words) : words; };
    const empty = () => VStack({ align: "leading", spacing: 8, ...FULL }, tile(s.at ? "check-circle" : "calendar"), t(!s.at ? "Abriendo" : "Semana libre", 15, "semibold"),
      f === "small" ? null : second(s.at ? "Nada más hasta el domingo." : "Un momento.", 13, { lineLimit: 2 }));
    const list = (title, h, kind) => ZStack({ align: "topTrailing", ...FULL },
      rows.length ? List({ id: "week", spacing: 0 }, title ? Header({ height: 32, padding: { trailing: 32 } }, t(title, 17, "semibold", { minScale: 0.8, ...LEFT })) : null, rows.map(row(h, kind)))
        : VStack({ spacing: 0, ...FULL }, title ? HStack({ height: 32, ...LEFT }, t(title, 17, "semibold", LEFT)) : null, empty()),
      title ? again() : null);
    if (f === "small") return VStack({ ...base, align: "leading", spacing: 6 },
      Dots({ data: days.map(d => Math.min(count(d), 3) / 3), columns: 7, gap: 0.6, color: accent, today: days.indexOf(today), height: 12, maxWidth: "infinity", ...P }),
      list("", ctx.height - 40 - 18 - 24, "small"));
    if (f === "medium") return VStack({ ...base, spacing: 0 }, list(left + word, Math.floor((ctx.height - 40 - 32) / 2), "chip"));
    // Grande y extra grande: la tira arriba, luego la lista. Extra grande añade el resumen de la semana.
    const xl = f === "extraLarge", top = 58, extra = xl ? 64 : 0, n = xl ? 6 : 4, h = Math.floor((ctx.height - 40 - top - 12 - extra - 32) / n);
    const busy = days.reduce((a, d) => (count(d) > count(a) ? d : a), days[0]), free = days.filter(d => d >= today && !count(d));
    const summary = xl ? VStack({ align: "leading", spacing: 10, height: extra - 16, ...LEFT },
      t(count(busy) ? "Día más lleno: " + WD[partsOf(busy).weekday] + " " + partsOf(busy).n + " · " + count(busy) + (count(busy) === 1 ? " evento" : " eventos") : "Sin eventos esta semana", 15, "semibold", P),
      second(free.length ? "Libres: " + free.map(d => WD[partsOf(d).weekday]).join(", ") : "Ningún día libre lo que queda", 15, P)) : null;
    return VStack({ ...base, align: "leading", spacing: 0 }, VStack({ height: top, ...LEFT }, strip((ctx.width - 40) / 7, 28)), Spacer({ minLength: 12 }),
      summary, xl ? Spacer({ minLength: 16 }) : null, list(left + word + " esta semana", h, "joined"));
  },
  lockScreen: {
    circular: ctx => { const s = ctx.state, today = dayOf(ctx.now, ctx.timeZone), n = s.week === weekOf(today, 1)[0] ? s.events.filter(e => (e.all ? e.d1 >= today : e.b > ctx.now)).length : 0;
      return VStack({ spacing: 0 }, Icon("calendar", { font: 17, label: "Semana" }), Text(String(n), { font: 20, weight: "semibold", lineLimit: 1, minScale: 0.6, privacy: true })); },
    rectangular: ctx => { const s = ctx.state, now = ctx.now, today = dayOf(now, ctx.timeZone), e = s.events.find(x => (x.all ? x.d1 >= today : x.b > now));
      const clock = formatOf(ctx.locale, { hour: "numeric", minute: "2-digit", hour12: ctx.units.hours === 12, timeZone: ctx.timeZone });
      const day = e ? (e.all ? Math.max(e.d0, today) : dayOf(e.a, ctx.timeZone)) : 0, label = !e ? "" : (day === today ? "Hoy" : day === today + 1 ? "Mañana" : WD[partsOf(day).weekday]) + " · " + (e.all ? "todo el día" : clock.format(new Date(e.a)));
      return VStack({ align: "leading", spacing: 0, maxWidth: "infinity", frameAlign: "leading" }, Text("Mi semana", { font: 15, weight: "semibold", lineLimit: 1 }),
        Text(e ? e.t : "Semana libre", { font: 15, lineLimit: 1, privacy: true }), Text(label || "Hasta el domingo", { font: 15, lineLimit: 1, color: "secondary", privacy: true })); },
    inline: ctx => { const now = ctx.now, today = dayOf(now, ctx.timeZone), e = ctx.state.events.find(x => (x.all ? x.d1 >= today : x.b > now)); return Text(e ? e.t : "Semana libre", { privacy: true }); },
  },
};
