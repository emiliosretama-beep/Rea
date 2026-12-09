import * as db from '../db.js';
import { h, icon, toast, fmtBytes, confirmDialog } from '../ui.js';
import { testKey } from '../groq.js';
import { WHISPER_MODELS, DEFAULT_WHISPER, kick } from '../transcriber.js';
import { NOTES_MODELS, DEFAULT_NOTES_MODEL, kick as kickNotes } from '../notes.js';
import { VISION_MODELS, DEFAULT_VISION } from '../photos.js';
import { VERSION } from '../version.js';
import { estimate, createBackup, inspectBackup, restoreBackup } from '../backup.js';
import { getSchedule } from '../schedule.js';
import { shareFiles } from '../share.js';
import { recordBackup, lastBackupAt, daysAgo } from '../health.js';
import { syncCard } from './syncCard.js';

/** "1 clase", "2 clases". */
const pl = (n, one, many) => `${n} ${n === 1 ? one : many}`;

export async function render(params = {}) {
  const root = h('div', { class: 'page' });
  const savedKey = await db.getSetting('groqKey', '');

  // ---------- Clave de Groq ----------
  const keyInput = h('input', {
    id: 'groq-key', type: 'password', autocomplete: 'off', autocapitalize: 'off', spellcheck: false,
    placeholder: 'gsk_…', value: savedKey, 'aria-label': 'Clave de API de Groq',
  });
  const keyStatus = h('p', { class: 'field-status', id: 'key-status', role: 'status' },
    savedKey ? `Clave guardada (termina en …${savedKey.slice(-4)}).` : 'Sin clave todavía.');

  const setStatus = (text, kind = '') => { keyStatus.textContent = text; keyStatus.dataset.kind = kind; };

  const keyCard = h('section', { class: 'card stack' },
    h('h2', { class: 'card-title' }, 'Clave de Groq'),
    h('p', { class: 'muted' }, 'Sirve para transcribir y hacer apuntes. Se guarda solo en este dispositivo; nunca se sube a GitHub. Créala gratis en console.groq.com › API Keys.'),
    h('div', { class: 'input-row' },
      keyInput,
      h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Mostrar u ocultar clave', onclick: () => { keyInput.type = keyInput.type === 'password' ? 'text' : 'password'; } }, icon('eye', 20))),
    keyStatus,
    h('div', { class: 'btn-row' },
      h('button', { class: 'btn btn-primary', id: 'btn-save-key', onclick: async () => {
        const k = keyInput.value.trim();
        if (!k) return setStatus('Escribe la clave primero.', 'warn');
        await db.setSetting('groqKey', k);
        setStatus('Clave guardada. Probando…');
        await probe(k);
      } }, 'Guardar y probar'),
      h('button', { class: 'btn btn-ghost', id: 'btn-delete-key', onclick: async () => {
        if (!(await confirmDialog('¿Borrar la clave?', 'Tendrás que escribirla otra vez para transcribir.', 'Borrar', 'danger'))) return;
        await db.deleteSetting('groqKey');
        keyInput.value = '';
        setStatus('Clave borrada de este dispositivo.');
      } }, 'Borrar clave')),
  );

  async function probe(k) {
    try {
      const models = await testKey(k);
      const hasWhisper = models.some((m) => m.startsWith('whisper'));
      setStatus(`Clave válida. ${models.length} modelos disponibles${hasWhisper ? ', Whisper incluido' : ''}.`, 'ok');
      await db.setSetting('groqModels', models);
      kick({ force: true }); // si había partes esperando la clave, empiezan ya
      kickNotes({ force: true });
    } catch (err) {
      setStatus(err.message, err.kind === 'network' ? 'warn' : 'error');
    }
  }

  // ---------- Grabación ----------
  const segMin = await db.getSetting('segmentMinutes', 5);
  const askPerm = await db.getSetting('askPermission', true);
  const recCard = h('section', { class: 'card stack' },
    h('h2', { class: 'card-title' }, 'Grabación'),
    h('label', { class: 'field' }, h('span', {}, 'Duración de cada segmento'),
      h('select', { id: 'seg-minutes', onchange: async (e) => { await db.setSetting('segmentMinutes', Number(e.target.value)); toast('Se usará en la próxima clase.'); } },
        [3, 5, 10].map((m) => h('option', { value: m, selected: m === segMin }, `${m} minutos`)))),
    h('p', { class: 'muted small' }, 'Segmentos cortos = menos riesgo y archivos pequeños para Groq. 5 min ≈ 1.8 MB.'),
    h('label', { class: 'switch' },
      h('input', { type: 'checkbox', id: 'ask-permission', checked: askPerm, onchange: (e) => db.setSetting('askPermission', e.target.checked) }),
      h('span', {}, 'Recordarme pedir permiso al profe antes de grabar')),
  );

  // ---------- Transcripción ----------
  const model = await db.getSetting('whisperModel', DEFAULT_WHISPER);
  const auto = await db.getSetting('autoTranscribe', 'end');
  const AUTO = {
    end: 'Al terminar la clase',
    live: 'Mientras grabo (cada parte)',
    manual: 'Solo cuando yo lo pida',
  };
  const trCard = h('section', { class: 'card stack' },
    h('h2', { class: 'card-title' }, 'Transcripción'),
    h('label', { class: 'field' }, h('span', {}, 'Cuándo transcribir'),
      h('select', { id: 'auto-transcribe', onchange: (e) => db.setSetting('autoTranscribe', e.target.value) },
        Object.entries(AUTO).map(([v, label]) => h('option', { value: v, selected: v === auto }, label)))),
    h('p', { class: 'muted small' }, '"Mientras grabo" adelanta trabajo, pero usa datos móviles durante la clase (≈ 0.4 MB por minuto).'),
    h('label', { class: 'field' }, h('span', {}, 'Modelo de Whisper'),
      h('select', { id: 'whisper-model', onchange: (e) => db.setSetting('whisperModel', e.target.value) },
        Object.entries(WHISPER_MODELS).map(([v, label]) => h('option', { value: v, selected: v === model }, label)))),
    h('p', { class: 'muted small' }, 'Plan gratis de Groq: hasta 2 h de audio por hora y 8 h por día. Si llegas al límite no se pierde nada: la cola espera y sigue sola.'),
  );

  // ---------- Apuntes ----------
  const autoNotes = await db.getSetting('autoNotes', true);
  const notesLang = await db.getSetting('notesLang', 'clase');
  const notesModel = await db.getSetting('notesModel', DEFAULT_NOTES_MODEL);
  const visionModel = await db.getSetting('visionModel', DEFAULT_VISION);
  const notesCard = h('section', { class: 'card stack' },
    h('h2', { class: 'card-title' }, 'Apuntes'),
    h('label', { class: 'switch' },
      h('input', { type: 'checkbox', id: 'auto-notes', checked: autoNotes, onchange: (e) => db.setSetting('autoNotes', e.target.checked) }),
      h('span', {}, 'Hacer apuntes solos al terminar de transcribir')),
    h('label', { class: 'field' }, h('span', {}, 'Idioma de los apuntes'),
      h('select', { id: 'notes-lang', onchange: (e) => db.setSetting('notesLang', e.target.value) },
        [['clase', 'El de la clase'], ['es', 'Siempre en español']].map(([v, label]) => h('option', { value: v, selected: v === notesLang }, label)))),
    h('label', { class: 'field' }, h('span', {}, 'Modelo'),
      h('select', { id: 'notes-model', onchange: (e) => db.setSetting('notesModel', e.target.value) },
        Object.entries(NOTES_MODELS).map(([v, label]) => h('option', { value: v, selected: v === notesModel }, label)))),
    h('p', { class: 'muted small' }, 'Plan gratis de Groq: 8 000 tokens por minuto y 200 000 por día (unas 4 clases de 90 min diarias). Una clase larga tarda unos minutos porque se manda por partes, a ritmo.'),
    h('label', { class: 'field' }, h('span', {}, 'Leer fotos del pizarrón con'),
      h('select', { id: 'vision-model', onchange: (e) => db.setSetting('visionModel', e.target.value) },
        Object.entries(VISION_MODELS).map(([v, label]) => h('option', { value: v, selected: v === visionModel }, label)))),
    h('p', { class: 'muted small' }, 'Solo cuando tocas "Leer con IA" en una foto. Cada foto cuenta como unos 2 000 tokens. El modelo está en vista previa en Groq: si lo retiran, la foto se queda guardada igual.'),
  );

  // ---------- Apariencia ----------
  const THEME_KEY = `${db.DB_NAME}:theme`;
  let theme = 'auto';
  try { theme = localStorage.getItem(THEME_KEY) || 'auto'; } catch { /* automático */ }
  const setTheme = (v) => {
    try { if (v === 'auto') localStorage.removeItem(THEME_KEY); else localStorage.setItem(THEME_KEY, v); } catch { /* sin localStorage */ }
    if (v === 'auto') delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme = v;
  };
  // "Reducir transparencia": Safari no avisa a las webs de ese ajuste del iPhone.
  const GLASS_KEY = `${db.DB_NAME}:glass`;
  let glassOff = false;
  try { glassOff = localStorage.getItem(GLASS_KEY) === 'off'; } catch { /* sin localStorage */ }
  const setGlass = (off) => {
    try { if (off) localStorage.setItem(GLASS_KEY, 'off'); else localStorage.removeItem(GLASS_KEY); } catch { /* sin localStorage */ }
    if (off) document.documentElement.dataset.glass = 'off';
    else delete document.documentElement.dataset.glass;
  };
  const themeCard = h('section', { class: 'card stack' },
    h('h2', { class: 'card-title' }, 'Apariencia'),
    h('div', { class: 'segmented', role: 'radiogroup', 'aria-label': 'Tema' },
      [['auto', 'Automático'], ['light', 'Claro'], ['dark', 'Oscuro']].map(([v, label]) => h('label', { class: 'seg' },
        h('input', { type: 'radio', name: 'theme', value: v, checked: v === theme, onchange: () => setTheme(v) }),
        h('span', {}, label)))),
    h('p', { class: 'muted small' }, 'Automático sigue al iPhone (claro de día, oscuro de noche si así lo tienes).'),
    h('label', { class: 'switch' },
      h('input', { type: 'checkbox', id: 'glass-off', checked: glassOff, onchange: (e) => setGlass(e.target.checked) }),
      h('span', {}, 'Reducir transparencia (barras y ventanas sólidas)')),
    h('p', { class: 'muted small' }, 'Safari no le avisa a las páginas si activaste "Reducir transparencia" en Ajustes del iPhone (Accesibilidad › Pantalla y tamaño de texto). Si lo usas, actívalo también aquí.'),
  );

  // ---------- Materias (ya no es pestaña: la pestaña es Estudiar) ----------
  const subjects = (await db.getAll('subjects')).sort((a, b) => a.name.localeCompare(b.name, 'es'));
  const subjectsCard = h('section', { class: 'card stack', id: 'subjects-card' },
    h('h2', { class: 'card-title' }, 'Materias'),
    h('p', { class: 'muted' }, subjects.length ? subjects.map((x) => x.name).join(', ') : 'Todavía no tienes materias.'),
    h('a', { class: 'btn btn-ghost', id: 'btn-subjects', href: '#/materias' }, icon('subjects', 20), subjects.length ? 'Editar materias' : 'Crear materia'));

  // ---------- Horario ----------
  const slots = await getSchedule();
  const days = new Set(slots.map((s) => s.day)).size;
  const scheduleCard = h('section', { class: 'card stack', id: 'schedule-card' },
    h('h2', { class: 'card-title' }, 'Horario'),
    h('p', { class: 'muted' }, slots.length
      ? `${pl(slots.length, 'clase', 'clases')} a la semana, en ${pl(days, 'día', 'días')}. Grabar elige sola la materia de esa hora.`
      : 'Anota qué materia tienes cada día y a qué hora: Grabar elegirá sola la materia y sugerirá el título.'),
    h('a', { class: 'btn btn-ghost', id: 'btn-schedule', href: '#/horario' }, icon('calendar', 20), slots.length ? 'Editar horario' : 'Agregar horario'));

  // ---------- Respaldo ----------
  const bSubject = h('select', { id: 'backup-subject', onchange: () => refreshEstimate() },
    h('option', { value: '' }, 'Todas las materias'), subjects.map((x) => h('option', { value: x.id }, x.name)));
  const bAudio = h('input', { type: 'checkbox', id: 'backup-audio', checked: true, onchange: () => refreshEstimate() });
  const bInfo = h('p', { class: 'muted small', id: 'backup-size' }, 'Calculando…');
  const bOut = h('div', { class: 'stack', id: 'backup-out' });
  let ready = null; // el .zip listo: compartir debe ser en el mismo toque
  async function refreshEstimate() {
    ready = null;
    bOut.replaceChildren(makeBtn);
    const e = await estimate(bSubject.value || null, bAudio.checked);
    bInfo.textContent = `${e.classes} ${e.classes === 1 ? 'clase' : 'clases'} · ≈ ${fmtBytes(e.bytes)}`
      + (e.bytes > 400 * 1024 * 1024 ? '. Es grande: si falla, haz un respaldo por materia.' : '');
  }
  const makeBtn = h('button', { class: 'btn btn-primary', id: 'btn-backup', onclick: async () => {
    makeBtn.disabled = true;
    const label = h('p', { class: 'muted small', role: 'status' }, 'Preparando…');
    bOut.replaceChildren(label);
    try {
      const subjectOf = bSubject.value || null;
      const file = await createBackup({ subjectId: bSubject.value || null, withAudio: bAudio.checked, onProgress: (d, t) => { label.textContent = `Leyendo el audio… ${d} de ${t}`; } });
      ready = file;
      bOut.replaceChildren(
        h('p', { class: 'tr-line tr-ok' }, icon('check', 18), `Listo: ${fmtBytes(file.size)}`),
        h('button', { class: 'btn btn-primary', id: 'btn-backup-save', onclick: () => saveBackup(ready, subjectOf) }, icon('share', 20), 'Guardar respaldo'),
        h('p', { class: 'muted small' }, 'En el menú, elige "Guardar en Archivos" (mejor en iCloud Drive o Google Drive, fuera del iPhone).'));
    } catch (err) {
      bOut.replaceChildren(h('p', { class: 'inline-alert card-alert' }, `No se pudo preparar: ${err.message}`), makeBtn);
    } finally {
      makeBtn.disabled = false;
    }
  } }, icon('download', 20), 'Preparar respaldo');

  // Se anota el respaldo solo si se compartió o descargó (no si cancelaste).
  // Ojo: shareFiles se llama directo en el toque, sin await antes (Safari lo exige).
  async function saveBackup(file, subjectId) {
    const res = await shareFiles([file], 'Respaldo de Mis Clases');
    if (res !== 'shared' && res !== 'downloaded') return;
    await db.setSetting('backupTimes', recordBackup(await db.getSetting('backupTimes', {}), subjectId));
    await db.deleteSetting('backupSnoozeUntil');
    paintLast();
  }
  const bLast = h('p', { class: 'muted small', id: 'backup-last' });
  async function paintLast() {
    const t = lastBackupAt(await db.getSetting('backupTimes', {}));
    bLast.textContent = t ? `Último respaldo: ${daysAgo(t)}.` : 'Todavía no has guardado ningún respaldo desde este dispositivo.';
  }
  paintLast();

  const restoreInput = h('input', { type: 'file', id: 'restore-file', accept: '.zip,application/zip', class: 'visually-hidden', onchange: async () => {
    const f = restoreInput.files[0];
    restoreInput.value = '';
    if (!f) return;
    const status = h('p', { class: 'muted small', role: 'status' }, 'Revisando el respaldo…');
    rOut.replaceChildren(status);
    try {
      const info = await inspectBackup(f);
      const c = info.counts;
      const when = new Date(info.manifest.createdAt).toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' });
      const newOnes = Object.values(c).reduce((n, x) => n + x.missing, 0);
      if (!newOnes) { rOut.replaceChildren(h('p', { class: 'tr-line tr-ok' }, icon('check', 18), `Todo lo del respaldo del ${when} ya está en este dispositivo.`)); return; }
      const news = [
        `${pl(c.classes.total, 'clase', 'clases')} (${c.classes.missing ? pl(c.classes.missing, 'nueva', 'nuevas') : 'ninguna nueva'})`,
        c.items.missing ? pl(c.items.missing, 'pendiente nuevo', 'pendientes nuevos') : '',
        c.audio.missing ? pl(c.audio.missing, 'parte de audio que no tienes', 'partes de audio que no tienes') : '',
        c.photos && c.photos.missing ? pl(c.photos.missing, 'foto del pizarrón', 'fotos del pizarrón') : '',
        c.schedule && c.schedule.missing ? pl(c.schedule.missing, 'clase del horario', 'clases del horario') : '',
      ].filter(Boolean);
      const ok = await confirmDialog('¿Agregar lo que falta?',
        `Respaldo del ${when}: ${news.join(', ')}. Lo que ya tienes no se cambia ni se borra.`, 'Agregar');
      if (!ok) { rOut.replaceChildren(); return; }
      const added = await restoreBackup(info, (d, t) => { status.textContent = `Agregando… clase ${Math.min(d + 1, t)} de ${t}`; });
      rOut.replaceChildren(h('p', { class: 'tr-line tr-ok' }, icon('check', 18),
        `Listo: ${pl(added.classes, 'clase', 'clases')}, ${pl(added.subjects, 'materia', 'materias')}, ${pl(added.items, 'pendiente', 'pendientes')}${added.photos ? `, ${pl(added.photos, 'foto', 'fotos')}` : ''}${added.schedule ? `, ${pl(added.schedule, 'clase del horario', 'clases del horario')}` : ''} y ${pl(added.audio, 'parte', 'partes')} de audio.`));
      toast('Respaldo agregado.', { kind: 'ok' });
      refreshEstimate();
    } catch (err) {
      rOut.replaceChildren(h('p', { class: 'inline-alert card-alert' }, err.message));
    }
  } });
  const rOut = h('div', { class: 'stack', id: 'restore-out' });
  const backupCard = h('section', { class: 'card stack', id: 'backup-card' },
    h('h2', { class: 'card-title' }, 'Respaldo'),
    h('p', { class: 'muted' }, 'Todo en un archivo .zip: materias, clases, texto, apuntes, pendientes y audio. Tu clave de Groq no se incluye.'),
    bLast,
    h('label', { class: 'field' }, h('span', {}, 'Qué guardar'), bSubject),
    h('label', { class: 'switch' }, bAudio, h('span', {}, 'Con audio (si no, solo texto y apuntes: mucho más ligero)')),
    bInfo,
    bOut,
    h('hr', { class: 'sep' }),
    h('label', { class: 'btn btn-ghost file-btn', for: 'restore-file' }, icon('plus', 20), 'Restaurar un respaldo'),
    restoreInput,
    h('p', { class: 'muted small' }, 'Restaurar solo agrega lo que falta: nunca reemplaza ni borra nada.'),
    rOut,
  );
  refreshEstimate();

  // ---------- Almacenamiento ----------
  const storageInfo = h('p', { id: 'storage-info' }, 'Calculando…');
  const persistBtn = h('button', { class: 'btn btn-ghost', id: 'btn-persist', onclick: async () => {
    const ok = navigator.storage && navigator.storage.persist ? await navigator.storage.persist() : false;
    toast(ok ? 'Listo: el sistema no borrará tus clases para liberar espacio.' : 'El navegador no lo concedió. Instala la app en la pantalla de inicio y vuelve a intentar.', { kind: ok ? 'ok' : 'warn', ms: 6000 });
    refreshStorage();
  } }, 'Proteger mis datos');
  async function refreshStorage() {
    if (!navigator.storage || !navigator.storage.estimate) { storageInfo.textContent = 'Este navegador no informa el espacio.'; return; }
    const { usage, quota } = await navigator.storage.estimate();
    const persisted = navigator.storage.persisted ? await navigator.storage.persisted() : false;
    storageInfo.textContent = `Usado: ${fmtBytes(usage)} de ${fmtBytes(quota)} disponibles. ${persisted ? 'Datos protegidos ✓' : 'Datos no protegidos todavía.'}`;
    persistBtn.hidden = persisted;
  }
  refreshStorage();

  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const storageCard = h('section', { class: 'card stack' },
    h('h2', { class: 'card-title' }, 'Almacenamiento'),
    storageInfo,
    persistBtn,
    standalone ? null : h('p', { class: 'muted small' }, 'Consejo: instala Mis Clases (Compartir › Agregar a pantalla de inicio) y usa siempre ese ícono. Lo que grabes en una pestaña de Safari no aparece en la app instalada.'),
  );

  const diagCard = h('section', { class: 'card stack' },
    h('h2', { class: 'card-title' }, 'Diagnóstico'),
    h('p', { class: 'muted' }, '¿Algo no graba, no transcribe o no se comparte? Revisa qué puede hacer este dispositivo.'),
    h('a', { class: 'btn btn-ghost', id: 'btn-diagnostic', href: '#/diagnostico' }, icon('list', 20), 'Abrir diagnóstico'));

  // Antes del setTimeout de abajo: cuando corra, la página ya debe estar armada.
  const sync = await syncCard();

  if (params.ir === 'respaldo') {
    // navigate() sube al inicio al terminar; esto corre después.
    setTimeout(() => {
      backupCard.scrollIntoView({ block: 'start' });
      makeBtn.focus({ preventScroll: true });
    }, 0);
  }

  root.append(
    h('h1', { class: 'page-title' }, 'Ajustes'),
    keyCard, sync.el, subjectsCard, scheduleCard, trCard, notesCard, recCard, themeCard, backupCard, storageCard, diagCard,
    h('p', { class: 'muted small center' }, `Mis Clases ${VERSION} · base de datos "${db.DB_NAME}"`),
  );
  return { el: root, cleanup: sync.cleanup };
}
