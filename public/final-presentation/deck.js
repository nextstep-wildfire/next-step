/* === STAGE SCALING: one uniform scale, letterboxed, never reflowed === */
const stage = document.getElementById('stage');
function fit() { const s = Math.min(innerWidth / 1920, innerHeight / 1080); stage.style.transform = `scale(${s})`; }
addEventListener('resize', fit); fit();

/* === WORD SPLIT: wrap every word in a mask so it can rise into place === */
document.querySelectorAll('.split').forEach(el => {
  let n = 0;
  const walk = node => [...node.childNodes].forEach(c => {
    if (c.nodeType === 3) {
      const frag = document.createDocumentFragment();
      c.textContent.split(/(\s+)/).forEach(t => {
        if (!t) return;
        if (/^\s+$/.test(t)) { frag.append(' '); return; }
        const w = document.createElement('span'); w.className = 'w';
        const i = document.createElement('i'); i.textContent = t; i.style.setProperty('--n', n++); w.append(i); frag.append(w);
      });
      c.replaceWith(frag);
    } else if (c.nodeType === 1 && c.tagName !== 'BR') walk(c);
  });
  walk(el);
});

/* === DECK STATE === */
const slides = [...document.querySelectorAll('.slide')];
const notes = document.getElementById('notes');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
let cur = 0, busy = false;
slides.forEach(s => { s.step = 0; s.max = s.dataset.video ? 1 : Math.max(0, ...[...s.querySelectorAll('[data-step]')].map(e => +e.dataset.step)); });

function applySteps(s) {
  s.dataset.at = s.step;                                    // lets CSS swap whole layouts on a click
  const v = s.querySelector('video');                       // video slide: step 1 plays, step 0 shows the poster
  if (v) { v.defaultPlaybackRate = v.playbackRate = 1.25;   // backup demo plays 1.25x (A7): 2:39 becomes about 2:07
    if (s.step >= 1) v.play().catch(() => {}); else { v.pause(); v.currentTime = 0; } }
  s.querySelectorAll('[data-step]').forEach(e => {
    const on = +e.dataset.step <= s.step, was = e.classList.contains('on');
    e.classList.toggle('on', on);
    if (on && !was) countUp(e);
  });
}
function countUp(e) { const b = e.querySelector('.big[data-to]'); if (b) countEl(b); }
function countEl(b) {
  const to = +b.dataset.to; if (!to || reduce) return;
  const tgt = b.querySelector('b'), pre = b.dataset.pre || '', t0 = performance.now();
  (function f(t) { const k = Math.min(1, (t - t0) / 1400); tgt.textContent = pre + Math.round(to * (1 - Math.pow(1 - k, 3))).toLocaleString('en-US'); if (k < 1) requestAnimationFrame(f); })(t0);
}
function showNotes() { notes.textContent = slides[cur].dataset.notes || ''; }

/* === PRESENTER WINDOW (press P): notes and Back/Next on your laptop. It calls the deck directly, no messages. === */
window.nsState = () => { const s = slides[cur]; const lab = x => x ? ((x.dataset.notes || '').split('|')[1] || '').split('.')[0].trim() : 'End';
  return { cur, total: slides.length, step: s.step, max: s.max, notes: s.dataset.notes || '', here: lab(s), next: lab(slides[cur + 1]) }; };
window.nsNext = () => next(); window.nsPrev = () => prev();
let pw = null;
function openPresenter() {
  if (pw && !pw.closed) { pw.focus(); return; }
  pw = window.open('presenter.html', 'nsPresenter', 'width=980,height=720');
  if (!pw) { alert('Allow pop-ups for this page, then press P again.'); return; }
}

/* === TRANSITIONS: the incoming slide is revealed over the outgoing one === */
const T = {
  'wipe-up':   { inn: [{ clipPath: 'inset(100% 0 0 0)' }, { clipPath: 'inset(0 0 0 0)' }] },
  'push-left': { inn: [{ clipPath: 'inset(0 0 0 100%)', transform: 'translateX(6%)' }, { clipPath: 'inset(0 0 0 0)', transform: 'none' }],
                 out: [{ transform: 'none' }, { transform: 'translateX(-14%)' }] },
  'split':     { inn: [{ clipPath: 'inset(0 50% 0 50%)' }, { clipPath: 'inset(0 0 0 0)' }] },
  'zoom':      { inn: [{ opacity: 0, transform: 'scale(1.08)' }, { opacity: 1, transform: 'scale(1)' }],
                 out: [{ transform: 'scale(1)' }, { transform: 'scale(.94)' }] },
  'iris':      { inn: [{ clipPath: 'circle(0% at 50% 62%)' }, { clipPath: 'circle(125% at 50% 62%)' }] },
  'fade':      { inn: [{ opacity: 0 }, { opacity: 1 }] }
};
function go(i, back) {
  if (busy || i < 0 || i >= slides.length || i === cur) return;
  busy = true;
  const out = slides[cur], inn = slides[i];
  inn.step = back && !inn.dataset.video ? inn.max : 0; applySteps(inn);
  inn.classList.add('active'); inn.style.zIndex = 2; out.style.zIndex = 1;
  const type = T[back ? 'fade' : (inn.dataset.transition || 'fade')];
  const dur = reduce ? 1 : 1000, opt = { duration: dur, easing: 'cubic-bezier(.77,0,.18,1)', fill: 'both' };
  setTimeout(() => { inn.classList.add('in'); inn.querySelectorAll('.big[data-auto]').forEach(countEl); }, reduce ? 0 : 300);   // content starts moving as the curtain opens
  const a = inn.animate(type.inn, opt);
  if (type.out) out.animate(type.out, opt);
  a.onfinish = () => {
    a.cancel(); out.getAnimations().forEach(x => x.cancel());
    out.querySelectorAll('video').forEach(v => v.pause());
    out.classList.remove('active', 'in'); inn.style.zIndex = out.style.zIndex = '';
    cur = i; busy = false; showNotes();
  };
}
function next() { const s = slides[cur]; if (busy) return; if (s.step < s.max) { s.step++; applySteps(s); } else go(cur + 1); }
function prev() { const s = slides[cur]; if (busy) return; if (s.step > 0) { s.step--; applySteps(s); } else go(cur - 1, true); }

addEventListener('keydown', e => {
  if (['ArrowRight', 'ArrowDown', ' ', 'PageDown', 'Enter'].includes(e.key)) { e.preventDefault(); next(); }
  else if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].includes(e.key)) { e.preventDefault(); prev(); }
  else if (e.key === 'p' || e.key === 'P') openPresenter();
  else if (e.key === 'n' || e.key === 'N') notes.classList.toggle('show');
  else if (e.key === 'f' || e.key === 'F') (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen());
  else if (/^[1-9]$/.test(e.key)) go(+e.key - 1);
  else if (e.key === 'Home') go(0);
});
addEventListener('click', e => { if (e.target.closest('a, video')) return; next(); });

/* touch: swipe */
let x0 = null;
addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true });
addEventListener('touchend', e => { if (x0 === null) return; const d = e.changedTouches[0].clientX - x0; if (Math.abs(d) > 50) (d < 0 ? next() : prev()); x0 = null; });

/* start: slide 1 shows without a transition, content animates in */
slides[0].classList.add('active'); applySteps(slides[0]); showNotes();
setTimeout(() => slides[0].classList.add('in'), 200);
