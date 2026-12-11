// Utilidades de interfaz. Todo el texto entra con textContent (nunca innerHTML),
// así ningún texto (ni el de la IA en fases futuras) puede ejecutar código
// ni leer la clave de Groq.

export function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'dataset') Object.assign(el.dataset, v);
    else if (k === 'style') {
      for (const [prop, val] of Object.entries(v)) {
        if (prop.startsWith('--')) el.style.setProperty(prop, val);
        else el.style[prop] = val;
      }
    }
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else if (k in el && typeof v !== 'string') el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  append(el, children);
  return el;
}

function append(el, children) {
  for (const c of children.flat(Infinity)) {
    if (c == null || c === false) continue;
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
}

// Iconos de trazo fino (24×24), dibujados a mano para no cargar librerías.
const ICONS = {
  classes: 'M4 5.5h11.5a3 3 0 0 1 3 3V19H7a3 3 0 0 1-3-3V5.5Z M4 16a3 3 0 0 1 3-3h11.5 M8 8.5h6',
  mic: 'M12 3.5a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0v-5a3 3 0 0 1 3-3Z M6 11.5a6 6 0 0 0 12 0 M12 17.5V21',
  subjects: 'M4.5 6.5h15 M4.5 12h15 M4.5 17.5h9',
  settings: 'M12 9.2a2.8 2.8 0 1 0 0 5.6 2.8 2.8 0 0 0 0-5.6Z M19 12a7 7 0 0 0-.1-1.2l2-1.5-2-3.4-2.3 1a7 7 0 0 0-2-1.2L14.3 3h-4l-.3 2.6a7 7 0 0 0-2 1.2l-2.4-1-2 3.4 2 1.5a7 7 0 0 0 0 2.4l-2 1.5 2 3.4 2.4-1a7 7 0 0 0 2 1.2l.3 2.6h4l.3-2.6a7 7 0 0 0 2-1.2l2.3 1 2-3.4-2-1.5c.1-.4.1-.8.1-1.2Z',
  pause: 'M8.5 5.5v13 M15.5 5.5v13',
  play: 'M7.5 5.2v13.6L18.5 12 7.5 5.2Z',
  stop: 'M6.5 6.5h11v11h-11z',
  plus: 'M12 5v14 M5 12h14',
  back: 'M14.5 5.5 8 12l6.5 6.5',
  alert: 'M12 4 2.8 19.5h18.4L12 4Z M12 10v4.5 M12 17.2v.3',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  trash: 'M5 7h14 M9.5 7V4.5h5V7 M7 7l1 12.5h8L17 7',
  eye: 'M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z M12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5Z',
  sun: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z M12 2.5v2 M12 19.5v2 M2.5 12h2 M19.5 12h2',
  edit: 'M4.5 19.5h4l10-10-4-4-10 10v4Z',
  star: 'M12 3.8l2.5 5.2 5.7.7-4.2 3.9 1.1 5.6L12 16.4l-5.1 2.8 1.1-5.6-4.2-3.9 5.7-.7L12 3.8Z',
  moon: 'M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10Z',
  share: 'M12 14.5V3.5 M8 7.5l4-4 4 4 M6.5 11H5v9.5h14V11h-1.5',
  close: 'M6.5 6.5l11 11 M17.5 6.5l-11 11',
  copy: 'M8.5 8.5h10v11h-10z M5.5 15.5v-11h10',
  refresh: 'M19 12a7 7 0 1 1-2.05-4.95 M19 4.5v4h-4',
  text: 'M5 6.5h14 M5 11h14 M5 15.5h9',
  calendar: 'M4.5 6.5h15v13h-15z M4.5 10.5h15 M8.5 4v4 M15.5 4v4',
  cards: 'M7 5.5h12v10H7z M4.5 8.5v10h12',
  search: 'M10.5 4.5a6 6 0 1 0 0 12 6 6 0 0 0 0-12Z M15 15l4.5 4.5',
  list: 'M9 6.5h10.5 M9 12h10.5 M9 17.5h10.5 M4.5 6.5h.5 M4.5 12h.5 M4.5 17.5h.5',
  download: 'M12 4v11 M7.5 10.5 12 15l4.5-4.5 M5 19.5h14',
  quiz: 'M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17Z M9.6 9.6a2.4 2.4 0 1 1 3.4 2.2c-.6.3-1 .9-1 1.6v.4 M12 16.6v.4',
  camera: 'M4.5 8h3l1.7-2.5h5.6L16.5 8h3a1 1 0 0 1 1 1v9.5a1 1 0 0 1-1 1h-15a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1Z M12 10.2a3.6 3.6 0 1 0 0 7.2 3.6 3.6 0 0 0 0-7.2Z',
  image: 'M4.5 5h15a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1h-15a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z M3.5 15.5l4.8-4.6 4 3.8 2.6-2.4 5.6 5.2 M15.5 8.6a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 0 0 0-2.6Z',
};

export function icon(name, size = 22) {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('width', size);
  svg.setAttribute('height', size);
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('class', 'icon');
  const path = document.createElementNS(NS, 'path');
  path.setAttribute('d', ICONS[name] || '');
  svg.append(path);
  return svg;
}

// ---------- Formatos ----------
export function fmtDuration(ms) {
  const total = Math.max(0, Math.floor((ms || 0) / 1000));
  const hh = Math.floor(total / 3600);
  const mm = Math.floor((total % 3600) / 60);
  const ss = total % 60;
  const p = (n) => String(n).padStart(2, '0');
  return hh ? `${hh}:${p(mm)}:${p(ss)}` : `${p(mm)}:${p(ss)}`;
}

export function fmtBytes(n) {
  if (n == null) return '—';
  if (n < 1024) return `${n} B`;
  if (n < 1024 ** 2) return `${(n / 1024).toFixed(0)} KB`;
  if (n < 1024 ** 3) return `${(n / 1024 ** 2).toFixed(1)} MB`;
  return `${(n / 1024 ** 3).toFixed(2)} GB`;
}

const dateFmt = new Intl.DateTimeFormat('es-MX', { weekday: 'long', day: 'numeric', month: 'long' });
const shortDateFmt = new Intl.DateTimeFormat('es-MX', { weekday: 'short', day: 'numeric', month: 'short' });
const timeFmt = new Intl.DateTimeFormat('es-MX', { hour: 'numeric', minute: '2-digit' });

export const fmtDate = (t) => dateFmt.format(new Date(t));
export const fmtShortDate = (t) => shortDateFmt.format(new Date(t));
export const fmtTime = (t) => timeFmt.format(new Date(t));

// ---------- Avisos ----------
let toastTimer = null;
export function toast(message, { kind = 'info', ms = 3500 } = {}) {
  let el = document.getElementById('toast');
  if (!el) {
    el = h('div', { id: 'toast', role: 'status', 'aria-live': 'polite' });
    document.body.append(el);
  }
  el.textContent = message;
  el.dataset.kind = kind;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), ms);
}

/**
 * Diálogo modal con <dialog>. Devuelve una promesa con el valor del botón
 * pulsado (o null al cancelar).
 * buttons: [{ label, value, kind: 'primary'|'danger'|'ghost' }]
 */
export function dialog({ title, body = [], buttons = [{ label: 'Aceptar', value: true, kind: 'primary' }] }) {
  return new Promise((resolve) => {
    const dlg = h('dialog', { class: 'sheet glass' },
      h('form', { method: 'dialog', class: 'sheet-inner' },
        h('h2', { class: 'sheet-title' }, title),
        ...[].concat(body).map((b) => (typeof b === 'string' ? h('p', {}, b) : b)),
        h('div', { class: 'sheet-actions' },
          buttons.map((b) => h('button', { class: `btn btn-${b.kind || 'ghost'}`, value: String(b.value), formNoValidate: !!b.novalidate }, b.label)),
        ),
      ),
    );
    dlg.addEventListener('close', () => {
      const v = dlg.returnValue;
      dlg.remove();
      const match = buttons.find((b) => String(b.value) === v);
      resolve(match ? match.value : null);
    });
    dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(''); }); // tocar fuera = cancelar
    document.body.append(dlg);
    dlg.showModal();
  });
}

export const confirmDialog = (title, message, okLabel = 'Aceptar', kind = 'primary') =>
  dialog({ title, body: message, buttons: [{ label: 'Cancelar', value: false, kind: 'ghost', novalidate: true }, { label: okLabel, value: true, kind }] });
