/* The landing page: its words in English or Spanish, the two settings, and the demo.
   This script runs at the end of the page, before it paints, so a Spanish reader never sees English first.
   The demo is the Desk's own materials playing one short, scripted exchange, over and over while it is on screen.
   Under reduced motion it simply shows the finished letter. Nothing here calls the AI. */
(function () {
  var LANG = window.nsLang && window.nsLang.current() === 'es' ? 'es' : 'en';
  /* Spanish: an unreviewed draft (listed for a native speaker in docs/DESIGN.md). */
  var ES = {
    openDesk: 'Abrir el Escritorio', kicker: 'Para reclamos de seguro después de un desastre natural en California',
    h1: 'Cada palabra a su aseguradora cuenta. Que cada una sea la correcta.',
    lede1: 'Una herramienta gratuita que le ayuda a comunicarse con su aseguradora después de un desastre natural en California.',
    lede2: 'Empiece con una carta: responda unas preguntas y reciba una carta lista que pide una sola cosa clara. También le explica sus respuestas y le ayuda a prepararse para las llamadas y la visita del ajustador.',
    start: 'Empezar', watch: 'Demo',
    honest: 'Información general de fuentes públicas, no es asesoría legal ni de seguros.',
    demoTitle: 'El Escritorio, escribiendo una carta',
    demoSr: 'Un ejemplo: a alguien su aseguradora le ofreció $42,300 frente a un presupuesto de contratista de $96,000. Responde cuatro preguntas con unos toques, y Next Step escribe una carta breve, en inglés, que pide explicar partida por partida cómo se calculó la oferta.',
    holder: 'Escriba lo que pasó o pegue su mensaje', yourLetter: 'Su carta', copy: 'Copiar', pdf: 'Descargar PDF',
    exLabel: 'Cada intercambio', exTitle: 'Un solo escritorio para todo lo que pasa entre usted y su aseguradora.',
    ex1h: 'La carta', ex1p: 'Dijeron que no, ofrecieron menos o dejaron de responder. Elija un pedido claro y reciba una carta lista para copiar en un correo.', ex1a: 'Escribir una carta',
    ex2h: 'Su mensaje', ex2p: 'Pegue lo que le enviaron. Léalo en palabras sencillas, vea qué pedir y reciba su respuesta.', ex2a: 'Explicar un mensaje',
    ex3h: 'La llamada', ex3p: 'Una hoja para la llamada con qué decir primero, qué pedir y un registro para llenar mientras habla.', ex3a: 'Prepararse para una llamada',
    ex4h: 'La visita', ex4p: 'Una hoja para la visita con qué tener listo, qué preguntar y qué fotografiar antes de que llegue el ajustador.', ex4a: 'Prepararse para una visita',
    exMore: 'Cada carta, llamada y visita queda en un solo Historial que puede copiar, guardado solo en su dispositivo.',
    bandLabel: 'Si necesita a una persona', bandTitle: 'Next Step no tiene personal. Estas líneas públicas sí.',
    n1: 'Departamento de Seguros de California, para su póliza o un desacuerdo con su aseguradora', n2: 'Asistencia por desastre de FEMA, para necesidades que el seguro no cubre', n3: '988 Línea de Prevención del Suicidio y Crisis, llame o envíe un mensaje de texto a cualquier hora',
    disclaimer: 'Next Step es una guía de IA, no una persona, y nadie de aquí le devolverá la llamada. Da información general tomada de fuentes públicas como el Departamento de Seguros de California y United Policyholders. No es asesoría legal ni de seguros, puede equivocarse, y lo que cuenta es su propia póliza.',
    foot1: 'Un proyecto estudiantil de la Fung Fellowship, hecho con la orientación de The After Collective.',
    foot2: 'Sus conversaciones, cartas e Historial se quedan en este navegador. Cuando pide una carta o una respuesta, lo que escribió se envía a la IA para escribirla y no lo guardamos. Solo contamos cuántas personas visitan el sitio, abren el Escritorio, copian o envían una carta por correo, o descargan un PDF, sin cookies y sin nada que diga quién es usted.',
    foot3: 'La versión en español es un borrador que todavía no ha revisado un hablante nativo.'
  };
  var EN = { foot3: 'The Spanish version is a draft not yet reviewed by a native speaker.', langOther: 'Español', dark: 'Dark mode', light: 'Light mode', back: 'Go back one step in the example' };
  ES.langOther = 'English'; ES.dark = 'Modo oscuro'; ES.light = 'Modo claro'; ES.back = 'Volver un paso en el ejemplo';
  var W = LANG === 'es' ? ES : EN;
  if (LANG === 'es') {
    [].forEach.call(document.querySelectorAll('[data-t]'), function (n) { var v = ES[n.dataset.t]; if (v) n.textContent = v; });
    var f3 = document.querySelector('[data-t="foot3"]'); if (f3) f3.hidden = false;
    document.title = 'Next Step: cada intercambio con su aseguradora después de un desastre natural en California';
    var md = document.querySelector('meta[name="description"]'); if (md) md.setAttribute('content', 'Después de un desastre natural en California: escriba a su aseguradora, entienda lo que le enviaron y prepárese para llamadas y la visita del ajustador. Información general de fuentes públicas, no es asesoría legal ni de seguros.');
  }
  if (window.nsCount) window.nsCount('visit');
  var lb = document.getElementById('langBtn'), tb = document.getElementById('themeBtn');
  if (lb) { lb.hidden = false; lb.textContent = W.langOther; lb.setAttribute('lang', LANG === 'es' ? 'en' : 'es'); lb.addEventListener('click', function () { window.nsLang.set(LANG === 'es' ? 'en' : 'es'); }); }
  function themeLabel() { var d = window.nsTheme && window.nsTheme.current() === 'dark'; tb.setAttribute('aria-pressed', d ? 'true' : 'false'); tb.setAttribute('aria-label', d ? W.light : W.dark); tb.title = d ? W.light : W.dark; }
  if (tb) { tb.hidden = false; themeLabel(); tb.addEventListener('click', function () { window.nsTheme.toggle(); themeLabel(); }); }

  var dk = document.getElementById('dk'), thread = document.getElementById('dkThread'), input = document.getElementById('dkIn'), paper = document.getElementById('dkPaper'), sheet = document.getElementById('dkSheet');
  if (!thread) return;
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var send = document.querySelector('.dk-send');
  var HOLDER = input.textContent;
  var NOTES = LANG === 'es' ? 'Ofrecieron $42,300. El presupuesto de mi contratista es de $96,000.' : 'They offered $42,300. My contractor’s estimate is $96,000.';
  var LETTER = [
    'Subject: Request for a line-by-line explanation of the settlement offer',
    'Dear Claims Team,',
    'You offered $42,300 to settle the claim for my home. My contractor’s estimate to repair the damage is $96,000.',
    'Please explain in writing how you calculated the offer, line by line, and what it does not include.',
    'Please reply in writing within 15 calendar days of receiving this letter.',
    'Thank you,\n[your name]'
  ];
  var STEPS = LANG === 'es' ? [
    { a: null, q: '¿Qué está pasando con su aseguradora?', ch: ['Me pusieron trabas con el reclamo', 'Recibí un mensaje de ellos', 'Tengo una llamada o una visita pronto'], pick: 0 },
    { a: 'Es una situación difícil, y ponerlo por escrito es un buen siguiente paso. ¿Qué hicieron?', ch: ['Dijeron que no', 'Ofrecieron menos', 'Dejaron de responder'], pick: 1 },
    { a: '¿La vivienda es suya o la alquila?', ch: ['Es mía', 'La alquilo', 'No lo sé'], pick: 0, inline: true },
    { a: '¿Qué quiere pedirles? Un solo pedido por carta lo mantiene claro.', ch: [['Mostrar cómo se calculó la cifra, partida por partida', 'Elija esto si no entiende cómo llegaron a su cifra.'], ['Revisar el presupuesto de mi propio contratista', 'Elija esto si tiene un presupuesto propio para enviar.']], pick: 0 },
    { a: 'En pocas palabras, ¿qué pasó? Las fechas, cantidades y nombres ayudan.', type: NOTES }
  ] : [
    { a: null, q: 'What’s happening with your insurer?', ch: ['They pushed back on my claim', 'I got a message from them', 'A call or visit is coming up'], pick: 0 },
    { a: 'That’s a hard place to be, and putting it in writing is a good next step. What did they do?', ch: ['They said no', 'They offered less', 'They went quiet'], pick: 1 },
    { a: 'Do you own the home, or rent it?', ch: ['I own it', 'I rent it', 'Not sure'], pick: 0, inline: true },
    { a: 'What do you want to ask them for? One ask per letter keeps it clear.', ch: [['Show how the number was figured, line by line', 'Pick this if you can’t tell how they reached their number.'], ['Review my own contractor’s estimate', 'Pick this if you have your own estimate to send.']], pick: 0 },
    { a: 'In a few words, what happened? Dates, amounts and names help.', type: NOTES }
  ];
  var READY = LANG === 'es' ? 'Su carta está lista. Va en inglés, que es lo que su aseguradora lee, y debajo le muestro lo que dice en español.' : 'Your letter is ready. Fill in anything in [brackets], then copy it into an email to your adjuster.';
  var WRITING = LANG === 'es' ? 'Escribiendo su carta…' : 'Writing your letter…';
  var timers = [], at = 0, resting = false, seen = false, back = document.getElementById('dkBack');
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function later(ms, fn) { timers.push(setTimeout(fn, ms)); }
  function choice(c) { var b = el('span', 'dk-c'); if (Array.isArray(c)) { b.textContent = c[0]; b.appendChild(el('small', '', c[1])); } else b.textContent = c; return b; }
  function label(c) { return Array.isArray(c) ? c[0] : c; }
  function blanks(t) { var p = el('p'); t.split(/(\[[^\]]+\])/).forEach(function (part) { if (/^\[/.test(part)) p.appendChild(el('span', 'blank', part)); else p.appendChild(document.createTextNode(part)); }); return p; }
  function letterLines(animate) {
    sheet.innerHTML = '';
    LETTER.forEach(function (t, i) { var p = blanks(t); if (i === 0) p.className = 'subj'; p.style.whiteSpace = 'pre-line'; if (animate) { p.classList.add('in'); p.style.animationDelay = (i * 160) + 'ms'; } sheet.appendChild(p); });
  }
  function reset() {
    timers.forEach(clearTimeout); timers = [];
    thread.innerHTML = ''; sheet.innerHTML = ''; dk.classList.remove('has-paper');
    input.textContent = HOLDER; input.classList.remove('typed'); send.classList.remove('on'); dk.classList.remove('turn');
  }
  // What the person has already said, up to step n.
  function said(n) { STEPS.slice(0, n).forEach(function (s) { if (s.a) thread.appendChild(el('p', 'a', s.a)); thread.appendChild(el('p', 'u', s.type || label(s.ch[s.pick]))); }); }
  function ask(s) {
    if (s.a) thread.appendChild(el('p', 'a', s.a));
    if (s.q) thread.appendChild(el('p', 'q', s.q));
    if (s.ch) { s.box = el('div', 'dk-ch' + (s.inline ? ' inl' : '')); s.ch.forEach(function (c) { s.box.appendChild(choice(c)); }); thread.appendChild(s.box); }
  }
  function finished() {
    reset(); at = STEPS.length; resting = true; said(STEPS.length);
    thread.appendChild(el('p', 'a', READY));
    dk.classList.add('has-paper'); letterLines(false);
  }
  // Rest on the finished letter, fade, start over.
  function rest() { resting = true; later(5000, function () { dk.classList.add('turn'); }); later(5400, function () { playFrom(0); }); }
  // Everything before step `from` is already on screen; play on from there.
  function playFrom(from) {
    if (reduced) return finished();
    reset(); resting = false; at = from; said(from);
    var t = from ? 0 : 300;
    STEPS.slice(from).forEach(function (s, i) {
      later(t, function () { at = from + i; ask(s); });
      t += s.ch ? 1300 : 900;
      if (s.ch) {
        later(t, function () { s.box.children[s.pick].classList.add('on'); });
        t += 450;
        later(t, function () { s.box.remove(); var q = thread.querySelector('.q'); if (q) q.remove(); thread.appendChild(el('p', 'u', label(s.ch[s.pick]))); });
        t += 650;
      } else if (s.type) {
        later(t, function () { input.classList.add('typed'); input.textContent = ''; });
        for (var k = 1; k <= s.type.length; k++) (function (n) { later(t + n * 34, function () { input.textContent = s.type.slice(0, n); if (n === 3) send.classList.add('on'); }); })(k);
        t += s.type.length * 34 + 500;
        later(t, function () { input.textContent = HOLDER; input.classList.remove('typed'); send.classList.remove('on'); thread.appendChild(el('p', 'u', s.type)); });
        t += 500;
      }
    });
    later(t, function () { at = STEPS.length; thread.appendChild(el('p', 'a st', WRITING)); });
    t += 1100;
    later(t, function () { thread.lastChild.remove(); dk.classList.add('has-paper'); letterLines(true); });
    t += LETTER.length * 160 + 700;
    later(t, function () { thread.appendChild(el('p', 'a', READY)); rest(); });
  }
  function stop() { timers.forEach(clearTimeout); timers = []; }

  // The opening question waits until the demo is on screen. Off screen it stops; back on screen it picks up at the same step.
  reset();
  if (reduced) finished();
  else {
    ask(STEPS[0]);
    back.setAttribute('aria-label', W.back); back.title = W.back; back.hidden = false;
    back.addEventListener('click', function () { seen = true; playFrom(Math.max(0, at - 1)); });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) {
      var e = es[es.length - 1];
      if (reduced) return;
      if (!e.isIntersecting) { seen = false; stop(); }
      else if (!seen && e.intersectionRatio >= 0.3) { seen = true; if (resting) { dk.classList.remove('turn'); rest(); } else playFrom(at); }
    }, { threshold: [0, 0.3] }).observe(dk);
    else { seen = true; playFrom(0); }
    matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', function (e) { reduced = e.matches; back.hidden = reduced; if (reduced) finished(); else if (seen) rest(); });
  }
  window.__demo = { finished: finished, play: function () { seen = true; playFrom(0); }, at: function () { return at; }, resting: function () { return resting; }, moving: function () { return timers.length > 0; } };
})();
