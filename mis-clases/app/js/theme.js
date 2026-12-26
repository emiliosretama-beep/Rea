// Modo oscuro y "Reducir transparencia" elegidos en Ajustes. Script clásico (no
// módulo) que corre antes de pintar, para que la app no parpadee al abrir.
// Sin elección, la app sigue al iPhone (prefers-color-scheme) y usa vidrio.
(function () {
  try {
    var base = location.pathname.indexOf('/dev/') >= 0 ? 'mis-clases-dev' : 'mis-clases';
    var t = localStorage.getItem(base + ':theme');
    if (t === 'light' || t === 'dark') document.documentElement.setAttribute('data-theme', t);
    if (localStorage.getItem(base + ':glass') === 'off') document.documentElement.setAttribute('data-glass', 'off');
  } catch (e) { /* sin localStorage: automático */ }
})();
