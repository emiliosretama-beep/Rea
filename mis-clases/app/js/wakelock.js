// Screen Wake Lock: que la pantalla no se apague mientras grabas.
// iOS suelta el candado al salir de la app; recorder.js lo vuelve a pedir al regresar.

export class WakeLock extends EventTarget {
  constructor() {
    super();
    this.sentinel = null;
    this.status = 'wakeLock' in navigator ? 'off' : 'unsupported';
  }

  _set(status) {
    this.status = status;
    this.dispatchEvent(new CustomEvent('change', { detail: { status } }));
  }

  async acquire() {
    if (!('wakeLock' in navigator)) return this._set('unsupported');
    if (this.sentinel && !this.sentinel.released) return;
    try {
      this.sentinel = await navigator.wakeLock.request('screen');
      this.sentinel.addEventListener('release', () => {
        if (this.status === 'on') this._set('off');
      });
      this._set('on');
    } catch {
      // Falla p. ej. con el modo de bajo consumo o si la página no está visible.
      this._set('denied');
    }
  }

  release() {
    const s = this.sentinel;
    this.sentinel = null;
    this._set('wakeLock' in navigator ? 'off' : 'unsupported');
    if (s && !s.released) s.release().catch(() => {});
  }
}
