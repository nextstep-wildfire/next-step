// The film plays once and rests. Anything that stops it leaves the finished-home still underneath.
(function () {
  var film = document.getElementById('film'), skip = document.getElementById('skip'), start = document.getElementById('start');
  var calm = matchMedia('(prefers-reduced-motion: reduce)'), net = navigator.connection || {}, timer;
  function still(why) { clearTimeout(timer); film.pause(); film.hidden = true; film.removeAttribute('src'); done(why); }
  function done(why) { document.documentElement.dataset.film = why; if (document.activeElement === skip) start.focus(); skip.hidden = true; }
  if (calm.matches) return done('reduced-motion');
  if (net.saveData) return done('data-saver');
  film.poster = 'assets/hero3/start.jpg'; film.hidden = false; film.muted = true;
  film.addEventListener('error', function () { if (film.getAttribute('src')) still('failed'); });
  film.addEventListener('ended', function () { done('rested'); });
  film.addEventListener('playing', function () { clearTimeout(timer); if (document.documentElement.dataset.film !== 'skipped') { document.documentElement.dataset.film = 'playing'; skip.hidden = false; } });
  skip.addEventListener('click', function () { still('skipped'); });
  calm.addEventListener('change', function () { if (calm.matches) still('reduced-motion'); });
  timer = setTimeout(function () { still('too-slow'); }, 8000);
  film.src = film.dataset.src || 'assets/hero3/hero.mp4';
  var p = film.play(); if (p) p.catch(function () { if (film.getAttribute('src')) still('blocked'); });
})();
