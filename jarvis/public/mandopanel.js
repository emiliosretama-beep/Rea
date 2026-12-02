// Panel Mando: el centro de mando de Emilio dentro de Jarvis. Proyectos con
// su estado y siguiente paso, el foco del día, ideas, skills que copian un
// prompt para Claude Code y accesos rápidos. Los datos salen del almacén
// (store.js); este archivo solo pinta y llama a `save`.
import {
  PROJECT_GROUPS,
  PROJECT_STATUS,
  SHORTCUTS,
  SKILLS,
  STATUS_TONE,
  projectPrompt,
  skillPrompt,
} from "./mando.js";
import { $, copyText, el, icon } from "./ui.js";

const MANDO_NOTES = {
  loading: "Cargando…",
  session: "En esta vista no se guardan proyectos ni ideas.",
  noProjects:
    "Todavía no hay proyectos. Pídele a Claude Code: «carga mis proyectos de memoria/ en Jarvis».",
  noIdeas: "Sin ideas. Escribe una arriba o dile a Jarvis «anota la idea…».",
  noFocus: "Toca la estrella de un proyecto para elegir el foco de hoy.",
};

const IDEA_DATE = new Intl.DateTimeFormat("es-MX", {
  day: "numeric",
  month: "short",
});

function statusPill(status) {
  const tone = STATUS_TONE[status];
  return el("span", {
    class: tone ? `pill pill--${tone}` : "pill",
    text: PROJECT_STATUS[status] ?? PROJECT_STATUS["por-confirmar"],
  });
}

function projectRow(project, { writable, editing }) {
  const star = el("button", {
    type: "button",
    class: "proj-icon proj-star",
    "data-act": "focus",
    "aria-pressed": String(project.focus),
    "aria-label": project.focus
      ? `Quitar el foco de ${project.name}`
      : `Elegir ${project.name} como foco de hoy`,
    disabled: !writable,
    html: icon(project.focus ? "starFull" : "star"),
  });
  const actions = el(
    "div",
    { class: "proj-actions" },
    el("button", { type: "button", "data-act": "prompt", text: "Copiar prompt" }),
    el("button", { type: "button", "data-act": "ask", text: "Preguntar" }),
    project.link
      ? el("a", {
          href: project.link,
          target: "_blank",
          rel: "noopener",
          text: "Abrir",
        })
      : null,
  );
  const edit = writable
    ? el("button", {
        type: "button",
        class: "proj-icon",
        "data-act": "edit",
        "aria-expanded": String(editing),
        "aria-label": editing
          ? `Cerrar la edición de ${project.name}`
          : `Editar ${project.name}`,
        html: icon(editing ? "close" : "edit"),
      })
    : null;
  return el(
    "li",
    {
      class: project.focus ? "proj proj--focus" : "proj",
      "data-id": project.id,
    },
    el(
      "div",
      { class: "proj-head" },
      el(
        "div",
        { class: "proj-title" },
        el("strong", { text: project.name }),
        statusPill(project.status),
      ),
      el("div", { class: "proj-tools" }, edit, star),
    ),
    project.summary
      ? el("p", { class: "proj-summary", text: project.summary })
      : null,
    el(
      "p",
      { class: "proj-next" },
      el("span", { text: "Siguiente paso" }),
      document.createTextNode(project.next || "Sin anotar todavía."),
    ),
    actions,
  );
}

function ideaRow(idea) {
  return el(
    "li",
    { class: "row", "data-id": idea.id },
    el(
      "div",
      { class: "row-main idea-main" },
      el("span", { text: idea.text }),
      el("small", {
        text: idea.createdAt ? IDEA_DATE.format(idea.createdAt) : "",
      }),
      el("button", {
        type: "button",
        class: "idea-ask",
        "data-act": "ask",
        text: "Evaluar con Jarvis",
      }),
    ),
    el("button", {
      type: "button",
      class: "row-del",
      "data-del": true,
      "aria-label": `Borrar idea: ${idea.text}`,
      html: icon("close"),
    }),
  );
}

// `save(change)`: ejecuta un cambio sobre el almacén; null si falló (ya avisó).
// `ask(text)`: manda un mensaje a Jarvis. `close()`: cierra la hoja en teléfono.
export function createMandoPanel({ save, toast, ask, close }) {
  let store = null;
  let editingId = null;
  let editor = null; // el formulario abierto: se conserva entre repintados

  const projectById = (id) => store?.projects.find((item) => item.id === id);
  const ideaById = (id) => store?.ideas.find((item) => item.id === id);

  // El portapapeles solo responde dentro del toque; si se niega, el texto
  // queda a la vista y seleccionado para copiarlo a mano.
  async function copyOut(text) {
    if (await copyText(text)) {
      toast.show("Prompt copiado. Pégalo en Claude Code.");
      return;
    }
    const area = $("#copyArea");
    area.value = text;
    $("#copyBox").hidden = false;
    $("#copyBox").scrollIntoView({ block: "nearest" });
    area.focus();
    area.select();
  }

  function askAbout(text) {
    close();
    ask(text);
  }

  function buildEditor(project) {
    const status = el("select", { id: "edStatus" });
    for (const [key, label] of Object.entries(PROJECT_STATUS))
      status.append(
        el("option", { value: key, text: label, selected: key === project.status }),
      );
    const next = el("textarea", { id: "edNext", rows: "3", maxlength: "500" });
    next.value = project.next;
    const link = el("input", {
      id: "edLink",
      type: "url",
      inputmode: "url",
      placeholder: "https://…",
      maxlength: "300",
    });
    link.value = project.link;
    const submit = el("button", { type: "submit", class: "btn-era", text: "Guardar" });
    const cancel = el("button", { type: "button", "data-act": "cancel", text: "Cancelar" });
    const form = el(
      "form",
      { class: "proj-edit", autocomplete: "off" },
      el("label", { for: "edStatus", text: "Estado" }),
      status,
      el("label", { for: "edNext", text: "Siguiente paso" }),
      next,
      el("label", { for: "edLink", text: "Link (itch.io, artifact…)" }),
      link,
      el("div", { class: "proj-edit-actions" }, submit, cancel),
    );
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      submit.disabled = true;
      const saved = await save((current) =>
        current.updateProject(project.id, {
          status: status.value,
          next: next.value,
          link: link.value,
        }),
      );
      submit.disabled = false;
      if (!saved) return;
      stopEditing();
      toast.show(`${project.name}: guardado`);
    });
    cancel.addEventListener("click", stopEditing);
    return form;
  }

  function stopEditing() {
    const id = editingId;
    editingId = null;
    editor = null;
    render(store);
    $(`#projectList [data-id="${CSS.escape(id ?? "")}"] [data-act="edit"]`)?.focus();
  }

  function onProjectClick(event) {
    const button = event.target.closest("[data-act]");
    const row = button?.closest("[data-id]");
    const project = row && projectById(row.dataset.id);
    if (!project || button.closest(".proj-edit")) return;
    const act = button.dataset.act;
    if (act === "prompt") copyOut(projectPrompt(project));
    else if (act === "ask")
      askAbout(
        `¿Qué sigue en ${project.name}? Dame el siguiente paso concreto y, si conviene, el prompt para Claude Code.`,
      );
    else if (act === "focus")
      save((current) => current.setFocus(project.focus ? null : project.id));
    else if (act === "edit") {
      if (editingId === project.id) return stopEditing();
      editingId = project.id;
      editor = buildEditor(project);
      render(store);
      $("#edStatus")?.focus();
    }
  }

  function onIdeaClick(event) {
    const row = event.target.closest(".row");
    const idea = row && ideaById(row.dataset.id);
    if (!idea) return;
    if (event.target.closest("[data-act='ask']"))
      askAbout(
        `Evalúa esta idea con honestidad (demanda, competencia, esfuerzo y un primer experimento de menos de un día): ${idea.text}`,
      );
    else if (event.target.closest("[data-del]")) removeIdea(idea);
  }

  async function removeIdea(idea) {
    const removed = await save((current) => current.removeIdea(idea.id));
    if (removed)
      toast.show("Idea borrada", {
        action: "Deshacer",
        onAction: () => save((current) => current.restoreIdea(removed)),
      });
  }

  function renderFocus(projects) {
    const focus = projects.find((project) => project.focus);
    const card = $("#focusCard");
    // Sin proyectos no hay estrellas que tocar: la tarjeta sobra.
    card.hidden = projects.length === 0;
    if (!focus) {
      card.replaceChildren(
        el("p", { class: "focus-empty", text: MANDO_NOTES.noFocus }),
      );
      return;
    }
    card.replaceChildren(
      el("span", { class: "focus-label", text: "Foco de hoy" }),
      el("strong", { class: "focus-name", text: focus.name }),
      el("p", {
        class: "focus-next",
        text: focus.next || "Sin siguiente paso anotado.",
      }),
      el("button", {
        type: "button",
        class: "btn-era",
        "data-id": focus.id,
        id: "focusPrompt",
        text: "Copiar prompt para empezar",
      }),
    );
  }

  function renderProjects(projects, writable) {
    const list = $("#projectList");
    if (editingId && !projectById(editingId)) {
      editingId = null;
      editor = null;
    }
    const waiting = !store || (store.sync === "loading" && !projects.length);
    if (!projects.length) {
      let note = MANDO_NOTES.noProjects;
      if (waiting) note = MANDO_NOTES.loading;
      else if (!store.persistent) note = MANDO_NOTES.session;
      list.replaceChildren(el("li", { class: "empty", text: note }));
      return;
    }
    const groups = Object.keys(PROJECT_GROUPS);
    const groupOf = (project) =>
      groups.includes(project.group) ? project.group : "";
    const rows = [];
    for (const group of [...groups, ""]) {
      const members = projects.filter((project) => groupOf(project) === group);
      if (!members.length) continue;
      rows.push(
        el("li", { class: "proj-group", text: PROJECT_GROUPS[group] ?? "Otros" }),
      );
      for (const project of members) {
        const editing = project.id === editingId;
        const row = projectRow(project, { writable, editing });
        if (editing && editor) row.append(editor);
        rows.push(row);
      }
    }
    list.replaceChildren(...rows);
  }

  function renderIdeas(ideas) {
    const list = $("#ideaList");
    const waiting = !store || (store.sync === "loading" && !ideas.length);
    if (!ideas.length) {
      let note = MANDO_NOTES.noIdeas;
      if (waiting) note = MANDO_NOTES.loading;
      else if (!store.persistent) note = MANDO_NOTES.session;
      list.replaceChildren(el("li", { class: "empty", text: note }));
      return;
    }
    list.replaceChildren(...ideas.map(ideaRow));
  }

  function render(next) {
    store = next;
    const projects = store?.projects ?? [];
    const ideas = store?.ideas ?? [];
    const writable = Boolean(store?.persistent);
    $("#mandoTotal").textContent = [
      projects.length &&
        `${projects.length} ${projects.length === 1 ? "proyecto" : "proyectos"}`,
      ideas.length && `${ideas.length} ${ideas.length === 1 ? "idea" : "ideas"}`,
    ]
      .filter(Boolean)
      .join(" · ");
    renderFocus(projects);
    renderProjects(projects, writable);
    renderIdeas(ideas);
    $("#ideaInput").disabled = !store;
  }

  // Skills y accesos no cambian: se pintan una vez.
  function renderStatic() {
    $("#skillList").replaceChildren(
      ...SKILLS.map((group) =>
        el(
          "div",
          { class: "skill-group" },
          el("p", { class: "skill-group-name", text: group.group }),
          ...group.items.map((skill) => {
            const button = el(
              "button",
              { type: "button", class: "skill" },
              el("b", { text: skill.name }),
              skill.branch
                ? el("em", { class: "skill-branch", text: "en rama" })
                : null,
              el("span", { text: skill.when }),
            );
            button.addEventListener("click", () => copyOut(skillPrompt(skill)));
            return button;
          }),
        ),
      ),
    );
    $("#shortcutList").replaceChildren(
      ...SHORTCUTS.map((item) =>
        el(
          "li",
          {},
          el(
            "a",
            { href: item.href, target: "_blank", rel: "noopener" },
            el("b", { text: item.title }),
            el("span", { text: item.detail }),
          ),
        ),
      ),
    );
  }

  $("#projectList").addEventListener("click", onProjectClick);
  $("#ideaList").addEventListener("click", onIdeaClick);
  $("#focusCard").addEventListener("click", (event) => {
    const button = event.target.closest("#focusPrompt");
    const project = button && projectById(button.dataset.id);
    if (project) copyOut(projectPrompt(project));
  });
  $("#copyClose").addEventListener("click", () => {
    $("#copyBox").hidden = true;
  });
  $("#ideaForm").addEventListener("submit", async (event) => {
    event.preventDefault();
    const input = $("#ideaInput");
    const value = input.value;
    if (!value.trim()) return;
    input.value = "";
    input.focus();
    const idea = await save((current) => current.addIdea(value));
    if (!idea && !input.value) input.value = value;
  });
  renderStatic();

  return { render };
}
