// Revisiones de accesibilidad compartidas por las pruebas.

/**
 * Contraste WCAG AA de todo el texto visible: 4.5 normal, 3 grande.
 * Compone los fondos semitransparentes; salta lo que tiene imagen o degradado de fondo.
 *
 * Vidrio (backdrop-filter): lo que pasa detrás cambia al hacer scroll, así que se
 * revisa con el PEOR fondo posible: negro puro y blanco puro (bajo un diálogo modal,
 * los dos atenuados por su ::backdrop, que siempre está en medio). El texto tiene que
 * pasar con los dos, y su color no puede quedar entre ambos (habría un fondo intermedio
 * con contraste 1:1).
 */
export function contrastIssues(p) {
  return p.evaluate(() => {
    const parse = (c) => {
      const m = c && c.match(/rgba?\(([^)]+)\)/);
      if (!m) return null;
      const [r, g, b, a = 1] = m[1].split(/[\s,/]+/).filter(Boolean).map(Number);
      return { r, g, b, a };
    };
    const over = (t, u) => ({ r: t.r * t.a + u.r * (1 - t.a), g: t.g * t.a + u.g * (1 - t.a), b: t.b * t.a + u.b * (1 - t.a), a: 1 });
    const BLACK = { r: 0, g: 0, b: 0, a: 1 };
    const WHITE = { r: 255, g: 255, b: 255, a: 1 };
    const compose = (layers, base) => { for (let i = layers.length - 1; i >= 0; i--) base = over(layers[i], base); return base; };
    const blurs = (cs) => [cs.backdropFilter, cs.webkitBackdropFilter].some((v) => v && v !== 'none');
    // Devuelve los fondos a revisar: uno normal, o dos (peor caso) si hay vidrio debajo.
    const backgrounds = (el) => {
      const layers = [];
      for (let e = el; e; e = e.parentElement) {
        const cs = getComputedStyle(e);
        if (cs.backgroundImage !== 'none') return null;
        const c = parse(cs.backgroundColor);
        if (c && c.a > 0) layers.push(c);
        if (c && c.a >= 1) return { glass: false, list: [compose(layers, WHITE)] };
        if (blurs(cs)) {
          const dlg = e.closest('dialog[open]');
          const dim = dlg ? parse(getComputedStyle(dlg, '::backdrop').backgroundColor) : null;
          const behind = (b) => (dim && dim.a > 0 ? over(dim, b) : b);
          return { glass: true, list: [compose(layers, behind(BLACK)), compose(layers, behind(WHITE))] };
        }
      }
      return { glass: false, list: [compose(layers, WHITE)] };
    };
    const lum = ({ r, g, b }) => {
      const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
      return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
    };
    const ratio = (x, y) => { const [a, b] = [lum(x), lum(y)].sort((m, n) => n - m); return (a + 0.05) / (b + 0.05); };
    const out = [];
    const seen = new Set();
    const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) {
      const node = walk.currentNode;
      const el = node.parentElement;
      if (!node.textContent.trim() || !el || seen.has(el)) continue;
      seen.add(el);
      const box = el.getBoundingClientRect();
      if (box.width <= 1 || box.height <= 1) continue; // oculto o solo para lectores de pantalla
      if (el.closest('dialog:not([open]), [hidden], :disabled, [aria-disabled="true"], details:not([open]) > :not(summary)')) continue;
      const cs = getComputedStyle(el);
      if (cs.visibility === 'hidden') continue;
      let op = 1;
      for (let e = el; e; e = e.parentElement) op *= Number(getComputedStyle(e).opacity);
      if (op < 1) continue; // atenuado a propósito
      const bgs = backgrounds(el);
      const fg = parse(cs.color);
      if (!bgs || !fg) continue;
      let r = Math.min(...bgs.list.map((bg) => ratio(fg.a < 1 ? over(fg, bg) : fg, bg)));
      if (bgs.glass && fg.a >= 1) {
        const [lo, hi] = bgs.list.map(lum).sort((m, n) => m - n);
        const lf = lum(fg);
        if (lf > lo && lf < hi) r = 1; // algún fondo intermedio lo borraría
      }
      const size = parseFloat(cs.fontSize);
      const large = size >= 24 || (size >= 18.66 && Number(cs.fontWeight) >= 700);
      if (r < (large ? 3 : 4.5)) out.push(`${el.tagName.toLowerCase()}${el.className && typeof el.className === 'string' ? '.' + el.className.split(' ')[0] : ''} «${node.textContent.trim().slice(0, 28)}» ${r.toFixed(2)}${bgs.glass ? ' (vidrio, peor fondo)' : ''}`);
    }
    return out;
  });
}
