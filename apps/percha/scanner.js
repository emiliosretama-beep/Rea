// scanner.js — Recorte de la prenda con IA dentro del navegador.
// Modelo: U²-Net pequeño (u2netp, Apache-2.0) con onnxruntime-web 1.17.3 (MIT).
// Se descarga la primera vez que se escanea (≈15 MB) y luego queda en caché.
(function () {
  "use strict";
  const S = { loaded: false };
  window.Scanner = S;
  let sess = null;
  const here = (p) => new URL(p, location.href).href;
  function script(src) {
    return new Promise((res, rej) => {
      const s = document.createElement("script");
      s.src = src; s.onload = res; s.onerror = () => rej(new Error("No cargó " + src));
      document.head.appendChild(s);
    });
  }
  S.ready = function () {
    if (!sess)
      sess = (async () => {
        if (!window.ort) await script(here("ort/ort.wasm.min.js"));
        ort.env.wasm.numThreads = 1;
        ort.env.wasm.proxy = false;
        ort.env.wasm.wasmPaths = here("ort/");
        if (!window.U2NETP_B64) await script(here("ort/u2netp-model.js"));
        const bin = atob(window.U2NETP_B64), bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        window.U2NETP_B64 = null;
        const s = await ort.InferenceSession.create(bytes, { executionProviders: ["wasm"], graphOptimizationLevel: "all" });
        S.loaded = true;
        return s;
      })().catch((e) => { sess = null; throw e; });
    return sess;
  };
  // Probabilidad de "prenda" por píxel, 320×320, de 0 a 1.
  S.prob = async function (canvas) {
    const session = await S.ready();
    const Z = 320, c = document.createElement("canvas");
    c.width = c.height = Z;
    const x = c.getContext("2d", { willReadFrequently: true });
    x.drawImage(canvas, 0, 0, Z, Z);
    const px = x.getImageData(0, 0, Z, Z).data, n = Z * Z;
    let mx = 1;
    for (let i = 0; i < px.length; i += 4) mx = Math.max(mx, px[i], px[i + 1], px[i + 2]);
    const mean = [0.485, 0.456, 0.406], std = [0.229, 0.224, 0.225], f = new Float32Array(3 * n);
    for (let i = 0; i < n; i++) for (let ch = 0; ch < 3; ch++) f[ch * n + i] = (px[i * 4 + ch] / mx - mean[ch]) / std[ch];
    const out = await session.run({ [session.inputNames[0]]: new ort.Tensor("float32", f, [1, 3, Z, Z]) });
    const d = out[session.outputNames[0]].data;
    let lo = Infinity, hi = -Infinity;
    for (let i = 0; i < n; i++) { if (d[i] < lo) lo = d[i]; if (d[i] > hi) hi = d[i]; }
    const p = new Float32Array(n), k = hi > lo ? 1 / (hi - lo) : 0;
    for (let i = 0; i < n; i++) p[i] = (d[i] - lo) * k;
    return { data: p, size: Z };
  };
})();
