// Compartir archivos con el menú de iOS (Guardar en Archivos, Calendario, AirDrop…)
// o, si no hay menú, descargarlos.
//
// Safari solo abre el menú si navigator.share se llama directo desde el toque,
// sin esperas antes: prepara los File ANTES de que el usuario toque.

import { h, toast } from './ui.js';

/**
 * @returns {Promise<'shared'|'downloaded'|'cancelled'>}
 */
export function shareFiles(files, title) {
  if (navigator.canShare && navigator.canShare({ files })) {
    return navigator.share({ files, title }).then(() => 'shared', (err) => {
      if (err && err.name === 'AbortError') return 'cancelled'; // cerraste el menú
      downloadFiles(files);
      return 'downloaded';
    });
  }
  downloadFiles(files);
  return Promise.resolve('downloaded');
}

/** Respaldo cuando no hay menú de compartir: descarga cada archivo. */
export function downloadFiles(files) {
  for (const f of files) {
    const url = URL.createObjectURL(f);
    const a = h('a', { href: url, download: f.name, hidden: true });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  }
  toast(files.length === 1 ? `Descargando ${files[0].name}…` : `Descargando ${files.length} archivos…`);
}

/** Nombre de archivo seguro (sin / : * ? " < > |). */
export const safeName = (s) => String(s).replace(/[\\/:*?"<>|\u0000-\u001f]/g, '-').replace(/\s+/g, ' ').trim();
