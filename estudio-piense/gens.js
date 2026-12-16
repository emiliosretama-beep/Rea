/* Estudio PIENSE II: temas, teoría y generadores de ejercicios.
   Cada generador devuelve {q, ch, a, ex}: pregunta (HTML), 4 opciones (HTML),
   índice de la correcta y explicación paso a paso (HTML). Todo sin calculadora. */
(() => {
const R = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;
const pick = a => a[R(0, a.length - 1)];
const shuf = a => { for (let i = a.length - 1; i > 0; i--) { const j = R(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a; };
const lcm = (a, b) => a / gcd(a, b) * b;
const M = '−'; // signo menos tipográfico
const neg = n => (n < 0 ? M + Math.abs(n) : '' + n);
const par = n => (n < 0 ? `(${M}${Math.abs(n)})` : '' + n);
const pm = n => (n === 0 ? '' : n < 0 ? ` ${M} ${-n}` : ` + ${n}`);
const fmtD = x => neg(+x.toFixed(4));
const fmtN = x => (x < 0 ? M : '') + Math.abs(x).toLocaleString('es-MX', { maximumFractionDigits: 4 });
const money = x => '$' + x.toLocaleString('es-MX');
const X2 = 'x<sup>2</sup>', X3 = 'x<sup>3</sup>';
const fracH = (t, b) => `<span class="fr"><span>${t}</span><span>${b}</span></span>`;
const frU = (n, d) => (n < 0 ? M : '') + fracH(Math.abs(n), d);
function fr(n, d) {
  if (d < 0) { n = -n; d = -d; }
  const g = gcd(n, d) || 1; n /= g; d /= g;
  if (d === 1) return neg(n);
  return frU(n, d);
}
const rad = n => `√<span class="rad">${n}</span>`;
function poly(ts) {
  let s = '';
  for (const [c, v] of ts) {
    if (!c) continue;
    const ab = Math.abs(c), body = (ab === 1 && v ? '' : ab) + v;
    s += s ? (c < 0 ? ` ${M} ` : ' + ') + body : (c < 0 ? M : '') + body;
  }
  return s || '0';
}
const steps = a => '<ol>' + a.map(s => `<li>${s}</li>`).join('') + '</ol>';
function factor(n) {
  const f = []; let p = 2;
  while (n > 1) { let e = 0; while (n % p === 0) { n /= p; e++; } if (e) f.push(p + (e > 1 ? `<sup>${e}</sup>` : '')); p++; }
  return f.join(' × ');
}
// Opciones a partir de cadenas (ya canónicas: valores iguales dan la misma cadena)
function mc(c, ds, fill) {
  const s = [c];
  for (const d of ds) { if (d != null && !s.includes(d)) s.push(d); if (s.length === 4) break; }
  let g = 0;
  while (s.length < 4 && g++ < 200) { const f = fill(); if (f != null && !s.includes(f)) s.push(f); }
  const ch = shuf(s.slice());
  return { ch, a: ch.indexOf(c) };
}
// Opciones numéricas
function mcn(c, ds, f = neg, intOnly = true) {
  const v = [c];
  for (const d of ds) {
    if (d == null || !isFinite(d) || (intOnly && !Number.isInteger(d))) continue;
    if (!v.some(x => Math.abs(x - d) < 1e-9)) v.push(d);
    if (v.length === 4) break;
  }
  let g = 0;
  while (v.length < 4 && g++ < 200) {
    const sp = Math.max(3, Math.round(Math.abs(c) * 0.3));
    const d = c + pick([-1, 1]) * R(1, sp);
    if (c > 0 && d <= 0) continue;
    if (!v.some(x => Math.abs(x - d) < 1e-9)) v.push(d);
  }
  const s = v.map(f), ch = shuf(s.slice());
  return { ch, a: ch.indexOf(f(c)) };
}
const Q = (q, r, ex) => ({ q, ch: r.ch, a: r.a, ex: Array.isArray(ex) ? steps(ex) : ex });

/* ---------- Figuras SVG ---------- */
const svg = (lbl, body) => `<svg class="fig" viewBox="0 0 240 160" role="img" aria-label="${lbl}">${body}</svg>`;
const T = (x, y, t, a = 'middle') => `<text x="${x}" y="${y}" text-anchor="${a}">${t}</text>`;
const figRight = (a, b, c) => svg('Triángulo rectángulo', `<polygon points="40,130 200,130 40,30"/><path class="aux" d="M40,116 h14 v14"/>${T(120, 152, b)}${T(30, 84, a, 'end')}${T(132, 72, c, 'start')}`);
const figRect = (b, h) => svg('Rectángulo', `<rect x="40" y="30" width="160" height="96" rx="2"/>${T(120, 150, b)}${T(210, 82, h, 'start')}`);
const figTri = (b, h) => svg('Triángulo con su altura', `<polygon points="25,130 215,130 85,28"/><path class="aux" d="M85,28 V130"/>${T(120, 152, b)}${T(93, 86, h, 'start')}`);
const figTrap = (B, b, h) => svg('Trapecio', `<polygon points="20,130 220,130 165,36 70,36"/><path class="aux" d="M70,36 V130"/>${T(120, 152, B)}${T(118, 28, b)}${T(78, 90, h, 'start')}`);
const figCirc = (lbl) => svg('Círculo con su radio', `<circle cx="120" cy="80" r="62"/><path d="M120,80 H182"/><circle class="dot" cx="120" cy="80" r="3"/>${T(151, 72, lbl)}`);

const NOF = 'style="fill:none"';
const arrowsAt = ys => ys.map(y => `<path ${NOF} d="M214,${y - 5} l8,5 l-8,5"/>`).join('');
function figParal(th, tr, tl, br, bl) {
  const r = th * Math.PI / 180, c = Math.cos(r), s = Math.sin(r), y1 = 42, y2 = 122, x1 = 92, x2 = x1 + (y2 - y1) * c / s, ext = 34 / s;
  const B = { LR: [1 + c, s], UL: [-1 - c, -s], LL: [-1 + c, s], UR: [1 - c, -s] };
  const lab = (x, y, reg, t) => { const [u, v] = B[reg], n = Math.hypot(u, v); const k = 30 + t.length * 2.2; return T((x + u / n * k).toFixed(1), (y + v / n * k * 0.75 + 5).toFixed(1), t); };
  return svg('Dos rectas paralelas m y n cortadas por una transversal', `<path ${NOF} d="M12,${y1} H220 M12,${y2} H220 M${(x1 - c * ext).toFixed(1)},${(y1 - s * ext).toFixed(1)} L${(x2 + c * ext).toFixed(1)},${(y2 + s * ext).toFixed(1)}"/>${arrowsAt([y1, y2])}${T(232, y1 + 5, 'm')}${T(232, y2 + 5, 'n')}${lab(x1, y1, tr, tl)}${lab(x2, y2, br, bl)}`);
}
function figTriPar(al, ga) {
  const A = [120, 38], y = 125, h = y - A[1], Bx = A[0] - h / Math.tan(al * Math.PI / 180), Cx = A[0] + h / Math.tan(ga * Math.PI / 180);
  const u = (p, q) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); return [(q[0] - p[0]) / d, (q[1] - p[1]) / d]; };
  const inner = (p, q1, q2, k) => { const a = u(p, q1), b = u(p, q2), n = Math.hypot(a[0] + b[0], a[1] + b[1]); return [p[0] + (a[0] + b[0]) / n * k, p[1] + (a[1] + b[1]) / n * k + 5]; };
  const xA = inner(A, [Bx, y], [Cx, y], 30), gC = inner([Cx, y], A, [Bx, y], 30);
  return svg('Triángulo ABC entre dos rectas paralelas', `<path ${NOF} d="M12,${A[1]} H220 M12,${y} H220"/>${arrowsAt([A[1], y])}<polygon points="${A[0]},${A[1]} ${Bx.toFixed(1)},${y} ${Cx.toFixed(1)},${y}"/>${T(232, A[1] + 5, 'm')}${T(232, y + 5, 'n')}${T(A[0], A[1] - 8, 'A')}${T(Bx.toFixed(1), y + 18, 'B')}${T(Cx.toFixed(1), y + 18, 'C')}${T(A[0] - 30, A[1] + 17, al + '°', 'end')}${T(xA[0].toFixed(1), xA[1].toFixed(1), 'x')}${T(gC[0].toFixed(1), gC[1].toFixed(1), ga + '°')}`);
}
const figTriAlg = (a, b, c) => svg('Triángulo con ángulos expresados con x', `<polygon points="28,132 216,132 92,34"/>${T(92, 24, a)}${T(44, 124, b, 'start')}${T(184, 124, c, 'end')}`);
function figAng(total, v2, l1, l2) {
  const O = total === 90 ? [52, 128] : [120, 118], r = v2 * Math.PI / 180, R2 = total === 90 ? 120 : 92;
  const tip = [O[0] + Math.cos(r) * R2, O[1] - Math.sin(r) * R2];
  const pos = (a, k) => [O[0] + Math.cos(a) * k, O[1] - Math.sin(a) * k + 5];
  const p2 = pos(r / 2, total === 90 ? 72 : 56), p1 = total === 90 ? [O[0] + 9, O[1] - Math.max(56, Math.min(104, 84 * Math.tan(r))) + 5] : pos((r + Math.PI) / 2, 56);
  const base = total === 90 ? `M${O[0]},16 V${O[1]} H220 M${O[0]},${O[1] - 14} h14 v14` : `M14,${O[1]} H226`;
  return svg(total === 90 ? 'Ángulo recto dividido en dos ángulos' : 'Ángulo llano dividido en dos ángulos', `<path ${NOF} d="${base} M${O[0]},${O[1]} L${tip[0].toFixed(1)},${tip[1].toFixed(1)}"/>${T(p1[0].toFixed(1), p1[1].toFixed(1), l1, total === 90 ? 'start' : 'end')}${T(p2[0].toFixed(1), p2[1].toFixed(1), l2, 'start')}`);
}
function figPlane(m, b, pts) {
  const U = 16, X = v => 120 + v * U, Y = v => 80 - v * U, L = 4.4;
  let lo = -L, hi = L; if (m) { const xa = (L - b) / m, xb = (-L - b) / m; lo = Math.max(-L, Math.min(xa, xb)); hi = Math.min(L, Math.max(xa, xb)); }
  const ticks = [-4, -3, -2, -1, 1, 2, 3, 4].map(v => `M${X(v)},77 v6 M117,${Y(v)} h6`).join(' ');
  return svg('Recta en el plano cartesiano', `<path ${NOF} class="aux2" d="M${X(-4.8)},80 H${X(4.8)} M120,${Y(-4.8)} V${Y(4.8)} ${ticks}"/><path ${NOF} d="M${X(4.8) - 6},75 l7,5 l-7,5 M115,${Y(4.8) + 6} l5,-7 l5,7"/>${T(X(4.8) + 2, 96, 'x')}${T(130, Y(4.8) + 6, 'y')}<path ${NOF} class="ln" d="M${X(lo).toFixed(1)},${Y(m * lo + b).toFixed(1)} L${X(hi).toFixed(1)},${Y(m * hi + b).toFixed(1)}"/>${pts.map(([px, py]) => { const nx = m < 0 ? 1 : -1, ny = -1, an = nx > 0 ? 'start' : 'end'; return `<circle class="dot" cx="${X(px)}" cy="${Y(py)}" r="3.5"/>${T(X(px) + nx * 9, Y(py) + ny * 9 + (px === 0 && nx < 0 ? 0 : 0), `(${neg(px)}, ${neg(py)})`, an)}`; }).join('')}`);
}
const monoS = (c, e) => (c === 1 ? '' : c === -1 ? M : neg(c)) + Object.entries(e).filter(([, k]) => k).map(([l, k]) => l + (k > 1 ? `<sup>${k}</sup>` : '')).join('');

/* ---------- Áreas y temas ---------- */
const AREAS = [
  { id: 'num', name: 'Numeración y operaciones', short: 'Numeración' },
  { id: 'alg', name: 'Álgebra', short: 'Álgebra' },
  { id: 'geo', name: 'Geometría y medición', short: 'Geometría' },
  { id: 'est', name: 'Estadística y probabilidad', short: 'Estadística' },
  { id: 'raz', name: 'Razonamiento (series y patrones)', short: 'Razonamiento' },
];
// [id, área, nombre, búsqueda para videos, teoría]
const TOPICS = [
  ['fsum', 'num', 'Suma y resta de fracciones', 'suma y resta de fracciones con diferente denominador',
    `Para sumar o restar fracciones necesitas el <b>mismo denominador</b>. Busca el mcm de los denominadores, convierte cada fracción y opera solo los numeradores. Al final, simplifica.<p class="ej">Ejemplo: ${frU(1, 4)} + ${frU(1, 6)} = ${frU(3, 12)} + ${frU(2, 12)} = ${frU(5, 12)}</p>`],
  ['fmul', 'num', 'Multiplicación y división de fracciones', 'multiplicación y división de fracciones',
    `Multiplicar: numerador por numerador y denominador por denominador. Dividir: multiplica por el <b>recíproco</b> de la segunda fracción (voltéala). Una fracción <i>de</i> una cantidad: divide entre el denominador y multiplica por el numerador (${frU(5, 6)} de 120 = 120 ÷ 6 × 5 = 100).<p class="ej">Ejemplo: ${frU(2, 3)} ÷ ${frU(4, 5)} = ${frU(2, 3)} × ${frU(5, 4)} = ${frU(10, 12)} = ${frU(5, 6)}</p>`],
  ['jer', 'num', 'Jerarquía de operaciones', 'jerarquía de operaciones',
    `Orden: 1) paréntesis, 2) potencias y raíces, 3) multiplicaciones y divisiones de izquierda a derecha, 4) sumas y restas de izquierda a derecha.<p class="ej">Ejemplo: 5 + 3 × 4 = 5 + 12 = 17 (no 32)</p>`],
  ['sig', 'num', 'Leyes de los signos', 'leyes de los signos multiplicación división suma resta',
    `Multiplicación y división: signos iguales dan <b>+</b>, signos diferentes dan <b>${M}</b>. Restar un número es sumar su opuesto.<p class="ej">Ejemplo: (${M}6) × (${M}3) = 18; 4 ${M} (${M}5) = 4 + 5 = 9</p>`],
  ['pot', 'num', 'Potencias y leyes de los exponentes', 'leyes de los exponentes',
    `a<sup>m</sup> · a<sup>n</sup> = a<sup>m+n</sup> · ${fracH('a<sup>m</sup>', 'a<sup>n</sup>')} = a<sup>m${M}n</sup> · (a<sup>m</sup>)<sup>n</sup> = a<sup>m·n</sup> · a<sup>0</sup> = 1.<p class="ej">Ejemplo: 2<sup>3</sup> · 2<sup>2</sup> = 2<sup>5</sup> = 32</p>`],
  ['raiz', 'num', 'Raíz cuadrada y radicales', 'simplificación de radicales raíz cuadrada',
    `Para simplificar ${rad('n')}, busca el mayor cuadrado perfecto que divida a n. Además ${rad('a')} · ${rad('b')} = ${rad('a·b')}. Ojo: ${rad('a')} + ${rad('b')} no es ${rad('a + b')}.<p class="ej">Ejemplo: ${rad(50)} = ${rad('25 × 2')} = 5√2</p>`],
  ['porc', 'num', 'Porcentajes', 'porcentajes descuentos y aumentos',
    `x% significa x de cada 100: multiplica por ${fracH('x', '100')}. Truco mental: 10% es dividir entre 10; 25% es dividir entre 4; 50% es la mitad. Con descuento pagas (100 ${M} x)%.<p class="ej">Ejemplo: 15% de 80 = 8 + 4 = 12</p>`],
  ['mcd', 'num', 'MCD y mcm', 'máximo común divisor y mínimo común múltiplo problemas',
    `MCD: el mayor número que divide a ambos (repartir, cortar en partes iguales). mcm: el menor múltiplo común (coincidencias, “¿cuándo vuelven a coincidir?”). Factoriza en primos: MCD toma los comunes con menor exponente; mcm todos con el mayor exponente.<p class="ej">Ejemplo: 12 = 2<sup>2</sup>×3, 18 = 2×3<sup>2</sup> → MCD 6, mcm 36</p>`],
  ['prop', 'num', 'Razones, proporciones y regla de tres', 'regla de tres simple directa e inversa',
    `Directa: si una cantidad sube, la otra sube igual (precio y cantidad). Inversa: si una sube, la otra baja (trabajadores y días); ahí el producto se mantiene constante.<p class="ej">Ejemplo inversa: 4 obreros, 6 días → 24 días-obrero; 3 obreros tardan 8 días</p>`],
  ['dec', 'num', 'Fracciones y decimales', 'convertir fracción a decimal y decimal a fracción',
    `Fracción a decimal: divide numerador entre denominador. Decimal a fracción: escribe el número sin punto sobre 10, 100, 1000… (según las cifras decimales) y simplifica.<p class="ej">Ejemplo: 0.35 = ${frU(35, 100)} = ${frU(7, 20)}</p>`],
  ['ord', 'num', 'Orden de números reales', 'comparar y ordenar fracciones y decimales',
    `Para comparar fracciones y decimales, conviértelos todos a decimal (o a fracciones con igual denominador). Con negativos, el más alejado del cero es el menor.<p class="ej">Ejemplo: ${frU(3, 5)} = 0.6 > 0.58</p>`],
  ['lin', 'alg', 'Ecuaciones lineales', 'ecuaciones de primer grado con una incógnita',
    `Deja las x de un lado y los números del otro. Lo que suma pasa restando, lo que multiplica pasa dividiendo. Comprueba sustituyendo.<p class="ej">Ejemplo: 3x + 5 = 20 → 3x = 15 → x = 5</p>`],
  ['val', 'alg', 'Valor numérico de expresiones', 'valor numérico de expresiones algebraicas',
    `Sustituye la letra por el número <b>entre paréntesis</b> y respeta la jerarquía. Un negativo al cuadrado es positivo: (${M}3)<sup>2</sup> = 9.<p class="ej">Ejemplo: si x = ${M}2, x<sup>2</sup> + 3x = 4 ${M} 6 = ${M}2</p>`],
  ['sem', 'alg', 'Términos semejantes', 'reducción de términos semejantes',
    `Solo se suman términos con la <b>misma letra y el mismo exponente</b>. Suma sus coeficientes y conserva la parte literal.<p class="ej">Ejemplo: 5x + 2y ${M} 3x + y = 2x + 3y</p>`],
  ['polsum', 'alg', 'Suma y resta de polinomios', 'suma y resta de polinomios',
    `Agrupa términos semejantes (misma letra y mismo exponente). Al restar, el signo menos cambia el signo de <b>todos</b> los términos del segundo paréntesis.<p class="ej">Ejemplo: (2x<sup>2</sup> + 3x) ${M} (x<sup>2</sup> ${M} 5x) = 2x<sup>2</sup> + 3x ${M} x<sup>2</sup> + 5x = x<sup>2</sup> + 8x</p>`],
  ['mono', 'alg', 'Multiplicación y división de monomios', 'multiplicación y división de monomios',
    `Multiplicar: multiplica los coeficientes y suma los exponentes de cada letra (una letra sin exponente tiene exponente 1). Dividir: divide coeficientes y resta exponentes.<p class="ej">Ejemplo: (6p<sup>2</sup>q)(9pr) = 54p<sup>3</sup>qr</p>`],
  ['polm', 'alg', 'Multiplicación de polinomios', 'multiplicación de monomio por polinomio',
    `Multiplica el monomio por <b>cada</b> término: coeficientes se multiplican y exponentes de la misma letra se suman.<p class="ej">Ejemplo: 2x(3x ${M} 4) = 6x<sup>2</sup> ${M} 8x</p>`],
  ['prod', 'alg', 'Productos notables', 'productos notables binomio al cuadrado binomios conjugados',
    `(a + b)<sup>2</sup> = a<sup>2</sup> + 2ab + b<sup>2</sup> · (a + b)(a ${M} b) = a<sup>2</sup> ${M} b<sup>2</sup> · (x + a)(x + b) = x<sup>2</sup> + (a + b)x + ab.<p class="ej">Ejemplo: (x + 3)<sup>2</sup> = x<sup>2</sup> + 6x + 9</p>`],
  ['fact', 'alg', 'Factorización', 'factorización de trinomios factor común diferencia de cuadrados',
    `Primero busca factor común. Trinomio x<sup>2</sup> + bx + c: dos números que multiplicados den c y sumados den b. Diferencia de cuadrados: a<sup>2</sup> ${M} b<sup>2</sup> = (a + b)(a ${M} b).<p class="ej">Ejemplo: x<sup>2</sup> + 5x + 6 = (x + 2)(x + 3)</p>`],
  ['sis', 'alg', 'Sistemas de ecuaciones 2×2', 'sistemas de ecuaciones 2x2 método de eliminación',
    `Elimina una variable: multiplica las ecuaciones para que una letra tenga el mismo coeficiente y réstalas (o suma si tienen signo contrario). Luego sustituye. En opción múltiple, también puedes <b>probar las opciones</b> en ambas ecuaciones.<p class="ej">Ejemplo: x + y = 7, x ${M} y = 1 → 2x = 8 → x = 4, y = 3</p>`],
  ['des', 'alg', 'Desigualdades lineales', 'desigualdades lineales inecuaciones',
    `Se resuelven como ecuaciones, con una regla extra: si multiplicas o divides entre un número <b>negativo</b>, el signo de la desigualdad se invierte.<p class="ej">Ejemplo: ${M}2x &lt; 6 → x &gt; ${M}3</p>`],
  ['cuad', 'alg', 'Ecuaciones cuadráticas', 'ecuaciones cuadráticas por factorización',
    `Iguala a cero y factoriza; cada factor puede valer 0. Si es x<sup>2</sup> = k, hay dos soluciones: ±√k.<p class="ej">Ejemplo: x<sup>2</sup> ${M} x ${M} 6 = 0 → (x ${M} 3)(x + 2) = 0 → x = 3 o x = ${M}2</p>`],
  ['plan', 'alg', 'Problemas con ecuaciones', 'problemas de planteamiento de ecuaciones',
    `Llama x a lo que te preguntan, traduce el texto (“el doble” = 2x, “aumentado en” = +, “consecutivos” = x, x + 1, x + 2) y resuelve. Comprueba con el enunciado.<p class="ej">Ejemplo: el triple de un número menos 4 es 11 → 3x ${M} 4 = 11 → x = 5</p>`],
  ['pend', 'alg', 'Pendiente y recta', 'pendiente de una recta dados dos puntos',
    `Pendiente: m = ${fracH(`y<sub>2</sub> ${M} y<sub>1</sub>`, `x<sub>2</sub> ${M} x<sub>1</sub>`)}. En y = mx + b, m es la pendiente y b la ordenada al origen (donde corta al eje y).<p class="ej">Ejemplo: (1, 2) y (3, 8) → m = ${frU(6, 2)} = 3</p>`],
  ['recta', 'alg', 'Ecuación de la recta en una gráfica', 'ecuación de la recta a partir de su gráfica pendiente y ordenada',
    `Busca dónde corta la recta al eje y: esa es b. Toma dos puntos y calcula la pendiente m = ${fracH('cambio en y', 'cambio en x')}. Si baja de izquierda a derecha, m es negativa. Escribe y = mx + b.<p class="ej">Ejemplo: pasa por (0, 1) y (1, ${M}1) → m = ${M}2, b = 1 → y = ${M}2x + 1</p>`],
  ['ang', 'geo', 'Ángulos complementarios y suplementarios', 'ángulos complementarios y suplementarios',
    `Complementarios suman 90°. Suplementarios suman 180°. Opuestos por el vértice son iguales. Si los ángulos tienen x, suma las expresiones, iguala a 90 o 180 y despeja.<p class="ej">Ejemplo: el suplemento de 65° es 115°</p>`],
  ['tri', 'geo', 'Ángulos de un triángulo', 'suma de ángulos interiores de un triángulo',
    `Los ángulos interiores de un triángulo suman 180° (si traen x, suma las expresiones e iguala a 180). En un isósceles, los dos ángulos de la base son iguales. Un ángulo exterior es igual a la suma de los dos interiores no adyacentes.<p class="ej">Ejemplo: 50° y 70° → el tercero mide 60°</p>`],
  ['paral', 'geo', 'Paralelas cortadas por una transversal', 'ángulos entre rectas paralelas cortadas por una transversal',
    `Cuando una transversal corta dos paralelas se forman 8 ángulos: <b>todos los agudos miden lo mismo y todos los obtusos también</b> (correspondientes, alternos internos, alternos externos y opuestos por el vértice). Un agudo y un obtuso siempre suman 180°.<p class="ej">Ejemplo: si un ángulo mide 72° y su alterno interno mide 2x, entonces 2x = 72 → x = 36</p>`],
  ['pit', 'geo', 'Teorema de Pitágoras', 'teorema de pitágoras problemas',
    `En un triángulo rectángulo: c<sup>2</sup> = a<sup>2</sup> + b<sup>2</sup> (c es la hipotenusa, el lado opuesto al ángulo recto). Memoriza las ternas 3-4-5, 5-12-13, 8-15-17, 7-24-25 y sus múltiplos.<p class="ej">Ejemplo: catetos 6 y 8 → c = ${rad(100)} = 10</p>`],
  ['area', 'geo', 'Áreas de figuras planas', 'área de triángulo rectángulo trapecio',
    `Rectángulo: b × h. Triángulo: ${fracH('b × h', '2')}. Trapecio: ${fracH('(B + b) × h', '2')}. Cuadrado: l<sup>2</sup>. Las áreas van en unidades cuadradas (cm<sup>2</sup>).<p class="ej">Ejemplo: triángulo de base 10 y altura 6 → 30 cm<sup>2</sup></p>`],
  ['per', 'geo', 'Perímetros', 'perímetro de figuras planas problemas',
    `El perímetro es la suma de todos los lados (el contorno). Rectángulo: 2(b + h). Polígono regular: n × lado. Si te dan el área, primero encuentra el lado que falta.<p class="ej">Ejemplo: rectángulo de 5 × 3 → 16 cm</p>`],
  ['circ', 'geo', 'Círculo y circunferencia', 'área del círculo y perímetro de la circunferencia',
    `Área: πr<sup>2</sup>. Perímetro (longitud): 2πr = πd. Si te dan el diámetro, el radio es la mitad. En el examen suele dejarse el resultado “en términos de π”.<p class="ej">Ejemplo: r = 5 → área 25π, perímetro 10π</p>`],
  ['vol', 'geo', 'Volumen de sólidos', 'volumen de prisma cubo y cilindro',
    `Cubo: a<sup>3</sup>. Prisma rectangular: largo × ancho × alto. Cilindro: πr<sup>2</sup>h. El volumen va en unidades cúbicas (cm<sup>3</sup>).<p class="ej">Ejemplo: cilindro r = 3, h = 4 → 36π cm<sup>3</sup></p>`],
  ['pol', 'geo', 'Ángulos de polígonos', 'suma de ángulos interiores de un polígono',
    `Suma de ángulos interiores: (n ${M} 2) × 180°. En un polígono regular, cada ángulo interior mide ${fracH(`(n ${M} 2) × 180°`, 'n')} y cada exterior ${fracH('360°', 'n')}.<p class="ej">Ejemplo: hexágono → 720°, cada uno 120°</p>`],
  ['seme', 'geo', 'Semejanza y escalas', 'triángulos semejantes problemas de sombras escala',
    `Figuras semejantes tienen lados proporcionales. Sombras a la misma hora forman triángulos semejantes: ${fracH('altura', 'sombra')} es igual para todos. Escala 1:n significa que 1 cm del mapa son n cm reales.<p class="ej">Ejemplo: escala 1:100 000 → 1 cm = 1 km</p>`],
  ['conv', 'geo', 'Conversión de unidades', 'conversión de unidades de longitud área y volumen',
    `De unidad grande a chica, multiplica; de chica a grande, divide. Cuidado con las cuadradas: 1 m<sup>2</sup> = 10 000 cm<sup>2</sup>. Y 1 m<sup>3</sup> = 1000 L.<p class="ej">Ejemplo: 3.5 km = 3500 m</p>`],
  ['media', 'est', 'Media (promedio)', 'media aritmética promedio',
    `Media = ${fracH('suma de los datos', 'número de datos')}.<p class="ej">Ejemplo: 4, 6, 8 → 18 ÷ 3 = 6</p>`],
  ['med', 'est', 'Mediana, moda y rango', 'mediana moda y rango',
    `Mediana: el dato central con los datos <b>ordenados</b> (si son pares, el promedio de los dos centrales). Moda: el que más se repite. Rango: mayor ${M} menor.<p class="ej">Ejemplo: 3, 9, 4, 4, 7 → ordenados 3, 4, 4, 7, 9: mediana 4, moda 4, rango 6</p>`],
  ['falta', 'est', 'Promedio con dato faltante', 'calcular calificación que falta para un promedio',
    `Si quieres promedio p con n datos, la suma total debe ser n × p. Lo que falta = n × p ${M} lo que ya tienes.<p class="ej">Ejemplo: 7, 8, 9 y quieres 8.5 en 4 → 34 ${M} 24 = 10</p>`],
  ['graf', 'est', 'Tablas y gráficas', 'interpretación de gráficas de barras',
    `Lee con calma el título, las categorías y los valores. Las preguntas típicas: total, diferencia entre dos barras, cuál es mayor, promedio o porcentaje de una parte del total.<p class="ej">Ejemplo: si de 40 alumnos 10 prefieren futbol, es el 25%</p>`],
  ['prob', 'est', 'Probabilidad simple', 'probabilidad clásica ejercicios',
    `P = ${fracH('casos favorables', 'casos posibles')}. Siempre está entre 0 y 1. P(no A) = 1 ${M} P(A).<p class="ej">Ejemplo: 3 rojas y 5 azules → P(roja) = ${frU(3, 8)}</p>`],
  ['dado', 'est', 'Probabilidad con dados y monedas', 'probabilidad con dos dados y monedas',
    `Dos dados dan 36 resultados; la suma 7 es la más probable (6 formas). n monedas dan 2<sup>n</sup> resultados. Cuenta los casos favorables con una tabla o lista.<p class="ej">Ejemplo: P(suma 4) = ${frU(3, 36)} = ${frU(1, 12)}</p>`],
  ['cont', 'est', 'Conteo (principio multiplicativo)', 'principio multiplicativo combinaciones y permutaciones',
    `Si una decisión tiene a opciones y otra b, juntas tienen a × b. Si importa el orden y no se repite: n × (n ${M} 1) × … Para saludos o parejas: ${fracH(`n(n ${M} 1)`, '2')}.<p class="ej">Ejemplo: 3 camisas y 4 pantalones → 12 combinaciones</p>`],
  ['sar', 'raz', 'Series aritméticas', 'series numéricas razonamiento matemático',
    `Cada término se obtiene sumando (o restando) siempre la misma cantidad. Calcula la diferencia entre términos seguidos.<p class="ej">Ejemplo: 4, 9, 14, 19 → +5 → 24</p>`],
  ['sgeo', 'raz', 'Series geométricas', 'sucesiones geométricas razonamiento',
    `Cada término se obtiene multiplicando (o dividiendo) por el mismo número. Divide un término entre el anterior para encontrarlo.<p class="ej">Ejemplo: 3, 6, 12, 24 → ×2 → 48</p>`],
  ['sdif', 'raz', 'Series con diferencias crecientes', 'series numéricas de segundo orden',
    `Si la diferencia no es constante, escribe las diferencias abajo: muchas veces ellas forman su propia serie (+2, +4, +6…).<p class="ej">Ejemplo: 1, 2, 4, 7, 11 → +1, +2, +3, +4 → 16</p>`],
  ['salt', 'raz', 'Series alternadas e intercaladas', 'series alternadas intercaladas razonamiento',
    `Puede haber dos series mezcladas (posiciones impares y pares) o dos operaciones que se alternan (+3, ×2, +3, ×2…). Sepáralas.<p class="ej">Ejemplo: 2, 10, 4, 20, 6, 30 → impares +2, pares +10 → 8</p>`],
  ['slet', 'raz', 'Series de letras', 'series de letras razonamiento abecedario',
    `Escribe el abecedario con su posición (en español va la Ñ después de la N: 27 letras) y busca el salto entre letras.<p class="ej">Ejemplo: A, D, G, J → salta 2 letras → M</p>`],
  ['matz', 'raz', 'Matrices de números', 'matrices numéricas razonamiento lógico',
    `Revisa las filas (o columnas) completas y busca la operación que relaciona sus números: suma, resta, producto… La misma regla debe funcionar en todas.<p class="ej">Ejemplo: 3 4 7 / 5 2 7 / 6 1 ? → suma → 7</p>`],
  ['anal', 'raz', 'Analogías numéricas', 'analogías numéricas razonamiento',
    `“a es a b como c es a ?”: descubre qué operación convierte a en b (cuadrado, doble, triple más uno…) y aplícala a c. Verifica que la regla sea única.<p class="ej">Ejemplo: 3 es a 9 como 5 es a 25 (cuadrado)</p>`],
].map(([id, ar, name, vid, th]) => ({ id, ar, name, vid, th }));

/* ---------- Generadores ---------- */
const G = {
fsum() {
  const b = pick([2, 3, 4, 5, 6, 8, 10, 12]), d = pick([2, 3, 4, 5, 6, 8, 9, 10]);
  let a, c; do { a = R(1, b + 3); c = R(1, d + 3); } while (gcd(a, b) > 1 || gcd(c, d) > 1);
  const plus = Math.random() < 0.6;
  const L = lcm(b, d), A = a * (L / b), C = c * (L / d), N = plus ? A + C : A - C, op = plus ? '+' : M;
  const ans = fr(N, L);
  const r = mc(ans, [fr(plus ? a + c : a - c, b + d), fr(a * c, b * d), fr(plus ? a + c : a - c, L)], () => fr(N + pick([-1, 1]) * R(1, 4), L));
  return Q(`Resuelve: ${frU(a, b)} ${op} ${frU(c, d)}`, r, [
    `Común denominador: mcm(${b}, ${d}) = ${L}.`,
    `Convierte: ${frU(a, b)} = ${frU(A, L)} y ${frU(c, d)} = ${frU(C, L)}.`,
    `${plus ? 'Suma' : 'Resta'} los numeradores: ${frU(N, L)}.`,
    `Simplifica: <b>${ans}</b>.`]);
},
fmul() {
  if (Math.random() < 0.3) {
    const [n, d] = pick([[1, 2], [1, 3], [2, 3], [1, 4], [3, 4], [2, 5], [3, 5], [4, 5], [5, 6], [3, 8], [5, 8], [7, 10]]), N = d * R(3, 25), ans = N / d * n;
    const txt = pick([
      `La biblioteca recibió ${N} libros y ${frU(n, d)} son novelas gráficas. ¿Cuántas novelas gráficas recibió?`,
      `En una escuela hay ${N} alumnos y ${frU(n, d)} llegan en camión. ¿Cuántos alumnos llegan en camión?`,
      `Un tinaco de ${N} litros está lleno a ${frU(n, d)} de su capacidad. ¿Cuántos litros tiene?`]);
    return Q(txt, mcn(ans, [N / d, N - ans, N * d / n], neg), [`${frU(n, d)} de ${N} = ${N} ÷ ${d} × ${n}.`, `${N} ÷ ${d} = ${N / d}; ${N / d} × ${n} = <b>${ans}</b>.`]);
  }
  let a, b, c, d; do { a = R(1, 9); b = R(2, 9); c = R(1, 9); d = R(2, 9); } while (gcd(a, b) > 1 || gcd(c, d) > 1);
  const mul = Math.random() < 0.5;
  const ans = mul ? fr(a * c, b * d) : fr(a * d, b * c);
  const ds = mul ? [fr(a * d, b * c), fr(a + c, b + d), fr(a * c, b + d)] : [fr(a * c, b * d), fr(b * c, a * d), fr(a + c, b + d)];
  const r = mc(ans, ds, () => fr(R(1, 30), R(2, 30)));
  return Q(`Resuelve: ${frU(a, b)} ${mul ? '×' : '÷'} ${frU(c, d)}`, r, mul ? [
    'Multiplica numerador por numerador y denominador por denominador.',
    `${a} × ${c} = ${a * c} y ${b} × ${d} = ${b * d} → ${frU(a * c, b * d)}.`, `Simplifica: <b>${ans}</b>.`] : [
    'Para dividir, multiplica por el recíproco (voltea la segunda fracción).',
    `${frU(a, b)} × ${frU(d, c)} = ${frU(a * d, b * c)}.`, `Simplifica: <b>${ans}</b>.`]);
},
jer() {
  const a = R(2, 20), b = R(2, 9), c = R(2, 9), k = R(2, 6), m = R(2, 9), d = k * m;
  if (Math.random() < 0.5) {
    const ans = a + b * c - m;
    return Q(`¿Cuál es el resultado de ${a} + ${b} × ${c} ${M} ${d} ÷ ${k}?`, mcn(ans, [(a + b) * c - m, a + b * c + m, ((a + b * c) - d) / k]), [
      `Primero multiplicaciones y divisiones: ${b} × ${c} = ${b * c} y ${d} ÷ ${k} = ${m}.`,
      `Luego sumas y restas de izquierda a derecha: ${a} + ${b * c} ${M} ${m} = <b>${neg(ans)}</b>.`]);
  }
  const ans = (a + b) * c - m;
  return Q(`¿Cuál es el resultado de (${a} + ${b}) × ${c} ${M} ${d} ÷ ${k}?`, mcn(ans, [a + b * c - m, ((a + b) * c - d) / k, (a + b) * (c - m)]), [
    `Primero el paréntesis: ${a} + ${b} = ${a + b}.`,
    `Después multiplicación y división: ${a + b} × ${c} = ${(a + b) * c} y ${d} ÷ ${k} = ${m}.`,
    `Al final la resta: ${(a + b) * c} ${M} ${m} = <b>${neg(ans)}</b>.`]);
},
sig() {
  const A = R(2, 9) * pick([1, -1]), B = R(2, 9) * pick([1, -1]), C = R(2, 12) * pick([1, -1]);
  if (Math.random() < 0.5) {
    const ans = A * B + C;
    return Q(`¿Cuál es el resultado de ${par(A)} × ${par(B)} + ${par(C)}?`, mcn(ans, [-(A * B) + C, A * B - C, Math.abs(A * B) + Math.abs(C)]), [
      `En la multiplicación, ${A * B > 0 ? 'signos iguales dan +' : 'signos diferentes dan ' + M}: ${par(A)} × ${par(B)} = ${neg(A * B)}.`,
      `Ahora suma: ${neg(A * B)} + ${par(C)} = <b>${neg(ans)}</b>.`]);
  }
  const P = A * B, ans = B - C;
  return Q(`¿Cuál es el resultado de ${par(P)} ÷ ${par(A)} ${M} ${par(C)}?`, mcn(ans, [-B - C, B + C, -B + C]), [
    `División: ${par(P)} ÷ ${par(A)} = ${neg(B)} (${B > 0 ? 'signos iguales: +' : 'signos diferentes: ' + M}).`,
    `Restar es sumar el opuesto: ${neg(B)} ${M} ${par(C)} = ${neg(B)} + ${par(-C)} = <b>${neg(ans)}</b>.`]);
},
pot() {
  const t = R(0, 4), v = pick(['x', 'a', 'm', 'y']), E = e => `${v}<sup>${e}</sup>`;
  if (t === 0) {
    const m = R(2, 7), n = R(2, 6), ans = E(m + n);
    return Q(`Simplifica: ${E(m)} · ${E(n)}`, mc(ans, [E(m * n), `2${E(m + n)}`, E(m + n + 1)], () => E(R(2, 20))), [
      'Al multiplicar potencias de la misma base se conserva la base y se <b>suman</b> los exponentes.', `${m} + ${n} = ${m + n} → <b>${ans}</b>.`]);
  }
  if (t === 1) {
    const m = R(2, 6), n = R(2, 4), ans = E(m * n);
    return Q(`Simplifica: (${E(m)})<sup>${n}</sup>`, mc(ans, [E(m + n), m ** n <= 999 ? E(m ** n) : null, `${n}${E(m)}`], () => E(R(2, 30))), [
      'Potencia de una potencia: se <b>multiplican</b> los exponentes.', `${m} × ${n} = ${m * n} → <b>${ans}</b>.`]);
  }
  if (t === 2) {
    const n = R(2, 5), m = R(n + 1, n + 7), ans = E(m - n);
    return Q(`Simplifica: ${fracH(E(m), E(n))}`, mc(ans, [E(m + n), m % n === 0 ? E(m / n) : E(m * n), E(m - n + 1)], () => E(R(1, 20))), [
      'Al dividir potencias de la misma base se <b>restan</b> los exponentes.', `${m} ${M} ${n} = ${m - n} → <b>${ans}</b>.`]);
  }
  if (t === 3 && Math.random() < 0.5) {
    const b = pick([2, 3, 5, 7]), p = R(2, 6), q = R(2, 5), P = (x, y) => `${x}<sup>${y}</sup>`, ans = P(b, p + q);
    return Q(`¿Cuál es el resultado de ${P(b, p)} × ${P(b, q)}?`, mc(ans, [P(b * b, p + q), P(b, p * q), P(b * b, p * q)], () => P(b, R(2, 30))), [
      'Misma base: se conserva la base y se suman los exponentes. ¡La base no se multiplica!', `${p} + ${q} = ${p + q} → <b>${ans}</b>.`]);
  }
  if (t === 3) {
    const b = pick([2, 3]), mx = b === 2 ? 8 : 5, p = R(1, mx - 1), q = R(1, mx - p), ans = b ** (p + q);
    return Q(`¿Cuánto vale ${b}<sup>${p}</sup> × ${b}<sup>${q}</sup>?`, mcn(ans, [b ** (p * q) <= 99999 ? b ** (p * q) : null, b * (p + q), b ** (p + q - 1)]), [
      `Misma base: suma los exponentes → ${b}<sup>${p + q}</sup>.`, `${b}<sup>${p + q}</sup> = <b>${ans}</b>.`]);
  }
  const k = R(2, 15), b = R(2, 12), ans = 1 + b * b;
  return Q(`¿Cuánto vale ${k}<sup>0</sup> + ${b}<sup>2</sup>?`, mcn(ans, [b * b, k + b * b, 2 * b + 1]), [
    `Todo número distinto de cero elevado a la 0 vale 1: ${k}<sup>0</sup> = 1.`, `${b}<sup>2</sup> = ${b * b}. Suma: 1 + ${b * b} = <b>${ans}</b>.`]);
},
raiz() {
  const t = R(0, 3);
  if (t === 3) {
    const a = R(2, 9), c = R(a + 1, a + 4), k = c * c - a * a;
    return Q(`Si √x = ${a}, ¿cuál es el valor de ${rad('x + ' + k)}?`, mcn(c, [a + Math.round(Math.sqrt(k)) === c ? null : a + Math.round(Math.sqrt(k)), c * c, a + 1 === c ? a + 2 : a + 1]), [
      `Si √x = ${a}, entonces x = ${a}<sup>2</sup> = ${a * a}.`, `${rad(`${a * a} + ${k}`)} = ${rad(c * c)} = <b>${c}</b>.`]);
  }
  if (t === 0) {
    const k = R(2, 9), m = pick([2, 3, 5, 6, 7]), n = k * k * m, S = (a, b) => `${a}√${b}`, ans = S(k, m);
    return Q(`Simplifica: ${rad(n)}`, mc(ans, [S(m, k), S(k + 1, m), S(k, m + 1 === 4 ? 10 : m + 1)], () => S(R(2, 12), pick([2, 3, 5, 6, 7, 10]))), [
      `Busca el mayor cuadrado perfecto que divide a ${n}: ${k * k}.`, `${rad(n)} = ${rad(`${k * k} × ${m}`)} = ${rad(k * k)} × √${m} = <b>${ans}</b>.`]);
  }
  if (t === 1) {
    const a = R(2, 12), b = R(2, 12), ans = a + b;
    return Q(`¿Cuánto vale ${rad(a * a)} + ${rad(b * b)}?`, mcn(ans, [a * b, Number.isInteger(Math.sqrt(a * a + b * b)) ? Math.sqrt(a * a + b * b) : ans + 2, Math.abs(a - b) || ans - 1]), [
      `${rad(a * a)} = ${a} y ${rad(b * b)} = ${b}.`, `${a} + ${b} = <b>${ans}</b>. Ojo: no se vale sumar dentro de la raíz.`]);
  }
  let s, p, q;
  do { s = R(2, 12); p = pick([2, 3, 5, 6, 7, 8, 10, 12]); q = s * s / p; } while (!Number.isInteger(q) || q === p || Number.isInteger(Math.sqrt(p)));
  return Q(`¿Cuánto vale ${rad(p)} × ${rad(q)}?`, mcn(s, [s * s, s + 1, p + q]), [
    `${rad('a')} × ${rad('b')} = ${rad('a × b')}: ${rad(`${p} × ${q}`)} = ${rad(s * s)}.`, `${rad(s * s)} = <b>${s}</b>.`]);
},
porc() {
  const t = R(0, 3);
  if (t === 0) {
    let X, Y; do { X = pick([5, 10, 15, 20, 25, 30, 40, 50, 60, 75]); Y = R(2, 40) * pick([4, 10, 20]); } while (X * Y % 100);
    const ans = X * Y / 100;
    return Q(`¿Cuánto es el ${X}% de ${Y}?`, mcn(ans, [X * Y / 10, Y - ans, ans + X]), [
      `${X}% = ${fracH(X, 100)}.`, `${Y} × ${fracH(X, 100)} = ${fracH(X * Y, 100)} = <b>${ans}</b>.`]);
  }
  if (t === 1 || t === 2) {
    let X, P; do { X = pick([10, 15, 20, 25, 30, 40]); P = R(4, 40) * 50; } while (X * P % 100);
    const d = X * P / 100, down = t === 1, ans = down ? P - d : P + d;
    return Q(down ? `Unos tenis cuestan ${money(P)} y tienen ${X}% de descuento. ¿Cuánto pagas?` : `Un celular cuesta ${money(P)} y su precio sube ${X}%. ¿Cuál es el nuevo precio?`,
      mcn(ans, [d, down ? P + d : P - d, down ? P - X : P + X], money), [
      `${X}% de ${money(P)} = ${money(d)}.`, `${down ? 'Réstalo' : 'Súmalo'}: ${money(P)} ${down ? M : '+'} ${money(d)} = <b>${money(ans)}</b>.`]);
  }
  let b, p; do { b = pick([20, 25, 40, 50, 80, 200, 250, 400]); p = pick([5, 10, 15, 20, 25, 30, 40, 60, 75, 80]); } while (b * p % 100);
  const a = b * p / 100, f = v => v + '%';
  return Q(`¿Qué porcentaje de ${b} es ${a}?`, mcn(p, [100 - p, a, b - a], f), [
    `Divide la parte entre el total: ${fracH(a, b)}.`, `Multiplica por 100: ${fracH(a, b)} × 100 = <b>${p}%</b>.`]);
},
mcd() {
  if (Math.random() < 0.5) {
    let g, p, q; do { g = R(2, 12); p = R(2, 9); q = R(2, 9); } while (p >= q || gcd(p, q) !== 1);
    const a = g * p, b = g * q;
    return Q(`Tienes dos listones de ${a} cm y ${b} cm. Quieres cortarlos en trozos iguales, lo más largos posible, sin que sobre nada. ¿Cuánto mide cada trozo?`,
      mcn(g, [lcm(a, b), b - a, g * 2 <= a && a % (g * 2) && b % (g * 2) ? g * 2 : p], v => v + ' cm'), [
      `Se pide el número más grande que divide a ambos: el MCD.`, `${a} = ${factor(a)} y ${b} = ${factor(b)}.`, `Comunes con menor exponente: MCD = <b>${g} cm</b>.`]);
  }
  let a, b; do { a = R(4, 15); b = R(4, 15); } while (a >= b || lcm(a, b) > 120 || lcm(a, b) === b);
  const L = lcm(a, b);
  return Q(`Un camión sale de la terminal cada ${a} minutos y otro cada ${b} minutos. Si salen juntos a las 8:00, ¿en cuántos minutos vuelven a salir juntos?`,
    mcn(L, [a * b !== L ? a * b : null, gcd(a, b), a + b], v => v + ' min'), [
    `Buscas el primer múltiplo común: el mcm.`, `${a} = ${factor(a)} y ${b} = ${factor(b)}.`, `Todos los factores con mayor exponente: mcm = <b>${L} min</b>.`]);
},
prop() {
  const t = R(0, 3);
  if (t === 3) {
    const [txt, u1, u2] = pick([['Una impresora imprime {A} hojas en {T} minutos. Al mismo ritmo, ¿cuántos minutos tarda en imprimir {B} hojas?', 'hojas', 'minutos'],
      ['Un automóvil recorre {A} km con {T} litros de gasolina. ¿Cuántos litros necesita para recorrer {B} km?', 'km', 'litros'],
      ['Una llave llena {A} litros en {T} minutos. ¿Cuántos minutos tarda en llenar {B} litros?', 'litros', 'minutos']]);
    let r, T0, k; do { r = R(2, 15); T0 = R(4, 20); k = R(T0 + 1, 3 * T0); } while (k === T0 || (r * T0) % 10 && Math.random() < 0.7);
    const A = r * T0, B = r * k, f = v => v + ' ' + u2;
    return Q(txt.replace('{A}', A).replace('{T}', T0).replace('{B}', B), mcn(k, [B / T0, k + T0, Math.round(B * T0 / A / 2)], f), [
      `Ritmo: ${A} ${u1} ÷ ${T0} ${u2} = ${r} ${u1} por cada ${u2.replace(/s$/, '')}.`, `${B} ÷ ${r} = <b>${k} ${u2}</b>.`]);
  }
  if (t === 0) {
    const n1 = R(2, 8), u = R(3, 25); let n2; do { n2 = R(2, 15); } while (n2 === n1);
    const c1 = n1 * u, ans = n2 * u;
    return Q(`Si ${n1} cuadernos cuestan ${money(c1)}, ¿cuánto cuestan ${n2} cuadernos?`, mcn(ans, [c1 * n1 / n2, c1 + n2, ans + u], money), [
      'Proporción directa: a más cuadernos, más dinero.', `Cada cuaderno cuesta ${money(c1)} ÷ ${n1} = ${money(u)}.`, `${n2} × ${money(u)} = <b>${money(ans)}</b>.`]);
  }
  if (t === 1) {
    let w1, d1, w2, T; do { w1 = R(2, 10); d1 = R(2, 12); T = w1 * d1; w2 = R(2, 20); } while (w2 === w1 || T % w2);
    const ans = T / w2;
    return Q(`${w1} pintores terminan una barda en ${d1} días. Al mismo ritmo, ¿cuántos días tardarían ${w2} pintores?`, mcn(ans, [d1 * w2 / w1, d1, T], v => v + (v === 1 ? ' día' : ' días')), [
      'Proporción inversa: a más pintores, menos días.', `Trabajo total: ${w1} × ${d1} = ${T} días-pintor.`, `${T} ÷ ${w2} = <b>${ans}</b>.`]);
  }
  let a, b; do { a = R(1, 7); b = R(1, 7); } while (a === b || gcd(a, b) !== 1);
  const k = R(2, 8), N = (a + b) * k, ans = b * k;
  return Q(`En un salón, la razón de hombres a mujeres es ${a} : ${b}. Si hay ${N} alumnos, ¿cuántas mujeres hay?`, mcn(ans, [a * k, N / b, ans + a]), [
    `Por cada ${a + b} alumnos, ${b} son mujeres.`, `${N} ÷ ${a + b} = ${k} grupos.`, `${k} × ${b} = <b>${ans}</b> mujeres.`]);
},
dec() {
  const [n, d] = pick([[1, 2], [1, 4], [3, 4], [1, 5], [2, 5], [3, 5], [4, 5], [1, 8], [3, 8], [5, 8], [7, 8], [3, 20], [7, 20], [9, 20], [3, 25], [12, 25], [7, 10], [9, 10], [7, 4], [9, 5]]);
  const v = n / d, ds = fmtD(v);
  if (Math.random() < 0.5)
    return Q(`¿Cuál es el decimal equivalente a ${frU(n, d)}?`, mc(ds, [`${n}.${d}`, `${d}.${n}`, fmtD(v / 10), fmtD(v * 10)], () => fmtD(R(1, 99) / 100)), [
      `Divide el numerador entre el denominador: ${n} ÷ ${d}.`, `${n} ÷ ${d} = <b>${ds}</b>.`]);
  const dig = ds.split('.')[1] || '', k = dig.length, num = Math.round(v * 10 ** k), ans = fr(n, d);
  return Q(`¿Qué fracción es igual a ${ds}?`, mc(ans, [fr(num, 10 ** (k + 1)), fr(n + 1, d), fr(d, n), fr(n, d * 2)], () => fr(R(1, 20), R(2, 25))), [
    `${ds} = ${frU(num, 10 ** k)} (${k} cifra${k > 1 ? 's' : ''} decimal${k > 1 ? 'es' : ''} → ${10 ** k}).`, `Simplifica dividiendo entre ${gcd(num, 10 ** k)}: <b>${ans}</b>.`]);
},
ord() {
  const items = []; let g = 0;
  while (items.length < 4 && g++ < 100) {
    let it;
    if (Math.random() < 0.5) { const n = R(1, 11), d = R(2, 9); it = { v: n / d, s: fr(n, d) }; if (n % d === 0) continue; }
    else { const v = R(5, 190) / 100; it = { v, s: fmtD(v) }; }
    if (Math.random() < 0.2) it = { v: -it.v, s: M + it.s };
    if (items.every(o => Math.abs(o.v - it.v) > 0.015)) items.push(it);
  }
  const mx = Math.random() < 0.65, best = items.reduce((p, o) => (mx ? o.v > p.v : o.v < p.v) ? o : p);
  const ch = shuf(items.map(o => o.s));
  return { q: `¿Cuál de los siguientes números es el <b>${mx ? 'mayor' : 'menor'}</b>?`, ch, a: ch.indexOf(best.s),
    ex: steps(['Convierte todos a decimal:', items.map(o => `${o.s} ≈ ${fmtD(+o.v.toFixed(3))}`).join(' · '), `El ${mx ? 'mayor' : 'menor'} es <b>${best.s}</b>.`]) };
},
lin() {
  const x = R(-8, 12) || 4, a = R(2, 9), xf = v => 'x = ' + neg(v);
  if (Math.random() < 0.55) {
    const b = R(-20, 20) || 5, c = a * x + b;
    return Q(`Resuelve: ${a}x${pm(b)} = ${neg(c)}`, mcn(x, [(c + b) / a, -x, x + 1], xf), [
      `Pasa el ${neg(b)} al otro lado con la operación contraria: ${a}x = ${neg(c)}${pm(-b)} = ${neg(c - b)}.`,
      `Divide entre ${a}: x = ${neg(c - b)} ÷ ${a} = <b>${neg(x)}</b>.`]);
  }
  let c; do { c = R(1, 9); } while (c === a);
  const b = R(-15, 15), d = a * x + b - c * x;
  return Q(`Resuelve: ${a}x${pm(b)} = ${c}x${pm(d)}`, mcn(x, [(d + b) / (a - c), -x, (d - b) / (a + c)], xf), [
    `Pasa las x a la izquierda y los números a la derecha: ${a}x ${M} ${c}x = ${neg(d)}${pm(-b)}.`,
    `${neg(a - c)}x = ${neg(d - b)}.`, `x = ${neg(d - b)} ÷ ${par(a - c)} = <b>${neg(x)}</b>.`]);
},
val() {
  const a = R(1, 5) * pick([1, -1]), b = R(-9, 9), c = R(-9, 9), v = Math.random() < 0.6 ? -R(1, 4) : R(1, 4);
  const ans = a * v * v + b * v + c;
  return Q(`Si x = ${neg(v)}, ¿cuál es el valor de ${poly([[a, X2], [b, 'x'], [c, '']])}?`, mcn(ans, [-a * v * v + b * v + c, a * v * v - b * v + c, a * 2 * v + b * v + c]), [
    `Sustituye x por ${par(v)}: ${par(v)}<sup>2</sup> = ${v * v}${v < 0 ? ' (un negativo al cuadrado es positivo)' : ''}.`,
    `${neg(a)} × ${v * v} = ${neg(a * v * v)}${b ? `; ${neg(b)} × ${par(v)} = ${neg(b * v)}` : ''}.`,
    `Suma todo: ${neg(a * v * v)}${pm(b * v)}${pm(c)} = <b>${neg(ans)}</b>.`]);
},
sem() {
  let a, b, c, d; do { a = R(-9, 9); b = R(-9, 9); c = R(-9, 9); d = R(-9, 9); } while (!a || !b || !c || !d || !(a + c) || !(b + d) || !(b - d) || !(a - c));
  const ans = poly([[a + c, 'x'], [b + d, 'y']]);
  return Q(`Reduce: ${poly([[a, 'x'], [b, 'y'], [c, 'x'], [d, 'y']])}`, mc(ans, [poly([[a + c, 'x'], [b - d, 'y']]), poly([[a - c, 'x'], [b + d, 'y']]), poly([[a + b + c + d || 1, 'xy']])], () => poly([[a + c + pick([-2, -1, 1, 2]), 'x'], [b + d, 'y']])), [
    `Términos con x: ${poly([[a, 'x'], [c, 'x']])} = ${poly([[a + c, 'x']])}.`,
    `Términos con y: ${poly([[b, 'y'], [d, 'y']])} = ${poly([[b + d, 'y']])}.`, `Resultado: <b>${ans}</b>.`]);
},
polsum() {
  const P = [R(1, 5), R(-6, 6), R(-9, 9), R(-9, 9)], Qc = [0, R(1, 5) * pick([1, -1]), R(-9, 9) || 2, R(-9, 9) || 3], minus = Math.random() < 0.65;
  const V4 = [X3, X2, 'x', ''], f = a => poly(a.map((c, i) => [c, V4[i]])), r = P.map((c, i) => (minus ? c - Qc[i] : c + Qc[i]));
  const ans = f(r);
  const ds = minus ? [f(P.map((c, i) => c + Qc[i])), f(P.map((c, i) => (i === 1 ? c - Qc[i] : c + Qc[i]))), f(r.map((c, i) => (i === 3 ? P[3] + Qc[3] : c)))]
    : [f(P.map((c, i) => c - Qc[i])), f(r.map((c, i) => (i === 2 ? P[2] - Qc[2] : c))), f(r.map((c, i) => (i === 3 ? c + 2 : c)))];
  const deg = ['x<sup>3</sup>', 'x<sup>2</sup>', 'x', 'números'];
  return Q(`Simplifica: (${f(P)}) ${minus ? M : '+'} (${f(Qc)})`, mc(ans, ds, () => f(r.map((c, i) => (i === 1 ? c + pick([-1, 1]) : c)))), [
    minus ? `El signo menos cambia el signo de <b>todos</b> los términos del segundo paréntesis: ${f(P)} + (${f(Qc.map(c => -c))}).` : 'Quita los paréntesis (el signo + no cambia nada).',
    'Agrupa términos semejantes: ' + r.map((c, i) => (P[i] || Qc[i] ? `${deg[i]}: ${neg(P[i])} ${minus ? M : '+'} ${par(Qc[i])} = ${neg(c)}` : '')).filter(Boolean).join(' · ') + '.',
    `Resultado: <b>${ans}</b>.`]);
},
mono() {
  const L = pick([['a', 'b', 'c'], ['p', 'q', 'r', 's'], ['x', 'y', 'z']]);
  const mk = () => { let e; do { e = Object.fromEntries(L.map(l => [l, R(0, 3)])); } while (Object.values(e).filter(Boolean).length < 2); return { c: R(2, 9) * (Math.random() < 0.25 ? -1 : 1), e }; };
  const A = mk(), B = mk(), add = (x, y) => Object.fromEntries(L.map(l => [l, x[l] + y[l]]));
  if (Math.random() < 0.65) {
    const pe = add(A.e, B.e), ans = monoS(A.c * B.c, pe);
    const mul = Object.fromEntries(L.map(l => [l, A.e[l] && B.e[l] ? A.e[l] * B.e[l] : A.e[l] + B.e[l]]));
    const drop = Object.assign({}, pe); drop[L.find(l => pe[l])] = 0;
    return Q(`Multiplica: (${monoS(A.c, A.e)})(${monoS(B.c, B.e)})`, mc(ans, [monoS(A.c + B.c, pe), monoS(A.c * B.c, mul), monoS(A.c * B.c, drop)], () => monoS(A.c * B.c + pick([-2, 2]), pe)), [
      `Coeficientes: ${par(A.c)} × ${par(B.c)} = ${neg(A.c * B.c)}.`, `Exponentes, letra por letra, se suman: ${L.filter(l => pe[l]).map(l => `${l}: ${A.e[l]} + ${B.e[l]} = ${pe[l]}`).join(' · ')}.`, `Resultado: <b>${ans}</b>.`]);
  }
  const N = { c: A.c * B.c, e: add(A.e, B.e) }, ans = monoS(A.c, A.e), sub = Object.fromEntries(L.map(l => [l, N.e[l] + B.e[l]]));
  return Q(`Divide: ${fracH(monoS(N.c, N.e), monoS(B.c, B.e))}`, mc(ans, [monoS(N.c - B.c, A.e), monoS(A.c, sub), monoS(-A.c, A.e)], () => monoS(A.c + pick([-1, 1]), A.e)), [
    `Coeficientes: ${neg(N.c)} ÷ ${par(B.c)} = ${neg(A.c)}.`, `Exponentes se restan: ${L.filter(l => N.e[l]).map(l => `${l}: ${N.e[l]} ${M} ${B.e[l]} = ${A.e[l]}`).join(' · ')}.`, `Resultado: <b>${ans}</b>.`]);
},
recta() {
  let m, b, x2; do { m = pick([-3, -2, -1, 1, 2, 3]); b = R(-3, 3); x2 = pick([1, 2, -1]); } while (Math.abs(b + m * x2) > 4 || (b === 0 && x2 === -1));
  const y2 = b + m * x2, Y = (mm, bb) => `y = ${poly([[mm, 'x'], [bb, '']])}`, ans = Y(m, b);
  return Q(`¿Cuál es la ecuación de la recta que se muestra en la gráfica?${figPlane(m, b, [[0, b], [x2, y2]])}`, mc(ans, [Y(-m, b), b ? Y(m, -b) : Y(m, 1), b && b !== m ? Y(b, m) : Y(m, b + 2)], () => Y(m, b + pick([-2, -1, 1, 2]))), [
    `Corta al eje y en (0, ${neg(b)}): b = ${neg(b)}.`, `Pendiente con (0, ${neg(b)}) y (${neg(x2)}, ${neg(y2)}): m = ${fracH(`${neg(y2)} ${M} ${par(b)}`, `${neg(x2)} ${M} 0`)} = ${neg(m)}.`, `Ecuación: <b>${ans}</b>.`]);
},
paral() {
  if (Math.random() < 0.65) {
    const th = R(9, 15) * 5, regs = ['LR', 'UL', 'LL', 'UR'], tr = pick(regs), br = pick(regs), ac = r => r === 'LR' || r === 'UL';
    const vt = ac(tr) ? th : 180 - th, vb = ac(br) ? th : 180 - th, same = ac(tr) === ac(br);
    let k, c, x; do { k = pick([1, 2, 2, 3, 4, 5]); c = Math.random() < 0.5 ? 0 : R(-20, 30); x = (vb - c) / k; } while (!Number.isInteger(x) || x <= 0 || (k === 1 && !c));
    const ex = c ? `(${poly([[k, 'x'], [c, '']])})°` : `${poly([[k, 'x']])}°`, eq = `${poly([[k, 'x'], [c, '']])} = ${same ? vt : `180 ${M} ${vt}`}`;
    return Q(`En la figura, las rectas m y n son paralelas. ¿Cuál es el valor de x?${figParal(th, tr, vt + '°', br, ex)}`, mcn(x, [(same ? 180 - vt - c : vt - c) / k, vb, x * 2]), [
      'Con paralelas, todos los ángulos agudos de la figura miden lo mismo y todos los obtusos también; un agudo y un obtuso suman 180°.',
      `${vt}° es ${ac(tr) ? 'agudo' : 'obtuso'} y ${ex} es ${ac(br) ? 'agudo' : 'obtuso'}: ${same ? 'son iguales' : 'suman 180°'} → ${eq}.`,
      `${poly([[k, 'x']])} = ${vb - c} → x = <b>${x}</b>.`]);
  }
  let al, ga, x; do { al = R(40, 70); ga = R(50, 85); x = 180 - al - ga; } while (x < 25);
  return Q(`En la figura, las rectas m y n son paralelas, el vértice A está sobre m y el lado BC sobre n. ¿Cuánto mide el ángulo x?${figTriPar(al, ga)}`, mcn(x, [ga, 180 - al, 180 - x], v => v + '°'), [
    `El ángulo de ${al}° (entre m y AB) es alterno interno con el ángulo B del triángulo: B = ${al}°.`, `Los ángulos del triángulo suman 180°: x = 180 ${M} ${al} ${M} ${ga} = <b>${x}°</b>.`]);
},
polm() {
  const k = R(2, 6) * pick([1, -1]), p = [R(1, 5), R(-9, 9) || 2, R(-9, 9) || 3];
  const ans = poly([[k * p[0], X3], [k * p[1], X2], [k * p[2], 'x']]);
  return Q(`Multiplica: ${neg(k)}x(${poly([[p[0], X2], [p[1], 'x'], [p[2], '']])})`, mc(ans, [
    poly([[k * p[0], X2], [k * p[1], 'x'], [k * p[2], '']]), poly([[k * p[0], X3], [k * p[1], X2], [p[2], 'x']]), poly([[k * p[0], X3], [-k * p[1], X2], [k * p[2], 'x']])],
  () => poly([[k * p[0], X3], [k * p[1] + pick([-1, 1]), X2], [k * p[2], 'x']])), [
    `Multiplica ${neg(k)}x por cada término (los exponentes de x se suman).`,
    `${neg(k)}x · ${poly([[p[0], X2]])} = ${poly([[k * p[0], X3]])}; ${neg(k)}x · (${poly([[p[1], 'x']])}) = ${poly([[k * p[1], X2]])}; ${neg(k)}x · ${par(p[2])} = ${poly([[k * p[2], 'x']])}.`,
    `Resultado: <b>${ans}</b>.`]);
},
prod() {
  const t = R(0, 3);
  if (t === 3) {
    const sq = Math.random() < 0.5, a = R(1, 9), b = sq ? a : R(1, 9), ans = poly([[1, X2], [a + b, 'x'], [a * b, '']]);
    return Q(sq ? `¿Qué expresión representa el área de un cuadrado cuyo lado mide (x + ${a})?` : `¿Qué expresión representa el área de un rectángulo que mide (x + ${a}) de base y (x + ${b}) de altura?`,
      mc(ans, [poly([[1, X2], [a * b, '']]), poly([[1, X2], [sq ? a : a * b, 'x'], [a * b, '']]), poly([[2, 'x'], [a + b, '']]), poly([[4, 'x'], [4 * a, '']])], () => poly([[1, X2], [a + b + 1, 'x'], [a * b, '']])), [
      sq ? `Área del cuadrado = lado<sup>2</sup> = (x + ${a})<sup>2</sup>.` : `Área = base × altura = (x + ${a})(x + ${b}).`,
      sq ? `Binomio al cuadrado: x<sup>2</sup> + 2(${a})x + ${a}<sup>2</sup> = <b>${ans}</b>.` : `x<sup>2</sup> + (${a} + ${b})x + ${a}·${b} = <b>${ans}</b>.`]);
  }
  if (t === 0) {
    const k = pick([1, 1, 2, 3]), a = R(1, 9) * pick([1, -1]), ans = poly([[k * k, X2], [2 * k * a, 'x'], [a * a, '']]);
    return Q(`Desarrolla: (${poly([[k, 'x'], [a, '']])})<sup>2</sup>`, mc(ans, [poly([[k * k, X2], [a * a, '']]), poly([[k * k, X2], [k * a, 'x'], [a * a, '']]), k > 1 ? poly([[k, X2], [2 * k * a, 'x'], [a * a, '']]) : poly([[1, X2], [2 * a, 'x'], [2 * a, '']])],
      () => poly([[k * k, X2], [2 * k * a + pick([-2, 2]), 'x'], [a * a, '']])), [
      'Binomio al cuadrado: (a + b)<sup>2</sup> = a<sup>2</sup> + 2ab + b<sup>2</sup>.',
      `Primer término al cuadrado: ${poly([[k * k, X2]])}. Doble producto: 2 · ${poly([[k, 'x']])} · ${par(a)} = ${poly([[2 * k * a, 'x']])}. Segundo al cuadrado: ${a * a}.`, `Resultado: <b>${ans}</b>.`]);
  }
  if (t === 1) {
    const a = R(1, 12), ans = poly([[1, X2], [-a * a, '']]);
    return Q(`Desarrolla: (x + ${a})(x ${M} ${a})`, mc(ans, [poly([[1, X2], [a * a, '']]), poly([[1, X2], [-2 * a, 'x'], [-a * a, '']]), poly([[1, X2], [-2 * a, '']])], () => poly([[1, X2], [-(a * a + R(1, 5)), '']])), [
      'Binomios conjugados: (a + b)(a − b) = a<sup>2</sup> − b<sup>2</sup>.', `x<sup>2</sup> ${M} ${a}<sup>2</sup> = <b>${ans}</b>.`]);
  }
  const a = R(-9, 9) || 2, b = R(-9, 9) || 5, ans = poly([[1, X2], [a + b, 'x'], [a * b, '']]);
  return Q(`Desarrolla: (${poly([[1, 'x'], [a, '']])})(${poly([[1, 'x'], [b, '']])})`, mc(ans, [poly([[1, X2], [a * b, 'x'], [a + b, '']]), poly([[1, X2], [a * b, '']]), poly([[1, X2], [a + b, 'x'], [a + b, '']])], () => poly([[1, X2], [a + b + pick([-1, 1]), 'x'], [a * b, '']])), [
    'Binomios con término común: (x + a)(x + b) = x<sup>2</sup> + (a + b)x + ab.', `a + b = ${neg(a + b)} y ab = ${neg(a * b)}.`, `Resultado: <b>${ans}</b>.`]);
},
fact() {
  const t = R(0, 2);
  if (t === 0) {
    let r1, r2; do { r1 = R(-9, 9); r2 = R(-9, 9); } while (!r1 || !r2 || !(r1 + r2));
    const s = r1 + r2, p = r1 * r2, F = (u, v) => `(${poly([[1, 'x'], [u, '']])})(${poly([[1, 'x'], [v, '']])})`, ans = F(r1, r2);
    return Q(`Factoriza: ${poly([[1, X2], [s, 'x'], [p, '']])}`, mc(ans, [F(-r1, -r2), F(r1, -r2), F(-r1, r2)], () => F(R(1, 9), -R(1, 9))), [
      `Busca dos números que multiplicados den ${neg(p)} y sumados den ${neg(s)}.`, `Son ${neg(r1)} y ${neg(r2)}: ${par(r1)} × ${par(r2)} = ${neg(p)} y ${par(r1)} + ${par(r2)} = ${neg(s)}.`, `Resultado: <b>${ans}</b>.`]);
  }
  if (t === 1) {
    const k = pick([1, 1, 2, 3]); let a; do { a = R(1, 9); } while (gcd(k, a) !== 1);
    const kx = poly([[k, 'x']]);
    const ans = `(${kx} + ${a})(${kx} ${M} ${a})`;
    return Q(`Factoriza: ${poly([[k * k, X2], [-a * a, '']])}`, mc(ans, [`(${kx} ${M} ${a})<sup>2</sup>`, `(${kx} + ${a})<sup>2</sup>`, k > 1 ? `(${poly([[k * k, 'x']])} + ${a})(${poly([[k * k, 'x']])} ${M} ${a})` : `(x ${M} ${a * a})(x + 1)`], () => `(${kx} + ${a + 1})(${kx} ${M} ${a - 1})`), [
      `Es una diferencia de cuadrados: ${poly([[k * k, X2]])} = (${kx})<sup>2</sup> y ${a * a} = ${a}<sup>2</sup>.`, `a<sup>2</sup> ${M} b<sup>2</sup> = (a + b)(a ${M} b) → <b>${ans}</b>.`]);
  }
  let k, m, n; do { k = R(2, 6); m = R(1, 5); n = R(-9, 9); } while (!n || gcd(m, n) !== 1);
  const ans = `${k}x(${poly([[m, 'x'], [n, '']])})`;
  return Q(`Factoriza por factor común: ${poly([[k * m, X2], [k * n, 'x']])}`, mc(ans, [`${k}x(${poly([[m, 'x'], [k * n, '']])})`, `x(${poly([[k * m, 'x'], [n, '']])})`, `${k}(${poly([[m, 'x'], [n, '']])})`], () => `${k + 1}x(${poly([[m, 'x'], [n, '']])})`), [
    `MCD de ${k * m} y ${neg(k * n)}: ${k}. La x con menor exponente: x.`, `Divide cada término entre ${k}x: <b>${ans}</b>.`]);
},
sis() {
  let x, y, a1, b1, a2, b2;
  do { x = R(-5, 8); y = R(-5, 8); a1 = R(1, 5); b1 = R(-5, 5); a2 = R(1, 5) * pick([1, -1]); b2 = R(-5, 5); }
  while (!x || !y || !b1 || !b2 || x === y || a1 * b2 - a2 * b1 === 0);
  const c1 = a1 * x + b1 * y, c2 = a2 * x + b2 * y, S = (u, v) => `x = ${neg(u)}, y = ${neg(v)}`, ans = S(x, y);
  const k = b1 * a2 - b2 * a1, cc = c1 * a2 - c2 * a1;
  return Q(`Resuelve el sistema:<div class="eqs">${poly([[a1, 'x'], [b1, 'y']])} = ${neg(c1)}<br>${poly([[a2, 'x'], [b2, 'y']])} = ${neg(c2)}</div>`,
    mc(ans, [S(y, x), S(x, -y), S(-x, y)], () => S(x + pick([-1, 1]), y + pick([-1, 1]))), [
    `Multiplica la 1ª ecuación por ${par(a2)} y la 2ª por ${par(a1)} para igualar los coeficientes de x.`,
    `Resta: ${neg(k)}y = ${neg(cc)} → y = <b>${neg(y)}</b>.`,
    `Sustituye en la 1ª: ${a1}x${pm(b1 * y)} = ${neg(c1)} → ${a1}x = ${neg(c1 - b1 * y)} → x = <b>${neg(x)}</b>.`,
    `Comprueba en la 2ª: ${neg(a2)}·${par(x)} + ${par(b2)}·${par(y)} = ${neg(c2)} ✓`]);
},
des() {
  const t = R(0, 2), INV0 = { '<': '>', '>': '<', '≤': '≥', '≥': '≤' }, H0 = { '<': '&lt;', '>': '&gt;', '≤': '≤', '≥': '≥' };
  if (t > 0) {
    const k = R(-5, 9), op = pick(['<', '>', '≤', '≥']); let a, c; do { a = R(2, 7); c = R(1, 6); } while (a === c);
    const b = R(-12, 12), d = (a - c) * k + b, rop = a - c < 0 ? INV0[op] : op;
    const ineq = t === 1 ? `${poly([[a, 'x'], [b, '']])} ${H0[op]} ${poly([[c, 'x'], [d, '']])}` : `${poly([[a - c, 'x'], [b - d, '']])} ${H0[op]} 0`;
    const solve = [`Pasa las x a un lado y los números al otro: ${poly([[a - c, 'x']])} ${H0[op]} ${neg(d - b)}.`,
      a - c < 0 ? `Divide entre ${neg(a - c)}; es negativo, así que el signo se invierte: x ${H0[rop]} ${neg(k)}.` : a - c === 1 ? `La x ya quedó sola: x ${H0[rop]} ${neg(k)}.` : `Divide entre ${a - c}: x ${H0[rop]} ${neg(k)}.`];
    if (t === 1) {
      const S = (o, v) => `x ${H0[o]} ${neg(v)}`, ans = S(rop, k);
      return Q(`Resuelve: ${ineq}`, mc(ans, [S(INV0[rop], k), S(rop, -k), S(rop, k + 2)], () => S(rop, k + pick([-3, -1, 1, 3]))), [...solve.slice(0, -1), solve[1].replace(/: x (.*)\.$/, ': <b>x $1</b>.')]);
    }
    const opts = { '>': [k - 2, k - 1, k, k + 1], '≥': [k - 3, k - 2, k - 1, k], '<': [k - 1, k, k + 1, k + 2], '≤': [k, k + 1, k + 2, k + 3] }[rop];
    const good = { '>': k + 1, '≥': k, '<': k - 1, '≤': k }[rop], ch = opts.map(neg);
    return { q: `¿Cuál de los siguientes valores de x satisface la desigualdad ${poly([[a, 'x'], [b, '']])} ${H0[op]} ${poly([[c, 'x'], [d, '']])}?`, ch, a: ch.indexOf(neg(good)),
      ex: steps([...solve, `De las opciones, solo <b>${neg(good)}</b> cumple x ${H0[rop]} ${neg(k)}. (También puedes sustituir cada opción en la desigualdad.)`]) };
  }
  const k = R(-6, 9), a = R(2, 6) * pick([1, -1]), b = R(-12, 12), op = pick(['<', '>', '≤', '≥']), c = a * k + b;
  const INV = { '<': '>', '>': '<', '≤': '≥', '≥': '≤' }, H = { '<': '&lt;', '>': '&gt;', '≤': '≤', '≥': '≥' };
  const rop = a < 0 ? INV[op] : op, S = (o, v) => `x ${H[o]} ${neg(v)}`, ans = S(rop, k);
  return Q(`Resuelve la desigualdad: ${poly([[a, 'x'], [b, '']])} ${H[op]} ${neg(c)}`, mc(ans, [S(INV[rop], k), S(rop, -k), S(rop, k + 1)], () => S(pick(['<', '>', '≤', '≥']), k + pick([-3, -2, 2, 3]))), [
    b ? `Pasa el ${neg(b)} al otro lado: ${poly([[a, 'x']])} ${H[op]} ${neg(c - b)}.` : `Ya está la x sola de un lado: ${poly([[a, 'x']])} ${H[op]} ${neg(c)}.`,
    a < 0 ? `Divide entre ${neg(a)}. Como es <b>negativo</b>, el signo se invierte: <b>${ans}</b>.` : `Divide entre ${a}: <b>${ans}</b>.`]);
},
cuad() {
  const S = (u, v) => { const [l, h] = [u, v].sort((m, n) => m - n); return `x = ${neg(l)} y x = ${neg(h)}`; };
  if (Math.random() < 0.7) {
    let r1, r2; do { r1 = R(-9, 9); r2 = R(-9, 9); } while (!r1 || !r2 || r1 === r2);
    const ans = S(r1, r2);
    return Q(`Resuelve: ${poly([[1, X2], [-(r1 + r2), 'x'], [r1 * r2, '']])} = 0`, mc(ans, [S(-r1, -r2), S(r1, -r2), S(-r1, r2)], () => S(R(-9, 9) || 1, R(-9, 9) || 2)), [
      `Factoriza: (x${pm(-r1)})(x${pm(-r2)}) = 0.`, `Cada factor puede ser cero: <b>${ans}</b>.`]);
  }
  const k = R(2, 12), m = pick([1, 2, 3]), ans = S(-k, k);
  return Q(`Resuelve: ${poly([[m, X2]])} = ${m * k * k}`, mc(ans, [`x = ${k} (solo positiva)`, `x = ${M}${k * k} y x = ${k * k}`, S(-m * k * k / 2, m * k * k / 2)], () => S(-(k + 1), k + 1)), [
    m > 1 ? `Divide entre ${m}: x<sup>2</sup> = ${k * k}.` : `Ya tienes x<sup>2</sup> = ${k * k}.`, `Saca raíz: x = ±${rad(k * k)} → <b>${ans}</b>. No olvides la negativa.`]);
},
plan() {
  const t = R(0, 3);
  if (t === 0) {
    const k = pick([2, 3, 4]), n = R(3, 25), b = R(-10, 20) || 7, c = k * n + b, W = { 2: 'El doble', 3: 'El triple', 4: 'El cuádruple' }[k];
    return Q(`${W} de un número, ${b > 0 ? 'aumentado en ' + b : 'disminuido en ' + -b}, es igual a ${c}. ¿Cuál es el número?`, mcn(n, [(c + b) / k, c / k, n + 1]), [
      `Plantea: ${k}x${pm(b)} = ${c}.`, `${k}x = ${c - b} → x = <b>${n}</b>.`]);
  }
  if (t === 1) {
    const n = R(5, 60), S = 3 * n + 3;
    return Q(`La suma de tres números enteros consecutivos es ${S}. ¿Cuál es el mayor?`, mcn(n + 2, [n, n + 1, n + 3]), [
      `Llámalos x, x + 1, x + 2: 3x + 3 = ${S}.`, `3x = ${S - 3} → x = ${n}. El mayor es x + 2 = <b>${n + 2}</b>.`]);
  }
  if (t === 2) {
    const g = R(3, 20), c = R(3, 20), H = g + c, P = 2 * g + 4 * c;
    return Q(`En una granja hay gallinas y conejos. En total se cuentan ${H} cabezas y ${P} patas. ¿Cuántos conejos hay?`, mcn(c, [g, 2 * c, P / 4]), [
      `Si todos fueran gallinas habría ${2 * H} patas.`, `Sobran ${P} ${M} ${2 * H} = ${P - 2 * H} patas; cada conejo aporta 2 patas extra.`, `${P - 2 * H} ÷ 2 = <b>${c}</b> conejos.`]);
  }
  const L = R(4, 15), k = pick([2, 3, 4]), tt = R(2, 10), tot = (k + 1) * L + 2 * tt, W = { 2: 'el doble', 3: 'el triple', 4: 'el cuádruple' }[k];
  return Q(`Ana tiene ${W} de la edad de Luis. Dentro de ${tt} años, la suma de sus edades será ${tot}. ¿Cuántos años tiene Luis hoy?`, mcn(L, [k * L, L + tt, (tot - tt) / (k + 1)], v => v + ' años'), [
    `Luis: x, Ana: ${k}x. En ${tt} años: (x + ${tt}) + (${k}x + ${tt}) = ${tot}.`, `${k + 1}x + ${2 * tt} = ${tot} → ${k + 1}x = ${tot - 2 * tt} → x = <b>${L}</b>.`]);
},
pend() {
  if (Math.random() < 0.6) {
    let x1, y1, x2, y2; do { x1 = R(-6, 8); y1 = R(-6, 8); x2 = R(-6, 8); y2 = R(-6, 8); } while (x1 === x2 || y1 === y2);
    const dy = y2 - y1, dx = x2 - x1, ans = fr(dy, dx);
    return Q(`¿Cuál es la pendiente de la recta que pasa por (${neg(x1)}, ${neg(y1)}) y (${neg(x2)}, ${neg(y2)})?`, mc(ans, [fr(dx, dy), fr(-dy, dx), x1 + x2 ? fr(y1 + y2, x1 + x2) : null], () => fr(R(-9, 9) || 1, R(1, 9))), [
      `m = ${fracH(`y<sub>2</sub> ${M} y<sub>1</sub>`, `x<sub>2</sub> ${M} x<sub>1</sub>`)} = ${fracH(`${neg(y2)} ${M} ${par(y1)}`, `${neg(x2)} ${M} ${par(x1)}`)} = ${fracH(neg(dy), neg(dx))}.`, `Simplifica: <b>${ans}</b>.`]);
  }
  const m = R(-5, 5) || 2, b = R(-9, 9), k = R(1, 3);
  return Q(`¿Cuál es la pendiente de la recta ${poly([[k * m, 'x'], [-k, 'y']])} = ${neg(-k * b)}?`, mcn(m, [k * m, -m, b]), [
    `Despeja y: ${poly([[-k, 'y']])} = ${poly([[-k * m, 'x'], [-k * b, '']])}${k > 1 ? ` → divide entre ${M}${k}` : ' → multiplica por −1'}.`,
    `y = ${poly([[m, 'x'], [b, '']])}. La pendiente es el número que multiplica a x: <b>${neg(m)}</b>.`]);
},
ang() {
  const t = R(0, 3), f = v => v + '°';
  if (t === 3) {
    const tot = pick([90, 180]); let m, k, x, c, v1, v2;
    do { m = pick([1, 1, 2]); k = R(1, 4); x = R(5, tot === 90 ? 30 : 50); c = tot - (m + k) * x; v1 = m * x + c; v2 = k * x; } while (c < -15 || c > 45 || v1 < 25 || v2 < 25 || (tot === 90 && v2 > 55) || (m === k && !c));
    const e1 = c ? `(${poly([[m, 'x'], [c, '']])})°` : `${poly([[m, 'x']])}°`, e2 = `${poly([[k, 'x']])}°`;
    return Q(`Los ángulos de la figura son ${tot === 90 ? 'complementarios' : 'suplementarios'}. ¿Cuál es el valor de x?${figAng(tot, v2, e1, e2)}`, mcn(x, [v1, v2, Math.round((tot - c) / k)]), [
      `${tot === 90 ? 'Complementarios: suman 90°' : 'Suplementarios: suman 180°'}. ${e1.replace(/°/g, '')} + ${e2.replace('°', '')} = ${tot}.`,
      `${poly([[m + k, 'x'], [c, '']])} = ${tot} → ${poly([[m + k, 'x']])} = ${tot - c} → x = <b>${x}</b>.`, `Comprueba: ${v1}° + ${v2}° = ${tot}° ✓`]);
  }
  if (t === 2) {
    const k = R(1, 20) * 2, ans = (90 + k) / 2;
    return Q(`Dos ángulos son complementarios y uno mide ${k}° más que el otro. ¿Cuánto mide el mayor?`, mcn(ans, [(90 - k) / 2, 90 - k, (180 + k) / 2], f), [
      `x + (x + ${k}) = 90 → 2x = ${90 - k} → x = ${(90 - k) / 2}°.`, `El mayor: ${(90 - k) / 2} + ${k} = <b>${ans}°</b>.`]);
  }
  const comp = t === 0, a = comp ? R(5, 85) : R(10, 170), ans = (comp ? 90 : 180) - a;
  return Q(`¿Cuál es el ${comp ? 'complemento' : 'suplemento'} de un ángulo de ${a}°?`, mcn(ans, [(comp ? 180 : 90) - a, a, 360 - a], f), [
    `${comp ? 'Complementarios suman 90°' : 'Suplementarios suman 180°'}.`, `${comp ? 90 : 180} ${M} ${a} = <b>${ans}°</b>.`]);
},
tri() {
  const t = R(0, 3), f = v => v + '°';
  if (t === 3) {
    let a1, a2, x, b1; do { a1 = R(1, 3); a2 = R(1, 3); x = R(10, 40); b1 = 180 - (a1 + a2 + 1) * x; } while (b1 < 0 || b1 > 60 || a1 * x + b1 < 20 || (a1 * x + b1) >= 150);
    const e1 = b1 ? `(${poly([[a1, 'x'], [b1, '']])})°` : `${poly([[a1, 'x']])}°`, e2 = `${poly([[a2, 'x']])}°`;
    return Q(`En el triángulo de la figura, ¿cuál es el valor de x?${figTriAlg(e1, e2, 'x°')}`, mcn(x, [a1 * x + b1, (180 - b1) / (a1 + a2), 2 * x]), [
      `Los ángulos de un triángulo suman 180°: ${e1.replace(/°/g, '')} + ${e2.replace('°', '')} + x = 180.`,
      `${poly([[a1 + a2 + 1, 'x'], [b1, '']])} = 180 → ${poly([[a1 + a2 + 1, 'x']])} = ${180 - b1} → x = <b>${x}</b>.`,
      `Los ángulos miden ${a1 * x + b1}°, ${a2 * x}° y ${x}°; suman 180° ✓`]);
  }
  if (t === 0) {
    const a = R(20, 100), b = R(20, 150 - a), ans = 180 - a - b;
    return Q(`En un triángulo, dos ángulos miden ${a}° y ${b}°. ¿Cuánto mide el tercero?`, mcn(ans, [360 - a - b, a + b, 180 - a], f), [
      'Los ángulos interiores suman 180°.', `180 ${M} ${a} ${M} ${b} = <b>${ans}°</b>.`]);
  }
  if (t === 1) {
    const v = R(10, 85) * 2, ans = (180 - v) / 2;
    return Q(`Un triángulo isósceles tiene un ángulo desigual de ${v}°. ¿Cuánto mide cada uno de los otros dos?`, mcn(ans, [180 - v, v, 90 - v / 4], f), [
      `Los otros dos son iguales y suman 180 ${M} ${v} = ${180 - v}°.`, `${180 - v} ÷ 2 = <b>${ans}°</b>.`]);
  }
  const a = R(25, 80), b = R(25, 80), E = a + b;
  return Q(`Un ángulo exterior de un triángulo mide ${E}° y uno de los ángulos interiores no adyacentes mide ${a}°. ¿Cuánto mide el otro interior no adyacente?`, mcn(b, [180 - E, E + a, 180 - b], f), [
    'Un ángulo exterior es igual a la suma de los dos interiores no adyacentes.', `${E} ${M} ${a} = <b>${b}°</b>.`]);
},
pit() {
  const [p, q, r] = pick([[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25], [6, 8, 10], [9, 12, 15]]);
  const k = R(1, Math.max(1, Math.min(4, Math.floor(50 / r)))), a = p * k, b = q * k, c = r * k, t = R(0, 2);
  if (t === 0) {
    return Q(`Un triángulo rectángulo tiene catetos de ${a} cm y ${b} cm. ¿Cuánto mide la hipotenusa?${figRight(a + ' cm', b + ' cm', '?')}`, mcn(c, [a + b, c + 2, b + 1 === c ? c + 3 : b + 1], v => v + ' cm'), [
      `c<sup>2</sup> = ${a}<sup>2</sup> + ${b}<sup>2</sup> = ${a * a} + ${b * b} = ${c * c}.`, `c = ${rad(c * c)} = <b>${c} cm</b>.`]);
  }
  const ladder = t === 2, u = ladder ? ' m' : ' cm';
  const txt = ladder ? `Una escalera de ${c} m se apoya en una pared. Su base está a ${a} m de la pared. ¿A qué altura de la pared llega?`
    : `La hipotenusa de un triángulo rectángulo mide ${c} cm y un cateto mide ${a} cm. ¿Cuánto mide el otro cateto?${figRight(a + ' cm', '?', c + ' cm')}`;
  return Q(txt, mcn(b, [c - a, c + a, b + 2], v => v + u), [
    `b<sup>2</sup> = c<sup>2</sup> ${M} a<sup>2</sup> = ${c * c} ${M} ${a * a} = ${b * b}.`, `b = ${rad(b * b)} = <b>${b}${u}</b>.`]);
},
area() {
  const t = R(0, 3), f = v => v + ' cm²';
  if (t === 0) {
    const b = R(3, 15), h = R(2, 12), ans = b * h;
    return Q(`¿Cuál es el área del rectángulo?${figRect(b + ' cm', h + ' cm')}`, mcn(ans, [2 * (b + h), b * h / 2, b + h], f), [`Área = base × altura.`, `${b} × ${h} = <b>${ans} cm²</b>.`]);
  }
  if (t === 1) {
    let b, h; do { b = R(3, 16); h = R(2, 12); } while (b * h % 2);
    const ans = b * h / 2;
    return Q(`¿Cuál es el área del triángulo?${figTri(b + ' cm', h + ' cm')}`, mcn(ans, [b * h, b + h, ans / 2], f), [`Área = ${fracH('base × altura', '2')}.`, `${fracH(`${b} × ${h}`, 2)} = ${fracH(b * h, 2)} = <b>${ans} cm²</b>.`]);
  }
  if (t === 2) {
    let B, b, h; do { B = R(6, 16); b = R(2, B - 2); h = R(2, 10); } while ((B + b) * h % 2);
    const ans = (B + b) * h / 2;
    return Q(`¿Cuál es el área del trapecio?${figTrap(B + ' cm', b + ' cm', h + ' cm')}`, mcn(ans, [(B + b) * h, B * h, (B + b + h)], f), [
      `Área = ${fracH('(B + b) × h', '2')}.`, `${fracH(`(${B} + ${b}) × ${h}`, 2)} = ${fracH((B + b) * h, 2)} = <b>${ans} cm²</b>.`]);
  }
  const s = R(2, 15), P = 4 * s;
  return Q(`Un cuadrado tiene un perímetro de ${P} cm. ¿Cuál es su área?`, mcn(s * s, [P, 2 * s, P * P], f), [`Cada lado mide ${P} ÷ 4 = ${s} cm.`, `Área = ${s}<sup>2</sup> = <b>${s * s} cm²</b>.`]);
},
per() {
  const t = R(0, 2), f = v => v + ' m';
  if (t === 0) {
    const b = R(3, 12), h = R(2, 12), A = b * h, ans = 2 * (b + h);
    return Q(`Un rectángulo tiene un área de ${A} m² y su base mide ${b} m. ¿Cuál es su perímetro?`, mcn(ans, [A, b + h, 4 * b], f), [
      `Altura = área ÷ base = ${A} ÷ ${b} = ${h} m.`, `Perímetro = 2(${b} + ${h}) = <b>${ans} m</b>.`]);
  }
  if (t === 1) {
    const s = R(2, 12);
    return Q(`Un cuadrado tiene un área de ${s * s} m². ¿Cuál es su perímetro?`, mcn(4 * s, [s * s, 2 * s, 4 * s * s], f), [`Lado = ${rad(s * s)} = ${s} m.`, `Perímetro = 4 × ${s} = <b>${4 * s} m</b>.`]);
  }
  const n = pick([5, 6, 8]), s = R(2, 15), N = { 5: 'pentágono', 6: 'hexágono', 8: 'octágono' }[n];
  return Q(`Un ${N} regular tiene un perímetro de ${n * s} m. ¿Cuánto mide cada lado?`, mcn(s, [n * s / 2, s + n, n * s - n], f), [`Un ${N} tiene ${n} lados iguales.`, `${n * s} ÷ ${n} = <b>${s} m</b>.`]);
},
circ() {
  const r = R(2, 12), dia = Math.random() < 0.4, area = Math.random() < 0.5, P = (c, u) => `${c}π ${u}`;
  const ans = area ? P(r * r, 'cm²') : P(2 * r, 'cm');
  const ds = area ? [P(2 * r, 'cm²'), P(4 * r * r, 'cm²'), P(r * r * 2, 'cm²')] : [P(r, 'cm'), P(r * r, 'cm'), P(4 * r, 'cm')];
  return Q(`Un círculo tiene ${dia ? 'diámetro' : 'radio'} de ${dia ? 2 * r : r} cm. ¿Cuál es ${area ? 'su área' : 'su perímetro (longitud de la circunferencia)'}?${figCirc(dia ? 'r = ?' : r + ' cm')}`,
    mc(ans, ds, () => P(R(2, 60), area ? 'cm²' : 'cm')), [
      ...(dia ? [`El radio es la mitad del diámetro: ${2 * r} ÷ 2 = ${r} cm.`] : []),
      area ? `Área = πr<sup>2</sup> = π · ${r}<sup>2</sup> = <b>${ans}</b>.` : `Perímetro = 2πr = 2 · π · ${r} = <b>${ans}</b>.`]);
},
vol() {
  const t = R(0, 2), f = v => v + ' cm³';
  if (t === 0) {
    const a = R(2, 10);
    return Q(`¿Cuál es el volumen de un cubo de ${a} cm de arista?`, mcn(a ** 3, [6 * a * a, 3 * a, a * a], f), [`Volumen = a<sup>3</sup>.`, `${a} × ${a} × ${a} = <b>${a ** 3} cm³</b>.`]);
  }
  if (t === 1) {
    const l = R(2, 12), w = R(2, 10), h = R(2, 10), ans = l * w * h;
    return Q(`Una caja mide ${l} cm de largo, ${w} cm de ancho y ${h} cm de alto. ¿Cuál es su volumen?`, mcn(ans, [2 * (l * w + l * h + w * h), l + w + h, ans / 2], f), [`Volumen = largo × ancho × alto.`, `${l} × ${w} × ${h} = <b>${ans} cm³</b>.`]);
  }
  const r = R(1, 6), h = R(2, 12), P = c => `${c}π cm³`, ans = P(r * r * h);
  return Q(`Un cilindro tiene radio de ${r} cm y altura de ${h} cm. ¿Cuál es su volumen?`, mc(ans, [P(2 * r * h), P(r * h), P(4 * r * r * h)], () => P(R(2, 300))), [
    `Volumen = πr<sup>2</sup>h.`, `π · ${r}<sup>2</sup> · ${h} = π · ${r * r} · ${h} = <b>${ans}</b>.`]);
},
pol() {
  const N = { 5: 'pentágono', 6: 'hexágono', 7: 'heptágono', 8: 'octágono', 9: 'eneágono', 10: 'decágono', 12: 'dodecágono' }, f = v => v + '°', t = R(0, 2);
  if (t === 0) {
    const n = pick([5, 6, 7, 8, 9, 10, 12]), ans = (n - 2) * 180;
    return Q(`¿Cuánto suman los ángulos interiores de un ${N[n]}?`, mcn(ans, [n * 180, (n - 1) * 180, 360], f), [`Suma = (n ${M} 2) × 180°, con n = ${n}.`, `(${n} ${M} 2) × 180 = <b>${ans}°</b>.`]);
  }
  const n = pick([5, 6, 8, 9, 10, 12]), I = (n - 2) * 180 / n;
  if (t === 1) return Q(`¿Cuánto mide cada ángulo interior de un ${N[n]} regular?`, mcn(I, [360 / n, (n - 2) * 180, I + 10], f), [
    `Suma = (${n} ${M} 2) × 180 = ${(n - 2) * 180}°.`, `Entre ${n} ángulos iguales: ${(n - 2) * 180} ÷ ${n} = <b>${I}°</b>.`]);
  return Q(`¿Cuánto mide cada ángulo exterior de un ${N[n]} regular?`, mcn(360 / n, [I, 180 / n, 360], f), [`Los exteriores de cualquier polígono suman 360°.`, `360 ÷ ${n} = <b>${360 / n}°</b>.`]);
},
seme() {
  const t = R(0, 2);
  if (t === 0) {
    const p = R(2, 6), s = R(2, 8), k = R(2, 8), ans = p * k;
    return Q(`A cierta hora, un poste de ${p} m proyecta una sombra de ${s} m. A la misma hora, un edificio proyecta una sombra de ${s * k} m. ¿Cuánto mide el edificio?`, mcn(ans, [s * k - s + p, s * k * s / p, ans + s], v => v + ' m'), [
      `Los triángulos son semejantes: ${fracH('altura', 'sombra')} es igual.`, `${fracH(p, s)} = ${fracH('h', s * k)} → h = ${fracH(`${p} × ${s * k}`, s)} = <b>${ans} m</b>.`]);
  }
  if (t === 1) {
    let a, b; do { a = R(2, 9); b = R(2, 12); } while (a === b);
    const k = R(2, 5);
    return Q(`Dos triángulos son semejantes. En el pequeño, dos lados miden ${a} cm y ${b} cm. En el grande, el lado que corresponde al de ${a} cm mide ${a * k} cm. ¿Cuánto mide el lado que corresponde al de ${b} cm?`, mcn(b * k, [b + a * k - a, b * k + k, a * k * b], v => v + ' cm'), [
      `Razón de semejanza: ${a * k} ÷ ${a} = ${k}.`, `${b} × ${k} = <b>${b * k} cm</b>.`]);
  }
  const E = pick([25000, 50000, 100000, 200000]), d = R(2, 12), ans = d * E / 100000, f = v => fmtN(v) + ' km';
  return Q(`En un mapa con escala 1 : ${fmtN(E)}, dos pueblos están a ${d} cm. ¿Cuál es la distancia real?`, mcn(ans, [ans * 10, ans / 10, d * E / 1000], f, false), [
    `${d} cm del mapa = ${d} × ${fmtN(E)} = ${fmtN(d * E)} cm reales.`, `1 km = 100 000 cm → ${fmtN(d * E)} ÷ 100 000 = <b>${fmtN(ans)} km</b>.`]);
},
conv() {
  const [A, B, k] = pick([['m', 'cm', 100], ['km', 'm', 1000], ['cm', 'mm', 10], ['L', 'mL', 1000], ['kg', 'g', 1000], ['m²', 'cm²', 10000], ['h', 'min', 60], ['m³', 'L', 1000]]);
  const v = Math.random() < 0.3 ? R(3, 39) / 2 : R(2, 30);
  if (Math.random() < 0.6) {
    const ans = v * k;
    return Q(`¿Cuántos ${B} hay en ${fmtN(v)} ${A}?`, mcn(ans, [v * k / 10, v * k * 10, v / k], x => fmtN(x) + ' ' + B, false), [
      `1 ${A} = ${fmtN(k)} ${B}. De grande a chica se multiplica.`, `${fmtN(v)} × ${fmtN(k)} = <b>${fmtN(ans)} ${B}</b>.`]);
  }
  const big = v * k;
  return Q(`¿Cuántos ${A} son ${fmtN(big)} ${B}?`, mcn(v, [v * 10, v / 10, big * k], x => fmtN(x) + ' ' + A, false), [
    `1 ${A} = ${fmtN(k)} ${B}. De chica a grande se divide.`, `${fmtN(big)} ÷ ${fmtN(k)} = <b>${fmtN(v)} ${A}</b>.`]);
},
media() {
  let vals, m, n; do { n = R(5, 7); m = R(5, 30); vals = []; let s = 0; for (let i = 0; i < n - 1; i++) { const d = R(-6, 6); vals.push(m + d); s += d; } vals.push(m - s); } while (vals.some(v => v <= 0 || v > 45));
  const S = vals.reduce((p, v) => p + v, 0), so = vals.slice().sort((a, b) => a - b);
  return Q(`Calcula la media (promedio) de: ${vals.join(', ')}`, mcn(m, [so[n >> 1] !== m ? so[n >> 1] : null, S / (n - 1), so[n - 1] - so[0]]), [
    `Suma los datos: ${vals.join(' + ')} = ${S}.`, `Divide entre ${n} datos: ${S} ÷ ${n} = <b>${m}</b>.`]);
},
med() {
  const t = R(0, 2);
  if (t === 0) {
    const n = R(5, 8), vals = Array.from({ length: n }, () => R(1, 30)), so = vals.slice().sort((a, b) => a - b);
    const md = n % 2 ? so[n >> 1] : (so[n / 2 - 1] + so[n / 2]) / 2, mean = vals.reduce((p, v) => p + v, 0) / n;
    return Q(`¿Cuál es la mediana de: ${vals.join(', ')}?`, mcn(md, [vals[n >> 1], Math.round(mean), so[(n >> 1) + 1]], fmtD, false), [
      `Ordena: ${so.join(', ')}.`, n % 2 ? `Son ${n} datos: el central es el ${(n >> 1) + 1}º → <b>${fmtD(md)}</b>.` : `Son ${n} datos (par): promedia los dos centrales, ${so[n / 2 - 1]} y ${so[n / 2]} → <b>${fmtD(md)}</b>.`]);
  }
  if (t === 1) {
    const mo = R(1, 20), others = shuf(Array.from({ length: 20 }, (_, i) => i + 1).filter(v => v !== mo)).slice(0, 4);
    const vals = shuf([mo, mo, mo, others[0], others[0], others[1], others[2], others[3]]);
    return Q(`¿Cuál es la moda de: ${vals.join(', ')}?`, mcn(mo, [others[0], others[1], others[2]]), [`La moda es el dato que más se repite.`, `${mo} aparece 3 veces → <b>${mo}</b>.`]);
  }
  const vals = Array.from({ length: R(5, 8) }, () => R(-5, 40)), mx = Math.max(...vals), mn = Math.min(...vals);
  return Q(`¿Cuál es el rango de: ${vals.map(neg).join(', ')}?`, mcn(mx - mn, [mx, mx + mn, mx - Math.abs(mn) === mx - mn ? null : mx - Math.abs(mn)]), [
    `Rango = mayor ${M} menor.`, `${mx} ${M} ${par(mn)} = <b>${mx - mn}</b>.`]);
},
falta() {
  let g, m, x; do { g = Array.from({ length: 4 }, () => R(6, 10)); m = pick([7, 8, 9]); x = 5 * m - g.reduce((p, v) => p + v, 0); } while (x < 6 || x > 10);
  const S = 5 * m - x;
  return Q(`En tus primeros 4 exámenes sacaste ${g.join(', ')}. ¿Qué calificación necesitas en el 5º para que tu promedio sea exactamente ${m}?`, mcn(x, [m, Math.round(S / 4), x < 10 ? x + 1 : x - 1]), [
    `Para promediar ${m} en 5 exámenes, la suma debe ser 5 × ${m} = ${5 * m}.`, `Ya tienes ${g.join(' + ')} = ${S}.`, `Te falta ${5 * m} ${M} ${S} = <b>${x}</b>.`]);
},
graf() {
  const sets = [
    { t: 'Deporte favorito de un grupo', u: 'alumnos', c: ['Futbol', 'Básquet', 'Natación', 'Voleibol', 'Atletismo'] },
    { t: 'Libros leídos en el año', u: 'libros', c: ['Ana', 'Beto', 'Carla', 'Diego'] },
    { t: 'Helados vendidos por día', u: 'helados', c: ['Lun', 'Mar', 'Mié', 'Jue', 'Vie'] }];
  const s = pick(sets), st = pick([1, 2, 5]);
  let v; do { v = s.c.map(() => R(1, 10) * st); } while (new Set(v).size < v.length);
  const mx = Math.max(...v), top = s.c[v.indexOf(mx)], tot = v.reduce((p, x) => p + x, 0);
  const chart = `<figure class="bars" aria-label="${s.t}"><figcaption>${s.t}</figcaption>${s.c.map((c, i) => `<div class="bar"><span>${c}</span><i style="--w:${(v[i] / mx * 100).toFixed(1)}%"></i><b>${v[i]}</b></div>`).join('')}</figure>`;
  const t = R(0, 2);
  if (t === 0) {
    const [i, j] = shuf([...s.c.keys()]).slice(0, 2), hi = v[i] > v[j] ? i : j, lo = hi === i ? j : i, d = v[hi] - v[lo];
    return Q(`Según la gráfica, ¿cuántos ${s.u} más tiene ${s.c[hi]} que ${s.c[lo]}?${chart}`, mcn(d, [v[hi] + v[lo], v[hi], v[lo]]), [`${s.c[hi]}: ${v[hi]}; ${s.c[lo]}: ${v[lo]}.`, `${v[hi]} ${M} ${v[lo]} = <b>${d}</b>.`]);
  }
  if (t === 1) return Q(`Según la gráfica, ¿cuántos ${s.u} hay en total?${chart}`, mcn(tot, [tot - v[0], mx * s.c.length, tot + st]), [`Suma todas las barras: ${v.join(' + ')} = <b>${tot}</b>.`]);
  return Q(`Según la gráfica, ¿qué porcentaje del total representa ${top}? (redondea al entero)${chart}`, mcn(Math.round(mx / tot * 100), [Math.round(mx / tot * 100) + 10, mx, Math.round(100 / s.c.length)], x => x + '%'), [
    `Total: ${tot}. ${top}: ${mx}.`, `${fracH(mx, tot)} × 100 ≈ <b>${Math.round(mx / tot * 100)}%</b>.`]);
},
prob() {
  const r = R(1, 9), a = R(1, 9), v = R(1, 9), tot = r + a + v, cols = [['roja', r], ['azul', a], ['verde', v]], t = R(0, 2);
  const [n1, k1] = pick(cols), base = `En una bolsa hay ${r} canica${r > 1 ? 's' : ''} roja${r > 1 ? 's' : ''}, ${a} azul${a > 1 ? 'es' : ''} y ${v} verde${v > 1 ? 's' : ''}. Si sacas una al azar, ¿cuál es la probabilidad de que `;
  let k, txt;
  if (t === 0) { k = k1; txt = `sea ${n1}?`; }
  else if (t === 1) { k = tot - k1; txt = `<b>no</b> sea ${n1}?`; }
  else { const o = cols.filter(c => c[0] !== n1); const [n2, k2] = pick(o); k = k1 + k2; txt = `sea ${n1} o ${n2}?`; }
  const ans = fr(k, tot);
  return Q(base + txt, mc(ans, [k < tot - k ? fr(k, tot - k) : null, fr(tot - k, tot), fr(k, tot + 1), fr(1, 3)], () => fr(R(1, tot), tot + R(1, 3))), [
    `Casos posibles: ${r} + ${a} + ${v} = ${tot}.`, `Casos favorables: ${k}.`, `P = ${frU(k, tot)} = <b>${ans}</b>.`]);
},
dado() {
  const t = R(0, 2);
  if (t === 0) {
    const s = R(2, 12), w = 6 - Math.abs(s - 7), ans = fr(w, 36);
    return Q(`Se lanzan dos dados. ¿Cuál es la probabilidad de que la suma sea ${s}?`, mc(ans, [fr(1, 11), fr(w, 12), fr(s, 36), fr(1, 6)], () => fr(R(1, 9), 36)), [
      'Dos dados tienen 6 × 6 = 36 resultados posibles.', `Sumas ${s}: ${w} forma${w > 1 ? 's' : ''} (${[...Array(6).keys()].map(i => i + 1).filter(i => s - i >= 1 && s - i <= 6).map(i => `${i}+${s - i}`).join(', ')}).`, `P = ${frU(w, 36)} = <b>${ans}</b>.`]);
  }
  if (t === 1) return Q('Se lanzan dos dados. ¿Cuál es la probabilidad de que salga el mismo número en ambos?', mc(fr(1, 6), [fr(1, 36), fr(1, 12), fr(1, 2)], () => fr(R(1, 5), 36)), [
    'Hay 36 resultados posibles.', 'Iguales: (1,1), (2,2), (3,3), (4,4), (5,5), (6,6) → 6 casos.', `P = ${frU(6, 36)} = <b>${fr(1, 6)}</b>.`]);
  const n = pick([2, 3]), j = R(0, n), C = n === 2 ? [1, 2, 1][j] : [1, 3, 3, 1][j], ans = fr(C, 2 ** n);
  return Q(`Se lanzan ${n} monedas. ¿Cuál es la probabilidad de obtener exactamente ${j} sol${j === 1 ? '' : 'es'}?`, mc(ans, [fr(1, 2 ** n), j ? fr(j, n) : fr(1, n), fr(1, n + 1), fr(1, 2)], () => fr(R(1, 7), 8)), [
    `${n} monedas dan 2<sup>${n}</sup> = ${2 ** n} resultados.`, `Con exactamente ${j} sol${j === 1 ? '' : 'es'} hay ${C} caso${C > 1 ? 's' : ''}.`, `P = ${frU(C, 2 ** n)} = <b>${ans}</b>.`]);
},
cont() {
  const t = R(0, 3);
  if (t === 0) {
    const a = R(2, 6), b = R(2, 6), c = R(2, 5);
    return Q(`Tienes ${a} playeras, ${b} pantalones y ${c} pares de tenis. ¿Cuántos atuendos distintos puedes formar con una prenda de cada tipo?`, mcn(a * b * c, [a + b + c, a * b + c, a * b]), [
      'Principio multiplicativo: multiplica las opciones.', `${a} × ${b} × ${c} = <b>${a * b * c}</b>.`]);
  }
  if (t === 1) {
    const n = R(4, 7), rep = Math.random() < 0.4, ans = rep ? n ** 3 : n * (n - 1) * (n - 2);
    return Q(`Con los dígitos del 1 al ${n}, ¿cuántos números de tres cifras puedes formar ${rep ? 'si se pueden repetir' : '<b>sin repetir</b> dígitos'}?`, mcn(ans, [rep ? n * (n - 1) * (n - 2) : n ** 3, n * (n - 1) * (n - 2) / 6, 3 * n]), [
      rep ? `Cada cifra tiene ${n} opciones.` : `La 1ª cifra tiene ${n} opciones, la 2ª ${n - 1} y la 3ª ${n - 2}.`, rep ? `${n} × ${n} × ${n} = <b>${ans}</b>.` : `${n} × ${n - 1} × ${n - 2} = <b>${ans}</b>.`]);
  }
  if (t === 2) {
    const n = R(4, 12), ans = n * (n - 1) / 2;
    return Q(`En una reunión hay ${n} personas y cada una saluda de mano a todas las demás una sola vez. ¿Cuántos saludos hay?`, mcn(ans, [n * (n - 1), n * n, 2 * n]), [
      `Cada persona saluda a ${n - 1}: ${n} × ${n - 1} = ${n * (n - 1)}.`, `Cada saludo se contó dos veces: ${n * (n - 1)} ÷ 2 = <b>${ans}</b>.`]);
  }
  const n = R(4, 9), ans = n * (n - 1) * (n - 2);
  return Q(`En una carrera compiten ${n} corredores. ¿De cuántas formas se pueden repartir el 1º, 2º y 3º lugar?`, mcn(ans, [ans / 6, n ** 3, 3 * n]), [
    `Importa el orden: ${n} opciones para el 1º, ${n - 1} para el 2º y ${n - 2} para el 3º.`, `${n} × ${n - 1} × ${n - 2} = <b>${ans}</b>.`]);
},
sar() {
  const a = R(-10, 30), d = (R(2, 12)) * (Math.random() < 0.25 ? -1 : 1), s = [0, 1, 2, 3, 4].map(i => a + i * d), nx = a + 5 * d;
  return Q(`¿Qué número sigue? ${s.map(neg).join(', ')}, ___`, mcn(nx, [nx + d, nx + 1, s[4] - d]), [`La diferencia entre términos es ${d > 0 ? '+' : ''}${neg(d)}.`, `${neg(s[4])} ${d > 0 ? '+' : M} ${Math.abs(d)} = <b>${neg(nx)}</b>.`]);
},
sgeo() {
  const a = R(1, 6), r = pick([2, 3, -2]);
  if (Math.random() < 0.3 && r > 0) {
    const s = [5, 4, 3, 2, 1].map(i => a * r ** i);
    return Q(`¿Qué número sigue? ${s.join(', ')}, ___`, mcn(a, [a * r, s[4] - (s[3] - s[4]), a + 1]), [`Cada término se divide entre ${r}.`, `${s[4]} ÷ ${r} = <b>${a}</b>.`]);
  }
  const s = [0, 1, 2, 3, 4].map(i => a * r ** i), nx = a * r ** 5;
  return Q(`¿Qué número sigue? ${s.map(neg).join(', ')}, ___`, mcn(nx, [s[4] + (s[4] - s[3]), nx * r, -nx]), [`Cada término se multiplica por ${par(r)}.`, `${neg(s[4])} × ${par(r)} = <b>${neg(nx)}</b>.`]);
},
sdif() {
  const a = R(1, 20), d0 = R(1, 5), k = R(1, 3), s = [a];
  for (let i = 1; i < 6; i++) s.push(s[i - 1] + d0 + (i - 1) * k);
  const nx = s[5], dif = s.slice(1, 5).map((x, i) => x - s[i]);
  return Q(`¿Qué número sigue? ${s.slice(0, 5).join(', ')}, ___`, mcn(nx, [nx + k, s[4] + dif[3], nx - 1]), [
    `Diferencias: ${dif.map(x => '+' + x).join(', ')} (aumentan de ${k} en ${k}).`, `La siguiente diferencia es +${d0 + 4 * k}: ${s[4]} + ${d0 + 4 * k} = <b>${nx}</b>.`]);
},
salt() {
  if (Math.random() < 0.5) {
    const p = R(1, 20), s1 = R(1, 9), q = R(1, 40), s2 = R(2, 12) * pick([1, -1]);
    const seq = [p, q, p + s1, q + s2, p + 2 * s1, q + 2 * s2], nx = p + 3 * s1;
    return Q(`¿Qué número sigue? ${seq.map(neg).join(', ')}, ___`, mcn(nx, [q + 3 * s2, seq[5] + s1, nx + s2]), [
      `Son dos series intercaladas. Posiciones impares: ${p}, ${p + s1}, ${p + 2 * s1} (+${s1}).`, `Posiciones pares: ${[q, q + s2, q + 2 * s2].map(neg).join(', ')}. Sigue una impar: ${p + 2 * s1} + ${s1} = <b>${nx}</b>.`]);
  }
  const a = R(1, 6), m = R(1, 5), k = pick([2, 3]), seq = [a]; let i = 0;
  while (seq.length < 7) { const l = seq[seq.length - 1]; seq.push(i % 2 ? l * k : l + m); i++; }
  const nx = seq[6];
  return Q(`¿Qué número sigue? ${seq.slice(0, 6).join(', ')}, ___`, mcn(nx, [seq[5] + m, seq[5] + 2 * m, nx + m]), [
    `Las operaciones se alternan: +${m}, ×${k}, +${m}, ×${k}…`, `El último paso fue +${m}, así que toca multiplicar por ${k}: ${seq[5]} × ${k} = <b>${nx}</b>.`]);
},
slet() {
  const A = 'ABCDEFGHIJKLMNÑOPQRSTUVWXYZ', EN = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', k = R(2, 5), down = Math.random() < 0.3;
  let s; do { s = R(0, 26); } while (down ? s - 4 * k < 0 : s + 4 * k > 26);
  const idx = [0, 1, 2, 3, 4].map(i => s + (down ? -1 : 1) * i * k), L = idx.map(i => A[i]), ans = L[4];
  const enI = EN.indexOf(L[3]) + (down ? -k : k), alt = enI >= 0 && enI < 26 ? EN[enI] : null;
  return Q(`¿Qué letra sigue? ${L.slice(0, 4).join(', ')}, ___ <small>(alfabeto español, con Ñ)</small>`, mc(ans, [alt, A[idx[4] + 1], A[idx[4] - 1]], () => A[R(0, 26)]), [
    `${down ? 'Retrocede' : 'Avanza'} ${k} posiciones cada vez (${L.slice(0, 4).map((l, i) => `${l}=${idx[i] + 1}`).join(', ')}).`, `Posición ${idx[4] + 1}: <b>${ans}</b>. Recuerda contar la Ñ después de la N.`]);
},
matz() {
  const rule = pick(['suma', 'prod', 'dif']), rows = [];
  for (let i = 0; i < 3; i++) {
    let a, b; if (rule === 'prod') { a = R(2, 9); b = R(2, 9); } else if (rule === 'dif') { a = R(10, 40); b = R(1, a - 1); } else { a = R(2, 30); b = R(2, 30); }
    rows.push([a, b, rule === 'suma' ? a + b : rule === 'prod' ? a * b : a - b]);
  }
  const [a, b, c] = rows[2], tbl = `<table class="mtx">${rows.map((r, i) => `<tr>${r.map((x, j) => `<td>${i === 2 && j === 2 ? '?' : x}</td>`).join('')}</tr>`).join('')}</table>`;
  const D = { suma: 'la suma', prod: 'el producto', dif: 'la resta' };
  return Q(`¿Qué número va en lugar del signo de interrogación?${tbl}`, mcn(c, [a + b, a * b, a - b, c + 1]), [
    `En cada fila, el tercer número es ${D[rule]} de los dos primeros: ${rows[0][0]} ${rule === 'suma' ? '+' : rule === 'prod' ? '×' : M} ${rows[0][1]} = ${rows[0][2]}.`, `Última fila: ${a} ${rule === 'suma' ? '+' : rule === 'prod' ? '×' : M} ${b} = <b>${c}</b>.`]);
},
anal() {
  const F = [[x => x * x, 'el cuadrado'], [x => 2 * x + 1, 'el doble más uno'], [x => 3 * x, 'el triple'], [x => x * x + 1, 'el cuadrado más uno'], [x => x * (x + 1), 'el número por su siguiente'], [x => 3 * x - 1, 'el triple menos uno']];
  const fi = R(0, F.length - 1), [f, d] = F[fi]; let a, b; do { a = R(2, 9); b = R(2, 9); } while (a === b);
  const ans = f(b), ds = shuf(F.filter((_, i) => i !== fi && F[i][0](a) !== f(a)).map(g => g[0](b)));
  return Q(`${a} es a ${f(a)} como ${b} es a ___`, mcn(ans, ds), [`Regla: ${d}. Con ${a}: ${f(a)} ✓.`, `Con ${b}: <b>${ans}</b>.`]);
},
};

window.PIENSE = { AREAS, TOPICS, G, R, pick, shuf };
})();
