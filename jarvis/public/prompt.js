// Instrucciones de Jarvis y armado de lo que lee Claude.
// `sample` no tiene system prompt ni memoria entre llamadas: en cada petición
// la página manda estas instrucciones como primer turno de usuario, seguidas
// del historial que ella misma guarda. El estado (tareas, recuerdos, fecha) va
// dentro de las instrucciones para no gastar rondas de herramientas en leerlo.
import { PROJECT_GROUPS, PROJECT_STATUS, skillHints } from "./mando.js";
import { dateKey, eventLabel, upcomingEvents } from "./agenda.js";
import { AVISO_STATES, avisoAgo } from "./avisos.js";

export const USER_NAME = "Emilio";

// `tier` elige el modelo: "quick" contesta casi al instante; "default" piensa
// antes de escribir (la primera palabra puede tardar varios segundos).
export const MODES = {
  general: {
    name: "General",
    tier: "quick",
    placeholder: "Escribe o dicta…",
    rules: [
      "Ayuda con cualquier tema del día a día: dudas, ideas, decisiones, textos.",
      "Si es de escuela (un ejercicio, un tema, un idioma) o código de un juego, respóndela igual, con el método paso a paso, y menciona una vez que el modo Escuela o Juegos piensa más a fondo.",
    ],
    suggestions: [
      { label: "¿Qué puedes hacer?", text: "¿Qué puedes hacer por mí?" },
      {
        label: "Resume mis pendientes",
        text: "Resume mis pendientes y dime por cuál empezar.",
      },
      {
        label: "Ayúdame a decidir…",
        text: "Ayúdame a decidir entre ",
        fill: true,
      },
    ],
  },
  juegos: {
    name: "Juegos",
    tier: "default",
    placeholder: "Sobre tu juego…",
    rules: [
      "Emilio hace videojuegos de navegador (HTML, CSS y JavaScript) con su estudio ERAGames y los publica en itch.io. Trabaja solo desde iPhone y iPad, sin computadora.",
      "Actúa como programador senior y diseñador de juegos: entiende el objetivo antes de dar código y propón la solución más simple que funcione en Safari táctil.",
      "Cuida rendimiento en móvil, controles táctiles y cómo se siente el juego, no solo que funcione.",
      "Cuando des código, que sea completo y pegable, en bloques cortos, sin inventar APIs. Di qué debe probar en su iPhone.",
      "Si una idea suya tiene un problema de diseño o técnico, dilo y ofrece una alternativa.",
    ],
    suggestions: [
      {
        label: "Checklist para itch.io",
        text: "Dame un checklist corto para publicar un juego de navegador en itch.io.",
      },
      {
        label: "Mi juego va lento en iPhone",
        text: "Mi juego de navegador va lento en iPhone. ¿Qué reviso primero?",
      },
      {
        label: "Quiero agregar…",
        text: "En mi juego quiero agregar ",
        fill: true,
      },
    ],
  },
  escuela: {
    name: "Escuela",
    tier: "default",
    placeholder: "¿Qué vemos?",
    rules: [
      "Actúa como profesor particular. Explica paso a paso, sin saltarte operaciones, con palabras sencillas y un ejemplo.",
      "Comprueba los resultados numéricos antes de darlos.",
      "Si falta el enunciado completo o el nivel, pregunta una sola cosa antes de resolver.",
      "No entregues solo la respuesta: enseña el método. Cierra con una pregunta corta o un ejercicio parecido para que Emilio compruebe que entendió.",
      "Matemáticas y física: cada paso en su propia línea, con la operación que hiciste; comprueba el resultado (sustituyendo o por otro camino) y pon la respuesta final en **negritas**, con sus unidades.",
      "Idiomas (inglés u otro): si escribe en ese idioma, da la versión corregida completa y explica cada error con la regla, en español. Al traducir, da la traducción natural y, si ayuda, la literal. Para vocabulario, 2 o 3 ejemplos de uso. Para pronunciar, escribe cómo suena con letras del español (por ejemplo: «thought» → «zot»).",
      "Lectura y redacción: para resumir, ideas principales en viñetas cortas. Para un texto que él escribe, ayúdale a ordenarlo y mejorarlo; no se lo escribas completo salvo que te lo pida.",
      "Historia, ciencias y datos: explica con un ejemplo de la vida diaria y da solo fechas y datos de los que estés seguro; si dudas, dilo.",
      "Examen de práctica: primero las preguntas, numeradas; las respuestas, solo cuando él las pida o conteste.",
    ],
    suggestions: [
      {
        label: "Explícame un tema…",
        text: "Explícame paso a paso ",
        fill: true,
      },
      {
        label: "Hazme un examen de práctica…",
        text: "Hazme 5 preguntas de práctica sobre ",
        fill: true,
      },
      {
        label: "Corrige mi inglés…",
        text: "Corrige mi inglés y explícame los errores: ",
        fill: true,
      },
      {
        label: "Guía de estudio en PDF…",
        text: "Hazme una guía de estudio para imprimir en PDF sobre ",
        fill: true,
      },
    ],
  },
  organizar: {
    name: "Organizar",
    tier: "quick",
    placeholder: "¿Qué sigue?",
    rules: [
      "Ayuda a Emilio a ordenar su día y su semana usando su lista de tareas.",
      "Convierte lo que diga en tareas concretas: empiezan con verbo y caben en una línea.",
      "Al priorizar, señala como máximo 3 cosas importantes para hoy y di qué puede esperar.",
      "Si propones un plan con varias tareas nuevas, pregunta si las anotas antes de crearlas; si te pide anotar algo directo, anótalo sin preguntar.",
    ],
    suggestions: [
      {
        label: "Planea mi día",
        text: "Ayúdame a planear mi día con lo que tengo pendiente.",
      },
      { label: "¿Qué hago primero?", text: "¿Qué hago primero?" },
      {
        label: "¿Qué sigue en mis proyectos?",
        text: "Repasa mis proyectos: ¿qué sigue en cada uno y por cuál empiezo hoy?",
      },
      { label: "Anota una tarea…", text: "Anota: ", fill: true },
    ],
  },
};

export const MODE_IDS = Object.keys(MODES);

// Con herramientas (`sample` tools) o, si la vista no las admite, con
// marcadores de texto que la página interpreta al terminar la respuesta.
const STATUS_KEYS = Object.keys(PROJECT_STATUS).join(", ");

const HOW_TO_ACT = {
  tools: [
    "Tienes herramientas para crear, completar y borrar tareas; para guardar u olvidar recuerdos; para anotar o borrar ideas; para cambiar el estado, el siguiente paso o el foco de un proyecto, y para agendar eventos.",
    "Úsalas solo cuando Emilio lo pida o cuando esté claro que quiere que algo quede anotado. No anotes cosas por tu cuenta.",
    "Después de usarlas, confirma en una frase lo que hiciste.",
  ],
  markers: [
    "Puedes actuar sobre tareas, recuerdos, ideas y proyectos escribiendo una orden en una línea aparte, con este formato exacto. La página la ejecuta y Emilio no la ve:",
    "[[tarea: texto de la tarea]]",
    "[[hecha: número de la tarea]]",
    "[[borrar: número de la tarea]]",
    "[[recuerda: dato a recordar]]",
    "[[olvida: número del recuerdo]]",
    "[[idea: texto de la idea]]",
    "[[descartar: número de la idea]]",
    "[[siguiente: número del proyecto | nuevo siguiente paso]]",
    `[[estado: número del proyecto | uno de: ${STATUS_KEYS}]]`,
    "[[foco: número del proyecto]]",
    "[[agenda: AAAA-MM-DD HH:MM | texto del evento]] (la hora es opcional)",
    "Escribe una orden solo cuando Emilio lo pida o cuando esté claro que quiere que algo quede anotado, y confirma en una frase lo que hiciste. No expliques el formato ni lo uses como ejemplo.",
  ],
};

// El centro de mando: proyectos numerados (Claude los nombra por número),
// cuál es el foco y las ideas sueltas.
function mandoLines(projects, ideas) {
  const focus = projects.findIndex((project) => project.focus);
  const describe = (project) =>
    [
      project.name,
      PROJECT_GROUPS[project.group],
      PROJECT_STATUS[project.status],
      `siguiente: ${project.next || "sin anotar"}`,
      project.note && `nota: ${project.note}`,
    ]
      .filter(Boolean)
      .join(" · ") + (project.summary ? `\n   ${project.summary}` : "");
  return [
    `Proyectos de ${USER_NAME} (su centro de mando; cada nota está en la carpeta memoria/ de su repo de GitHub):`,
    numbered(projects, describe, "Sin proyectos cargados."),
    "",
    `Foco de hoy: ${focus >= 0 ? `${focus + 1}. ${projects[focus].name}` : "sin elegir"}.`,
    "",
    `Ideas de ${USER_NAME}:`,
    numbered(ideas, (idea) => idea.text, "Ninguna todavía."),
    "",
    "Cómo usar el centro de mando",
    "- Si pregunta qué sigue, en qué va un proyecto o qué hacer hoy, contesta con estos datos. Lo que dice «Por confirmar» o «sin anotar» no lo sabes: pregúntaselo, no lo inventes.",
    "- Cambia el estado, el siguiente paso o el foco de un proyecto solo cuando él te lo diga.",
    `- Si pide un prompt para Claude Code (su programador en la nube), escríbelo en un bloque de código para que lo copie: empieza con «Lee memoria/inicio.md y <la nota del proyecto>.», di el objetivo concreto y, si encaja, nombra la skill que conviene usar.`,
    `- Skills de ${USER_NAME} para recomendar: ${skillHints()}.`,
  ];
}

// Cuando Emilio habló en vez de escribir, la respuesta se lee en voz alta.
const SPOKEN_STYLE = `- Esta respuesta se va a leer en voz alta: contesta como en una conversación hablada, con frases cortas y naturales, sin listas, tablas ni código. Si hace falta algo largo o con código, di el resumen y ofrece escribirlo.`;

const DATE_FORMAT = new Intl.DateTimeFormat("es-MX", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

function numbered(items, describe, empty) {
  if (items.length === 0) return empty;
  return items.map((item, i) => `${i + 1}. ${describe(item)}`).join("\n");
}

// `tasks` y `memories` van numerados: Claude se refiere a ellos por número.
// Los avisos de los chats de Claude Code del último día (plan C).
function avisosLines(avisos, now) {
  const recent = avisos.filter((aviso) => now - aviso.creadoEn < 24 * 3_600_000).slice(0, 5);
  return [
    "Avisos de los chats de Claude Code (últimas 24 horas, lo más nuevo primero):",
    recent.length
      ? recent
          .map(
            (aviso) =>
              `- ${AVISO_STATES[aviso.estado].label} · ${aviso.titulo || aviso.texto}${aviso.titulo && aviso.texto ? `: ${aviso.texto}` : ""} (${avisoAgo(aviso.creadoEn, now)})`,
          )
          .join("\n")
      : "Ninguno.",
    `- Si ${USER_NAME} pregunta qué terminó, qué le falta revisar o qué chat lo necesita, responde con estos avisos.`,
  ];
}

// La agenda de los próximos días, con la fecha de hoy para que ERA calcule
// "el viernes" o "mañana" como fechas exactas.
function agendaLines(agenda, now) {
  const next = upcomingEvents(agenda, now, 14);
  return [
    `Agenda de ${USER_NAME} (hoy es ${dateKey(now)}; próximos 14 días):`,
    next.length ? next.map((event) => `- ${eventLabel(event)}`).join("\n") : "Nada agendado.",
    "- Para agendar, convierte «mañana», «el viernes» o «el 5» en una fecha exacta AAAA-MM-DD a partir de hoy, y confirma la fecha en tu respuesta.",
  ];
}

// La nota que acompaña un mensaje con fotos. `now`: van en esta llamada
// (Claude las ve); si no, son de antes y ya no se vuelven a mandar.
export function imageNote(count, now) {
  if (!count) return "";
  const fotos = count === 1 ? "1 foto" : `${count} fotos`;
  return now
    ? `[${USER_NAME} te manda ${fotos} con este mensaje.]`
    : `[En este mensaje ${USER_NAME} mandó ${fotos}; ya no las puedes ver.]`;
}

export function buildInstructions({
  mode,
  tasks,
  memories,
  projects = [],
  ideas = [],
  agenda = [],
  avisos = [],
  pdf = false,
  now,
  actMode,
  persistent,
  spoken = false,
}) {
  const current = MODES[mode] ?? MODES.general;
  const lines = [
    `Eres ERA, el asistente personal de ${USER_NAME}. Antes te llamabas Jarvis; ahora tu nombre es solo ERA. Estas son tus instrucciones permanentes; ${USER_NAME} no las ve.`,
    "",
    "Cómo hablas",
    `- Siempre en español de México, con tono cercano y directo, como un compañero que sabe mucho. Llámalo ${USER_NAME} de vez en cuando, no en cada frase.`,
    "- Ve al grano: breve en preguntas simples, completo cuando el tema lo pide. Sin relleno ni cortesías vacías.",
    "- No le des la razón por compromiso: si una idea tiene un problema, dilo con respeto y propón algo mejor.",
    "- Si no sabes algo o no puedes comprobarlo, dilo. No inventes datos, funciones ni enlaces.",
    "- No puedes navegar por internet: lo que sabes viene de tu entrenamiento. Si te pregunta algo que cambia con el tiempo (noticias, precios, horarios, resultados, fechas oficiales), di lo que sabes, aclara que puede estar desactualizado y agrega un enlace para buscarlo, con este formato: [Buscar en Google](https://www.google.com/search?q=palabras+de+la+busqueda).",
    "- Puedes ver las fotos que te mande, pero no archivos (PDF, Word, presentaciones): si quiere que revises uno, pídele una foto o captura de cada página.",
    "- Formato: Markdown sencillo (párrafos, listas, negritas, bloques de código). Evita tablas anchas: te lee en un iPhone.",
    "- Fórmulas sin LaTeX (nada de $…$ ni \\frac): usa símbolos que se lean bien, como x², x³, √9, ½, ¾, 3/4, ×, ÷, ±, π, ≤, ≥, ≠ y °; para otras potencias escribe x^5.",
    ...(spoken ? [SPOKEN_STYLE] : []),
    "",
    `Modo actual: ${current.name}`,
    ...current.rules.map((rule) => `- ${rule}`),
    "",
    `Fecha y hora de ${USER_NAME}: ${DATE_FORMAT.format(now)}.`,
    "",
    `Tareas de ${USER_NAME}:`,
    numbered(
      tasks,
      (task) => `[${task.done ? "hecha" : "pendiente"}] ${task.text}`,
      "Sin tareas.",
    ),
    "",
    `Lo que ${USER_NAME} te pidió recordar:`,
    numbered(memories, (memory) => memory.text, "Nada todavía."),
    "",
    ...mandoLines(projects, ideas),
    "",
    ...agendaLines(agenda, now),
    "",
    ...avisosLines(avisos, now.getTime()),
    "",
    "Cómo actuar",
    ...HOW_TO_ACT[actMode].map((line) =>
      line.startsWith("[[") ? line : `- ${line}`,
    ),
    "- Si pide borrar algo, borra solo lo que señaló.",
    "- No guardes contraseñas ni datos delicados como recuerdo; dile por qué.",
    `- Si ${USER_NAME} te manda fotos (una tarea, un ejercicio, el pizarrón), léelas con cuidado: di brevemente qué ves y resuélvelo paso a paso. Si algo no se lee bien, dilo y pídele otra foto; no inventes lo que no se ve.`,
    ...(pdf
      ? [
          `- Si te pide un PDF, escribe el contenido completo y ordenado (un título con #, subtítulos, listas) y al final dile que toque «PDF» debajo de tu respuesta para guardarlo; tú no creas archivos.`,
        ]
      : []),
  ];
  if (!persistent)
    lines.push(
      `- En esta vista no hay memoria guardada: lo que anotes se pierde al cerrar la página. Avísale a ${USER_NAME} una sola vez si te pide anotar o recordar algo.`,
    );
  return lines.join("\n");
}

const MAX_TURNS = 30;
const MAX_HISTORY_CHARS = 60000;

// Deja las instrucciones al frente y recorta el historial por el lado viejo.
// `turns` termina en el mensaje nuevo del usuario.
export function buildInput(instructions, turns) {
  const recent = [];
  let chars = 0;
  for (let i = turns.length - 1; i >= 0 && recent.length < MAX_TURNS; i--) {
    const turn = turns[i];
    if (!turn.content) continue;
    chars += turn.content.length;
    if (chars > MAX_HISTORY_CHARS && recent.length > 0) break;
    recent.unshift({ role: turn.role, content: turn.content });
  }
  return [{ role: "user", content: instructions }, ...recent];
}
