import * as db from '../db.js';
import { shareFiles, safeName } from '../share.js';
import { h, icon, fmtDuration, fmtBytes, fmtDate, fmtTime, confirmDialog, dialog, toast } from '../ui.js';
import { session } from '../session.js';
import { capitalize } from './home.js';
import { notesSection } from './notesView.js';
import { photosSection, photoThumb } from './photosView.js';
import { photosByParagraph } from '../photos.js';
import { askPanel } from './askView.js';
import { paragraphAt, classTime, shouldFollow } from '../playback.js';
import { sortJots, jotsByParagraph, cleanJot, JOT_MAX } from '../jots.js';
import {
  transcriber, enqueueClass, summarize, getClassTranscripts, groupParagraphs, markedParagraphs,
} from '../transcriber.js';

const STATUS_LABEL = { saved: 'Guardado', recovered: 'Recuperado tras un corte', open: 'Grabando…' };
const TR_BADGE = {
  done: { text: 'Texto ✓', cls: 'badge-ok' },
  queued: { text: 'En cola', cls: '' },
  working: { text: 'Transcribiendo…', cls: '' },
  error: { text: 'Error al transcribir', cls: 'badge-warn' },
};
const MARK_LEAD_S = 5; // al tocar una marca, reproducir desde 5 s antes

export async function render(params) {
  const { id } = params;
  const cls = await db.get('classes', id);
  if (!cls) {
    return h('div', { class: 'page empty' }, h('p', {}, 'Esta clase ya no existe.'), h('a', { class: 'btn btn-ghost', href: '#/' }, 'Volver'));
  }
  const subject = await db.get('subjects', cls.subjectId);
  const segs = await db.getSegmentsOfClass(id);
  const urls = [];
  const live = session.classId === id;
  const players = new Map(); // segmentId → { li, audio, badge }
  const files = []; // File listos para compartir (Safari exige compartir justo al tocar)
  let marks = cls.marks || [];
  let jots = sortJots(cls.jots);

  const segList = h('ol', { class: 'segments' }, await Promise.all(segs.map(async (s) => {
    let player = null;
    if (s.status !== 'open') {
      const data = await db.getSegmentAudio(s.id);
      if (data) {
        const type = (s.mime || 'audio/mp4').split(';')[0];
        const blob = new Blob([data], { type });
        const url = URL.createObjectURL(blob);
        urls.push(url);
        player = h('audio', { controls: true, preload: 'metadata', src: url });
        files.push(new File([blob], fileName(subject, cls, s), { type, lastModified: s.savedAt || s.startedAt }));
      }
    }
    const badge = h('span', { class: 'badge tr-badge', hidden: true });
    const li = h('li', { class: 'segment', dataset: { status: s.status, index: s.index } },
      h('div', { class: 'segment-head' },
        h('span', { class: 'segment-n' }, `Parte ${s.index + 1}`),
        h('span', { class: 'mono muted' }, `${s.durationApprox ? '≈ ' : ''}${fmtDuration(s.startOffsetMs || 0)} – ${fmtDuration((s.startOffsetMs || 0) + (s.durationMs || 0))}`),
        h('span', { class: 'muted small segment-size' }, `${fmtBytes(s.sizeBytes)} · ${s.ext}`)),
      h('div', { class: 'segment-badges' },
        s.status === 'recovered' ? h('span', { class: 'badge badge-warn' }, STATUS_LABEL.recovered) : null,
        badge),
      player);
    players.set(s.id, { li, audio: player, badge });
    return li;
  })));

  const audioBox = h('details', { class: 'audio-box', id: 'audio-box' },
    h('summary', {}, h('h2', { class: 'section-title' }, 'Audio'), h('span', { class: 'muted small' }, `${segs.length} ${segs.length === 1 ? 'parte' : 'partes'}`)),
    segs.length ? segList : h('p', { class: 'muted' }, 'Sin audio.'));

  // ---------- Momentos importantes ----------
  const marksSection = h('section', { class: 'section', id: 'marks' });
  const paintMarks = () => {
    const sorted = [...marks].sort((a, b) => a.atMs - b.atMs);
    // En un audio importado no se pueden marcar momentos: sin marcas, ni se muestra.
    marksSection.hidden = !sorted.length && cls.source === 'import';
    marksSection.replaceChildren(
      h('h2', { class: 'section-title' }, 'Momentos importantes'),
      sorted.length
        ? h('ul', { class: 'marks' }, sorted.map((m) => h('li', { class: 'mark-chip' },
          h('button', { class: 'mark-play', 'aria-label': `Escuchar desde ${fmtDuration(m.atMs)}`, onclick: () => playFrom(m.atMs) },
            icon('star', 16), fmtDuration(m.atMs)),
          live ? null : h('button', { class: 'mark-del', 'aria-label': `Quitar marca ${fmtDuration(m.atMs)}`, onclick: () => removeMark(m.id) }, icon('close', 16)))))
        : h('p', { class: 'muted small' }, 'Sin marcas. Mientras grabas, toca "Importante" cuando el profe diga algo clave y aquí aparecerá ese minuto.'),
    );
  };
  paintMarks();

  // ---------- Mis notas (0.15): lo que escribiste durante la clase ----------
  const jotsSection = h('section', { class: 'section', id: 'jots' });
  const paintJots = () => {
    jotsSection.hidden = !jots.length; // son opcionales: sin notas, ni se muestra
    jotsSection.replaceChildren(
      h('h2', { class: 'section-title' }, 'Mis notas'),
      h('ul', { class: 'jots' }, jots.map((j) => h('li', { class: 'jot', dataset: { id: j.id } },
        h('button', { class: 'jot-time', 'aria-label': `Escuchar desde ${fmtDuration(j.atMs)}`, onclick: () => playFrom(j.atMs) },
          icon('play', 14), fmtDuration(j.atMs)),
        h('p', { class: 'jot-text' }, j.text),
        live ? null : h('div', { class: 'jot-actions' },
          h('button', { class: 'icon-btn', 'aria-label': `Editar la nota del minuto ${fmtDuration(j.atMs)}`, onclick: () => editJot(j) }, icon('edit', 18)),
          h('button', { class: 'icon-btn', 'aria-label': `Quitar la nota del minuto ${fmtDuration(j.atMs)}`, onclick: () => removeJot(j) }, icon('trash', 18)))))),
    );
  };
  paintJots();

  async function saveJots(fn) {
    const updated = await db.update('classes', id, (c) => ({ ...c, jots: fn(c.jots || []) }));
    jots = sortJots(updated && updated.jots);
    paintJots();
    paintTranscript();
  }
  async function editJot(j) {
    const area = h('textarea', { class: 'jot-input', rows: 4, maxLength: JOT_MAX, autofocus: true, 'aria-label': 'Texto de la nota' });
    area.value = j.text;
    const ok = await dialog({
      title: `Nota en ${fmtDuration(j.atMs)}`,
      body: [area],
      buttons: [{ label: 'Cancelar', value: false, kind: 'ghost', novalidate: true }, { label: 'Guardar', value: true, kind: 'primary' }],
    });
    if (!ok) return;
    const text = cleanJot(area.value);
    if (!text) { toast('La nota quedó vacía. Si ya no la quieres, usa el bote de basura.', { kind: 'warn' }); return; }
    await saveJots((list) => list.map((x) => (x.id === j.id ? { ...x, text } : x)));
  }
  async function removeJot(j) {
    if (!(await confirmDialog('¿Quitar esta nota?', `"${j.text.length > 80 ? j.text.slice(0, 80) + '…' : j.text}"`, 'Quitar', 'danger'))) return;
    await saveJots((list) => list.filter((x) => x.id !== j.id));
    toast('Nota quitada.');
  }

  async function removeMark(markId) {
    const updated = await db.update('classes', id, (c) => ({ ...c, marks: (c.marks || []).filter((m) => m.id !== markId) }));
    marks = (updated && updated.marks) || [];
    paintMarks();
    paintTranscript();
  }

  function playFrom(atMs, leadS = MARK_LEAD_S) {
    // La última parte que empieza antes de ese momento (con 50 ms de margen:
    // los tiempos del texto vienen redondeados a centésimas).
    const seg = segs.filter((s) => (s.startOffsetMs || 0) <= atMs + 50).pop() || segs[0];
    const p = seg && players.get(seg.id);
    if (!p || !p.audio) return toast('Esa parte todavía no tiene audio.');
    audioBox.open = true;
    for (const other of players.values()) {
      other.li.classList.remove('is-target');
      if (other.audio && other.audio !== p.audio) other.audio.pause();
    }
    p.li.classList.add('is-target');
    p.audio.currentTime = Math.max(0, (atMs - (seg.startOffsetMs || 0)) / 1000 - leadS);
    p.audio.play().catch(() => {});
    // Con texto, la pantalla va al párrafo de ese minuto (se lee mientras suena);
    // sin texto, a la parte del audio.
    const para = paraEls[paragraphAt(paraList, atMs / 1000)];
    (para || p.li).scrollIntoView({ behavior: motion(), block: 'center' });
  }

  // ---------- Texto que sigue al audio (0.15) ----------
  let paraList = []; // párrafos pintados
  let paraEls = []; // sus <article>, en el mismo orden
  let playingIdx = -1;
  let active = null; // { seg, audio }: lo que suena o sonó al último
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const motion = () => (reduceMotion.matches ? 'auto' : 'smooth');

  function markPlaying(idx, follow) {
    if (idx === playingIdx) return;
    const prev = paraEls[playingIdx];
    const prevRect = prev && prev.isConnected ? prev.getBoundingClientRect() : null;
    if (prev) { prev.classList.remove('is-playing'); prev.removeAttribute('aria-current'); }
    playingIdx = idx;
    const cur = paraEls[idx];
    if (!cur) return;
    cur.classList.add('is-playing');
    cur.setAttribute('aria-current', 'true');
    // Solo se mueve la pantalla si venías leyendo el párrafo anterior: si te fuiste
    // a otra parte (a los apuntes, por ejemplo), no se te jala de regreso.
    if (follow && prevRect && shouldFollow(prevRect, innerHeight)) cur.scrollIntoView({ behavior: motion(), block: 'center' });
  }
  const syncPlaying = (follow) => {
    if (active) markPlaying(paragraphAt(paraList, classTime(active.seg, active.audio.currentTime)), follow);
  };

  const npIcon = h('span', { class: 'np-icon' });
  const npToggle = h('button', { class: 'np-toggle', id: 'np-toggle', type: 'button', onclick: () => {
    if (!active) return;
    if (active.audio.paused) active.audio.play().catch(() => {});
    else active.audio.pause();
  } }, npIcon);
  const npTime = h('span', { class: 'np-time mono', id: 'np-time' });
  const npLocate = h('button', { class: 'np-locate', id: 'np-locate', type: 'button', onclick: () => {
    const cur = paraEls[playingIdx];
    if (cur) cur.scrollIntoView({ behavior: motion(), block: 'center' });
    else { audioBox.open = true; if (active) players.get(active.seg.id).li.scrollIntoView({ behavior: motion(), block: 'center' }); }
  } }, npTime, h('span', { class: 'np-label' }, 'Ver dónde va'));
  const nowPlaying = h('div', { class: 'now-playing glass', id: 'now-playing', role: 'region', 'aria-label': 'Audio de la clase', hidden: true },
    npToggle, npLocate,
    h('button', { class: 'np-close', id: 'np-close', type: 'button', 'aria-label': 'Detener y cerrar el audio', onclick: () => {
      if (active) active.audio.pause();
      active = null;
      markPlaying(-1, false);
      nowPlaying.hidden = true;
    } }, icon('close', 18)));
  function paintBar() {
    if (!active) return;
    nowPlaying.hidden = false;
    const paused = active.audio.paused;
    npToggle.setAttribute('aria-label', paused ? 'Reanudar el audio' : 'Pausar el audio');
    npIcon.replaceChildren(icon(paused ? 'play' : 'pause', 20));
    nowPlaying.classList.toggle('is-paused', paused);
    paintBarTime();
  }
  function paintBarTime() {
    if (!active) return;
    npTime.textContent = `${fmtDuration(classTime(active.seg, active.audio.currentTime) * 1000)} / ${fmtDuration(cls.durationMs || 0)}`;
  }
  // Cada parte avisa qué suena; al terminar una, sigue la siguiente.
  segs.forEach((s, i) => {
    const p = players.get(s.id);
    const a = p && p.audio;
    if (!a) return;
    a.addEventListener('play', () => {
      for (const o of players.values()) if (o.audio && o.audio !== a) o.audio.pause();
      active = { seg: s, audio: a };
      paintBar();
      syncPlaying(false);
    });
    a.addEventListener('pause', () => { if (active && active.audio === a) paintBar(); });
    a.addEventListener('timeupdate', () => {
      if (!active || active.audio !== a) return;
      paintBarTime();
      syncPlaying(true);
    });
    a.addEventListener('ended', () => {
      const next = segs.slice(i + 1).map((x) => players.get(x.id)).find((o) => o && o.audio);
      if (!next) return;
      next.audio.currentTime = 0;
      // iOS puede negar reproducir sin un toque: entonces queda en pausa y el botón lo reanuda.
      next.audio.play().catch(() => paintBar());
    });
  });

  // ---------- Transcripción ----------
  const trStatus = h('div', { class: 'tr-status', id: 'tr-status', role: 'status' });
  const trText = h('div', { class: 'tr-text', id: 'tr-text' });
  const trSection = h('section', { class: 'section', id: 'transcript' },
    h('h2', { class: 'section-title' }, 'Transcripción'), trStatus, trText);
  let trToken = 0;
  let pics = null; // sección de fotos (se crea más abajo)
  let textKey = '';
  let copyText = '';
  let autoClosed = false;

  async function paintTranscript() {
    const token = ++trToken;
    const [fresh, rows] = await Promise.all([db.getSegmentsOfClass(id), getClassTranscripts(id)]);
    if (token !== trToken) return;
    const closed = fresh.filter((s) => s.status !== 'open');
    for (const s of fresh) {
      const p = players.get(s.id);
      const b = p && TR_BADGE[s.transcriptStatus];
      if (!p) continue;
      p.badge.hidden = !b;
      if (b) { p.badge.textContent = b.text; p.badge.className = `badge tr-badge ${b.cls}`; }
    }
    paintStatus(summarize(closed), closed);

    const key = rows.map((r) => r.segmentId + ':' + r.createdAt).join('|') + '#' + marks.map((m) => m.id).join(',')
      + '#' + (pics ? pics.list().map((p) => `${p.id}@${p.atMs}`).join(',') : '')
      + '#' + jots.map((j) => `${j.id}:${j.text}`).join(',');
    if (key === textKey) return;
    textKey = key;
    paintText(rows);
  }

  function paintStatus(sum, closed) {
    const st = transcriber.state;
    const pending = sum.queued + sum.working;
    const parts = (n) => `${n} ${n === 1 ? 'parte' : 'partes'}`;
    const kids = [];
    const retryBtn = (label) => h('button', { class: 'btn btn-primary', id: 'btn-transcribe', onclick: async (e) => {
      e.currentTarget.disabled = true;
      await enqueueClass(id);
      paintTranscript();
    } }, icon(label === 'Reintentar' ? 'refresh' : 'text', 20), label);

    if (sum.total === 0) {
      kids.push(h('p', { class: 'muted' }, live ? 'Cuando se guarde la primera parte se podrá transcribir.' : 'No hay audio que transcribir.'));
    } else if (sum.done === sum.total && !live) {
      kids.push(h('p', { class: 'tr-line tr-ok' }, icon('check', 18), `Texto completo · ${parts(sum.total)}`));
    } else if (pending > 0) {
      const blockedMsg = st.blocked ? st.message : '';
      kids.push(h('p', { class: 'tr-line' }, st.blocked ? icon('alert', 18) : h('span', { class: 'spinner', 'aria-hidden': 'true' }),
        st.blocked ? blockedLabel(st.blocked) : `Transcribiendo… ${sum.done} de ${parts(sum.total)}`));
      if (!st.blocked || sum.done > 0) {
        kids.push(h('div', { class: 'progress progress-ink', role: 'progressbar', 'aria-label': 'Partes transcritas', 'aria-valuemin': 0, 'aria-valuemax': sum.total, 'aria-valuenow': sum.done },
          h('i', { style: { transform: `scaleX(${sum.total ? sum.done / sum.total : 0})` } })));
      }
      if (blockedMsg) kids.push(h('p', { class: 'muted small' }, blockedMsg));
      else if (st.message) kids.push(h('p', { class: 'muted small' }, st.message));
      if (st.blocked === 'key' || st.blocked === 'auth') kids.push(h('a', { class: 'btn btn-primary', href: '#/ajustes' }, 'Ir a Ajustes'));
    } else if (sum.error > 0) {
      const first = closed.find((s) => s.transcriptStatus === 'error');
      kids.push(h('p', { class: 'tr-line tr-warn' }, icon('alert', 18), `${parts(sum.error)} sin transcribir por un error`));
      if (first && first.transcriptError) kids.push(h('p', { class: 'muted small' }, first.transcriptError.message));
      kids.push(h('p', { class: 'muted small' }, 'El audio sigue guardado; puedes reintentar las veces que quieras.'));
      kids.push(retryBtn('Reintentar'));
    } else if (sum.done < sum.total) {
      kids.push(h('p', { class: 'muted' }, sum.done
        ? `${sum.done} de ${parts(sum.total)} transcritas.`
        : 'Esta clase todavía no se ha transcrito.'));
      if (!live) kids.push(retryBtn(sum.done ? 'Transcribir lo que falta' : 'Transcribir'));
    } else {
      kids.push(h('p', { class: 'tr-line tr-ok' }, icon('check', 18), `${parts(sum.done)} transcritas hasta ahora`));
    }
    trStatus.replaceChildren(...kids);
  }

  function paintText(rows) {
    const all = rows.flatMap((r) => r.segments || []);
    const removed = rows.flatMap((r) => r.removed || []);
    const paragraphs = groupParagraphs(all);
    const starred = markedParagraphs(paragraphs, marks);
    const photoAt = photosByParagraph(paragraphs, pics ? pics.list() : []);
    const jotAt = jotsByParagraph(paragraphs, jots);
    copyText = [
      `${subject ? subject.name + ' — ' : ''}${cls.title}`,
      `${capitalize(fmtDate(cls.startedAt))}, ${fmtTime(cls.startedAt)}`,
      '',
      ...paragraphs.map((p, i) => `[${fmtDuration(p.start * 1000)}] ${starred.has(i) ? '⭐ ' : ''}${p.text}`).join('\n\n').split('\n'),
    ].join('\n');

    if (!rows.length) { trText.replaceChildren(); paraList = []; paraEls = []; playingIdx = -1; return; }
    // replaceChildren escribe "null" como texto: se filtran los vacíos
    trText.replaceChildren(...[
      paragraphs.length
        ? h('div', { class: 'paras' }, paragraphs.map((p, i) => h('article', { class: 'para', dataset: { starred: starred.has(i) ? '1' : '0', start: String(p.start) } },
          h('button', { class: 'para-time', 'aria-label': `Escuchar desde ${fmtDuration(p.start * 1000)}`, onclick: () => playFrom(p.start * 1000, 0) },
            starred.has(i) ? icon('star', 14) : icon('play', 14), fmtDuration(p.start * 1000)),
          h('p', {}, p.text),
          photoAt.has(i) ? h('div', { class: 'para-photos' }, photoAt.get(i).map((ph) => photoThumb(ph, pics.open, 'para-photo'))) : null,
          jotAt.has(i) ? h('ul', { class: 'para-jots', 'aria-label': 'Tus notas en este momento' }, jotAt.get(i).map((j) => h('li', { class: 'para-jot' },
            icon('edit', 14), h('span', {}, j.text)))) : null)))
        : h('p', { class: 'muted' }, 'No se detectó voz en lo transcrito hasta ahora.'),
      paragraphs.length ? h('button', { class: 'btn btn-ghost', id: 'btn-copy', onclick: () => copy(copyText) }, icon('copy', 18), 'Copiar texto') : null,
      removed.length ? h('details', { class: 'removed' },
        h('summary', {}, `${removed.length} ${removed.length === 1 ? 'frase descartada' : 'frases descartadas'} como ruido`),
        h('p', { class: 'muted small' }, 'Whisper a veces "inventa" frases en los silencios (como "Gracias por ver"). Se quitaron del texto, pero quedan aquí por si alguna era real.'),
        h('ul', {}, removed.map((r) => h('li', {}, h('span', { class: 'mono muted' }, fmtDuration(r.start * 1000)), ' ', r.text)))) : null,
    ].filter(Boolean));
    // Lo que suena se vuelve a marcar en los párrafos nuevos (sin mover la pantalla).
    paraList = paragraphs;
    paraEls = [...trText.querySelectorAll('.para')];
    playingIdx = -1;
    syncPlaying(false);
    // La primera vez que hay texto, el audio se pliega (lo importante es leer).
    if (paragraphs.length && !autoClosed) { audioBox.open = false; autoClosed = true; }
  }

  const onSegment = (e) => { if (e.detail && e.detail.classId === id) paintTranscript(); };
  const onChange = () => paintTranscript();
  transcriber.addEventListener('segment', onSegment);
  transcriber.addEventListener('change', onChange);
  audioBox.open = true; // se cierra solo si hay texto que leer
  // Fotos del pizarrón (0.11): galería arriba y miniaturas en su párrafo.
  pics = await photosSection({ cls, playFrom, onChange: () => paintTranscript() });
  await paintTranscript();

  // ---------- Apuntes (fase 4) ----------
  const notes = await notesSection({ cls, subject, playFrom, live });

  // ---------- Pregúntale a esta clase (0.12) ----------
  const askBox = await askPanel({
    scope: { kind: 'clase', classId: id },
    title: 'Pregúntale a esta clase',
    // Dentro de la clase la cita suena aquí mismo (el toque permite reproducir en iOS).
    onCite: (s) => {
      const ph = s.photoId && pics.list().find((p) => p.id === s.photoId);
      if (ph) pics.open(ph);
      else if (s.atS != null) playFrom(s.atS * 1000, 2);
      else notes.el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    },
  });

  // ---------- Guardar en Archivos ----------
  const saveCard = files.length && !live ? h('section', { class: 'card save-card' },
    h('h2', { class: 'card-title' }, 'Copia de seguridad'),
    h('p', { class: 'muted' }, `Guarda ${files.length === 1 ? 'el audio' : `las ${files.length} partes`} en tu iPhone: en el menú que se abre, elige "Guardar en Archivos".`),
    h('button', { class: 'btn btn-primary', id: 'btn-save-audio', onclick: () => shareFiles(files, cls.title) }, icon('share', 20), 'Guardar audio en Archivos'))
    : null;

  const el = h('div', { class: 'page' },
    h('a', { class: 'back', href: '#/' }, icon('back', 18), 'Clases'),
    h('header', { class: 'class-head', style: { '--dot': subject ? subject.color : 'var(--graphite)' } },
      h('p', { class: 'eyebrow' }, h('span', { class: 'dot', 'aria-hidden': 'true' }), subject ? subject.name : 'Sin materia'),
      h('h1', { class: 'page-title' }, cls.title),
      h('p', { class: 'muted' }, `${capitalize(fmtDate(cls.startedAt))}, ${fmtTime(cls.startedAt)}`),
      h('p', { class: 'meta' },
        h('span', { class: 'mono' }, fmtDuration(cls.durationMs)),
        h('span', {}, `${segs.length} ${segs.length === 1 ? 'parte' : 'partes'}`))),
    live ? h('a', { class: 'btn btn-rec', href: '#/grabar' }, h('span', { class: 'rec-dot live', 'aria-hidden': 'true' }), 'Esta clase se está grabando') : null,
    cls.status === 'interrupted' && !live
      ? h('div', { class: 'card card-alert' }, h('p', {}, cls.importIncomplete
        ? 'La importación quedó a medias. Las partes guardadas están abajo; para tener la clase completa, vuelve a importar el archivo.'
        : 'Esta grabación se interrumpió. Las partes guardadas están abajo y se pueden transcribir igual.'))
      : null,
    cls.source === 'import' && cls.fileName ? h('p', { class: 'muted small' }, `Importada de "${cls.fileName}"`) : null,
    marksSection,
    jotsSection,
    pics.el,
    notes.el,
    askBox.el,
    trSection,
    audioBox,
    saveCard,
    live ? null : h('button', { class: 'btn btn-danger-ghost', id: 'btn-delete-class', onclick: async () => {
      if (!(await confirmDialog('¿Borrar esta clase?', 'Se borrará el audio, el texto, los apuntes y los pendientes de esta clase. No se puede deshacer.', 'Borrar', 'danger'))) return;
      await db.deleteClass(id);
      toast('Clase borrada.');
      location.hash = '#/';
    } }, icon('trash', 18), 'Borrar clase'),
    nowPlaying,
  );

  // Desde el buscador: ?t=segundos lleva al párrafo de ese minuto; ?ver=apuntes, a los apuntes.
  if (params.foto) {
    setTimeout(() => {
      const ph = el.isConnected && pics.list().find((p) => p.id === params.foto);
      if (ph) { pics.el.scrollIntoView({ block: 'start' }); pics.open(ph); }
    }, 60);
  }
  if (params.t != null || params.ver === 'apuntes') {
    setTimeout(() => {
      if (!el.isConnected) return;
      if (params.ver === 'apuntes') { notes.el.scrollIntoView({ block: 'start' }); return; }
      const t = Number(params.t) || 0;
      let target = null;
      for (const p of trText.querySelectorAll('.para')) if (Number(p.dataset.start) <= t + 0.5) target = p;
      target = target || trText.querySelector('.para');
      if (target) {
        target.scrollIntoView({ block: 'center' });
        target.classList.add('is-hit');
      }
    }, 60);
  }

  return {
    el,
    cleanup: () => {
      trToken++;
      notes.cleanup();
      pics.cleanup();
      askBox.cleanup();
      transcriber.removeEventListener('segment', onSegment);
      transcriber.removeEventListener('change', onChange);
      for (const p of players.values()) if (p.audio) p.audio.pause();
      urls.forEach((u) => URL.revokeObjectURL(u));
    },
  };
}

function blockedLabel(kind) {
  return {
    key: 'Esperando tu clave de Groq',
    auth: 'La clave de Groq no funciona',
    offline: 'Esperando internet',
    rate: 'En pausa por el límite de Groq',
  }[kind] || 'En pausa';
}

/** Copia al portapapeles. Debe llamarse directo desde el toque (iOS). */
function copy(text) {
  const fallback = () => {
    const ta = h('textarea', { readonly: true, style: { position: 'fixed', opacity: '0', top: '0' } });
    ta.value = text;
    document.body.append(ta);
    ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch { /* sin soporte */ }
    ta.remove();
    toast(ok ? 'Texto copiado.' : 'No se pudo copiar. Mantén presionado el texto para seleccionarlo.', { kind: ok ? 'ok' : 'warn' });
  };
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(() => toast('Texto copiado.', { kind: 'ok' }), fallback);
  } else fallback();
}

/** "Historia 2026-12-08 0815 parte 1.m4a" (sin caracteres que iOS no acepta). */
function fileName(subject, cls, seg) {
  const d = new Date(cls.startedAt);
  const p = (n) => String(n).padStart(2, '0');
  const stamp = `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}${p(d.getMinutes())}`;
  const base = `${subject ? subject.name : 'Clase'} ${stamp} parte ${seg.index + 1}`;
  return safeName(base) + '.' + (seg.ext || 'audio');
}

