// Jarvis, el asistente personal de Emilio. Este archivo une las piezas: estado
// de la conversación, envío de mensajes, modos, voz y paneles.
import { AskError, createBackend } from "./backend.js";
import { eventWhen, upcomingEvents } from "./agenda.js";
import { AVISO_STATES } from "./avisos.js";
import { createChatView } from "./chat.js";
import { coreMarkup, createCore, dockCore } from "./core.js";
import { createPanels, storeHandlers } from "./panels.js";
import { MODES, MODE_IDS, imageNote } from "./prompt.js";
import { layoutPdf, pdfBytes, pdfFilename, pdfTitle } from "./pdf.js";
import { createPdfView } from "./pdfview.js";
import { MUSIC_PAGE, createSpotifyWeb } from "./spotify.js";
import { readChat, writeChat } from "./session.js";
import { greeting, noticeFor, statusText, telemetry } from "./status.js";
import { createMandoPanel } from "./mandopanel.js";
import { createDeskView } from "./deskview.js";
import { StoreError, createStore } from "./store.js";
import { setupHandsFree } from "./handsfree.js";
import { createGate, isSite } from "./site.js";
import { createSiteBackend, createSiteStore } from "./siteservices.js";
import { createTalk } from "./talk.js";
import { $, copyText, createToast, el, icon, selectContents } from "./ui.js";
import { createVoice } from "./voice.js";
import { bindTema } from "./tema.js";
import { bindVoicePanel } from "./voicepanel.js";

const INPUT_MAX_HEIGHT = 132;
// Tras callar, Jarvis espera un instante antes de volver a escuchar: así no
// toma como mensaje el final de su propia voz.
const ECHO_GRACE_MS = 700;
// Frases que cierran la conversación por voz sin pasar por la IA.
const REST_WORDS =
  /^(?:(?:jarvis|era)[,.]?\s+)?(?:descansa|eso es todo|adi[oó]s|hasta luego|ap[aá]gate)(?:[,.]?\s+(?:jarvis|era))?[.!]*$/i;

const state = {
  mode: "general",
  messages: [],
  phase: "idle", // "idle" | "thinking" | "streaming"
  controller: null,
  backend: null, // llegan cuando la vista responde (ver boot)
  store: null,
  voice: { listen: null, speech: null }, // ver voice.js
  spoken: false, // el último mensaje se dictó: Jarvis contesta hablando
  speakingId: null,
  dismissedNotice: "",
  nextId: 1,
  attachments: [], // fotos para el próximo mensaje: { id, blob, url }
  nextAttachment: 1,
  downloads: null, // capability para guardar el PDF (null: no se puede aquí)
};
const ready = { backend: null, store: null };

const app = $("#app");
const input = $("#input");
const sendButton = $("#send");
const micButton = $("#mic");
const core = createCore(app);
const toast = createToast($("#toast"));
const chat = createChatView({ scroller: $("#main"), log: $("#log") });
const coarsePointer = globalThis.matchMedia("(pointer: coarse)");
// Modo voz: dictar el mensaje y que se envíe solo tras una pausa (talk.js).
// Conversación por voz: dictar y que cada mensaje se envíe solo (talk.js).
const talk = createTalk({
  input,
  micButton,
  sendButton,
  hint: $("#voiceHint"),
  hintText: $("#voiceHintText"),
  onText() {
    fitInput();
    renderSend();
  },
  onSpoken: heard,
  onChange: () => setPhase(state.phase),
  // Lo llamaron por su nombre sin decir nada más.
  onWake() {
    const voice = state.voice.speech;
    if (voice && !voice.settings.muted) voice.say("Dime.");
  },
});
let echoTimer = null;
let handsFree = null; // versión independiente con micrófono propio (handsfree.js)

// ---------- Conversación guardada (ver session.js) ----------

function loadChat() {
  const saved = readChat();
  if (!saved) return;
  if (saved.mode) state.mode = saved.mode;
  for (const message of saved.messages)
    state.messages.push({ id: state.nextId++, ...message });
}

const saveChat = () => writeChat(state.mode, state.messages);

// ---------- Mensajes ----------

const isLast = (message) => message === state.messages.at(-1);
const repaint = (message) => chat.upsert(message, { isLast: isLast(message) });

function repaintAll() {
  for (const message of state.messages)
    if (message.role === "assistant") repaint(message);
}

function pushMessage(fields) {
  const message = { id: state.nextId++, actions: [], ...fields };
  const previous = state.messages.at(-1);
  state.messages.push(message);
  if (previous) repaint(previous); // deja de ser el último: ya no ofrece Reintentar
  chat.upsert(message, { isLast: true, stick: true });
  return message;
}

function dropMessage(message) {
  state.messages = state.messages.filter((item) => item !== message);
  chat.remove(message.id);
  const last = state.messages.at(-1);
  if (last) repaint(last);
}

const imageCount = (message) =>
  Array.isArray(message.images) ? message.images.length : Number(message.images) || 0;

// La pregunta de una respuesta: el último mensaje de Emilio antes de ella.
function questionFor(reply) {
  const index = state.messages.indexOf(reply);
  return state.messages
    .slice(0, index < 0 ? state.messages.length : index)
    .findLast((message) => message.role === "user");
}

// Las fotos solo viajan con la pregunta que se contesta ahora; en las demás
// queda una nota para que ERA sepa que existieron.
function historyTurns(before) {
  const turns = [];
  const asking = questionFor(before);
  for (const message of state.messages) {
    if (message === before) break;
    if (message.role === "mode" || !message.content) continue;
    const live = message === asking && Array.isArray(message.images);
    const note = imageNote(imageCount(message), live);
    turns.push({
      role: message.role,
      content: note ? `${message.content}\n\n${note}` : message.content,
    });
  }
  return turns;
}

// ---------- Estado visible ----------

function syncCore() {
  const speaking = state.phase === "streaming" || Boolean(state.speakingId);
  if (state.phase === "thinking") core.set("thinking");
  else if (speaking) core.set("speaking");
  else core.set(talk.active && !talk.asleep ? "listening" : "idle");
  core.talk(state.phase === "idle" && Boolean(state.speakingId));
}

// El botón naranja envía; mientras Jarvis contesta o habla, lo detiene.
function renderSend() {
  const busy = state.phase !== "idle";
  const empty = !input.value.trim() && !state.attachments.length;
  const talking = !busy && Boolean(state.speakingId) && empty;
  sendButton.innerHTML = icon(busy || talking ? "stop" : "send");
  let label = "Enviar mensaje";
  if (busy) label = "Detener respuesta";
  else if (talking) label = "Detener voz";
  sendButton.setAttribute("aria-label", label);
  sendButton.classList.toggle("is-empty", !busy && !talking && empty);
}

// Mientras Jarvis piensa o habla, el modo voz no escucha (se oiría a sí mismo).
function syncTalk() {
  clearTimeout(echoTimer);
  if (state.phase !== "idle" || state.speakingId) talk.setDeaf(true);
  else echoTimer = setTimeout(() => talk.setDeaf(false), ECHO_GRACE_MS);
}

function setPhase(phase) {
  state.phase = phase;
  renderSend();
  syncCore();
  syncTalk();
  $("#status").textContent = statusText({
    ...state,
    listening: talk.active,
    asleep: talk.asleep,
  });
}

function renderNotice() {
  const notice = noticeFor(state);
  const show = notice && notice.text !== state.dismissedNotice;
  $("#notice").hidden = !show;
  if (!show) return;
  $("#noticeText").textContent = notice.text;
  $("#noticeButton").textContent = notice.action ?? "Entendido";
}

function renderStore() {
  panels.render(state.store);
  mando.render(state.store);
  desk.render(state.store);
  renderFocusLine();
  $("#greeting").textContent = greeting();
  $("#telemetry").textContent = telemetry(state.store);
  const pending = state.store?.tasks.filter((task) => !task.done).length ?? 0;
  $("#taskCount").textContent = String(pending);
  $("#taskCount").hidden = pending === 0;
  $("#openTasks").setAttribute(
    "aria-label",
    pending ? `Tareas, ${pending} pendientes` : "Tareas",
  );
  renderNotice();
}

function renderMode() {
  const mode = MODES[state.mode];
  for (const button of $("#modes").querySelectorAll("button"))
    button.setAttribute(
      "aria-pressed",
      String(button.dataset.mode === state.mode),
    );
  input.placeholder = mode.placeholder;
  const chips = mode.suggestions.map((suggestion) => {
    const chip = el("button", {
      type: "button",
      class: "chip",
      text: suggestion.label,
    });
    chip.addEventListener("click", () => {
      if (!suggestion.fill) return send(suggestion.text);
      input.value = suggestion.text;
      fitInput();
      renderSend();
      input.focus();
      input.setSelectionRange(input.value.length, input.value.length);
    });
    return chip;
  });
  $("#chips").replaceChildren(...chips);
}

function setMode(mode) {
  if (mode === state.mode || !MODES[mode]) return;
  state.mode = mode;
  // Un cambio de modo deja una marca en la conversación; dos seguidos, una sola.
  const last = state.messages.at(-1);
  if (last?.role === "mode") dropMessage(last);
  if (state.messages.length)
    pushMessage({ role: "mode", content: MODES[mode].name });
  renderMode();
  saveChat();
}

// ---------- Vista: pantalla vacía o conversación ----------

function enterChat(animate) {
  if (app.dataset.view === "chat") return;
  const hero = $("#hero");
  const box = hero.getBoundingClientRect();
  app.dataset.view = "chat";
  $("#newChat").hidden = false;
  if (!animate) return core.refresh();
  // El núcleo grande vuela a su sitio en el encabezado. El inicio se queda
  // clavado donde estaba mientras dura el vuelo.
  for (const side of ["left", "top", "width", "height"])
    hero.style[side] = `${box[side]}px`;
  app.classList.add("is-docking");
  dockCore($("#heroCore .core"), $("#miniCore .core")).then(() => {
    app.classList.remove("is-docking");
    hero.removeAttribute("style");
    core.refresh();
  });
}

function leaveChat() {
  app.dataset.view = "empty";
  $("#newChat").hidden = true;
  core.refresh();
}

function newChat() {
  if (state.phase !== "idle" || state.messages.length === 0) return;
  const old = state.messages;
  talk.stop();
  state.voice.speech?.stop();
  state.messages = [];
  chat.clear();
  leaveChat();
  saveChat();
  toast.show("Conversación borrada", {
    action: "Deshacer",
    onAction() {
      if (state.messages.length) return;
      state.messages = old;
      for (const message of old)
        chat.upsert(message, { isLast: isLast(message) });
      enterChat(false);
      chat.toBottom();
      saveChat();
    },
  });
}

// ---------- Enviar y recibir ----------

function settleFailure(reply, error) {
  if (error?.cancelled) {
    const kept =
      typeof error.partial === "string" ? error.partial : reply.content;
    if (!kept && reply.actions.length === 0) return dropMessage(reply);
    reply.content = kept;
    reply.status = "stopped";
    return;
  }
  const known = error instanceof AskError || error instanceof StoreError;
  if (!known) console.error(error);
  // Sin `partial` (p. ej. "refused") el texto mostrado se retira.
  reply.content = typeof error?.partial === "string" ? error.partial : "";
  reply.status = "error";
  reply.error = known ? error.message : "Algo falló. Vuelve a intentarlo.";
}

async function runTurn() {
  const reply = pushMessage({
    role: "assistant",
    content: "",
    status: "thinking",
  });
  const controller = new AbortController();
  state.controller = controller;
  setPhase("thinking");
  // Si el mensaje se dictó, la respuesta se lee en voz alta según va llegando.
  const voice = state.voice.speech;
  const speech = state.spoken && !voice?.settings.muted ? voice : null;
  reply.spoken = Boolean(speech);
  speech?.begin(reply.id);
  let shown = 0;
  try {
    const store = await ready.store;
    await ready.backend;
    const photos = (questionFor(reply)?.images ?? []).filter?.((photo) => photo.blob) ?? [];
    const result = await state.backend.ask({
      mode: state.mode,
      turns: historyTurns(reply),
      images: state.backend.images && photos.length ? photos.map((photo) => photo.blob) : undefined,
      pdf: chat.canPdf,
      tasks: store.tasks,
      memories: store.memories,
      projects: store.projects ?? [],
      ideas: store.ideas ?? [],
      agenda: store.agenda ?? [],
      avisos: store.avisos ?? [],
      persistent: store.persistent,
      spoken: Boolean(speech),
      actions: store,
      signal: controller.signal,
      onText(text) {
        if (state.phase !== "streaming") setPhase("streaming");
        core.kick(Math.max(0, text.length - shown));
        shown = text.length;
        reply.content = text;
        reply.status = "streaming";
        repaint(reply);
        speech?.feed(reply.id, text, false);
      },
      onAction(action) {
        reply.actions.push(action);
        repaint(reply);
      },
    });
    reply.content = result.text;
    reply.truncated = result.truncated;
    reply.status = "done";
    speech?.feed(reply.id, reply.content, true);
  } catch (error) {
    speech?.stop();
    settleFailure(reply, error);
  } finally {
    state.controller = null;
    setPhase("idle");
    if (state.messages.includes(reply)) repaint(reply);
    saveChat();
  }
}

// `spoken`: el mensaje llegó por voz, así que Jarvis también contesta hablando.
function send(raw, { spoken = false } = {}) {
  const text = raw.trim();
  const photos = state.attachments;
  if ((!text && !photos.length) || state.phase !== "idle") return;
  state.spoken = spoken || talk.active;
  state.voice.speech?.stop();
  pushMessage({
    role: "user",
    content: text || (photos.length === 1 ? "Ayúdame con esta foto." : "Ayúdame con estas fotos."),
    ...(photos.length && { images: photos.map(({ blob, url }) => ({ blob, url })) }),
  });
  state.attachments = [];
  renderAttachments();
  enterChat(true);
  input.value = "";
  fitInput();
  runTurn();
}

function retry(message) {
  if (state.phase !== "idle" || !isLast(message)) return;
  dropMessage(message);
  if (state.messages.at(-1)?.role === "user") runTurn();
}

async function undoAction(message, index) {
  const action = message.actions[index];
  if (!action?.undo || action.undone) return;
  try {
    const store = await ready.store;
    const restore = {
      task: () => store.restoreTask(action.undo.item),
      memory: () => store.restoreMemory(action.undo.item),
      idea: () => store.restoreIdea(action.undo.item),
      // "Deshacer" de algo recién agendado: se quita.
      "event-added": () => store.removeEvent(action.undo.item.id),
    }[action.undo.kind];
    await restore?.();
    action.undone = true;
    repaint(message);
    saveChat();
  } catch (error) {
    toast.show(
      error instanceof StoreError ? error.message : "No se pudo deshacer.",
    );
  }
}

// Liquid Glass: el contenido pasa por debajo del encabezado y del dock. Su
// relleno sigue el alto real de esas piezas, que cambia con el aviso, el
// dictado y al escribir varias líneas.
function trackChrome() {
  const shell = $("#shell");
  const pieces = [".top", "#modes", "#notice"].map((selector) => $(selector));
  const dock = $("#composer");
  const measure = () => {
    const box = shell.getBoundingClientRect();
    const head = pieces
      .filter((piece) => piece.offsetParent !== null)
      .reduce((bottom, piece) => Math.max(bottom, piece.getBoundingClientRect().bottom), box.top);
    shell.style.setProperty("--head-h", `${Math.round(head - box.top)}px`);
    shell.style.setProperty("--dock-h", `${Math.round(box.bottom - dock.getBoundingClientRect().top)}px`);
  };
  if (globalThis.ResizeObserver) {
    const observer = new ResizeObserver(measure);
    for (const piece of [...pieces, dock, shell]) observer.observe(piece);
  }
  measure();
}

// El tablero bajo el saludo: foco del día (abre Mando), lo próximo de la
// agenda y los avisos de Claude Code del último día (abren el Panel).
function renderFocusLine() {
  const store = state.store;
  $("#cluster").hidden = !store;
  if (!store) return;
  const focus = store.projects?.find((project) => project.focus);
  $("#focusLine").hidden = !focus;
  if (focus) {
    $("#focusLineText").textContent = focus.name;
    $("#focusLineNext").textContent = focus.next || "Sin siguiente paso";
  }
  const now = new Date();
  const next = upcomingEvents(store.agenda ?? [], now, 14)[0];
  $("#agendaValue").textContent = next ? next.text : "Libre";
  $("#agendaSub").textContent = next ? eventWhen(next, now) : "Nada en 14 días";
  const recent = (store.avisos ?? []).filter(
    (aviso) => now.getTime() - aviso.creadoEn < 24 * 3_600_000,
  );
  $("#avisosValue").textContent = recent.length
    ? `${recent.length} ${recent.length === 1 ? "aviso" : "avisos"}`
    : "Sin avisos";
  $("#avisosSub").textContent = recent.length
    ? `${AVISO_STATES[recent[0].estado].label}: ${recent[0].titulo || recent[0].texto}`
    : "En las últimas 24 h";
}

// ---------- Tareas y memoria desde los paneles ----------

// Ejecuta un cambio y muestra el motivo si falla. Devuelve null en ese caso.
async function saving(change) {
  try {
    return await change(await ready.store);
  } catch (error) {
    toast.show(
      error instanceof StoreError ? error.message : "No se pudo guardar.",
    );
    return null;
  }
}

const panels = createPanels({
  ...storeHandlers(saving, toast),
  onRetry: () => state.store?.retry(),
});

// Mando: proyectos, foco, ideas, skills y accesos (mandopanel.js).
const mando = createMandoPanel({
  save: saving,
  toast,
  ask: (text) => send(text),
  close: () => panels.close(),
});

// Spotify con su propia API, solo en la versión independiente (spotify.js).
const spotifyWeb = isSite() ? createSpotifyWeb() : null;

// Modo escritorio (deskview.js): tapa la app entera mientras está abierto.
const desk = createDeskView({
  spotifyWeb,
  save: saving,
  toast,
  ask: (text) => send(text),
  speech: () => state.voice.speech,
  onOpenChange(isOpen) {
    panels.close();
    $("#shell").inert = isOpen;
    $("#side").inert = isOpen;
  },
});

// Vista previa del PDF (pdfview.js): también tapa la app mientras se ve.
const pdfView = createPdfView({
  save: savePdfFile,
  onOpenChange(isOpen) {
    panels.close();
    $("#shell").inert = isOpen;
    $("#side").inert = isOpen;
  },
});

// ---------- Caja de texto ----------

function fitInput() {
  input.style.height = "auto";
  input.style.height = `${Math.min(input.scrollHeight, INPUT_MAX_HEIGHT)}px`;
}

// Llegó un mensaje dictado. "Descansa" y parecidas cierran la conversación.
function heard(text) {
  if (!REST_WORDS.test(text.trim())) return send(text, { spoken: true });
  // Manos libres: solo se duerme hasta volver a oír «Jarvis».
  if (talk.handsFree) talk.sleep();
  else talk.stop();
  input.value = "";
  fitInput();
  renderSend();
  const voice = state.voice.speech;
  if (voice && !voice.settings.muted) voice.say("Aquí estaré.");
}

const voiceHandlers = {
  onNotice: (text) => toast.show(text),
  ...talk.events,
  onNeedsGesture: () => handsFree?.needsGesture(),
  // "starting" cuenta como hablando: la voz ya está en camino.
  onSpeechState(speechState, id) {
    state.speakingId = speechState === "idle" ? null : id;
    chat.setSpeaking(state.speakingId);
    repaintAll();
    setPhase(state.phase);
  },
};

// ---------- Eventos ----------

async function copyFrom(button, text, source) {
  if (await copyText(text)) {
    const label = button.textContent;
    button.textContent = "Copiado";
    setTimeout(() => {
      button.textContent = label;
    }, 1400);
    return;
  }
  selectContents(source);
  toast.show(
    "No pude copiar solo. El texto quedó seleccionado para que lo copies.",
  );
}

function onLogClick(event) {
  const button = event.target.closest("button");
  if (!button) return;
  const row = button.closest(".msg");
  if (button.hasAttribute("data-copy")) {
    const code = button.closest(".code")?.querySelector("code");
    if (code) copyFrom(button, code.textContent, code);
    return;
  }
  const message = state.messages.find(
    (item) => String(item.id) === row?.dataset.id,
  );
  if (!message) return;
  if (button.dataset.undo !== undefined)
    undoAction(message, Number(button.dataset.undo));
  else if (button.dataset.act === "copy")
    copyFrom(button, message.content, row.querySelector(".md"));
  // La voz exige que la llamada salga directo del clic.
  else if (button.dataset.act === "speak")
    state.voice.speech?.toggle(message.id, message.content);
  else if (button.dataset.act === "retry") retry(message);
  else if (button.dataset.act === "pdf") previewPdf(button, message);
}

// ---------- Fotos (para que ERA vea la tarea) y PDF ----------

// Foto → JPEG con el navegador: para que pese menos, para formatos que Claude
// no acepta (p. ej. HEIC) y para meterla en el PDF.
async function toJpeg(blob, maxSide) {
  let bitmap;
  try {
    bitmap = await createImageBitmap(blob, { imageOrientation: "from-image" });
  } catch {
    bitmap = await createImageBitmap(blob);
  }
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext("2d");
  context.fillStyle = "#ffffff"; // el JPEG no tiene transparencia
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close?.();
  const jpeg = await new Promise((done, fail) =>
    canvas.toBlob((out) => (out ? done(out) : fail(new Error("jpeg"))), "image/jpeg", 0.86),
  );
  return { blob: jpeg, width: canvas.width, height: canvas.height };
}

function renderAttachButton() {
  const limits = state.backend?.images;
  $("#attach").hidden = !limits;
  if (limits?.mediaTypes?.length) $("#attachInput").accept = limits.mediaTypes.join(",");
  if (!limits && state.attachments.length) clearAttachments();
}

function renderAttachments() {
  const list = $("#attachments");
  list.replaceChildren(
    ...state.attachments.map((item, index) =>
      el(
        "li",
        { class: "attachment" },
        el("img", { src: item.url, alt: `Foto ${index + 1} para enviar` }),
        el("button", {
          type: "button",
          class: "attachment-del",
          "data-attachment": item.id,
          "aria-label": `Quitar la foto ${index + 1}`,
          html: icon("close"),
        }),
      ),
    ),
  );
  list.hidden = state.attachments.length === 0;
  renderSend();
}

function clearAttachments() {
  for (const item of state.attachments) URL.revokeObjectURL(item.url);
  state.attachments = [];
  renderAttachments();
}

async function addPhotos(files) {
  const limits = state.backend?.images;
  if (!limits) return;
  const max = limits.maxCount ?? 4;
  const room = max - state.attachments.length;
  const picked = [...files].slice(0, Math.max(0, room));
  if (files.length > picked.length)
    toast.show(max === 1 ? "Cabe 1 foto por mensaje." : `Caben ${max} fotos por mensaje.`);
  for (const file of picked) {
    let blob = file;
    try {
      const accepted = !limits.mediaTypes || limits.mediaTypes.includes(file.type);
      if (!accepted || file.size > (limits.maxInputBytes ?? Infinity))
        blob = (await toJpeg(file, 2048)).blob;
    } catch {
      toast.show("No pude abrir esa foto. Prueba con otra.");
      continue;
    }
    state.attachments.push({ id: `f${state.nextAttachment++}`, blob, url: URL.createObjectURL(blob) });
  }
  renderAttachments();
  input.focus();
}

const DOWNLOAD_ERRORS = {
  rate_limited: "Hay otro archivo esperando tu respuesta. Intenta en un momento.",
  host_unavailable: "Esta app no puede guardar archivos. Abre ERA en Safari o en la computadora.",
  too_large: "El PDF quedó demasiado grande. Prueba con menos fotos.",
};

// «PDF» bajo una respuesta: arma el PDF y lo enseña antes de guardarlo.
async function previewPdf(button, message) {
  if (!state.downloads || button.disabled) return;
  const question = questionFor(message);
  button.disabled = true;
  button.textContent = "Armando PDF…";
  const bitmaps = [];
  try {
    const photos = [];
    for (const photo of Array.isArray(question?.images) ? question.images : [])
      if (photo.blob) {
        const jpeg = await toJpeg(photo.blob, 1600);
        photos.push({ ...jpeg, bytes: new Uint8Array(await jpeg.blob.arrayBuffer()) });
      }
    // La vista previa enseña la misma foto (ya en JPEG) que va dentro del PDF.
    for (const photo of photos) bitmaps.push(await createImageBitmap(photo.blob).catch(() => null));
    const title = pdfTitle(message.content, question?.content);
    const layout = layoutPdf({
      title,
      question: question?.content ?? "",
      markdown: message.content,
      images: photos,
      date: new Date(),
    });
    pdfView.open({
      layout,
      bytes: pdfBytes(layout, photos),
      filename: pdfFilename(title),
      images: bitmaps,
      trigger: button,
    });
  } catch {
    for (const bitmap of bitmaps) bitmap?.close?.();
    toast.show("No se pudo armar el PDF. Intenta otra vez.");
  } finally {
    button.disabled = false;
    button.textContent = "PDF";
  }
}

// «Guardar PDF» en la vista previa. Devuelve true si quedó guardado.
async function savePdfFile({ filename, bytes }) {
  try {
    await state.downloads.save({
      filename,
      data: new Blob([bytes], { type: "application/pdf" }),
    });
    toast.show("PDF listo.");
    return true;
  } catch (error) {
    if (error?.code !== "declined")
      toast.show(DOWNLOAD_ERRORS[error?.code] ?? "No se pudo guardar el PDF. Intenta otra vez.");
    return false;
  }
}

function bindEvents() {
  $("#composer").addEventListener("submit", (event) => {
    event.preventDefault();
    if (state.phase !== "idle") state.controller?.abort();
    else if (state.speakingId && !input.value.trim() && !state.attachments.length)
      state.voice.speech?.stop();
    else send(input.value);
  });
  // Fotos: el botón abre la cámara o la fototeca; la ✕ quita una.
  $("#attach").addEventListener("click", () => $("#attachInput").click());
  $("#attachInput").addEventListener("change", (event) => {
    const files = [...event.target.files];
    event.target.value = "";
    addPhotos(files);
  });
  $("#attachments").addEventListener("click", (event) => {
    const id = event.target.closest("[data-attachment]")?.dataset.attachment;
    const item = state.attachments.find((photo) => photo.id === id);
    if (!item) return;
    URL.revokeObjectURL(item.url);
    state.attachments = state.attachments.filter((photo) => photo !== item);
    renderAttachments();
  });
  input.addEventListener("input", () => {
    fitInput();
    renderSend();
    talk.onInput();
  });
  // En teclado físico Enter envía; en pantalla táctil hace salto de línea.
  input.addEventListener("keydown", (event) => {
    if (event.key !== "Enter" || event.shiftKey || event.isComposing) return;
    if (coarsePointer.matches) return;
    event.preventDefault();
    send(input.value);
  });
  // El toque en el micrófono también desbloquea la voz: Safari solo deja que
  // Jarvis hable si antes hubo un toque.
  micButton.addEventListener("click", () => {
    state.voice.speech?.unlock();
    state.voice.speech?.stop();
    const wasOn = talk.active;
    talk.toggle();
    handsFree?.remember(!wasOn);
  });
  // Que el botón no le quite el foco a la caja (cerraría el teclado).
  micButton.addEventListener("mousedown", (event) => event.preventDefault());
  $("#modes").addEventListener("click", (event) => {
    const mode = event.target.closest("button")?.dataset.mode;
    if (mode) setMode(mode);
  });
  $("#openTasks").addEventListener("click", (event) =>
    panels.open("tasks", event.currentTarget),
  );
  $("#openMemory").addEventListener("click", (event) =>
    panels.open("memory", event.currentTarget),
  );
  $("#openMando").addEventListener("click", (event) =>
    panels.open("mando", event.currentTarget),
  );
  $("#openDesk").addEventListener("click", (event) =>
    desk.open(event.currentTarget),
  );
  $("#focusLine").addEventListener("click", (event) =>
    panels.open("mando", event.currentTarget),
  );
  for (const id of ["#agendaLine", "#avisosLine"])
    $(id).addEventListener("click", (event) => desk.open(event.currentTarget, "p-panel"));
  $("#voiceSettings").addEventListener("click", (event) =>
    panels.open("voice", event.currentTarget),
  );
  $("#newChat").addEventListener("click", newChat);
  $("#log").addEventListener("click", onLogClick);
  $("#noticeButton").addEventListener("click", () => {
    const notice = noticeFor(state);
    if (notice?.action) return state.store?.retry();
    state.dismissedNotice = notice?.text ?? "";
    renderNotice();
  });
}

// ---------- Arranque ----------

function boot() {
  $("#heroCore").innerHTML = coreMarkup("hero");
  $("#miniCore").innerHTML = coreMarkup("mini");
  $("#openTasks").insertAdjacentHTML("afterbegin", icon("tasks"));
  $("#openMemory").insertAdjacentHTML("afterbegin", icon("memory"));
  $("#openMando").insertAdjacentHTML("afterbegin", icon("mando"));
  $("#openDesk").insertAdjacentHTML("afterbegin", icon("desk"));
  $("#deskAwake").innerHTML = icon("sun");
  $("#deskFull").innerHTML = icon("expand");
  $("#deskClose").innerHTML = icon("close");
  $("#deskPageBack").innerHTML = icon("left");
  $("#deskPageForward").innerHTML = icon("right");
  $("#newChat").innerHTML = icon("plus");
  $("#attach").innerHTML = icon("photo");
  $("#musicLine").href = MUSIC_PAGE;
  $("#musicIcon").innerHTML = icon("music");
  $("#musicOut").innerHTML = icon("external");
  $("#closeSide").innerHTML = icon("close");
  micButton.innerHTML = icon("mic");
  $("#modes").replaceChildren(
    ...MODE_IDS.map((id) =>
      el("button", {
        type: "button",
        class: "mode",
        "data-mode": id,
        text: MODES[id].name,
      }),
    ),
  );

  loadChat();
  bindEvents();
  bindTema();
  trackChrome();
  renderMode();
  renderStore();
  setPhase("idle");
  if (state.messages.length) {
    for (const message of state.messages)
      chat.upsert(message, { isLast: isLast(message) });
    enterChat(false);
    chat.toBottom();
  }

  // De regreso de Spotify (?code=…): se termina de conectar.
  spotifyWeb
    ?.finishLogin()
    .then((result) => {
      if (result === "connected")
        toast.show("Spotify conectado.", {
          action: "Abrir Panel",
          onAction: () => desk.open(null, "p-panel"),
        });
      else if (result === "denied") toast.show("No diste permiso en Spotify. Puedes intentarlo otra vez desde el Panel.");
    })
    .catch((error) => toast.show(error.message));

  // La página se pinta ya; cada capability se enciende cuando la vista responde.
  const site = isSite();
  if (site) startSite();
  else {
    ready.backend = createBackend({
      onGone(demo) {
        state.backend = demo;
        setPhase(state.phase);
        renderNotice();
        renderAttachButton();
      },
    }).then(useBackend);
    // Guardar archivos (el PDF de una respuesta), si esta vista puede.
    globalThis.window?.claude
      ?.use?.("downloads")
      .then((downloads) => {
        state.downloads = downloads;
        chat.setCanPdf(Boolean(downloads));
        repaintAll();
      })
      .catch(() => {});
    ready.store = createStore(renderStore).then(useStore);
  }
  createVoice(voiceHandlers, { site }).then((voice) => {
    state.voice = voice;
    talk.attach(voice.listen, coarsePointer.matches);
    bindVoicePanel(voice.speech);
    chat.setCanSpeak(Boolean(voice.speech));
    repaintAll();
    if (site && voice.listen?.handsFree)
      handsFree = setupHandsFree({
        talk,
        speech: voice.speech,
        toast,
        skip: (target) => Boolean(target.closest?.("#mic, #keyGate")),
      });
  });
}

function useBackend(backend) {
  state.backend = backend;
  setPhase(state.phase);
  renderNotice();
  renderAttachButton();
  return backend;
}

function useStore(store) {
  state.store = store;
  renderStore();
  return store;
}

// Versión independiente: la IA y la memoria salen del Worker, que pide la
// clave de Jarvis (site.js).
function startSite() {
  const gate = createGate({
    gate: $("#keyGate"),
    form: $("#keyForm"),
    input: $("#keyInput"),
    error: $("#keyError"),
    onUnlock: () => state.store?.retry(),
  });
  ready.backend = Promise.resolve(useBackend(createSiteBackend()));
  ready.store = gate.ready().then(() => useStore(createSiteStore(renderStore)));
}

boot();
