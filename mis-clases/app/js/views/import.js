import * as db from '../db.js';
import { h, icon, fmtDuration, fmtBytes, fmtShortDate, fmtDate, fmtTime, toast } from '../ui.js';
import { capitalize } from './home.js';
import { inspectFile, importFile } from '../importer.js';
import { isActive } from '../session.js';

const ACCEPT = 'audio/*,video/mp4,video/quicktime,.m4a,.mp4,.mov,.mp3,.wav,.webm,.ogg,.flac';

const pad = (n) => String(n).padStart(2, '0');
function toLocalInput(ms) {
  const d = new Date(ms);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
const plausible = (ms) => ms && ms > Date.UTC(2005, 0, 1) && ms < Date.now() + 86_400_000;

export async function render(params) {
  const root = h('div', { class: 'page' });
  const subjects = (await db.getAll('subjects')).sort((a, b) => a.name.localeCompare(b.name, 'es'));

  if (!subjects.length) {
    root.append(
      h('h1', { class: 'page-title' }, 'Importar audio'),
      h('div', { class: 'empty' },
        h('p', {}, 'Primero crea la materia a la que pertenece la clase.'),
        h('a', { class: 'btn btn-primary btn-lg', href: '#/materias' }, icon('plus'), 'Crear materia')));
    return root;
  }

  const fileInput = h('input', { type: 'file', accept: ACCEPT, id: 'import-file', class: 'visually-hidden', onchange: () => onFile() });
  const status = h('div', { id: 'import-status' });

  root.append(
    h('a', { class: 'back', href: '#/grabar' }, icon('back', 18), 'Grabar'),
    h('h1', { class: 'page-title' }, 'Importar audio'),
    h('section', { class: 'card card-note' },
      h('h2', {}, 'Desde Notas de Voz'),
      h('ol', {},
        h('li', {}, 'Abre la grabación en Notas de Voz y toca ⋯ (Más).'),
        h('li', {}, 'Elige Compartir › Guardar en Archivos.'),
        h('li', {}, 'Vuelve aquí y elígela con el botón de abajo.')),
      h('p', { class: 'small muted' }, 'Sirve cualquier duración: las clases largas se dividen solas en partes de ~10 min, sin perder calidad.')),
    h('label', { class: 'btn btn-primary btn-lg file-btn', for: 'import-file' }, icon('plus'), 'Elegir archivo de audio'),
    fileInput,
    status,
  );

  async function onFile() {
    const file = fileInput.files && fileInput.files[0];
    if (!file) return;
    status.replaceChildren(h('p', { class: 'muted' }, `Revisando "${file.name}"…`));
    let info;
    try {
      info = await inspectFile(file);
    } catch (err) {
      info = { ok: false, message: 'No se pudo leer el archivo: ' + err.message };
    }
    if (!info.ok) {
      status.replaceChildren(h('div', { class: 'card card-alert', role: 'alert' }, h('h2', {}, icon('alert', 18), 'No se puede importar'), h('p', {}, info.message)));
      fileInput.value = '';
      return;
    }
    const f = form(file, info);
    status.replaceChildren(f);
    const btn = root.querySelector('.file-btn');
    btn.className = 'btn btn-ghost file-btn';
    btn.lastChild.textContent = 'Elegir otro archivo';
    f.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function form(file, info) {
    const fromMeta = plausible(info.creationMs);
    const when = fromMeta ? info.creationMs : file.lastModified || Date.now();
    const select = h('select', { id: 'import-subject' },
      subjects.map((s) => h('option', { value: s.id, selected: s.id === params.materia }, s.name)));
    const readable = h('strong', { class: 'date-readable', id: 'date-readable' });
    const date = h('input', { type: 'datetime-local', id: 'import-date', value: toLocalInput(when), required: true,
      oninput: () => paintDate() });
    const paintDate = () => {
      const t = new Date(date.value).getTime();
      readable.textContent = Number.isFinite(t) ? `${capitalize(fmtDate(t))}, ${fmtTime(t)}` : 'Fecha incompleta';
    };
    paintDate();
    const title = h('input', { type: 'text', id: 'import-title', placeholder: 'Opcional: tema de la clase', maxLength: 120, autocomplete: 'off' });
    const submit = h('button', { class: 'btn btn-primary btn-lg', type: 'submit' }, 'Importar clase');

    const summary = [
      info.durationMs != null ? fmtDuration(info.durationMs) : 'Duración desconocida',
      fmtBytes(file.size),
      info.partCount === 1 ? '1 parte' : `${info.partCount} partes de ~10 min`,
    ];

    return h('form', { class: 'card stack', onsubmit: async (e) => {
      e.preventDefault();
      if (isActive()) {
        toast('Termina la grabación en curso antes de importar.', { kind: 'warn' });
        return;
      }
      const startedAt = new Date(date.value).getTime();
      if (!Number.isFinite(startedAt)) { date.focus(); return; }
      await run(file, info, {
        subjectId: select.value,
        title: title.value.trim() || `Clase del ${fmtShortDate(startedAt)}`,
        startedAt,
      });
    } },
    h('h2', { class: 'card-title file-name' }, file.name),
    h('p', { class: 'meta' }, summary.map((t) => h('span', {}, t))),
    info.warning ? h('p', { class: 'card-alert inline-alert' }, info.warning) : null,
    h('label', { class: 'field' }, h('span', {}, 'Materia'), select),
    h('label', { class: 'field' }, h('span', {}, '¿Cuándo fue la clase?'), date, readable,
      h('small', { class: 'muted', id: 'date-source' }, fromMeta
        ? 'Fecha tomada de la grabación. Revísala: se usará para calcular fechas como "el viernes".'
        : 'No venía la fecha en la grabación: es la del archivo. Corrígela si no es el día de la clase.')),
    h('label', { class: 'field' }, h('span', {}, 'Tema'), title),
    submit);
  }

  async function run(file, info, meta) {
    const bar = h('div', { class: 'progress', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': String(info.partCount), 'aria-valuenow': '0' }, h('i'));
    const label = h('p', { class: 'board-hint', id: 'import-progress' }, 'Preparando…');
    status.replaceChildren(h('section', { class: 'board' },
      h('p', { class: 'board-date' }, file.name),
      h('h2', { class: 'board-title' }, 'Importando'),
      bar, label,
      h('p', { class: 'saved-info' }, 'Cada parte se guarda en tu dispositivo en cuanto está lista.')));
    root.querySelector('.file-btn').hidden = true;
    try {
      const cls = await importFile(file, info, meta, (done, total) => {
        label.textContent = `Parte ${done} de ${total} guardada`;
        bar.setAttribute('aria-valuenow', String(done));
        bar.firstChild.style.transform = `scaleX(${total ? done / total : 0})`;
      });
      toast('Clase importada.', { kind: 'ok' });
      location.hash = `#/clase/${encodeURIComponent(cls.id)}`;
    } catch (err) {
      console.error(err);
      status.replaceChildren(h('div', { class: 'card card-alert', role: 'alert' },
        h('h2', {}, icon('alert', 18), 'La importación se detuvo'),
        h('p', {}, err && err.name === 'QuotaExceededError'
          ? 'No queda espacio en el dispositivo. Libera espacio y vuelve a intentar; las partes ya guardadas siguen en la clase.'
          : 'Error: ' + (err && err.message ? err.message : err) + '. Las partes ya guardadas siguen en la clase.')));
      root.querySelector('.file-btn').hidden = false;
      fileInput.value = '';
    }
  }

  return root;
}
