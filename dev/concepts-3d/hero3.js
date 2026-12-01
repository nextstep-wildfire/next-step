// The film plays once and rests on its last frame. Anything that stops it shows the finished street instead.
(function () {
  var root = document.documentElement, film = document.getElementById('film'), skip = document.getElementById('skip'), start = document.getElementById('start'), lang = document.getElementById('lang');
  var calm = matchMedia('(prefers-reduced-motion: reduce)'), timer, over = false;

  // Spanish: the same strings the landing page uses. Skip is new here and, like the rest, waits for a native speaker.
  if (window.nsLang) {
    var es = window.nsLang.current() === 'es';
    if (es) {
      var T = { openDesk: 'Abrir el Escritorio', h1: 'Cada palabra a su aseguradora cuenta. Que cada una sea la correcta.', lede1: 'Una herramienta gratuita que le ayuda a comunicarse con su aseguradora después de un incendio en California.', start: 'Empezar', skip: 'Saltar', honest: 'Información general de fuentes públicas, no es asesoría legal ni de seguros.' };
      document.querySelectorAll('[data-t]').forEach(function (e) { e.textContent = T[e.dataset.t]; });
      lang.textContent = 'English'; lang.lang = 'en';
    }
    lang.hidden = false; lang.addEventListener('click', function () { window.nsLang.set(es ? 'en' : 'es'); });
  }

  function done(why) {
    if (over) return; over = true; clearTimeout(timer); root.dataset.film = why;
    if (document.activeElement === skip) start.focus(); skip.hidden = true;
  }
  function still(why) { if (over) return; done(why); film.pause(); film.hidden = true; film.removeAttribute('src'); film.load(); }
  function watch(ms, why) { clearTimeout(timer); timer = setTimeout(function () { still(why); }, ms); }

  if (root.dataset.film !== 'pending') return done(root.dataset.film || 'still');
  var base = 'assets/hero3/', phone = matchMedia('(max-aspect-ratio: 4/5)').matches ? '-phone' : '';
  film.poster = base + 'start' + phone + '.jpg'; film.muted = true; film.hidden = false;
  film.addEventListener('error', function () { still('failed'); });
  film.addEventListener('ended', function () { done('rested'); });
  film.addEventListener('playing', function () { clearTimeout(timer); if (!over) { root.dataset.film = 'playing'; skip.hidden = false; } });
  film.addEventListener('waiting', function () { if (!over && root.dataset.film === 'playing') watch(6000, 'too-slow'); });
  skip.addEventListener('click', function () { still('skipped'); });
  calm.addEventListener('change', function () { if (calm.matches) still('reduced-motion'); });
  watch(8000, 'too-slow');
  film.src = base + 'hero' + phone + '.mp4';
  var p = film.play(); if (p && p.catch) p.catch(function (e) { if (!over && e.name !== 'AbortError') still(e.name === 'NotAllowedError' ? 'blocked' : 'failed'); });
})();
