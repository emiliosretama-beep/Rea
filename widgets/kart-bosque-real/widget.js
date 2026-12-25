// ¿Se puede ir a correr hoy al Kartódromo Internacional Bosque Real (KBR)?
// Ubicación: área "KBR Kartodromo" de OpenStreetMap (way 714744494), 19.4078, -99.3092. A Open-Meteo van 2 decimales.
// Motivo: semáforo de salida. Se enciende 1 de 3 luces: rojo (naranja ERA), amarillo o verde.
const TRACK = { name: "Bosque Real", lat: 19.41, lon: -99.31, zone: "America/Mexico_City" };
const OPEN = 9, CLOSE = 20;   // horas que se revisan (aprox. de horario de pista, por confirmar). Desde las 19:00 se muestra mañana
const NEXT = 6;               // "las próximas horas": 6 horas de pista

// REGLAS DEL VEREDICTO (sobre las próximas 6 horas de pista)
// 🔴 2 "Mejor otro día": está lloviendo ahora, o la lluvia es muy probable (60 % o más), o se espera 1 mm o más en una hora.
// 🟡 1 "Con cuidado": lluvia ligera posible (30 % o más, o algo de llovizna), viento fuerte (30 km/h o más) o frío (menos de 10 °C).
// 🟢 0 "Pista lista": todo lo demás.
const RAIN_LIKELY = 60, RAIN_MAYBE = 30, MM_HEAVY = 1, MM_LIGHT = 0.2, WIND_STRONG = 30, COLD = 10;
const gradeHour = h => (h.prob >= RAIN_LIKELY || h.mm >= MM_HEAVY ? 2 : h.prob >= RAIN_MAYBE || h.mm > MM_LIGHT || h.wind >= WIND_STRONG || h.temp < COLD ? 1 : 0);

const VERDICT = ["Pista lista", "Con cuidado", "Mejor otro día"], SHORT = ["Lista", "Cuidado", "No ir"];
const LIGHT = ["#2BB673", "#F5B700", "#F04E23"];          // verde, amarillo, naranja ERA (rojo de semáforo)
const WORD = ["#3DD68C", "#FFC83D", "#FF7A55"];           // las mismas, más claras para texto sobre azul noche
const DAYS = ["Hoy", "Mañana", "Pasado mañana", "En 3 días", "En 4 días"];
const FULL = { maxWidth: "infinity", maxHeight: "infinity" }, LEFT = { maxWidth: "infinity", frameAlign: "leading" };
const GROUND = { light: "#0F1A2E", dark: "#0A1220" }, INK = "#F4F6FA", GRAY = "#F4F6FAB3", MUTED = "#F4F6FA8C", TRACKC = { color: INK, opacity: 0.15 };
const FORMATS = new Map(), formatOf = (locale, options) => { const key = locale + JSON.stringify(options); if (!FORMATS.has(key)) FORMATS.set(key, new Intl.DateTimeFormat(locale, options)); return FORMATS.get(key); };

const t = (s, font, weight, o = {}) => Text(String(s), { font, weight, color: INK, lineLimit: 1, ...o });
const gray = (s, font = 13, o = {}) => t(s, font, "regular", { color: GRAY, ...o });

// El plan de un día desde las horas guardadas: sus horas de pista, las próximas 6, el veredicto, el motivo y la mejor hora.
// shift 0 es el día que se muestra (hoy, o mañana desde las 19:00); 1 y 2, los siguientes.
function plan(s, now, shift = 0) {
  if (!s.temp || !s.temp.length) return null;
  const sec = now / 1000 + s.off, today = Math.floor(sec / 86400), hourNow = Math.floor((sec % 86400) / 3600);
  const day = today + (hourNow >= CLOSE - 1 ? 1 : 0) + shift, isToday = day === today;
  const start = isToday ? Math.max(OPEN, hourNow) : OPEN, hours = [];
  s.temp.forEach((temp, i) => {
    const local = s.t0 + i * 3600 + s.off, d = Math.floor(local / 86400), h = Math.floor((local % 86400) / 3600);
    if (d === day && h >= start && h < CLOSE && temp != null) hours.push({ h, temp, prob: s.prob[i] ?? 0, mm: s.mm[i] ?? 0, wind: s.wind[i] ?? 0 });
  });
  if (!hours.length) return null;
  // Hoy se revisan las próximas 6 h; otro día, todo su horario de pista.
  const next = isToday ? hours.slice(0, NEXT) : hours, raining = isToday && s.nowMm > 0.1 && now - s.at < 7200000;
  const maxP = Math.max(...next.map(h => h.prob)), maxMm = Math.max(...next.map(h => h.mm)), wind = Math.max(...next.map(h => h.wind)), cold = Math.min(...next.map(h => h.temp));
  const level = raining || maxP >= RAIN_LIKELY || maxMm >= MM_HEAVY ? 2 : maxP >= RAIN_MAYBE || maxMm > MM_LIGHT || wind >= WIND_STRONG || cold < COLD ? 1 : 0;
  // La mejor hora: la de mejor grado; entre iguales, menos lluvia, menos viento y temperatura cerca de 21 °C.
  const score = h => gradeHour(h) * 1000 + h.prob * 2 + h.wind + Math.abs(h.temp - 21) * 2;
  const best = hours.reduce((a, b) => (score(b) < score(a) ? b : a));
  return { label: DAYS[Math.min(day - today, 4)], isToday, hours, level, maxP, wind, cold, raining,
    temp: isToday ? next[0].temp : Math.max(...hours.map(h => h.temp)), best: gradeHour(best) < 2 ? best : null };
}
const reason = (p, u) => p.raining ? "Está lloviendo en la pista." : p.maxP >= RAIN_LIKELY ? "Lluvia muy probable: " + p.maxP + "%." :
  p.level === 1 ? (p.maxP >= RAIN_MAYBE ? "Puede llover: " + p.maxP + "%." : p.wind >= WIND_STRONG ? "Viento fuerte: " + u.wind(p.wind) + "." : "Hace frío: " + u.temp(p.cold) + ".") : "Seco y con poco viento.";
const unitsOf = ctx => { const f = ctx.units.temperature === "fahrenheit", mph = ctx.units.system !== "metric";
  return { temp: c => Math.round(f ? c * 9 / 5 + 32 : c) + (f ? "°F" : "°C"), wind: k => Math.round(mph ? k / 1.609 : k) + (mph ? " mph" : " km/h"),
    hour: h => (ctx.units.hours === 12 ? (h % 12 || 12) + (h < 12 ? " a. m." : " p. m.") : h + ":00"),
    short: h => (ctx.units.hours === 12 ? (h % 12 || 12) + (h < 12 ? "a" : "p") : h + "h"), deg: c => Math.round(f ? c * 9 / 5 + 32 : c) + "°" }; };
const updated = ctx => { const at = ctx.state.at; if (!at) return "Sin datos";
  const o = { hour: "numeric", minute: "2-digit", hour12: ctx.units.hours === 12, timeZone: ctx.timeZone };
  return "Act. " + (ctx.now - at > 86400000 ? formatOf(ctx.locale, { day: "numeric", month: "short", timeZone: ctx.timeZone }).format(at) + " " : "") + formatOf(ctx.locale, o).format(at); };

// El semáforo: 3 luces; la encendida es el veredicto, las otras quedan al 15 %.
const lights = (level, d, gap = d / 3, Stack = HStack) => Stack({ spacing: gap }, [2, 1, 0].map(i => Circle({ fill: i === level ? LIGHT[i] : TRACKC, width: d, height: d })));
const refresh = () => Button({ action: "refresh" }, Icon("arrow-clockwise", { label: "Actualizar", font: 17, color: GRAY, width: 32, height: 32, frameAlign: "trailing" }));
const stat = (value, label) => VStack({ align: "leading", spacing: 0, maxWidth: "infinity" }, t(value, 15, "semibold", { monospacedDigit: true, contentTransition: "numericText" }), gray(label, 15));
const row = (label, value) => HStack({ spacing: 8, maxWidth: "infinity" }, gray(label, 13, LEFT), t(value, 13, "semibold", { monospacedDigit: true, fixedSize: true }));

widget = {
  layout: 2,
  initialState: { at: 0, off: -21600, t0: 0, temp: [], prob: [], mm: [], wind: [], nowMm: 0 },
  refreshMinutes: 30,
  async load(ctx) {
    const r = await fetch("https://api.open-meteo.com/v1/forecast?latitude=" + TRACK.lat + "&longitude=" + TRACK.lon +
      "&current=precipitation&hourly=temperature_2m,precipitation_probability,precipitation,wind_speed_10m&forecast_days=5&timezone=" + encodeURIComponent(TRACK.zone) + "&timeformat=unixtime&wind_speed_unit=kmh");
    if (!r.ok) throw new Error("HTTP " + r.status + " for forecast: " + (await r.text()).slice(0, 200));
    const d = await r.json(), h = d.hourly;
    if (!h || !Array.isArray(h.time) || !h.time.length) throw new Error("bad forecast shape");
    const round = (a, k = 0) => (a || []).map(v => (v == null ? null : Math.round(v * 10 ** k) / 10 ** k));
    Object.assign(ctx.state, { at: ctx.now, off: d.utc_offset_seconds ?? -21600, t0: h.time[0], temp: round(h.temperature_2m), prob: round(h.precipitation_probability),
      mm: round(h.precipitation, 1), wind: round(h.wind_speed_10m), nowMm: d.current?.precipitation ?? 0 });
  },
  // Cada hora en punto el widget se vuelve a dibujar: "las próximas horas" avanzan aunque no haya red.
  timeline(ctx) { const next = Math.ceil(ctx.now / 3600000) * 3600000; return [0, 1, 2, 3].map(k => ({ at: next + k * 3600000 + 1000, state: {} })); },
  render(ctx) {
    const f = ctx.family, p = plan(ctx.state, ctx.now), u = unitsOf(ctx), lvl = p ? p.level : -1, H = ctx.height;
    const root = { containerBackground: { linear: [GROUND, GROUND] }, tint: LIGHT[2], color: INK, design: "rounded", lineGap: 3, padding: 4, align: "leading", spacing: 0, ...FULL };
    const word = (font, o = {}) => t(p ? VERDICT[lvl] : "Sin pronóstico", font, "bold", { color: p ? WORD[lvl] : GRAY, accentable: true, ...LEFT, ...o });
    const where = p ? TRACK.name + " · " + p.label : TRACK.name;
    if (f === "small") return VStack(root,
      HStack({ spacing: 0, maxWidth: "infinity", height: 16 }, lights(lvl, 16, 6), Spacer(), gray(p ? p.label : "", 13, { fixedSize: true })),
      Spacer({ minLength: 2 }),
      gray(TRACK.name, 15),
      t(p ? VERDICT[lvl] : "Sin datos", 17, "bold", { color: p ? WORD[lvl] : GRAY, accentable: true, lineLimit: 2, lineGap: 0, ...LEFT }),
      HStack({ spacing: 4, padding: { top: 8 }, ...LEFT }, t(p ? u.temp(p.temp) : "–", 15, "semibold", { monospacedDigit: true }),
        Icon("drop", { font: 17, color: GRAY, style: "fill", label: "Lluvia", padding: { leading: 4 } }), t(p ? p.maxP + "%" : "–", 15, "semibold", { monospacedDigit: true })),
      gray(updated(ctx), 13, { color: MUTED, padding: { top: 6 }, ...LEFT }));
    if (f === "medium") return VStack(root, HStack({ align: "top", spacing: 16, ...FULL },
      VStack({ align: "leading", spacing: 0, ...FULL }, lights(lvl, 28, 10), Spacer({ minLength: 8 }), gray(p && !p.isToday ? p.label + " en KBR" : TRACK.name + " · hoy", 15), word(20, { lineLimit: 2, padding: { top: 2 } })),
      VStack({ align: "leading", spacing: 4, width: 128, maxHeight: "infinity" },
        HStack({ spacing: 4, maxWidth: "infinity", height: 32 }, gray(updated(ctx), 13, { color: MUTED, ...LEFT }), refresh()), Spacer({ minLength: 0 }),
        row(p && !p.isToday ? "Máxima" : "Ahora", p ? u.temp(p.temp) : "–"), row((p && !p.isToday ? "Lluvia, día" : "Lluvia " + NEXT + " h"), p ? p.maxP + "%" : "–"),
        row("Viento", p ? u.wind(p.wind) : "–"), row("Mejor hora", p ? (p.best ? u.hour(p.best.h) : "ninguna") : "–"))));
    // Grande y extra grande: el semáforo, el veredicto con su motivo, 3 datos y la lluvia de cada hora de pista.
    const xl = f === "extraLarge";
    const top = HStack({ spacing: 8, maxWidth: "infinity", height: 32 }, lights(lvl, 26, 9), Spacer(), gray(updated(ctx), 13, { color: MUTED, fixedSize: true }), refresh());
    const head = VStack({ align: "leading", spacing: 4, maxWidth: "infinity" }, gray(where, 15), word(28), gray(p ? reason(p, u) : "Buscando el pronóstico de la pista.", 15, { lineLimit: 2, ...LEFT }));
    const stats = HStack({ spacing: 12, maxWidth: "infinity" }, stat(p ? u.temp(p.temp) : "–", p && !p.isToday ? "Máxima" : "Ahora"),
      stat(p ? p.maxP + "%" : "–", (p && !p.isToday ? "Lluvia, día" : "Lluvia " + NEXT + " h")), stat(p ? u.wind(p.wind) : "–", "Viento"));
    // Torre de tiempos: 1 columna por hora de pista (hasta 8): la hora, su luz (grado de esa hora), % de lluvia y temperatura. La mejor hora va sobre naranja ERA.
    const col = x => { const best = p.best && x.h === p.best.h, g = gradeHour(x);
      return VStack({ spacing: 6, maxWidth: "infinity", padding: { vertical: 8 }, background: best ? { color: LIGHT[2], opacity: 0.22 } : null, cornerRadius: 10 },
        t(u.short(x.h), 13, best ? "semibold" : "regular", { color: best ? INK : GRAY }), Circle({ fill: LIGHT[g], width: 14, height: 14 }),
        t(x.prob + "%", 13, "semibold", { monospacedDigit: true }), gray(u.deg(x.temp), 13, { monospacedDigit: true })); };
    const bars = VStack({ align: "leading", spacing: 8, maxWidth: "infinity" },
      HStack({ maxWidth: "infinity" }, t("Por hora", 15, "semibold"), Spacer(), t(p ? (p.best ? "Mejor hora " + u.hour(p.best.h) : "Ninguna hora buena") : "", 15, "semibold", { color: WORD[2], fixedSize: true })),
      p ? HStack({ spacing: 2, maxWidth: "infinity", margin: { horizontal: -4 } }, p.hours.slice(0, 8).map(col)) : VStack({ height: 84, ...LEFT }, gray("Las horas de pista aparecerán aquí.", 15)));
    // Extra grande: los 2 días siguientes, cada uno con su semáforo.
    const dayRow = k => { const q = plan(ctx.state, ctx.now, k);
      return HStack({ spacing: 12, maxWidth: "infinity", height: 48 }, lights(q ? q.level : -1, 14, 5),
        VStack({ align: "leading", spacing: 2, maxWidth: "infinity" }, t(q ? q.label + ": " + VERDICT[q.level] : DAYS[Math.min(k + 1, 4)] + ": sin datos", 15, "semibold", LEFT),
          gray(q ? (q.best ? "Mejor hora " + u.hour(q.best.h) + " · " : "") + "lluvia hasta " + Math.max(...q.hours.map(x => x.prob)) + "%" : "Aún sin pronóstico", 13, LEFT))); };
    const later = xl ? VStack({ align: "leading", spacing: 8, maxWidth: "infinity" }, t("Próximos días", 15, "semibold"), dayRow(1), dayRow(2), dayRow(3)) : null;
    return VStack(root, top, Spacer({ minLength: 10 }), head, Spacer({ minLength: 12 }), stats, Spacer({ minLength: 16 }), bars, xl ? Spacer({ minLength: 16 }) : null, later);
  },
  actions: { async refresh(ctx) { await widget.load(ctx); } },
  leftOut: { small: ["refresh"] },
  lockScreen: {
    circular: ctx => { const p = plan(ctx.state, ctx.now); return VStack({ spacing: 0 }, Icon("flag-checkered", { font: 20, label: "Kart" }), Text(p ? SHORT[p.level] : "–", { font: 13, weight: "semibold", lineLimit: 1, minScale: 0.6 })); },
    rectangular: ctx => { const p = plan(ctx.state, ctx.now), u = unitsOf(ctx);
      return VStack({ align: "leading", spacing: 0, maxWidth: "infinity", frameAlign: "leading" }, Text("Kart " + TRACK.name, { font: 15, weight: "semibold", lineLimit: 1 }),
        Text(p ? VERDICT[p.level] + " · " + u.temp(p.temp) : "Sin pronóstico", { font: 15, lineLimit: 1, minScale: 0.6 }),
        Text(p ? "Lluvia " + p.maxP + "% · " + u.wind(p.wind) : "Abre el widget", { font: 15, lineLimit: 1, color: "secondary" })); },
    inline: ctx => { const p = plan(ctx.state, ctx.now); return Text("Kart: " + (p ? VERDICT[p.level] : "sin datos")); },
  },
};
