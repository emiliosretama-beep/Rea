// Modo oscuro elegido en Ajustes. Script clásico (no módulo) que corre antes de
// pintar, para que la app no parpadee en blanco al abrir de noche.
// Sin elección, la app sigue al iPhone (prefers-color-scheme).
(function () {
  try {
    var key = (location.pathname.indexOf('/dev/') >= 0 ? 'mis-clases-dev' : 'mis-clases') + ':theme';
    var t = localStorage.getItem(key);
    if (t === 'light' || t === 'dark') document.documentElement.setAttribute('data-theme', t);
  } catch (e) { /* sin localStorage: automático */ }
})();
