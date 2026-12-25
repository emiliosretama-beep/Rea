// PDF hecho a mano, sin librerías (jsPDF pesaría tanto como todo ERA).
// A4 con márgenes de 2 cm y las fuentes estándar del formato (Helvetica,
// Helvetica-Bold y Courier: los lectores ya las traen, no se incrustan), con
// codificación WinAnsi, que cubre el español (á, ñ, ¿, ¡, ü). Lo que no cabe
// en WinAnsi sale como «?» y los emoji se quitan.
// Entiende el Markdown que escribe ERA: títulos, párrafos, **negritas**,
// `código`, listas, bloques de código, tablas (en texto fijo) y citas. Las
// fotos llegan ya como JPEG (app.js las convierte con el navegador).
// Todo aquí es puro: recibe datos y devuelve los bytes del PDF.

export const PDF_PAGE = { width: 595.28, height: 841.89, margin: 56 };

// Anchos de Helvetica y Helvetica-Bold para los códigos WinAnsi 32-255, en
// milésimas de em. Medidos con Liberation Sans, que tiene las mismas medidas
// que Helvetica (coinciden con las oficiales: A 667, a 556, M 833).
const WIDTHS = {
  regular: [
    278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278,
    556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556,
    1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778,
    667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556,
    333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556,
    556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584, 0,
    556, 1000, 222, 556, 333, 1000, 556, 556, 333, 1000, 667, 333, 1000, 1000, 611, 1000,
    1000, 222, 222, 333, 333, 350, 556, 1000, 333, 1000, 500, 333, 944, 1000, 500, 667,
    278, 333, 556, 556, 556, 556, 260, 556, 333, 737, 370, 556, 584, 0, 737, 552,
    400, 549, 333, 333, 333, 576, 537, 333, 333, 333, 365, 556, 834, 834, 834, 611,
    667, 667, 667, 667, 667, 667, 1000, 722, 667, 667, 667, 667, 278, 278, 278, 278,
    722, 722, 778, 778, 778, 778, 778, 584, 778, 722, 722, 722, 722, 667, 667, 611,
    556, 556, 556, 556, 556, 556, 889, 500, 556, 556, 556, 556, 278, 278, 278, 278,
    556, 556, 556, 556, 556, 556, 556, 549, 611, 556, 556, 556, 556, 500, 556, 500,
  ],
  bold: [
    278, 333, 474, 556, 556, 889, 722, 238, 333, 333, 389, 584, 278, 333, 278, 278,
    556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 333, 333, 584, 584, 584, 611,
    975, 722, 722, 722, 722, 667, 611, 778, 722, 278, 556, 722, 611, 833, 722, 778,
    667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 333, 278, 333, 584, 556,
    333, 556, 611, 556, 611, 556, 333, 611, 611, 278, 278, 556, 278, 889, 611, 611,
    611, 611, 389, 556, 333, 611, 556, 778, 556, 556, 500, 389, 280, 389, 584, 0,
    556, 1000, 278, 556, 500, 1000, 556, 556, 333, 1000, 667, 333, 1000, 1000, 611, 1000,
    1000, 278, 278, 500, 500, 350, 556, 1000, 333, 1000, 556, 333, 944, 1000, 500, 667,
    278, 333, 556, 556, 556, 556, 280, 556, 333, 737, 370, 556, 584, 0, 737, 552,
    400, 549, 333, 333, 333, 576, 556, 333, 333, 333, 365, 556, 834, 834, 834, 611,
    722, 722, 722, 722, 722, 722, 1000, 722, 667, 667, 667, 667, 278, 278, 278, 278,
    722, 722, 778, 778, 778, 778, 778, 584, 778, 722, 722, 722, 722, 667, 667, 611,
    556, 556, 556, 556, 556, 556, 889, 556, 556, 556, 556, 556, 278, 278, 278, 278,
    611, 611, 611, 611, 611, 611, 611, 549, 611, 611, 611, 611, 611, 556, 611, 556,
  ],
};

// Caracteres fuera de Latin-1 que WinAnsi sí tiene.
const WIN_ANSI_EXTRA = new Map([
  ["€", 0x80], ["‚", 0x82], ["ƒ", 0x83], ["„", 0x84], ["…", 0x85], ["†", 0x86],
  ["‡", 0x87], ["ˆ", 0x88], ["‰", 0x89], ["Š", 0x8a], ["‹", 0x8b], ["Œ", 0x8c],
  ["Ž", 0x8e], ["‘", 0x91], ["’", 0x92], ["“", 0x93], ["”", 0x94], ["•", 0x95],
  ["–", 0x96], ["—", 0x97], ["˜", 0x98], ["™", 0x99], ["š", 0x9a], ["›", 0x9b],
  ["œ", 0x9c], ["ž", 0x9e], ["Ÿ", 0x9f], ["−", 0x2d], ["×", 0xd7], ["÷", 0xf7],
]);
const EMOJI = /\p{Extended_Pictographic}|️|‍|⃣/u;

// Símbolos de matemáticas que WinAnsi no tiene: se escriben con letras para
// que una tarea no salga con «?» (², ³, ½, ×, ÷, ±, ° y µ sí existen).
const MATH_TEXT = new Map([
  ["√", "raíz "], ["∛", "raíz cúbica "], ["π", "pi"], ["≤", "<="], ["≥", ">="],
  ["≠", "=/="], ["≈", "~"], ["∞", "infinito"], ["→", "->"], ["←", "<-"],
  ["⇒", "=>"], ["↔", "<->"], ["⇔", "<=>"], ["∑", "suma "], ["∫", "integral "],
  ["Δ", "delta "], ["∆", "delta "], ["θ", "theta"], ["α", "alfa"], ["β", "beta"],
  ["γ", "gamma"], ["λ", "lambda"], ["σ", "sigma"], ["Ω", "ohm"], ["ω", "omega"],
  ["φ", "phi"], ["∈", " en "], ["∠", "ángulo "], ["⊥", " perpendicular a "],
  ["∥", " paralela a "], ["⋅", "·"], ["∙", "·"], ["✓", "(ok)"],
  ["⁰", "^0"], ["⁴", "^4"], ["⁵", "^5"], ["⁶", "^6"], ["⁷", "^7"], ["⁸", "^8"],
  ["⁹", "^9"], ["ⁿ", "^n"], ["⁺", "^+"], ["⁻", "^-"],
  ["₀", "_0"], ["₁", "_1"], ["₂", "_2"], ["₃", "_3"], ["₄", "_4"],
  ["₅", "_5"], ["₆", "_6"], ["₇", "_7"], ["₈", "_8"], ["₉", "_9"],
]);

// Texto → códigos WinAnsi (bytes). Tabulador = dos espacios.
export function winAnsi(text) {
  const codes = [];
  for (const char of String(text ?? "").normalize("NFC")) {
    const code = char.codePointAt(0);
    if (code === 9) codes.push(32, 32);
    else if ((code >= 32 && code <= 126) || (code >= 0xa0 && code <= 0xff)) codes.push(code);
    else if (WIN_ANSI_EXTRA.has(char)) codes.push(WIN_ANSI_EXTRA.get(char));
    else if (EMOJI.test(char) || code < 32) continue;
    else if (MATH_TEXT.has(char)) codes.push(...winAnsi(MATH_TEXT.get(char)));
    else codes.push(63); // «?»
  }
  return codes;
}

const MONO_WIDTH = 600;
function charWidth(code, font) {
  if (font === "mono") return MONO_WIDTH;
  return WIDTHS[font === "bold" ? "bold" : "regular"][code - 32] ?? 556;
}

export function textWidth(codes, font, size) {
  let total = 0;
  for (const code of codes) total += charWidth(code, font);
  return (total * size) / 1000;
}

// ---------- Markdown → bloques ----------

// «**negrita**», «`código`», «[texto](https://…)» y «*cursiva*» (sin
// cursiva en las fuentes estándar: queda normal) → trozos con su fuente.
export function inlineRuns(text) {
  const runs = [];
  const pattern =
    /(\*\*|__)(.+?)\1|`([^`]+)`|\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)|(?<![\w*])\*(?!\s)([^*\n]+?)\*(?![\w*])/g;
  let last = 0;
  for (const found of String(text).matchAll(pattern)) {
    if (found.index > last) runs.push({ text: text.slice(last, found.index), font: "regular" });
    if (found[2] !== undefined) runs.push({ text: found[2], font: "bold" });
    else if (found[3] !== undefined) runs.push({ text: found[3], font: "mono" });
    else if (found[4] !== undefined) runs.push({ text: `${found[4]} (${found[5]})`, font: "regular" });
    else runs.push({ text: found[6], font: "regular" });
    last = found.index + found[0].length;
  }
  if (last < String(text).length) runs.push({ text: String(text).slice(last), font: "regular" });
  return runs;
}

export function markdownBlocks(markdown) {
  const blocks = [];
  const lines = String(markdown ?? "").replace(/\r/g, "").split("\n");
  let paragraph = [];
  const flush = () => {
    if (paragraph.length) blocks.push({ type: "p", text: paragraph.join(" ") });
    paragraph = [];
  };
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (/^\s*```/.test(line)) {
      flush();
      const code = [];
      while (i + 1 < lines.length && !/^\s*```/.test(lines[i + 1])) code.push(lines[++i]);
      i++; // la valla de cierre (si no hay, termina el texto)
      blocks.push({ type: "code", lines: code });
      continue;
    }
    const heading = line.match(/^\s{0,3}(#{1,6})\s+(.*?)\s*#*\s*$/);
    if (heading) {
      flush();
      blocks.push({ type: "h", level: heading[1].length, text: heading[2] });
      continue;
    }
    if (/^\s*\|.*\|\s*$/.test(line)) {
      flush();
      const rows = [];
      for (; i < lines.length && /^\s*\|.*\|\s*$/.test(lines[i]); i++)
        if (!/^\s*\|?[\s:|-]+\|?\s*$/.test(lines[i]))
          rows.push(lines[i].trim().replace(/^\||\|$/g, "").split("|").map((cell) => cell.trim()));
      i--;
      blocks.push({ type: "table", rows });
      continue;
    }
    const item = line.match(/^(\s*)([-*+]|\d+[.)])\s+(.*)$/);
    if (item) {
      flush();
      blocks.push({
        type: "li",
        marker: /\d/.test(item[2]) ? item[2].replace(")", ".") : "•",
        depth: Math.min(3, Math.floor(item[1].length / 2)),
        text: item[3],
      });
      continue;
    }
    const quote = line.match(/^\s*>\s?(.*)$/);
    if (quote) {
      flush();
      blocks.push({ type: "quote", text: quote[1] });
      continue;
    }
    if (/^\s*(-{3,}|\*{3,}|_{3,})\s*$/.test(line)) {
      flush();
      blocks.push({ type: "hr" });
      continue;
    }
    if (!line.trim()) flush();
    else paragraph.push(line.trim());
  }
  flush();
  return blocks;
}

// ---------- Renglones ----------

// Acomoda los trozos en renglones de `maxWidth` puntos, palabra por palabra
// (cada una con su fuente). Una palabra más larga que el renglón se corta.
// Devuelve renglones = [{ codes, font }] con los trozos vecinos ya juntos.
export function wrapRuns(runs, size, maxWidth, baseFont = "regular") {
  const words = [];
  for (const run of runs) {
    const font = run.font === "regular" ? baseFont : run.font;
    for (const part of String(run.text).split(/(\s+)/)) {
      if (!part) continue;
      if (/^\s+$/.test(part)) words.push(null);
      else words.push({ codes: winAnsi(part), font });
    }
  }
  const lines = [];
  let line = [];
  let width = 0;
  let space = false;
  const close = () => {
    if (line.length) lines.push(line);
    line = [];
    width = 0;
    space = false;
  };
  for (const word of words) {
    if (!word) {
      space = line.length > 0;
      continue;
    }
    if (!word.codes.length) continue;
    const gap = space ? textWidth([32], word.font, size) : 0;
    let codes = word.codes;
    if (line.length && width + gap + textWidth(codes, word.font, size) > maxWidth) close();
    else if (gap) {
      line.push({ codes: [32], font: word.font });
      width += gap;
    }
    // Más larga que un renglón entero: se parte.
    while (textWidth(codes, word.font, size) > maxWidth - width) {
      let fit = codes.length - 1;
      while (fit > 1 && textWidth(codes.slice(0, fit), word.font, size) > maxWidth - width) fit--;
      line.push({ codes: codes.slice(0, fit), font: word.font });
      close();
      codes = codes.slice(fit);
    }
    line.push({ codes, font: word.font });
    width += textWidth(codes, word.font, size);
    space = false;
  }
  close();
  return lines.map((parts) =>
    parts.reduce((merged, part) => {
      const previous = merged.at(-1);
      if (previous?.font === part.font) previous.codes = [...previous.codes, ...part.codes];
      else merged.push({ codes: [...part.codes], font: part.font });
      return merged;
    }, []),
  );
}

// Código: se corta por caracteres (fuente fija), sin perder espacios.
function wrapCode(text, size, maxWidth) {
  const perLine = Math.max(8, Math.floor(maxWidth / ((MONO_WIDTH * size) / 1000)));
  const codes = winAnsi(text);
  if (!codes.length) return [[]];
  const lines = [];
  for (let i = 0; i < codes.length; i += perLine) lines.push(codes.slice(i, i + perLine));
  return lines;
}

// ---------- Acomodar las páginas ----------

// El acomodo se hace una sola vez y lo usan dos dibujantes: pdfBytes (el
// archivo) y drawPdfPage (la vista previa en un canvas). Por eso la vista
// previa es idéntica al PDF: mismos renglones y mismos cortes de página.
// Coordenadas en puntos de PDF, con el origen abajo a la izquierda. Cada
// página es una lista de operaciones:
//   text  { runs: [{ codes, font, x }], y (renglón base), size, color }
//   rule  { x1, x2, y, color, width }        línea horizontal
//   image { index, x, y, w, h }              foto (y = borde de abajo)
//   frame { x, y, w, h, color, width }       marco de la foto
//   fill  { x, y, w, h, color }              fondo de código y tablas
// Los colores van en RGB de 0 a 1.

const INK = [0.055, 0.078, 0.188]; // azul noche de ERA
const SOFT = [0.357, 0.392, 0.533]; // tenue
const ORANGE = [0.941, 0.306, 0.137]; // naranja ERA
const CODE_BG = [0.949, 0.957, 0.98];

const twoDigits = (value) => String(value).padStart(2, "0");
const PDF_DATE = new Intl.DateTimeFormat("es-MX", { day: "numeric", month: "long", year: "numeric" });

// `images`: [{ width, height }] de las fotos de la pregunta (basta el tamaño).
export function layoutPdf({ title, question = "", markdown = "", images = [], date = new Date() }) {
  const { width: pageW, height: pageH, margin } = PDF_PAGE;
  const contentW = pageW - margin * 2;
  const bottom = margin + 18; // deja lugar al pie de página
  const pages = [];
  let ops;
  let y;

  function text(parts, x, baseline, size, color) {
    const runs = [];
    let cursor = x;
    for (const part of parts) {
      runs.push({ codes: part.codes, font: part.font, x: cursor });
      cursor += textWidth(part.codes, part.font, size);
    }
    ops.push({ kind: "text", runs, y: baseline, size, color });
  }
  const rule = (x1, x2, at, color, width) => ops.push({ kind: "rule", x1, x2, y: at, color, width });

  function newPage() {
    ops = [];
    pages.push(ops);
    y = pageH - margin;
    if (pages.length === 1) {
      text([{ codes: winAnsi("ERA"), font: "bold" }], margin, y - 10, 11, ORANGE);
      const when = winAnsi(PDF_DATE.format(date));
      text([{ codes: when, font: "regular" }], pageW - margin - textWidth(when, "regular", 9), y - 10, 9, SOFT);
      rule(margin, pageW - margin, y - 18, ORANGE, 0.8);
      y -= 40;
    } else {
      const head = winAnsi(`ERA · ${title}`);
      text([{ codes: head.slice(0, 90), font: "regular" }], margin, y - 8, 8.5, SOFT);
      rule(margin, pageW - margin, y - 14, SOFT, 0.3);
      y -= 30;
    }
  }
  const ensure = (height) => {
    if (y - height < bottom) newPage();
  };

  // Un bloque de texto: renglones con sangría, interlineado y color.
  function flow(runs, { size = 11, leading = size * 1.45, indent = 0, font = "regular", color = INK, before = 0, after = 6, marker = null } = {}) {
    const lines = wrapRuns(runs, size, contentW - indent, font);
    if (!lines.length) return;
    y -= before;
    lines.forEach((parts, index) => {
      ensure(leading);
      const baseline = y - size;
      if (index === 0 && marker) text([{ codes: winAnsi(marker), font: "regular" }], margin + indent - (marker === "•" ? 11 : 16), baseline, size, SOFT);
      text(parts, margin + indent, baseline, size, color);
      y -= leading;
    });
    y -= after;
  }

  newPage();
  // Título (y la pregunta, si la hay).
  flow([{ text: title, font: "bold" }], { size: 19, leading: 24, after: 4 });
  if (question.trim())
    flow([{ text: `Pregunta: ${question.trim()}`, font: "regular" }], { size: 10.5, color: SOFT, after: 10 });

  // Las fotos que mandó Emilio, del ancho de la página como mucho.
  images.forEach((image, index) => {
    const scale = Math.min(contentW / image.width, 330 / image.height, 1);
    const w = image.width * scale;
    const h = image.height * scale;
    ensure(h + 14);
    const x = margin + (contentW - w) / 2;
    ops.push({ kind: "image", index, x, y: y - h, w, h });
    ops.push({ kind: "frame", x, y: y - h, w, h, color: SOFT, width: 0.4 });
    y -= h + 14;
  });
  if (images.length || question.trim()) {
    ensure(20);
    rule(margin, pageW - margin, y - 2, SOFT, 0.3);
    y -= 14;
  }

  const blocks = markdownBlocks(markdown);
  // Si el título del PDF salió del primer título de la respuesta, no se repite.
  if (blocks[0]?.type === "h" && blocks[0].text.replace(/[*_`]/g, "").slice(0, 90) === title)
    blocks.shift();
  for (const block of blocks) {
    if (block.type === "h") {
      const size = block.level === 1 ? 16 : block.level === 2 ? 14 : 12.5;
      ensure(size * 3); // un título no se queda solo al pie de la página
      flow(inlineRuns(block.text), { size, leading: size * 1.3, font: "bold", before: 8, after: 4 });
    } else if (block.type === "p") flow(inlineRuns(block.text));
    else if (block.type === "li")
      flow(inlineRuns(block.text), { indent: 18 + block.depth * 14, marker: block.marker, after: 3 });
    else if (block.type === "quote")
      flow(inlineRuns(block.text), { indent: 14, color: SOFT, after: 4 });
    else if (block.type === "hr") {
      ensure(14);
      rule(margin, pageW - margin, y - 6, SOFT, 0.3);
      y -= 14;
    } else if (block.type === "code" || block.type === "table") {
      const rows =
        block.type === "code"
          ? block.lines
          : (() => {
              const widths = [];
              for (const row of block.rows) row.forEach((cell, i) => (widths[i] = Math.max(widths[i] ?? 0, cell.length)));
              return block.rows.map((row) => row.map((cell, i) => cell.padEnd(widths[i])).join("  "));
            })();
      const size = 9.5;
      const leading = 13;
      y -= 4;
      for (const row of rows)
        for (const codes of wrapCode(row, size, contentW - 20)) {
          ensure(leading);
          ops.push({ kind: "fill", x: margin, y: y - leading, w: contentW, h: leading, color: CODE_BG });
          text([{ codes, font: "mono" }], margin + 10, y - leading + 3.5, size, INK);
          y -= leading;
        }
      y -= 10;
    }
  }

  // Pie de página: «página 1 de 3».
  pages.forEach((pageOps, index) => {
    ops = pageOps;
    const foot = winAnsi(`página ${index + 1} de ${pages.length}`);
    text([{ codes: foot, font: "regular" }], pageW - margin - textWidth(foot, "regular", 8.5), margin - 22, 8.5, SOFT);
  });

  return {
    width: pageW,
    height: pageH,
    title,
    date,
    pages,
    images: images.map(({ width, height }) => ({ width, height })),
  };
}

// ---------- El archivo PDF ----------

const FONT_ID = { regular: "F1", bold: "F2", mono: "F3" };
const num = (value) => (Math.round(value * 100) / 100).toString();
const pdfColor = (color) => color.join(" ");

// Bytes WinAnsi → cadena literal de PDF (solo ASCII: lo demás en octal).
function pdfString(codes) {
  let out = "";
  for (const code of codes) {
    if (code === 40 || code === 41 || code === 92) out += `\\${String.fromCharCode(code)}`;
    else if (code < 32 || code > 126) out += `\\${code.toString(8).padStart(3, "0")}`;
    else out += String.fromCharCode(code);
  }
  return `(${out})`;
}

function contentStream(ops) {
  const out = [];
  for (const op of ops) {
    if (op.kind === "text") {
      out.push(`BT ${pdfColor(op.color)} rg`);
      for (const run of op.runs)
        out.push(`/${FONT_ID[run.font]} ${num(op.size)} Tf 1 0 0 1 ${num(run.x)} ${num(op.y)} Tm ${pdfString(run.codes)} Tj`);
      out.push("ET");
    } else if (op.kind === "rule")
      out.push(`${pdfColor(op.color)} RG ${num(op.width)} w ${num(op.x1)} ${num(op.y)} m ${num(op.x2)} ${num(op.y)} l S`);
    else if (op.kind === "image")
      out.push(`q ${num(op.w)} 0 0 ${num(op.h)} ${num(op.x)} ${num(op.y)} cm /Im${op.index + 1} Do Q`);
    else if (op.kind === "frame")
      out.push(`${pdfColor(op.color)} RG ${num(op.width)} w ${num(op.x)} ${num(op.y)} ${num(op.w)} ${num(op.h)} re S`);
    else if (op.kind === "fill")
      out.push(`${pdfColor(op.color)} rg ${num(op.x)} ${num(op.y)} ${num(op.w)} ${num(op.h)} re f`);
  }
  return out.join("\n");
}

// Acomodo → bytes del PDF. `images`: [{ bytes: Uint8Array (JPEG), width, height }],
// en el mismo orden que se acomodaron.
export function pdfBytes(layout, images = []) {
  const { width: pageW, height: pageH, title, date, pages } = layout;
  const encoder = new TextEncoder();
  const chunks = [];
  let offset = 0;
  const offsets = [];
  const put = (data) => {
    const bytes = typeof data === "string" ? encoder.encode(data) : data;
    chunks.push(bytes);
    offset += bytes.length;
  };
  const object = (id, body) => {
    offsets[id] = offset;
    put(`${id} 0 obj\n${body}\nendobj\n`);
  };
  const stream = (id, dict, bytes) => {
    offsets[id] = offset;
    put(`${id} 0 obj\n<< ${dict} /Length ${bytes.length} >>\nstream\n`);
    put(bytes);
    put("\nendstream\nendobj\n");
  };

  put("%PDF-1.4\n");
  put(new Uint8Array([0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a])); // marca de archivo binario
  const imageIds = images.map((_, index) => 7 + index);
  const firstPage = 7 + images.length;
  const pageIds = pages.map((_, index) => firstPage + index * 2);
  object(1, "<< /Type /Catalog /Pages 2 0 R >>");
  object(2, `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${pages.length} >>`);
  object(3, "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>");
  object(4, "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>");
  object(5, "<< /Type /Font /Subtype /Type1 /BaseFont /Courier /Encoding /WinAnsiEncoding >>");
  const stamp = `D:${date.getFullYear()}${twoDigits(date.getMonth() + 1)}${twoDigits(date.getDate())}${twoDigits(date.getHours())}${twoDigits(date.getMinutes())}${twoDigits(date.getSeconds())}`;
  object(6, `<< /Title ${pdfString(winAnsi(title))} /Producer (ERA) /Creator (ERA) /CreationDate (${stamp}) >>`);
  images.forEach((image, index) =>
    stream(
      imageIds[index],
      `/Type /XObject /Subtype /Image /Width ${image.width} /Height ${image.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode`,
      image.bytes,
    ),
  );
  const xobjects = images.length
    ? ` /XObject << ${imageIds.map((id, index) => `/Im${index + 1} ${id} 0 R`).join(" ")} >>`
    : "";
  pages.forEach((pageOps, index) => {
    object(
      pageIds[index],
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${num(pageW)} ${num(pageH)}] /Resources << /Font << /F1 3 0 R /F2 4 0 R /F3 5 0 R >>${xobjects} >> /Contents ${pageIds[index] + 1} 0 R >>`,
    );
    stream(pageIds[index] + 1, "", encoder.encode(contentStream(pageOps)));
  });
  const total = firstPage + pages.length * 2;
  const xref = offset;
  put(`xref\n0 ${total}\n0000000000 65535 f \n`);
  for (let id = 1; id < total; id++) put(`${String(offsets[id]).padStart(10, "0")} 00000 n \n`);
  put(`trailer\n<< /Size ${total} /Root 1 0 R /Info 6 0 R >>\nstartxref\n${xref}\n%%EOF\n`);

  const out = new Uint8Array(offset);
  let at = 0;
  for (const chunk of chunks) {
    out.set(chunk, at);
    at += chunk.length;
  }
  return out;
}

// Atajo: acomodar y escribir de una vez.
export function buildPdf(options) {
  return pdfBytes(layoutPdf(options), options.images ?? []);
}

// ---------- La vista previa (canvas) ----------

// Del 0x80 al 0x9f WinAnsi no es Latin-1: de vuelta a su carácter.
const WIN_ANSI_BACK = new Map(
  [...WIN_ANSI_EXTRA].filter(([, code]) => code >= 0x80 && code <= 0x9f).map(([char, code]) => [code, char]),
);
export function winAnsiText(codes) {
  return codes.map((code) => WIN_ANSI_BACK.get(code) ?? String.fromCharCode(code)).join("");
}

// Las mismas fuentes que usa el lector de PDF: Helvetica en el iPhone y el
// Mac; Arial o Liberation Sans (mismas medidas) en lo demás. Ojo: Helvetica
// Neue NO, tiene otros anchos.
const CANVAS_FONTS = {
  regular: 'Helvetica, Arial, "Liberation Sans", sans-serif',
  bold: 'Helvetica, Arial, "Liberation Sans", sans-serif',
  mono: 'Courier, "Courier New", "Liberation Mono", monospace',
};
const cssColor = (color) => `rgb(${color.map((part) => Math.round(part * 255)).join(" ")})`;

// Dibuja la página `index` en un contexto 2D. `scale`: píxeles por punto.
// `images`: lo que acepta drawImage (ImageBitmap, <img>…), en el orden del
// acomodo; si falta una foto se dibuja su lugar en gris.
export function drawPdfPage(context, layout, index, scale = 1, images = []) {
  const top = layout.height; // el canvas cuenta desde arriba; el PDF, desde abajo
  context.save();
  context.scale(scale, scale);
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, layout.width, layout.height);
  if ("fontKerning" in context) context.fontKerning = "none"; // el PDF no ajusta pares
  context.textBaseline = "alphabetic";
  for (const op of layout.pages[index] ?? []) {
    if (op.kind === "text") {
      context.fillStyle = cssColor(op.color);
      for (const run of op.runs) {
        if (!run.codes.length) continue;
        context.font = `${run.font === "bold" ? "bold " : ""}${op.size}px ${CANVAS_FONTS[run.font] ?? CANVAS_FONTS.regular}`;
        const label = winAnsiText(run.codes);
        // Si el aparato no tiene una letra con las medidas de Helvetica, el
        // trozo se estira o encoge un poco para ocupar justo lo que ocupa en
        // el PDF; si no, el siguiente trozo (una negrita) se le encimaría.
        const wanted = textWidth(run.codes, run.font, op.size);
        const measured = context.measureText?.(label).width ?? wanted;
        if (measured > 0 && Math.abs(measured - wanted) > 0.05) {
          context.save();
          context.translate(run.x, top - op.y);
          context.scale(wanted / measured, 1);
          context.fillText(label, 0, 0);
          context.restore();
        } else context.fillText(label, run.x, top - op.y);
      }
    } else if (op.kind === "rule") {
      context.strokeStyle = cssColor(op.color);
      context.lineWidth = op.width;
      context.beginPath();
      context.moveTo(op.x1, top - op.y);
      context.lineTo(op.x2, top - op.y);
      context.stroke();
    } else if (op.kind === "image") {
      const image = images[op.index];
      if (image) context.drawImage(image, op.x, top - op.y - op.h, op.w, op.h);
      else {
        context.fillStyle = cssColor(CODE_BG);
        context.fillRect(op.x, top - op.y - op.h, op.w, op.h);
      }
    } else if (op.kind === "frame") {
      context.strokeStyle = cssColor(op.color);
      context.lineWidth = op.width;
      context.strokeRect(op.x, top - op.y - op.h, op.w, op.h);
    } else if (op.kind === "fill") {
      context.fillStyle = cssColor(op.color);
      context.fillRect(op.x, top - op.y - op.h, op.w, op.h);
    }
  }
  context.restore();
}

// «ERA - Fracciones.pdf»: sin caracteres que los sistemas de archivos rechazan.
export function pdfFilename(title) {
  const clean = String(title ?? "")
    .replace(/[\\/:*?"<>|#%]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 60)
    .trim();
  return `ERA - ${clean || "Respuesta"}.pdf`;
}

// El título del PDF: el primer título de la respuesta; si no hay, la pregunta.
export function pdfTitle(markdown, question = "") {
  const heading = markdownBlocks(markdown).find((block) => block.type === "h");
  if (heading) return heading.text.replace(/[*_`]/g, "").slice(0, 90);
  const asked = String(question).replace(/\s+/g, " ").trim();
  if (asked) return asked.length > 70 ? `${asked.slice(0, 67).trim()}…` : asked;
  return "Respuesta de ERA";
}
