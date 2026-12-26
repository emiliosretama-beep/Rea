// Vista previa del PDF antes de guardarlo: una hoja a pantalla completa con
// las páginas dibujadas en canvas. Usa el mismo acomodo que el archivo
// (layoutPdf en pdf.js), así que lo que se ve es exactamente lo que se
// guarda. Las páginas son papel blanco también en modo noche.

import { drawPdfPage } from "./pdf.js";
import { $, el, icon } from "./ui.js";

// Ancho máximo de una página en pantalla (px de CSS) y de su canvas en
// píxeles reales: el iPhone tiene poca memoria para canvas grandes.
const PREVIEW_MAX_WIDTH = 760;
const PREVIEW_MAX_PIXELS = 1800;
const PREVIEW_ZOOM = 2;

// `save(job)`: guarda el PDF (app.js avisa cómo le fue) y devuelve true si
// quedó guardado. `onOpenChange(isOpen)`: para dejar inerte lo de atrás.
export function createPdfView({ save, onOpenChange }) {
  const view = $("#pdfView");
  const scroller = $("#pdfViewPages");
  const top = $(".pdfview-top", view);
  const bottom = $(".pdfview-bottom", view);
  const info = $("#pdfViewInfo");
  const zoomButton = $("#pdfViewZoom");
  const saveButton = $("#pdfViewSave");
  let current = null; // { layout, bytes, filename, images, trigger }
  let canvases = [];
  let zoomed = false;
  let paintedWidth = 0;

  $("#pdfViewClose").innerHTML = icon("close");
  saveButton.insertAdjacentHTML("afterbegin", icon("share"));
  // «Compartir» solo existe en el iPhone y el iPad; en la computadora se descarga.
  $("#pdfViewHint").hidden = !(navigator.maxTouchPoints > 0);

  function renderZoom() {
    zoomButton.setAttribute("aria-pressed", String(zoomed));
    zoomButton.innerHTML = `${icon(zoomed ? "zoomOut" : "zoomIn")}<span class="pdfview-zoom-label">${zoomed ? "Ajustar" : "Ampliar"}</span>`;
  }

  // Las páginas pasan por debajo de las barras: el relleno las respeta.
  function measureBars() {
    view.style.setProperty("--pv-top", `${Math.round(top.offsetHeight)}px`);
    view.style.setProperty("--pv-bottom", `${Math.round(bottom.offsetHeight)}px`);
  }

  // Pinta las páginas al ancho que cabe (o al doble si está ampliada).
  function paint(force = false) {
    if (!current) return;
    const style = getComputedStyle(scroller);
    const room = scroller.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
    const fit = Math.max(200, Math.min(PREVIEW_MAX_WIDTH, Math.floor(room)));
    const width = Math.round(fit * (zoomed ? PREVIEW_ZOOM : 1));
    if (!force && width === paintedWidth) return;
    paintedWidth = width;
    const { layout, images } = current;
    const height = Math.round((width * layout.height) / layout.width);
    const pixels = Math.min(PREVIEW_MAX_PIXELS, Math.round(width * Math.min(globalThis.devicePixelRatio || 1, 3)));
    for (const [index, canvas] of canvases.entries()) {
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      canvas.width = pixels;
      canvas.height = Math.round((pixels * layout.height) / layout.width);
      const context = canvas.getContext("2d");
      if (context) drawPdfPage(context, layout, index, pixels / layout.width, images);
    }
  }

  function open({ layout, bytes, filename, images = [], trigger = null }) {
    if (current) close();
    current = { layout, bytes, filename, images, trigger };
    zoomed = false;
    renderZoom();
    const total = layout.pages.length;
    // El nombre se recorta si no cabe; las páginas siempre se ven.
    info.replaceChildren(
      el("span", { class: "pdfview-name", text: filename }),
      el("span", { class: "pdfview-count", text: ` · ${total === 1 ? "1 página" : `${total} páginas`}` }),
    );
    canvases = layout.pages.map((_, index) =>
      el("canvas", { role: "img", "aria-label": `Página ${index + 1} de ${total}` }),
    );
    scroller.replaceChildren(...canvases.map((canvas) => el("figure", { class: "pdfview-page" }, canvas)));
    view.hidden = false;
    onOpenChange?.(true);
    measureBars();
    paint(true);
    scroller.scrollTo(0, 0);
    saveButton.disabled = false;
    saveButton.focus({ preventScroll: true });
  }

  function close() {
    if (!current) return;
    const { images, trigger } = current;
    current = null;
    // Soltar los canvas a mano: Safari tarda en liberar su memoria.
    for (const canvas of canvases) {
      canvas.width = 0;
      canvas.height = 0;
    }
    canvases = [];
    paintedWidth = 0;
    scroller.replaceChildren();
    for (const image of images) image?.close?.();
    view.hidden = true;
    onOpenChange?.(false);
    if (trigger?.isConnected) trigger.focus({ preventScroll: true });
  }

  // Ampliar o ajustar sin perder el lugar donde iba leyendo.
  zoomButton.addEventListener("click", () => {
    if (!current) return;
    const along = scroller.scrollHeight > scroller.clientHeight ? scroller.scrollTop / scroller.scrollHeight : 0;
    zoomed = !zoomed;
    renderZoom();
    paint(true);
    scroller.scrollTop = along * scroller.scrollHeight;
    scroller.scrollLeft = (scroller.scrollWidth - scroller.clientWidth) / 2;
  });

  // La llamada a guardar sale directo del toque (el iPhone lo exige para
  // abrir Compartir).
  saveButton.addEventListener("click", async () => {
    if (!current || saveButton.disabled) return;
    const job = current;
    saveButton.disabled = true;
    const saved = await save(job);
    if (current !== job) return;
    saveButton.disabled = false;
    if (saved) close();
  });

  $("#pdfViewClose").addEventListener("click", close);
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || !current) return;
    event.preventDefault();
    event.stopPropagation();
    close();
  });

  if (globalThis.ResizeObserver) {
    const observer = new ResizeObserver(() => {
      if (!current) return;
      measureBars();
      paint(); // al girar el iPad: repinta solo si cambió el ancho
    });
    for (const node of [top, bottom, scroller]) observer.observe(node);
  }

  return {
    open,
    close,
    get isOpen() {
      return Boolean(current);
    },
  };
}
