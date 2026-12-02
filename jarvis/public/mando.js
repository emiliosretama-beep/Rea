// El centro de mando dentro de Jarvis: proyectos, ideas, skills y accesos.
// Aquí solo hay datos fijos y funciones puras. Los proyectos y las ideas se
// guardan en store.js; la interfaz está en mandopanel.js. El Worker también
// importa este archivo para validar lo que guarda.

// Estados de un proyecto: la clave se guarda, la etiqueta se muestra.
export const PROJECT_STATUS = {
  "por-confirmar": "Por confirmar",
  idea: "Idea",
  "en-desarrollo": "En desarrollo",
  publicado: "Publicado",
  activo: "Activo",
  estable: "Estable",
  pausado: "Pausado",
};

// Color de la pastilla: "ok" (verde), "warn" (ámbar) o neutro.
export const STATUS_TONE = {
  "en-desarrollo": "warn",
  publicado: "ok",
  activo: "ok",
  estable: "ok",
};

export const PROJECT_GROUPS = {
  juego: "Juegos de ERAGames",
  negocio: "Negocio",
  herramienta: "Herramientas",
  aprendizaje: "Aprender",
};

export const MANDO_LIMITS = {
  projects: 40,
  ideas: 200,
  nameChars: 80,
  summaryChars: 300,
  nextChars: 500,
  ideaChars: 280,
  linkChars: 300,
  noteChars: 120,
};

// Solo enlaces https; cualquier otra cosa se descarta.
export function safeLink(value) {
  const link = String(value ?? "").trim();
  if (!/^https:\/\/[^\s"'<>]+$/i.test(link)) return "";
  return link.length <= MANDO_LIMITS.linkChars ? link : "";
}

// Acepta la clave ("en-desarrollo") o la etiqueta ("En desarrollo").
// Devuelve la clave, o "" si no es un estado conocido.
export function statusKey(value) {
  const plain = String(value ?? "")
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/\s+/g, "-");
  return Object.hasOwn(PROJECT_STATUS, plain) ? plain : "";
}

// Orden del panel: el campo `order` y, a igualdad, el nombre.
export function sortProjects(projects) {
  return [...projects].sort(
    (a, b) => a.order - b.order || a.name.localeCompare(b.name, "es"),
  );
}

// La idea más nueva arriba.
export function sortIdeas(ideas) {
  return [...ideas].sort((a, b) => b.createdAt - a.createdAt);
}

// Prompt para empezar un chat de Claude Code sobre un proyecto.
export function projectPrompt(project) {
  const note = project.note || `memoria/proyectos/${project.id}.md`;
  const next = project.next?.trim();
  return [
    `Lee memoria/inicio.md y ${note}.`,
    `Hoy trabajamos en ${project.name}.`,
    next
      ? `Siguiente paso anotado: ${next}`
      : "No hay siguiente paso anotado: pregúntame el estado real antes de empezar.",
    "Antes de tocar nada, dime tu plan en pocas líneas.",
  ].join(" ");
}

// Skills de Emilio con un prompt listo para pegar en Claude Code.
// `branch`: la skill vive en esa rama del repo y no en master.
export const SKILLS = [
  {
    group: "Juegos",
    items: [
      {
        name: "eragames-dev",
        when: "Mecánicas, físicas, controles táctiles, publicar en itch.io",
        prompt:
          "Usa la skill eragames-dev. Lee memoria/inicio.md y memoria/proyectos/[juego].md. Quiero: [describe la mecánica, nivel o cambio]. Pruébalo en táctil y a 360 px, y dime qué probar en mi iPad.",
      },
      {
        name: "debug-sistematico",
        when: "Algo falla, va lento o «antes funcionaba»",
        prompt:
          "Usa la skill debug-sistematico. En [proyecto] pasa esto: [describe el fallo, cuándo ocurre y en qué dispositivo]. Busca la causa raíz antes de proponer el arreglo.",
      },
      {
        name: "auditoria-videojuego",
        when: "Revisión exigente antes de publicar",
        prompt:
          "Usa la skill auditoria-videojuego con [juego]. Quiero la calificación, los bugs y un plan priorizado antes de publicar en itch.io.",
      },
    ],
  },
  {
    group: "Webs y negocio",
    items: [
      {
        name: "web-pro-empresas",
        when: "Web para un negocio o cambios de diseño",
        prompt:
          "Usa la skill web-pro-empresas. Necesito una web para [negocio] en [ciudad]. Vende [qué] a [quién]. Acción principal: [WhatsApp, llamar, reservar]. Hazme las preguntas indispensables primero.",
      },
      {
        name: "logo-pro",
        when: "Logo y manual de marca",
        prompt:
          "Usa la skill logo-pro. Logo para [negocio], giro [giro]. Estilo que le gusta: [describe o pega 2 referencias].",
      },
      {
        name: "mockups-pro",
        when: "Tu web o juego dentro de un iPhone",
        prompt:
          "Usa la skill mockups-pro. Haz un mockup de [web o juego] dentro de un iPhone y un iPad, y un antes y después para presentárselo a [cliente].",
      },
      {
        name: "seo-web",
        branch: "claude/relaxed-albattani-zybtxk",
        when: "Que salga en Google y se vea bien al compartir",
        prompt: "Revisa el SEO de [página o link] y arréglalo.",
      },
      {
        name: "radar-oportunidades-ia",
        when: "Qué productos con IA pide la gente ahora",
        prompt:
          "Usa la skill radar-oportunidades-ia. Dame el radar de esta semana, pensando en lo que ya sé hacer: juegos de navegador y webs para negocios.",
      },
      {
        name: "marketing-psychology",
        branch: "claude/bold-heisenberg-vdm4qe",
        when: "Persuasión honesta para vender",
        prompt:
          "Quiero vender [producto] a [quién]. ¿Qué principios aplico y cuáles serían deshonestos?",
      },
    ],
  },
  {
    group: "Contenido",
    items: [
      {
        name: "videos-verticales-ia",
        when: "Reels, TikToks y Shorts",
        prompt:
          "Usa la skill videos-verticales-ia. Quiero un reel de [tema] para [ERAGames o ERA Studio], de [duración] segundos.",
      },
      {
        name: "reels-explicativos-3d",
        when: "Reel 3D explicativo o cinematográfico",
        prompt:
          "Usa la skill reels-explicativos-3d. Hazme un reel de por qué [pregunta curiosa], estilo [explicativo o escritorio cinematográfico].",
      },
      {
        name: "animacion",
        branch: "claude/tender-allen-ybmj33",
        when: "Monitos, 3D, kurzgesagt, lecciones en video",
        prompt: "Estilo [monitos, 3D, mapa…]. Tema o guion: [pégalo aquí].",
      },
    ],
  },
  {
    group: "Calidad de interfaz",
    items: [
      {
        name: "auditoria-botones",
        branch: "claude/relaxed-albattani-zybtxk",
        when: "Botones que no hacen nada o fallan en iPhone",
        prompt:
          "Recorre todos los botones de [app o juego] y dime cuáles fallan.",
      },
      {
        name: "pulido-interfaz",
        branch: "claude/relaxed-albattani-zybtxk",
        when: "Que se sienta profesional, no genérico",
        prompt: "Haz un pase de pulido a [pantalla, HUD o página].",
      },
    ],
  },
  {
    group: "Investigar y aprender",
    items: [
      {
        name: "agent-reach-pro",
        when: "Leer Reddit, YouTube, GitHub, itch.io",
        prompt:
          "Usa la skill agent-reach-pro. Investiga qué opina la gente de [juego, idea o competencia] en Reddit y YouTube, con fuentes.",
      },
      {
        name: "skills-scout",
        when: "Buscar skills nuevas y revisar si son seguras",
        prompt:
          "Usa la skill skills-scout. Busca una skill para [qué necesito] y dime si es segura antes de instalarla.",
      },
      {
        name: "teach",
        branch: "claude/bold-heisenberg-vdm4qe",
        when: "Aprender un tema en varias sesiones",
        prompt: "/teach [tema que quiero aprender]",
      },
    ],
  },
  {
    group: "Memoria",
    items: [
      {
        name: "relevo",
        when: "Guardar la sesión y dejar el siguiente paso",
        prompt:
          "Relevo: guarda la sesión en la memoria y déjame el prompt para el próximo chat.",
      },
      {
        name: "qué quedó pendiente",
        when: "Leer la memoria sin escribir nada",
        prompt:
          "Lee memoria/inicio.md y las últimas sesiones. ¿Qué quedó pendiente en cada proyecto?",
      },
      {
        name: "sincronizar con ERA",
        when: "Pasar lo que cambiaste en ERA a las notas",
        prompt:
          "Lee los proyectos e ideas de ERA (la app, antes Jarvis) con ArtifactData (colecciones data/users/me/jarvis/proyectos y data/users/me/jarvis/ideas) y actualiza memoria/ para que coincidan. Pregúntame si algo choca.",
      },
    ],
  },
];

// Las skills que viven en una rama llevan una nota para traerlas.
export function skillPrompt(skill) {
  if (!skill.branch) return skill.prompt;
  return `Usa la skill ${skill.name} (está en la rama ${skill.branch}; si no aparece, trae su carpeta .claude/skills/${skill.name} de esa rama). ${skill.prompt}`;
}

// Una línea por skill para que Jarvis sepa cuál recomendar.
export function skillHints() {
  return SKILLS.flatMap((group) => group.items)
    .filter((skill) => !skill.name.includes(" "))
    .map((skill) => `${skill.name} (${skill.when.toLowerCase()})`)
    .join("; ");
}

export const SHORTCUTS = [
  {
    title: "Centro de mando (panel anterior)",
    detail: "La versión sin chat",
    href: "https://claude.ai/artifact/TopPoZ65n6zvPYW8LdCuBN",
  },
  {
    title: "ERA Studio online",
    detail: "Tu constructor de webs",
    href: "https://claude.ai/artifact/Rmc1e7R2W8YoAvtNt3BGR7",
  },
  {
    title: "ERA Factory",
    detail: "Fábrica de canales (versión estable)",
    href: "https://claude.ai/artifact/BsRfL98pX2iei5NMYQH5km",
  },
  {
    title: "itch.io de ERAGames",
    detail: "eragames.itch.io (confírmalo)",
    href: "https://eragames.itch.io",
  },
  {
    title: "Panel de itch.io",
    detail: "Subir versiones y ver estadísticas",
    href: "https://itch.io/dashboard",
  },
  {
    title: "Claude Code",
    detail: "Abrir un chat nuevo en la nube",
    href: "https://claude.ai/code",
  },
  {
    title: "Memoria en GitHub",
    detail: "memoria/ en el repo rea (público)",
    href: "https://github.com/emiliosretama-beep/rea/tree/claude/beautiful-ptolemy-whcwyl/memoria",
  },
];
