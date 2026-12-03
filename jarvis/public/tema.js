// Modo noche: un botón en el encabezado y otro en el escritorio (todos los
// [data-tema-toggle]). La elección se guarda en este dispositivo: el iPad del
// escritorio puede ir de noche y el iPhone de día. El primer pintado lo decide
// el <script data-tema> del body; aquí solo se cambia y se recuerda.
import { icon } from "./ui.js";

const TEMA_KEY = "jarvis:tema";

function savedTema() {
  try {
    return localStorage.getItem(TEMA_KEY) === "noche" ? "noche" : "dia";
  } catch {
    return document.documentElement.dataset.tema === "noche" ? "noche" : "dia";
  }
}

function paintToggles(tema) {
  for (const button of document.querySelectorAll("[data-tema-toggle]")) {
    button.setAttribute("aria-pressed", String(tema === "noche"));
    button.innerHTML = icon(tema === "noche" ? "moonFull" : "moon");
  }
}

export function setTema(tema) {
  const root = document.documentElement;
  if (tema === "noche") root.dataset.tema = "noche";
  else delete root.dataset.tema;
  try {
    localStorage.setItem(TEMA_KEY, tema);
  } catch {
    // Sin almacenamiento (vista privada): cambia igual, solo no se recuerda.
  }
  paintToggles(tema);
}

export function bindTema() {
  let tema = savedTema();
  if (tema === "noche") document.documentElement.dataset.tema = "noche";
  paintToggles(tema);
  document.addEventListener("click", (event) => {
    if (!event.target.closest?.("[data-tema-toggle]")) return;
    tema = tema === "noche" ? "dia" : "noche";
    setTema(tema);
  });
}
