// Sonido sintetizado con Web Audio (sin archivos externos). iOS exige activarlo con un toque:
// llamar audio.activar() dentro del manejador de un botón.
let ctx = null, maestro = null, activo = true;
let sirena = null, motor = null, ambiente = null;

function nota(freq, ini, dur, tipo = 'sine', vol = 0.12) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = tipo; o.frequency.value = freq;
  const t = ctx.currentTime + ini;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(maestro);
  o.start(t); o.stop(t + dur + 0.05);
}

const EFECTOS = {
  venta: () => { nota(880, 0, 0.12, 'triangle'); nota(1320, 0.08, 0.22, 'triangle'); },
  compra: () => { nota(523, 0, 0.1, 'triangle'); nota(659, 0.07, 0.16, 'triangle'); },
  error: () => { nota(160, 0, 0.25, 'square', 0.06); },
  alerta: () => { nota(740, 0, 0.12, 'square', 0.07); nota(554, 0.13, 0.18, 'square', 0.07); },
  mision: () => { [523, 659, 784, 1047].forEach((f, i) => nota(f, i * 0.09, 0.3, 'triangle', 0.1)); },
  puerta: () => { nota(220, 0, 0.06, 'square', 0.05); nota(330, 0.05, 0.06, 'square', 0.04); },
  pago: () => { nota(988, 0, 0.08, 'triangle'); nota(988, 0.1, 0.08, 'triangle'); nota(1319, 0.2, 0.25, 'triangle'); },
};

function ruido() {
  const b = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), d = b.getChannelData(0);
  let ult = 0;
  for (let i = 0; i < d.length; i++) { ult = (ult + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = ult * 3.5; } // ruido café
  const s = ctx.createBufferSource(); s.buffer = b; s.loop = true; return s;
}

export const audio = {
  activar() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC(); maestro = ctx.createGain(); maestro.gain.value = activo ? 0.9 : 0; maestro.connect(ctx.destination);
      // zumbido de ciudad, muy bajito
      const r = ruido(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      f.type = 'lowpass'; f.frequency.value = 400; g.gain.value = 0.05;
      r.connect(f).connect(g).connect(maestro); r.start(); ambiente = g;
    }
    if (ctx.state === 'suspended') ctx.resume();
  },
  get activo() { return activo; },
  alternar() {
    activo = !activo;
    if (maestro) maestro.gain.value = activo ? 0.9 : 0;
    return activo;
  },
  fijar(v) { activo = v; if (maestro) maestro.gain.value = activo ? 0.9 : 0; },
  efecto(nombre) { if (ctx && activo && EFECTOS[nombre]) EFECTOS[nombre](); },
  sirena(on) {
    if (!ctx) return;
    if (on && !sirena) {
      const o = ctx.createOscillator(), lfo = ctx.createOscillator(), lg = ctx.createGain(), g = ctx.createGain();
      o.type = 'square'; o.frequency.value = 800; lfo.frequency.value = 1.6; lg.gain.value = 170;
      lfo.connect(lg).connect(o.frequency); g.gain.value = 0.025;
      o.connect(g).connect(maestro); o.start(); lfo.start();
      sirena = { o, lfo, g };
    } else if (!on && sirena) {
      sirena.g.gain.setTargetAtTime(0, ctx.currentTime, 0.15);
      const s = sirena; sirena = null;
      setTimeout(() => { s.o.stop(); s.lfo.stop(); }, 600);
    }
  },
  // motor del auto: on/off y velocidad en m/s
  motor(on, vel = 0) {
    if (!ctx) return;
    if (on && !motor) {
      const o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      o.type = 'sawtooth'; f.type = 'lowpass'; f.frequency.value = 300; g.gain.value = 0.0;
      o.connect(f).connect(g).connect(maestro); o.start();
      motor = { o, f, g };
    }
    if (motor) {
      const t = ctx.currentTime;
      motor.o.frequency.setTargetAtTime(38 + Math.abs(vel) * 4.5, t, 0.1);
      motor.g.gain.setTargetAtTime(on ? 0.05 : 0, t, 0.15);
    }
    if (!on && motor && motor.g.gain.value < 0.002) { motor.o.stop(); motor = null; }
  },
  pausar(p) { if (ctx) (p ? ctx.suspend() : ctx.resume()); },
};
