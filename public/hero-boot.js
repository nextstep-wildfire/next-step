// Runs before paint. Decides whether the hero film may play at all. Without this script the finished street stays in place.
(function () {
  var d = document.documentElement, net = navigator.connection || {};
  var why = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'reduced-motion'
    : net.saveData || matchMedia('(prefers-reduced-data: reduce)').matches ? 'data-saver' : 'pending';
  d.dataset.film = why;
})();
