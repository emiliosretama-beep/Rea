import { continueRender, delayRender, staticFile } from "remotion";

export const NARANJA = "#f04e23";
export const NOCHE = "#0b1024"; // azul noche
export const NOCHE2 = "#151d40";
export const AZUL_ERA = "#25327b";
export const ROJO_ERROR = "#ff4d4f";
export const VERDE = "#3ddc84";

export const FUENTE = "PlanFont, 'Inter', 'Helvetica Neue', Arial, sans-serif";
export const MONO = "PlanMono, 'JetBrains Mono', Menlo, monospace";

// Carga las fuentes antes del primer cuadro (si no, los primeros cuadros salen con la fuente del sistema)
if (typeof document !== "undefined") {
  const h = delayRender("fuentes");
  const fuentes = [
    new FontFace("PlanFont", `url(${staticFile("fuentes/InterDisplay-Black.otf")})`),
    new FontFace("PlanMono", `url(${staticFile("fuentes/JetBrainsMono-Bold.ttf")})`),
  ];
  Promise.all(fuentes.map((ff) => ff.load()))
    .then((cargadas) => {
      cargadas.forEach((ff) => document.fonts.add(ff));
      continueRender(h);
    })
    .catch(() => continueRender(h));
}
