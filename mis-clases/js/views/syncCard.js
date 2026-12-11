// Tarjeta de Ajustes: sincronizar con tu repositorio privado de GitHub.

import * as db from '../db.js';
import { h, icon, toast, confirmDialog, fmtTime } from '../ui.js';
import { connect, disconnect, getConfig, getStatus, syncNow, syncEvents, isRunning } from '../sync.js';
import { tokenLooksValid } from '../syncCore.js';

const pl = (n, one, many) => `${n} ${n === 1 ? one : many}`;

export function ago(t, now = Date.now()) {
  const s = Math.max(0, Math.round((now - t) / 1000));
  if (s < 45) return 'hace un momento';
  const m = Math.round(s / 60);
  if (m < 60) return `hace ${pl(m, 'minuto', 'minutos')}`;
  const hrs = Math.round(m / 60);
  if (hrs < 24) return `hace ${pl(hrs, 'hora', 'horas')}`;
  return `el ${new Date(t).toLocaleDateString('es-MX', { day: 'numeric', month: 'short' })} a las ${fmtTime(t)}`;
}

export async function syncCard() {
  const el = h('section', { class: 'card stack sync-card', id: 'sync-card' });
  let cleanupFns = [];

  async function draw() {
    const cfg = await getConfig();
    el.replaceChildren(h('h2', { class: 'card-title' }, 'Sincronizar entre dispositivos'));
    if (cfg) await drawConnected(cfg);
    else await drawSetup();
  }

  async function drawSetup() {
    const savedRepo = await db.getSetting('syncRepo', '');
    const repoInput = h('input', {
      id: 'sync-repo', type: 'text', autocomplete: 'off', autocapitalize: 'off', spellcheck: false, inputmode: 'url',
      placeholder: 'usuario/mis-clases-datos', value: savedRepo,
    });
    const tokenInput = h('input', {
      id: 'sync-token', type: 'password', autocomplete: 'off', autocapitalize: 'off', spellcheck: false,
      placeholder: 'github_pat_…', 'aria-label': 'Llave de acceso de GitHub',
    });
    const status = h('p', { class: 'field-status', id: 'sync-status', role: 'status' });
    const say = (text, kind = '') => { status.textContent = text; status.dataset.kind = kind; };
    const btn = h('button', { class: 'btn btn-primary', id: 'btn-sync-connect', onclick: async () => {
      const token = tokenInput.value.trim();
      if (!repoInput.value.trim()) return say('Escribe el nombre del repositorio.', 'warn');
      if (!token) return say('Pega tu llave de acceso.', 'warn');
      if (!tokenLooksValid(token)) return say('Esa llave no parece de GitHub: debe empezar con github_pat_. Cópiala completa.', 'warn');
      btn.disabled = true;
      say('Revisando el repositorio…');
      try {
        const full = await connect({ repo: repoInput.value, token });
        say(`Conectado a ${full}. Sincronizando…`, 'ok');
        await syncNow({ reason: 'conectar' });
        await draw();
      } catch (err) {
        say(err.message, err.kind === 'network' ? 'warn' : 'error');
      } finally {
        btn.disabled = false;
      }
    } }, 'Conectar y sincronizar');

    const link = (href, text) => h('a', { href, target: '_blank', rel: 'noopener noreferrer' }, text);
    el.append(
      h('p', { class: 'muted' }, 'Ten tus clases al día en el iPhone y el iPad. Se guardan en un repositorio privado de tu cuenta de GitHub. El audio no viaja: se queda en el dispositivo donde grabaste.'),
      h('details', { class: 'sync-steps' },
        h('summary', {}, 'Cómo prepararlo (una sola vez)'),
        h('ol', { class: 'steps' },
          h('li', {}, 'En GitHub crea un repositorio ', h('strong', {}, 'privado'), ' (por ejemplo mis-clases-datos): ', link('https://github.com/new', 'github.com/new'), '.'),
          h('li', {}, 'Crea una llave en ', link('https://github.com/settings/personal-access-tokens/new', 'Settings › Developer settings › Fine-grained tokens'), '.'),
          h('li', {}, 'En "Repository access" elige ', h('strong', {}, 'Only select repositories'), ' y solo ese repositorio. En permisos del repositorio pon ', h('strong', {}, 'Contents: Read and write'), '.'),
          h('li', {}, 'Elige cuándo vence (si vence, creas otra y la pegas aquí). Copia la llave y pégala abajo. Haz lo mismo en tu otro dispositivo, con el mismo repositorio.'))),
      h('label', { class: 'field' }, h('span', {}, 'Repositorio'), repoInput),
      h('label', { class: 'field' }, h('span', {}, 'Llave de acceso'),
        h('div', { class: 'input-row' }, tokenInput,
          h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Mostrar u ocultar llave', onclick: () => { tokenInput.type = tokenInput.type === 'password' ? 'text' : 'password'; } }, icon('eye', 20)))),
      h('p', { class: 'muted small' }, 'La llave se guarda solo en este dispositivo y nunca se sube a ningún lado.'),
      status,
      h('div', { class: 'btn-row' }, btn),
    );
  }

  async function drawConnected(cfg) {
    const line = h('p', { class: 'sync-state', id: 'sync-state', role: 'status' });
    const nowBtn = h('button', { class: 'btn btn-primary', id: 'btn-sync-now', onclick: () => { syncNow({ reason: 'manual' }); paint(); } }, icon('refresh', 20), 'Sincronizar ahora');
    async function paint() {
      const st = await getStatus();
      line.replaceChildren();
      if (isRunning()) {
        line.dataset.kind = 'busy';
        line.append(icon('refresh', 18), 'Sincronizando…');
        nowBtn.disabled = true;
        return;
      }
      nowBtn.disabled = false;
      if (!st) { line.dataset.kind = ''; line.append('Todavía no se ha sincronizado.'); return; }
      if (st.ok) {
        line.dataset.kind = 'ok';
        const bits = [];
        if (st.pulled) bits.push(`${pl(st.pulled, 'cambio llegó', 'cambios llegaron')}`);
        if (st.pushed) bits.push(`${pl(st.pushed, 'cambio subió', 'cambios subieron')}`);
        line.append(icon('check', 18), `Al día · ${ago(st.at)}${bits.length ? ` (${bits.join(', ')})` : ''}.${st.more ? ' Faltan fotos por subir: siguen en un momento.' : ''}`);
      } else {
        line.dataset.kind = ['network', 'rate', 'server', 'conflict'].includes(st.kind) ? 'warn' : 'error';
        line.append(`${st.error}${st.lastOk ? ` Última vez al día: ${ago(st.lastOk)}.` : ''}`);
      }
    }
    const onChange = () => setTimeout(paint, 0); // después de que termine de cerrar la vuelta
    syncEvents.addEventListener('start', onChange);
    syncEvents.addEventListener('change', onChange);
    cleanupFns.push(() => { syncEvents.removeEventListener('start', onChange); syncEvents.removeEventListener('change', onChange); });
    const tick = setInterval(paint, 30_000);
    cleanupFns.push(() => clearInterval(tick));

    el.append(
      line,
      h('dl', { class: 'sync-facts' },
        h('dt', {}, 'Repositorio'), h('dd', { class: 'mono' }, cfg.full),
        h('dt', {}, 'Llave'), h('dd', { class: 'mono' }, `…${cfg.token.slice(-4)}`)),
      h('p', { class: 'muted small' }, 'Se sincroniza solo: al abrir la app, al volver a ella y unos segundos después de cada cambio. Si no hay internet, lo intenta otra vez después; no se borra nada.'),
      h('div', { class: 'btn-row' },
        nowBtn,
        h('button', { class: 'btn btn-ghost', id: 'btn-sync-disconnect', onclick: async () => {
          if (!(await confirmDialog('¿Desconectar este dispositivo?', 'Se borra la llave de aquí. Tus clases se quedan en este dispositivo y en el repositorio.', 'Desconectar', 'danger'))) return;
          await disconnect();
          toast('Este dispositivo ya no se sincroniza.');
          for (const f of cleanupFns) f();
          cleanupFns = [];
          draw();
        } }, 'Desconectar')),
    );
    paint();
  }

  await draw();
  return { el, cleanup: () => { for (const f of cleanupFns) f(); } };
}
