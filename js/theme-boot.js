// Applique le thème avant l'affichage pour éviter un flash de mauvaise couleur.
(function () {
  try {
    var s = JSON.parse(localStorage.getItem('tdbv') || 'null');
    var t = s && s.settings && s.settings.theme;
    if (['calme', 'sombre', 'energique', 'auto'].indexOf(t) >= 0) document.documentElement.dataset.theme = t;
  } catch (e) { /* stockage indisponible : thème Auto */ }
})();
