// The hero film plays once and rests on its last frame. Anything that stops it shows the finished street instead.
(function () {
  var root = document.documentElement, film = document.getElementById('film'), skip = document.getElementById('skip'), start = document.getElementById('startBtn');
  if (!film) return;
  var calm = matchMedia('(prefers-reduced-motion: reduce)'), timer, over = false;

  function done(why) {
    if (over) return; over = true; clearTimeout(timer); root.dataset.film = why;
    if (document.activeElement === skip) start.focus(); skip.hidden = true;
  }
  function still(why) { if (over) return; done(why); film.pause(); film.hidden = true; film.removeAttribute('src'); film.load(); }
  function watch(ms, why) { clearTimeout(timer); timer = setTimeout(function () { still(why); }, ms); }

  if (root.dataset.film !== 'pending') return done(root.dataset.film || 'still');
  var phone = matchMedia('(max-aspect-ratio: 4/5)').matches ? '-phone' : '';
  film.poster = '/hero/start' + phone + '.jpg'; film.muted = true; film.hidden = false;
  film.addEventListener('error', function () { still('failed'); });
  film.addEventListener('ended', function () { done('rested'); });
  film.addEventListener('playing', function () { clearTimeout(timer); if (!over) { root.dataset.film = 'playing'; skip.hidden = false; } });
  film.addEventListener('waiting', function () { if (!over && root.dataset.film === 'playing') watch(6000, 'too-slow'); });
  skip.addEventListener('click', function () { still('skipped'); });
  calm.addEventListener('change', function () { if (calm.matches) still('reduced-motion'); });
  watch(8000, 'too-slow');
  film.src = '/hero/hero' + phone + '.mp4';
  var p = film.play(); if (p && p.catch) p.catch(function (e) { if (!over && e.name !== 'AbortError') still(e.name === 'NotAllowedError' ? 'blocked' : 'failed'); });
})();
