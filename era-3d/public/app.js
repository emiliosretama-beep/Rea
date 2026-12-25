// ERA 3D: une el visor, el chat con la IA, la edición a mano y las descargas.
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { aplicar, construir, diagnostico, lectorDeLineas, modeloVacio, NOMBRES_PATRON } from "./motor.js";
import { encuadra, lamina, miniatura, preparaEscena } from "./estudio.js";
import { pideCambio, pideCrear, pideRevision } from "./prompt.js";
import { abreAlmacen } from "./guardar.js";
import { guardaArchivo, hazGlb, hazStl, hazZip, nombreArchivo } from "./exportar.js";

const $ = (id) => document.getElementById(id);
const crea = (tag, props = {}, ...hijos) => {
  const e = Object.assign(document.createElement(tag), props);
  e.append(...hijos);
  return e;
};

// ---------- Estado ----------
const E = {
  id: null, // null = ejemplo o vacío (todavía no es de la persona)
  creado: 0,
  modelo: modeloVacio(),
  historia: [modeloVacio()],
  paso: 0,
  chat: [],
  pieza: null,
  foto: null, // {blob, mini}
  ocupado: null, // AbortController
  mueve: false,
};
let sample = null, limites = null, downloads = null, almacen = null;

// ---------- Visor ----------
const lienzo = $("lienzo"), mesa = $("mesa");
const renderer = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const { escena, sol, acomoda } = preparaEscena(renderer);
sol.castShadow = true;
sol.shadow.mapSize.set(1024, 1024);
const camara = new THREE.PerspectiveCamera(32, 1, 0.01, 1000);
const orbita = new OrbitControls(camara, lienzo);
Object.assign(orbita, { enableDamping: true, autoRotate: true, autoRotateSpeed: 1.4, maxPolarAngle: Math.PI * 0.94 });
const piso = new THREE.Mesh(new THREE.CircleGeometry(1, 64).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ color: 0x14203f, opacity: 0.26 }));
piso.receiveShadow = true;
escena.add(piso);
let raiz = null, dibujar = true, malla = false;

function encuadrar(dir) {
  if (!raiz) return;
  const caja = new THREE.Box3().setFromObject(raiz);
  if (caja.isEmpty()) return;
  const d = dir || camara.position.clone().sub(orbita.target).normalize().toArray();
  encuadra(camara, caja, d, mesa.clientWidth / Math.max(1, mesa.clientHeight), 1.16);
  caja.getCenter(orbita.target);
  const r = caja.getSize(new THREE.Vector3()).length();
  orbita.minDistance = r * 0.15;
  orbita.maxDistance = r * 6;
  camara.near = r * 0.01;
  camara.far = r * 20;
  camara.updateProjectionMatrix();
}

function mostrar({ encuadre = false } = {}) {
  const { raiz: nueva, errores } = construir(E.modelo, { calidad: "medio" });
  if (raiz) {
    escena.remove(raiz);
    raiz.traverse((o) => o.isMesh && o.geometry.dispose());
  }
  raiz = nueva;
  escena.add(raiz);
  const datos = diagnostico(raiz);
  if (!datos.vacio) {
    const caja = new THREE.Box3().setFromObject(raiz);
    acomoda(caja);
    const r = caja.getSize(new THREE.Vector3()).length();
    piso.scale.setScalar(r * 2.2);
    piso.position.y = caja.min.y - r * 0.0015;
    if (encuadre) encuadrar(encuadre === true ? [0.75, 0.42, -1] : null);
  }
  pintaSeleccion();
  pintaMalla();
  $("btnAnimar").hidden = !giros().length;
  const n = (v) => (v >= 10 ? v.toFixed(1) : v.toFixed(2));
  $("medidas").textContent = datos.vacio ? "" : `${datos.piezas} piezas, ${miles(datos.triangulos)} triángulos, ${datos.tam.map(n).join("\u00a0×\u00a0")}\u00a0m`;
  dibujar = true;
  return { datos, errores };
}
const miles = (n) => (n >= 1000 ? `${Math.round(n / 1000)} mil` : String(n));
function giros() {
  const g = [];
  raiz?.traverse((o) => o.userData.giro && g.push(o));
  return g;
}

function pintaMalla() {
  raiz?.traverse((o) => o.isMesh && (o.material.wireframe = malla));
}
const resaltado = new THREE.MeshStandardMaterial({ color: 0xf04e23, emissive: 0xf04e23, emissiveIntensity: 0.35, roughness: 0.6 });
function pintaSeleccion() {
  raiz?.traverse((o) => {
    if (!o.isMesh) return;
    o.userData.mat ??= o.material;
    o.material = o.name === E.pieza ? resaltado : o.userData.mat;
  });
  dibujar = true;
}

// Capturas sin selección, malla ni partes en movimiento
function retrato(f) {
  const p = E.pieza, m = malla, giro = giros().map((g) => [g, g.rotation.clone()]);
  E.pieza = null;
  malla = false;
  pintaSeleccion();
  pintaMalla();
  giro.forEach(([g]) => g.rotation.set(0, 0, 0));
  try {
    return f();
  } finally {
    E.pieza = p;
    malla = m;
    pintaSeleccion();
    pintaMalla();
    giro.forEach(([g, r]) => g.rotation.copy(r));
  }
}

function ajusta() {
  const w = mesa.clientWidth, h = mesa.clientHeight;
  if (!w || !h) return;
  renderer.setSize(w, h, false);
  encuadrar();
  dibujar = true;
}
const roMesa = new ResizeObserver(ajusta);
roMesa.observe(mesa);
orbita.addEventListener("change", () => (dibujar = true));
orbita.addEventListener("start", () => ponGiro(false));

const reloj = new THREE.Clock();
let tiempo = 0;
(function bucle() {
  requestAnimationFrame(bucle);
  const dt = Math.min(reloj.getDelta(), 0.05);
  orbita.update();
  if (E.mueve) {
    tiempo += dt;
    for (const g of giros()) {
      const { eje, vel, amplitud } = g.userData.giro;
      g.rotation[eje] = amplitud ? Math.sin(tiempo * vel) * amplitud * (Math.PI / 180) : tiempo * vel;
    }
    dibujar = true;
  }
  if (!dibujar) return;
  dibujar = false;
  renderer.render(escena, camara);
})();

function ponGiro(v) {
  orbita.autoRotate = v;
  $("btnGirar").setAttribute("aria-pressed", String(v));
  dibujar = true;
}
if (matchMedia("(prefers-reduced-motion: reduce)").matches) ponGiro(false);

// Tocar una pieza la selecciona
const rayo = new THREE.Raycaster();
let toque = null;
lienzo.addEventListener("pointerdown", (e) => (toque = [e.clientX, e.clientY, performance.now()]));
lienzo.addEventListener("pointerup", (e) => {
  if (!toque || !raiz || E.ocupado) return;
  const corto = Math.hypot(e.clientX - toque[0], e.clientY - toque[1]) < 8 && performance.now() - toque[2] < 400;
  toque = null;
  if (!corto) return;
  const r = lienzo.getBoundingClientRect();
  rayo.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2), camara);
  const h = rayo.intersectObject(raiz, true)[0];
  elige(h && h.object.name !== E.pieza ? h.object.name : null);
});

function elige(nombre) {
  E.pieza = nombre;
  if (nombre && E.modelo.piezas.length) $("modoCambio").checked = true;
  pintaSeleccion();
  pintaFichas();
  pintaPiezas();
  pintaModo();
}

// ---------- Historial ----------
function fija(modelo) {
  E.modelo = modelo;
  E.historia = E.historia.slice(0, E.paso + 1).concat(modelo).slice(-40);
  E.paso = E.historia.length - 1;
  if (!modelo.piezas.some((p) => p.nombre === E.pieza)) E.pieza = null;
  pintaTodo();
}
function viaja(d) {
  const p = E.paso + d;
  if (E.ocupado || p < 0 || p >= E.historia.length) return;
  E.paso = p;
  E.modelo = E.historia[p];
  E.pieza = null;
  mostrar();
  pintaTodo();
  guardarPronto();
}
function pintaTodo() {
  const hay = E.modelo.piezas.length > 0;
  if (document.activeElement !== $("nombre")) $("nombre").value = hay ? E.modelo.nombre : "";
  $("nombre").hidden = !hay;
  $("btnDeshacer").disabled = !!E.ocupado || E.paso === 0;
  $("btnRehacer").disabled = !!E.ocupado || E.paso >= E.historia.length - 1;
  $("btnDescargar").disabled = !hay || !!E.ocupado;
  pintaFichas();
  pintaPiezas();
  pintaColores();
  pintaModo();
}

// ---------- Paneles ----------
const TABS = [["tChat", "pChat"], ["tPiezas", "pPiezas"], ["tColores", "pColores"]];
function abreTab(i) {
  TABS.forEach(([t, p], j) => {
    $(t).setAttribute("aria-selected", String(i === j));
    $(t).tabIndex = i === j ? 0 : -1;
    $(p).hidden = i !== j;
  });
}
TABS.forEach(([t], i) => {
  $(t).onclick = () => abreTab(i);
  $(t).onkeydown = (e) => {
    const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (d) (abreTab((i + d + 3) % 3), $(TABS[(i + d + 3) % 3][0]).focus());
  };
});

function pintaChat() {
  $("mensajes").replaceChildren(
    ...E.chat.map((m) => {
      const p = crea("p", { className: `msg ${m.de}` });
      if (m.mini) p.append(crea("img", { src: m.mini, alt: "Foto de referencia" }));
      p.append(m.texto);
      return p;
    }),
  );
  $("ideas").hidden = !!E.ocupado || E.chat.some((m) => m.de === "yo");
  $("pChat").scrollTop = E.chat.some((m) => m.de === "yo") ? $("pChat").scrollHeight : 0;
}
const di = (de, texto, mini) => {
  E.chat = [...E.chat, { de, texto, ...(mini && { mini }) }].slice(-60);
  pintaChat();
};

function pintaPiezas() {
  const M = E.modelo;
  if (!M.piezas.length) return $("pPiezas").replaceChildren(crea("p", { className: "vacio", textContent: "Aquí aparece cada pieza del modelo. Tócala para cambiar solo esa parte." }));
  const grupos = new Map([["", []]]);
  for (const p of M.piezas) {
    const g = M.grupos[p.grupo] ? p.grupo : "";
    if (!grupos.has(g)) grupos.set(g, []);
    grupos.get(g).push(p);
  }
  const filas = [];
  for (const [g, L] of grupos) {
    if (g) filas.push(crea("h3", { textContent: `${humano(g)} (se mueve junto)` }));
    for (const p of L) {
      const punto = crea("span", { className: "punto" });
      punto.style.background = colorDe(p);
      const b = crea("button", { type: "button", className: "elige" }, punto, crea("span", { textContent: humano(p.nombre) }));
      b.setAttribute("aria-pressed", String(p.nombre === E.pieza));
      b.onclick = () => elige(p.nombre === E.pieza ? null : p.nombre);
      const q = crea("button", { type: "button", textContent: "Quitar", disabled: !!E.ocupado });
      q.setAttribute("aria-label", `Quitar ${humano(p.nombre)}`);
      q.onclick = () => {
        mio();
        fija(aplicar(E.modelo, { op: "quita", nombre: p.nombre }));
        mostrar();
        guardarPronto();
      };
      filas.push(crea("div", { className: `pieza${p.nombre === E.pieza ? " sel" : ""}` }, b, q));
    }
  }
  $("pPiezas").replaceChildren(...filas);
}
const humano = (s) => {
  const t = String(s).replace(/_/g, " ").trim();
  return t.charAt(0).toUpperCase() + t.slice(1);
};
const seguro = (c) => (/^#[0-9a-f]{6}$/i.test(c) ? c : /^#[0-9a-f]{3}$/i.test(c) ? "#" + [...c.slice(1)].map((x) => x + x).join("") : "#b9bcc4");
const colorDe = (p) => seguro(E.modelo.materiales[p.mat]?.color || E.modelo.materiales[p.partes?.[0]?.mat]?.color || "");

function pintaColores() {
  const L = Object.values(E.modelo.materiales);
  if (!L.length) return $("pColores").replaceChildren(crea("p", { className: "vacio", textContent: "Cuando tengas un modelo, aquí cambias sus colores y texturas sin gastar tu uso de Claude." }));
  $("pColores").replaceChildren(
    ...L.map((d) => {
      const n = humano(d.id);
      const cambia = (campo, valor, final) => {
        const op = { op: "material", id: d.id, [campo]: valor };
        if (final) {
          mio();
          fija(aplicar(E.modelo, op));
          guardarPronto();
        } else E.modelo = aplicar(E.modelo, op);
        redibuja();
      };
      const c = crea("input", { type: "color", value: seguro(d.color), disabled: !!E.ocupado });
      c.setAttribute("aria-label", `Color de ${n}`);
      c.oninput = () => cambia("color", c.value);
      c.onchange = () => cambia("color", c.value, true);
      const r = crea("input", { type: "range", min: 0, max: 1, step: 0.05, value: 1 - (d.rugosidad ?? 0.7), disabled: !!E.ocupado });
      r.oninput = () => cambia("rugosidad", +(1 - r.value).toFixed(2));
      r.onchange = () => cambia("rugosidad", +(1 - r.value).toFixed(2), true);
      const s = crea("select", { disabled: !!E.ocupado }, new Option("Liso", ""), ...NOMBRES_PATRON.map((p) => new Option(humano(p), p)));
      s.value = NOMBRES_PATRON.includes(d.patron) ? d.patron : "";
      s.setAttribute("aria-label", `Textura de ${n}`);
      s.onchange = () => cambia("patron", s.value, true);
      return crea("div", { className: "color" }, c, crea("b", { textContent: n }), crea("label", {}, "Pulido", r), s);
    }),
  );
}
let turnoDibujo = 0;
function redibuja() {
  clearTimeout(turnoDibujo);
  turnoDibujo = setTimeout(() => mostrar(), 60);
}

// ---------- Pedido ----------
const IDEAS = ["Un pulpo cocinero con gorro y sartenes", "Un camión de tacos con toldo y luces", "Una espada de hielo con empuñadura de cuero", "Un robot jardinero con regadera"];
const CAMBIOS = ["Hazlo más alto", "Ponle una base de piedra", "Agrega más detalles pequeños"];
function pintaModo() {
  const hay = E.modelo.piezas.length > 0;
  $("modoCambio").disabled = !hay || !!E.ocupado;
  $("modoNuevo").disabled = !!E.ocupado;
  if (!hay) $("modoNuevo").checked = true;
  const nuevo = $("modoNuevo").checked;
  $("cajaEstilo").hidden = !nuevo;
  $("texto").placeholder = nuevo ? "Describe tu modelo" : "¿Qué le cambio?";
  $("btnEnviar").textContent = nuevo ? "Crear" : "Cambiar";
  $("btnEnviar").disabled = !!E.ocupado;
  $("ideas").replaceChildren(
    ...(nuevo ? IDEAS : CAMBIOS).map((t) => {
      const b = crea("button", { type: "button", textContent: t });
      b.onclick = () => {
        $("texto").value = t;
        crece();
        $("texto").focus();
      };
      return b;
    }),
  );
}
$("modoNuevo").onchange = $("modoCambio").onchange = () => {
  if ($("modoNuevo").checked) elige(null);
  pintaModo();
};

function pintaFichas() {
  const L = [];
  if (E.foto) {
    const x = crea("button", { type: "button", textContent: "Quitar" });
    x.setAttribute("aria-label", "Quitar la foto");
    x.onclick = () => ((E.foto = null), pintaFichas());
    L.push(crea("div", { className: "ficha" }, crea("img", { src: E.foto.mini, alt: "" }), crea("span", { textContent: "Foto de referencia" }), x));
  }
  if (E.pieza) {
    const x = crea("button", { type: "button", textContent: "Soltar" });
    x.onclick = () => elige(null);
    L.push(crea("div", { className: "ficha" }, crea("span", { textContent: `Pieza: ${humano(E.pieza)}` }), x));
  }
  $("fichas").replaceChildren(...L);
}

async function ponFoto(f) {
  try {
    const b = await createImageBitmap(f, { imageOrientation: "from-image" });
    const a = (lado, cuadro) => {
      const s = Math.min(1, lado / Math.max(b.width, b.height));
      const c = document.createElement("canvas");
      if (cuadro) {
        const m = Math.min(b.width, b.height);
        c.width = c.height = lado;
        c.getContext("2d").drawImage(b, (b.width - m) / 2, (b.height - m) / 2, m, m, 0, 0, lado, lado);
      } else {
        c.width = Math.round(b.width * s);
        c.height = Math.round(b.height * s);
        const x = c.getContext("2d");
        x.fillStyle = "#fff";
        x.fillRect(0, 0, c.width, c.height);
        x.drawImage(b, 0, 0, c.width, c.height);
      }
      return c;
    };
    const blob = await new Promise((ok) => a(1280).toBlob(ok, "image/jpeg", 0.9));
    E.foto = { blob, mini: a(120, true).toDataURL("image/jpeg", 0.7) };
    pintaFichas();
  } catch {
    di("error", "No pude leer esa foto. Prueba con otra en JPG o PNG.");
    abreTab(0);
  }
}
// El input transparente cubre el ícono: el toque lo abre de forma nativa en iPhone y iPad
$("foto").onchange = (e) => {
  if (e.target.files[0]) ponFoto(e.target.files[0]);
  e.target.value = "";
};
$("texto").addEventListener("paste", (e) => {
  const f = [...(e.clipboardData?.files || [])].find((x) => x.type.startsWith("image/"));
  if (f && limites?.images) (e.preventDefault(), ponFoto(f));
});

const crece = () => {
  const t = $("texto");
  t.style.height = "auto";
  t.style.height = Math.min(120, t.scrollHeight + 2) + "px";
};
$("texto").addEventListener("input", crece);
$("texto").addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.shiftKey && matchMedia("(pointer:fine)").matches) (e.preventDefault(), $("pedir").requestSubmit());
});

const FALLAS = {
  not_granted: "Para crear modelos necesito tu permiso para usar Claude. Recarga la página y acéptalo.",
  sampling_disabled: "Claude no está disponible en esta cuenta.",
  rate_limited: "Llegaste al límite de uso de Claude por ahora. Espera un rato y vuelve a intentarlo.",
  session_expired: "Tu sesión caducó. Vuelve a entrar a claude.ai.",
  refused: "Claude no puede hacer ese modelo. Prueba a describirlo de otra forma.",
  empty_completion: "No llegó respuesta. Prueba a pedirlo con otras palabras.",
  prompt_too_large: "Este modelo ya es demasiado grande para cambiarlo completo. Quita piezas o empieza otro.",
  image_rejected: "Claude no pudo leer la foto. Prueba con otra en JPG o PNG.",
  images_unavailable: "Esta vista no puede enviar fotos. Descríbelo con texto.",
};

function avisa(t) {
  $("avance").hidden = !t;
  $("avanceTexto").textContent = t || "";
}

// Pide a Claude y va armando el modelo mientras llegan las líneas
async function genera(prompt, base, imagenes, titulo, { reencuadra } = {}) {
  let m = base, resumen = "", ops = 0, sucio = false, ultimo = 0;
  const lee = lectorDeLineas((o) => {
    if (o.op === "fin") return void (resumen = String(o.resumen || ""));
    m = aplicar(m, o);
    ops++;
    if (o.op === "pieza") {
      sucio = true;
      avisa(`${titulo}, ${m.piezas.length} piezas: ${humano(o.nombre || "").toLowerCase()}`);
    }
  });
  const pinta = () => {
    if (!sucio || performance.now() - ultimo < 500) return;
    sucio = false;
    E.modelo = m;
    mostrar({ encuadre: reencuadra && "seguir" });
    ultimo = performance.now();
  };
  const reloj = setInterval(pinta, 250);
  avisa(`${titulo}: pensando`);
  try {
    const r = await sample(prompt, {
      signal: E.ocupado.signal,
      cache: false,
      modelTier: "complex",
      onText: ({ text }) => lee.texto(text),
      ...(imagenes.length && { images: imagenes }),
    });
    const rotas = lee.fin(r.text);
    return { m, resumen, ops, cortado: r.truncated, rotas };
  } catch (e) {
    throw Object.assign(e && typeof e === "object" ? e : {}, { parcial: ops ? m : null });
  } finally {
    clearInterval(reloj);
  }
}

$("pedir").onsubmit = async (ev) => {
  ev.preventDefault();
  if (E.ocupado) return;
  const texto = $("texto").value.trim(), foto = E.foto;
  if (!texto && !foto) return $("texto").focus();
  abreTab(0);
  if (!sample) return di("error", listoSample ? "Esta vista no puede usar Claude. Abre ERA 3D desde claude.ai con tu sesión iniciada." : "Todavía estoy conectando con Claude. Inténtalo en unos segundos.");
  const nuevo = $("modoNuevo").checked, pieza = nuevo ? null : E.pieza;
  const previo = { modelo: E.modelo, historia: E.historia, paso: E.paso, id: E.id, creado: E.creado, chat: E.chat };
  if (nuevo) {
    Object.assign(E, { id: nuevoId(), creado: Date.now(), modelo: modeloVacio(), historia: [modeloVacio()], paso: 0, chat: [] });
  } else mio();
  const historial = E.chat.filter((m) => m.de === "yo").map((m) => m.texto);
  E.ocupado = new AbortController();
  E.pieza = null;
  E.foto = null;
  $("texto").value = "";
  crece();
  di("yo", texto || "Como en la foto", foto?.mini);
  pintaTodo();
  const base = E.modelo, conFoto = !!foto;
  let listo = null, nota = "";
  try {
    const p = nuevo ? pideCrear({ texto, estilo: $("estilo").value, conFoto }) : pideCambio({ texto, modelo: base, pieza, conFoto, historial });
    const r = await genera(p, base, conFoto ? [foto.blob] : [], nuevo ? "Modelando" : "Cambiando", { reencuadra: nuevo });
    if (!r.ops || !r.m.piezas.length) throw { code: "sin_modelo" };
    listo = r.m;
    nota = r.resumen;
    if (nuevo && listo.nombre === modeloVacio().nombre) listo = { ...listo, nombre: (texto || "Modelo").slice(0, 40) };
    fija(listo);
    if (r.cortado) nota = "Se cortó antes de terminar. Elige «Cambiar este» y pide «termina lo que falta».";
    else if ($("revision").checked) {
      const { datos, errores } = mostrar({ encuadre: nuevo && "seguir" });
      const imgs = [];
      if (limites?.images) {
        if (conFoto && limites.images.maxCount > 1) imgs.push(foto.blob);
        imgs.push(await retrato(() => lamina(raiz)));
      }
      const v = await genera(
        pideRevision({ texto: nuevo ? texto : [...historial, texto].join(". Luego: "), modelo: listo, datos, errores, conFoto: imgs.length > 1, conVistas: imgs.length > 0 }),
        listo, imgs, "Revisando y corrigiendo",
      );
      if (v.ops && v.m.piezas.length) fija((listo = v.m));
      if (v.resumen) nota = v.resumen;
    }
  } catch (e) {
    const parado = e?.code === "cancelled";
    if (!listo && e?.parcial?.piezas.length) fija((listo = e.parcial));
    if (listo) nota = parado ? "Lo detuve aquí. Puedes seguir pidiendo cambios." : `${FALLAS[e?.code] || "Se cortó la conexión con Claude."} Guardé lo que ya estaba hecho.`;
    else {
      Object.assign(E, previo);
      di(parado ? "ia" : "error", parado ? "Lo detuve antes de empezar." : e?.code === "sin_modelo" ? "No logré armar ese modelo. Dime qué objeto es y sus partes principales." : FALLAS[e?.code] || "Se cortó la conexión con Claude. Vuelve a intentarlo.");
      $("texto").value = texto;
      E.foto = foto;
      crece();
    }
  } finally {
    E.ocupado = null;
    avisa("");
  }
  E.modelo = E.historia[E.paso];
  mostrar({ encuadre: listo && nuevo });
  if (listo) {
    di("ia", nota || "Listo.");
    $("modoCambio").checked = true;
    guardarPronto();
  }
  pintaTodo();
  pintaChat();
};
$("btnParar").onclick = () => E.ocupado?.abort();

// ---------- Guardar y abrir ----------
const nuevoId = () => "m-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
// Un ejemplo que se edita pasa a ser modelo de la persona
function mio() {
  if (E.id) return;
  E.id = nuevoId();
  E.creado = Date.now();
}
let turnoGuardar = 0;
function guardarPronto() {
  if (!E.id || !E.modelo.piezas.length) return;
  clearTimeout(turnoGuardar);
  turnoGuardar = setTimeout(guardar, 700);
}
async function guardar() {
  if (!almacen || !E.id) return guardarPronto();
  const m = {
    id: E.id, nombre: E.modelo.nombre, creado: E.creado, mod: Date.now(),
    modelo: JSON.stringify(E.modelo), mini: retrato(() => miniatura(raiz)),
    chat: JSON.stringify(E.chat.slice(-30)),
  };
  try {
    await almacen.guarda(m);
    try { localStorage.setItem("era3d:ultimo", m.id); } catch { /* sin memoria local */ }
  } catch {
    di("error", "No pude guardar este modelo. Descarga un respaldo antes de cerrar.");
  }
}
function carga(modelo, { id = null, creado = 0, chat = [] } = {}) {
  Object.assign(E, { id, creado, modelo, historia: [modelo], paso: 0, chat, pieza: null });
  quieto();
  mostrar({ encuadre: true });
  $(id ? "modoCambio" : "modoNuevo").checked = true;
  pintaTodo();
  pintaChat();
}
const limpia = (d) => {
  // Solo pasa lo que el motor entiende
  let m = modeloVacio();
  m = aplicar(m, { op: "modelo", nombre: d?.nombre });
  for (const x of Object.values(d?.materiales || {})) m = aplicar(m, { ...x, op: "material" });
  for (const x of Object.values(d?.grupos || {})) m = aplicar(m, { ...x, op: "grupo" });
  for (const x of d?.piezas || []) m = aplicar(m, { ...x, op: "pieza" });
  if (!m.piezas.length) throw new Error("vacío");
  return m;
};
const abreGuardado = (d) => {
  let chat = [];
  try { chat = JSON.parse(d.chat || "[]"); } catch { /* sin chat */ }
  carga(limpia(JSON.parse(d.modelo)), { id: d.id, creado: d.creado, chat });
};

const EJEMPLOS = [["zorro", "Zorro con bufanda"], ["moto", "Café racer"], ["cofre", "Cofre pirata"], ["casa", "Casita en la colina"], ["dragon", "Dragón entre libros"]];
async function abreEjemplo(id, nombre) {
  const d = await fetch(`ejemplos/${id}.json`).then((r) => r.json());
  carga(limpia(d), { chat: [{ de: "ia", texto: `Este ejemplo (${nombre.toLowerCase()}) lo hizo ERA 3D a partir de una frase. Escribe abajo lo que quieres crear, o elige «Cambiar este» para modificarlo.` }] });
}
const tarjeta = (nombre, foto, abre, borra) => {
  const b = crea("button", { type: "button", className: "abre" }, foto ? crea("img", { src: foto, alt: "", loading: "lazy" }) : crea("div", { className: "sinfoto" }), crea("span", { textContent: nombre }));
  b.onclick = async () => {
    if (E.ocupado) return;
    try { await abre(); $("dBiblioteca").close(); } catch { $("dondeGuarda").textContent = "No pude abrir ese modelo."; }
  };
  const c = crea("div", { className: "modelo" }, b);
  if (borra) {
    const x = crea("button", { type: "button", className: "borra", textContent: "Borrar" });
    x.setAttribute("aria-label", `Borrar ${nombre}`);
    x.onclick = async () => {
      if (x.dataset.seguro) {
        x.disabled = true;
        await borra().then(() => c.remove(), () => (x.textContent = "No se pudo"));
      } else {
        x.dataset.seguro = 1;
        x.textContent = "¿Seguro?";
        setTimeout(() => { delete x.dataset.seguro; if (!x.disabled) x.textContent = "Borrar"; }, 3000);
      }
    };
    c.append(x);
  }
  return c;
};
$("btnBiblioteca").onclick = async () => {
  $("dBiblioteca").showModal();
  $("ejemplos").replaceChildren(...EJEMPLOS.map(([id, n]) => tarjeta(n, `ejemplos/${id}.jpg`, () => abreEjemplo(id, n))));
  $("dondeGuarda").textContent = "Buscando tus modelos…";
  almacen ??= await promesaAlmacen;
  try {
    const L = await almacen.lista();
    $("dondeGuarda").textContent = L.length ? almacen.donde : "Todavía no tienes modelos. Los que crees aparecen aquí.";
    $("misModelos").replaceChildren(
      ...L.map((d) => tarjeta(d.nombre, /^data:image\/jpeg;base64,/.test(d.mini) ? d.mini : "", async () => abreGuardado(d), async () => {
        await almacen.borra(d.id);
        if (E.id === d.id) E.id = null;
      })),
    );
  } catch {
    $("dondeGuarda").textContent = "No pude leer tus modelos. Cierra y vuelve a intentarlo.";
  }
};

// ---------- Descargas ----------
const calidad = () => document.querySelector("[name=calidad]:checked").value;
function pesa() {
  const { raiz: r } = construir(E.modelo, { calidad: calidad() });
  const d = diagnostico(r);
  $("pesoMalla").textContent = `${miles(d.triangulos)} triángulos. ${d.triangulos <= 40000 ? "Va bien para juegos en iPhone." : d.triangulos <= 120000 ? "Úsalo para un solo objeto principal; varios a la vez pueden dar lag en iPhone." : "Pesado para un juego: mejor para imágenes, video o impresión."}`;
  return r;
}
$("btnDescargar").onclick = () => {
  $("avisoBaja").textContent = "";
  $("dDescargar").showModal();
  pesa();
};
$("calidades").onchange = pesa;
let bajando = false;
async function baja(hacer) {
  if (bajando) return;
  bajando = true;
  $("avisoBaja").textContent = "Preparando el archivo…";
  await new Promise((r) => setTimeout(r, 30));
  try {
    const [nombre, datos] = await hacer(nombreArchivo(E.modelo.nombre));
    $("avisoBaja").textContent = await guardaArchivo(downloads, nombre, datos);
  } catch {
    $("avisoBaja").textContent = "No pude preparar el archivo. Prueba con menos detalle.";
  }
  bajando = false;
}
const LEEME = (n) => `${E.modelo.nombre}\nHecho con ERA 3D.\n\nEscala: 1 unidad = 1 metro. Y arriba, el frente mira hacia -Z, apoyado en y = 0.\nLas partes que se mueven son nodos con su nombre y su pivote.\n\nEn three.js:\nconst { scene } = await new GLTFLoader().loadAsync("${n}.glb");\n`;
$("bajaGlb").onclick = () => baja(async (n) => [`${n}.zip`, hazZip([[`${n}.glb`, await hazGlb(construir(E.modelo, { calidad: calidad() }).raiz)], ["LEEME.txt", new TextEncoder().encode(LEEME(n))]])]);
$("bajaStl").onclick = (e) => {
  if (e.target.id === "altoMm") return;
  baja(async (n) => [`${n}.stl`, hazStl(construir(E.modelo, { calidad: calidad() }).raiz, Math.min(1000, Math.max(10, +$("altoMm").value || 100)))]);
};
$("altoMm").onkeydown = (e) => e.stopPropagation();
$("bajaJson").onclick = () => baja(async (n) => [`${n}.json`, JSON.stringify({ era3d: 1, ...E.modelo })]);
$("abreJson").onchange = async (e) => {
  const f = e.target.files[0];
  e.target.value = "";
  if (!f) return;
  try {
    carga(limpia(JSON.parse(await f.text())), { id: nuevoId(), creado: Date.now() });
    guardarPronto();
    $("dDescargar").close();
  } catch {
    $("avisoBaja").textContent = "Ese archivo no es un respaldo de ERA 3D.";
  }
};

// ---------- Botones ----------
document.querySelectorAll("[data-cierra]").forEach((b) => (b.onclick = () => b.closest("dialog").close()));
document.querySelectorAll("dialog").forEach((d) => d.addEventListener("click", (e) => e.target === d && d.close()));
$("btnDeshacer").onclick = () => viaja(-1);
$("btnRehacer").onclick = () => viaja(1);
$("btnGirar").onclick = () => ponGiro(!orbita.autoRotate);
$("btnMalla").onclick = () => {
  malla = !malla;
  $("btnMalla").setAttribute("aria-pressed", String(malla));
  pintaMalla();
  dibujar = true;
};
function quieto() {
  E.mueve = false;
  $("btnAnimar").setAttribute("aria-pressed", "false");
  giros().forEach((g) => g.rotation.set(0, 0, 0));
  dibujar = true;
}
$("btnAnimar").onclick = () => {
  if (E.mueve) return quieto();
  E.mueve = true;
  $("btnAnimar").setAttribute("aria-pressed", "true");
};
$("nombre").onchange = () => {
  const n = $("nombre").value.trim();
  if (!n || E.ocupado) return pintaTodo();
  mio();
  fija({ ...E.modelo, nombre: n });
  guardarPronto();
};
$("nombre").onkeydown = (e) => e.key === "Enter" && $("nombre").blur();
addEventListener("keydown", (e) => {
  if (!(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== "z" || /INPUT|TEXTAREA/.test(document.activeElement.tagName)) return;
  e.preventDefault();
  viaja(e.shiftKey ? 1 : -1);
});

// ---------- Arranque ----------
let listoSample = false;
const promesaAlmacen = abreAlmacen();
$("cajaFoto").hidden = true;
pintaTodo();
pintaChat();
// Si claude.ai recarga la página por una versión nueva, no se pierde lo escrito
window.claude?.hot?.snapshot?.(() => ({ texto: $("texto").value }));
(async () => {
  let ultimo = null;
  try { ultimo = localStorage.getItem("era3d:ultimo"); } catch { /* sin memoria local */ }
  await abreEjemplo(...EJEMPLOS[0]).catch(() => di("ia", "Escribe abajo lo que quieres crear."));
  const texto = window.claude?.hot?.data?.texto;
  if (texto) ($("texto").value = texto), crece();
  almacen = await promesaAlmacen;
  if (!ultimo || E.id || E.ocupado) return;
  const d = (await almacen.lista().catch(() => [])).find((x) => x.id === ultimo);
  if (d && !E.id && !E.ocupado) abreGuardado(d);
})();
(async () => {
  if (window.claude?.use) {
    [sample, downloads] = await Promise.all(["sample", "downloads"].map((n) => window.claude.use(n).catch(() => null)));
    limites = sample ? await sample.limits().catch(() => null) : null;
  }
  listoSample = true;
  $("cajaFoto").hidden = !limites?.images;
})();
