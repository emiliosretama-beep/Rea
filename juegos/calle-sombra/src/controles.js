// Controles: joystick táctil (izquierda), arrastre para girar la cámara (resto de la pantalla),
// teclado (WASD/flechas, Shift correr, E/Espacio acción) para probar en computadora.
export function crearControles({ joystick, perilla, btnAccion, btnCorrer, lienzo }) {
  const estado = { x: 0, y: 0, correr: false, giro: 0, accion: false };
  const RADIO = 46;
  let dedoJoy = null, centro = { x: 0, y: 0 }, dedoCam = null, ultX = 0;

  function moverPerilla(dx, dy) {
    const L = Math.hypot(dx, dy), k = L > RADIO ? RADIO / L : 1;
    dx *= k; dy *= k;
    perilla.style.transform = `translate(${dx}px, ${dy}px)`;
    estado.x = dx / RADIO; estado.y = dy / RADIO;
  }
  joystick.addEventListener('touchstart', (e) => {
    e.preventDefault();
    const t = e.changedTouches[0]; dedoJoy = t.identifier;
    const r = joystick.getBoundingClientRect();
    centro = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    moverPerilla(t.clientX - centro.x, t.clientY - centro.y);
  }, { passive: false });

  // arrastrar en el lienzo gira la cámara
  lienzo.addEventListener('touchstart', (e) => {
    for (const t of e.changedTouches) if (dedoCam === null) { dedoCam = t.identifier; ultX = t.clientX; }
  }, { passive: true });

  window.addEventListener('touchmove', (e) => {
    for (const t of e.changedTouches) {
      if (t.identifier === dedoJoy) { e.preventDefault(); moverPerilla(t.clientX - centro.x, t.clientY - centro.y); }
      else if (t.identifier === dedoCam) { estado.giro += (t.clientX - ultX) * 0.008; ultX = t.clientX; }
    }
  }, { passive: false });
  const fin = (e) => {
    for (const t of e.changedTouches) {
      if (t.identifier === dedoJoy) { dedoJoy = null; moverPerilla(0, 0); }
      if (t.identifier === dedoCam) dedoCam = null;
    }
  };
  window.addEventListener('touchend', fin);
  window.addEventListener('touchcancel', fin);

  // ratón (computadora): arrastrar gira la cámara
  let arrastrando = false;
  lienzo.addEventListener('mousedown', (e) => { arrastrando = true; ultX = e.clientX; });
  window.addEventListener('mouseup', () => { arrastrando = false; });
  window.addEventListener('mousemove', (e) => { if (arrastrando) { estado.giro += (e.clientX - ultX) * 0.006; ultX = e.clientX; } });

  // botón correr: mantener presionado
  const correr = (v) => (e) => { e.preventDefault(); estado.correr = v; btnCorrer.classList.toggle('activo', v); };
  btnCorrer.addEventListener('touchstart', correr(true), { passive: false });
  btnCorrer.addEventListener('touchend', correr(false), { passive: false });
  btnCorrer.addEventListener('touchcancel', correr(false), { passive: false });
  btnCorrer.addEventListener('mousedown', correr(true));
  btnCorrer.addEventListener('mouseup', correr(false));
  btnAccion.addEventListener('click', () => { estado.accion = true; });

  const teclas = new Set();
  window.addEventListener('keydown', (e) => {
    teclas.add(e.code);
    if (e.code === 'KeyE' || e.code === 'Space' || e.code === 'Enter') estado.accion = true;
  });
  window.addEventListener('keyup', (e) => teclas.delete(e.code));
  window.addEventListener('blur', () => teclas.clear());

  return {
    leer() {
      let x = estado.x, y = estado.y;
      if (teclas.size) {
        const kx = (teclas.has('KeyD') || teclas.has('ArrowRight') ? 1 : 0) - (teclas.has('KeyA') || teclas.has('ArrowLeft') ? 1 : 0);
        const ky = (teclas.has('KeyS') || teclas.has('ArrowDown') ? 1 : 0) - (teclas.has('KeyW') || teclas.has('ArrowUp') ? 1 : 0);
        if (kx || ky) { const L = Math.hypot(kx, ky); x = kx / L; y = ky / L; }
        if (teclas.has('KeyQ')) estado.giro -= 0.03;
        if (teclas.has('KeyR')) estado.giro += 0.03;
      }
      const correrTecla = teclas.has('ShiftLeft') || teclas.has('ShiftRight');
      const accion = estado.accion; estado.accion = false;
      return { x, y, correr: estado.correr || correrTecla, giro: estado.giro, accion };
    },
    fijarGiro(v) { estado.giro = v; },
    soltarTodo() { dedoJoy = null; moverPerilla(0, 0); estado.correr = false; teclas.clear(); },
  };
}
