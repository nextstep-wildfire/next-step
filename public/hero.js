// The hero film loops while it is on screen; its ending dissolves into its opening inside the file. Off screen it pauses.
// Anything that stops it for good (blocked, slow, failed, reduced motion, data saver) shows the finished street instead.
(function () {
  var root = document.documentElement, film = document.getElementById('film'), V = '?v=2';
  if (!film) return;
  var calm = matchMedia('(prefers-reduced-motion: reduce)'), timer, over = false, away = false;

  function still(why) { if (over) return; over = true; clearTimeout(timer); root.dataset.film = why; film.pause(); film.hidden = true; film.removeAttribute('src'); film.load(); }
  function watch(ms) { clearTimeout(timer); timer = setTimeout(function () { if (document.hidden) watch(ms); else still('too-slow'); }, ms); }
  function play() { watch(8000); var p = film.play(); if (p && p.catch) p.catch(function (e) { if (!over && e.name !== 'AbortError') still(e.name === 'NotAllowedError' ? 'blocked' : 'failed'); }); }

  if (root.dataset.film !== 'pending') return;
  var phone = matchMedia('(max-aspect-ratio: 4/5)').matches ? '-phone' : '';
  film.poster = '/hero/start' + phone + '.jpg' + V; film.muted = true; film.loop = true; film.hidden = false;
  film.addEventListener('error', function () { still('failed'); });
  film.addEventListener('playing', function () { clearTimeout(timer); if (!over) root.dataset.film = 'playing'; });
  film.addEventListener('waiting', function () { if (!over && !away && root.dataset.film === 'playing') watch(6000); });
  calm.addEventListener('change', function () { if (calm.matches) still('reduced-motion'); });
  film.src = '/hero/hero' + phone + '.mp4' + V;
  if ('IntersectionObserver' in window) new IntersectionObserver(function (es) {
    if (over) return;
    away = !es[es.length - 1].isIntersecting;
    if (away) { clearTimeout(timer); film.pause(); } else if (film.paused) play();
  }).observe(film);
  else play();
})();
