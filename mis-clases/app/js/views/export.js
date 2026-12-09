// Exportar los apuntes de una clase: compartir (.md), copiar o imprimir / guardar PDF.
import * as db from '../db.js';
import { h, icon, toast } from '../ui.js';
import { getClassTranscripts, groupParagraphs } from '../transcriber.js';
import { buildDoc, toMarkdown } from '../exporter.js';
import { shareFiles, safeName } from '../share.js';

const TAG = { h1: 'h1', h2: 'h2', h3: 'h3', meta: 'p', p: 'p', note: 'p' };

function renderDoc(doc) {
  return doc.map((b) => {
    if (b.t === 'ul' || b.t === 'ol') {
      return h(b.t, {}, b.items.map((it) => h('li', {}, h('span', {}, it.text), it.sub ? h('span', { class: 'doc-sub' }, it.sub) : null)));
    }
    return h(TAG[b.t] || 'p', { class: `doc-${b.t}` }, b.text);
  });
}

export async function render(params) {
  const cls = await db.get('classes', params.clase || '');
  if (!cls) return h('div', { class: 'page empty' }, h('p', {}, 'Esta clase ya no existe.'), h('a', { class: 'btn btn-ghost', href: '#/' }, 'Volver'));
  const [subject, notes, items, rows, photos] = await Promise.all([
    db.get('subjects', cls.subjectId), db.get('notes', cls.id), db.getAll('items', 'classId', cls.id), getClassTranscripts(cls.id),
    db.getPhotosOfClass(cls.id),
  ]);
  const paragraphs = groupParagraphs(rows.flatMap((r) => r.segments || []));
  const preview = h('article', { class: 'print-doc', id: 'export-doc' });
  let md = '';
  let file = null;

  const withText = h('input', { type: 'checkbox', id: 'export-transcript', onchange: () => build() });
  function build() {
    const doc = buildDoc({ cls, subject, notes, items, paragraphs, includeTranscript: withText.checked, photos });
    md = toMarkdown(doc);
    // Listo antes del toque: Safari solo abre el menú de compartir en el mismo toque.
    file = new File([md], `${safeName(`${subject ? subject.name + ' - ' : ''}${cls.title}`)}.md`, { type: 'text/plain' });
    preview.replaceChildren(...renderDoc(doc));
  }
  build();

  const copy = () => {
    const fallback = () => toast('No se pudo copiar. Usa Compartir.', { kind: 'warn' });
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(md).then(() => toast('Apuntes copiados.', { kind: 'ok' }), fallback);
    else fallback();
  };

  const controls = h('section', { class: 'card stack export-controls' },
    h('label', { class: 'switch' }, withText, h('span', {}, `Incluir la transcripción completa${paragraphs.length ? '' : ' (todavía no hay)'}`)),
    h('div', { class: 'btn-row' },
      h('button', { class: 'btn btn-primary', id: 'btn-share-md', onclick: () => shareFiles([file], cls.title) }, icon('share', 20), 'Compartir'),
      h('button', { class: 'btn btn-ghost', id: 'btn-copy-md', onclick: copy }, icon('copy', 18), 'Copiar')),
    h('button', { class: 'btn btn-ghost', id: 'btn-print', onclick: () => window.print() }, icon('download', 18), 'Imprimir o guardar PDF'),
    h('p', { class: 'muted small' }, 'Compartir manda un archivo de texto (.md) que abre Notas, Archivos o Google Docs. Para PDF: Imprimir › en la vista previa, Compartir › Guardar en Archivos.'));
  withText.disabled = !paragraphs.length;

  return h('div', { class: 'page export-page' },
    h('a', { class: 'back', href: `#/clase/${encodeURIComponent(cls.id)}` }, icon('back', 18), 'Volver a la clase'),
    h('h1', { class: 'page-title' }, 'Exportar apuntes'),
    controls,
    h('h2', { class: 'section-title' }, 'Vista previa'),
    preview);
}
