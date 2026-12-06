/* The landing page: its words in English or Spanish, the two settings, and the demo.
   This script runs at the end of the page, before it paints, so a Spanish reader never sees English first.
   The demo plays the hero film once, then the Desk's own materials walk the message path people take today:
   a wildfire, a message from the insurer, plain words, one ask, own or rent, the reply. It loops while on screen.
   Under reduced motion it shows the finished paper. Nothing here calls the AI. */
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
    demoTitle: 'El Escritorio, explicando un mensaje de la aseguradora',
    demoSr: 'Un ejemplo: después de un incendio forestal, alguien pega el mensaje de su aseguradora, que ofrece $42,300 y deja fuera las tuberías de agua subterráneas. Next Step se lo explica en palabras sencillas, sugiere pedir que muestren cómo se calculó la cifra, partida por partida, y escribe una respuesta breve en inglés que lo pide por escrito.',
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
    foot4: 'Ver el video de demostración',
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
  function themeLabel() { var d = window.nsTheme && window.nsTheme.current() === 'dark'; tb.setAttribute('aria-label', d ? W.light : W.dark); tb.title = d ? W.light : W.dark; }
  if (tb) { tb.hidden = false; themeLabel(); tb.addEventListener('click', function () { window.nsTheme.toggle(); themeLabel(); }); }

  /* ---------- the demo ---------- */
  var dk = document.getElementById('dk'), thread = document.getElementById('dkThread');
  if (!thread) return;
  var $ = function (id) { return document.getElementById(id); };
  var box = $('dkBox'), input = $('dkIn'), send = box.querySelector('.dk-send'), scroller = $('dkScroll'), sheet = $('dkSheet'), note = $('dkNote');
  var pin = $('dkPin'), film = $('dkFilm'), back = $('dkBack'), root = document.documentElement;
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // The demo frame takes the phone layout at the landing page's phone width, as the Desk does at its own.
  var phoneMQ = window.matchMedia('(max-width: 760px)');
  function phone() { return phoneMQ.matches; }

  /* Every word below is the live Desk's own string (public/desk.js, public/hazards.js, public/content.js), in the
     order the Desk shows them. tests/run.mjs plays the same taps on the Desk and checks the two read the same.
     The insurer's message, the plain words and the letter are real model output from the Dec 5 recording; the
     Spanish plain words and the Spanish copy of the letter's one written paragraph are drafts (docs/DESIGN.md). */
  var PASTE = 'Dear Policyholder, We have completed our review of your claim. Our estimate of covered damage is $42,300. Damage to the underground water lines is not included because it was not visible at the time of our inspection. Please let us know if you accept this settlement.';
  var LETTER = [
    'Subject: Request for a line-by-line explanation of the settlement offer',
    'Dear Claims Team,',
    'I am writing about my claim for my home. Your recent message stated that your estimate of covered damage is $42,300 and that damage to the underground water lines is not included because it was not visible at the time of your inspection.',
    'Please explain in writing how you calculated the offer, line by line, and what it does not include.',
    'Please reply in writing within 15 calendar days of receiving this letter.',
    'Thank you,\n[your name]'
  ];
  var D = LANG === 'es' ? {
    hzQ: '¿Qué pasó?', hzSub: 'Elija lo más parecido. Así sé qué reglas y fuentes usar.',
    hz: ['Un incendio forestal', 'Un terremoto', 'Viento o una tormenta', 'Una inundación', 'Un deslizamiento de lodo o de escombros', 'Otra cosa', 'Pasó fuera de California'],
    open: '¿Qué está pasando con su aseguradora?', openSub: 'Toque lo que corresponda o cuéntemelo con sus palabras. Le ayudo a escribirles, con un pedido claro a la vez.', hzChange: 'Cambiar',
    opens: ['Me pusieron trabas con el reclamo', 'Recibí un mensaje de ellos', 'Tengo una llamada o una visita pronto', 'Llevo tiempo con el reclamo y estoy atascado'],
    pasteAsk: 'Pegue abajo lo que le enviaron. Se lo explico en palabras sencillas y le sugiero qué pedir en su respuesta.',
    pastePrivacy: 'Lo que pegue se envía a la IA para leerlo y no se guarda. No incluya nada que no quiera compartir, como números de cuenta.',
    pasteHolder: 'Pegue aquí su mensaje', holder: 'Escriba con sus palabras lo que pasó o pegue su mensaje', holderFree: 'Haga una pregunta o dígame qué cambiar',
    reading: 'Leyendo su mensaje…', explainedRight: 'Puse lo que dice su mensaje, en palabras sencillas, arriba en su hoja.',
    suggest: 'Para su respuesta, yo les pediría:', suggested: 'sugerido', ask: 'Mostrar cómo se calculó la cifra, partida por partida',
    pickIf: 'Elija esto si no entiende cómo llegaron a su cifra.', otherAsk: 'Elegir otro pedido',
    askRole: '¿La vivienda es suya o la alquila?', roles: ['Es mía', 'La alquilo', 'No lo sé'],
    writingReply: 'Escribiendo su respuesta…',
    replyDone: 'Su respuesta está lista, debajo de la explicación de su mensaje. Va en inglés, con lo que dice en español debajo. Rellene lo que está entre [corchetes] antes de enviarla.',
    doneEdit: 'Para cambiarla, escriba sobre la carta o dígamelo aquí.', doneMobile: 'Toque la tarjeta de arriba para abrirla. Para cambiarla, escriba sobre ella o dígamelo aquí.',
    next: 'Envíela por correo electrónico para que quede constancia. Los 15 días son su pedido, no un plazo legal. Si sigue sin avances, llame al Departamento de Seguros de California: ',
    src: 'Fuente: ', srcName: 'página del CDI sobre incendios', another: 'Escribir otra carta',
    kReply: 'Su mensaje y su respuesta', pinExplained: 'Su mensaje, explicado', pinReply: 'Su respuesta', tap: 'Toque para abrir',
    close: 'Cerrar', copy: 'Copiar', email: 'Abrir en el correo', pdf: 'Descargar PDF', explainH: 'Lo que dice su mensaje',
    noteBlanks: 'Rellene lo que está entre [corchetes] en la carta en inglés, luego toque Copiar y péguela en un correo para su ajustador. Más abajo está lo que dice en español.',
    paperfine: 'Es un borrador. Revise cada fecha, número y nombre antes de enviarla.',
    esH: 'Lo que dice su carta, en español', esNote: 'Para que sepa lo que envía. La carta que se envía es la de arriba, en inglés.',
    // draft lines for a native speaker (docs/DESIGN.md)
    plain: 'Recibió un mensaje de su aseguradora que dice que terminó de revisar su reclamo y que ofrece $42,300 como su estimación de los daños cubiertos. Dejó fuera los daños a las tuberías de agua subterráneas porque no se veían durante su inspección. Le pide que le diga si acepta esta liquidación.',
    letterEs: [
      'Asunto: Solicitud de una explicación partida por partida de la oferta de liquidación',
      'Estimado equipo de reclamos:',
      'Les escribo sobre mi reclamo por mi vivienda. Su mensaje reciente decía que su estimación de los daños cubiertos es de $42,300 y que los daños a las tuberías de agua subterráneas no están incluidos porque no se veían en el momento de su inspección.',
      'Les pido que expliquen por escrito cómo calcularon la oferta, partida por partida, y qué no incluye.',
      'Les pido que respondan por escrito dentro de los 15 días calendario siguientes a la recepción de esta carta.',
      'Gracias,\n[su nombre]'
    ]
  } : {
    hzQ: 'What happened?', hzSub: 'Pick the closest. It decides which rules and sources I use.',
    hz: ['A wildfire', 'An earthquake', 'Wind or a storm', 'A flood', 'A mudslide or debris flow', 'Something else', 'It happened outside California'],
    open: 'What’s happening with your insurer?', openSub: 'Tap what fits, or tell me in your own words. I’ll help you write to them, one clear ask at a time.', hzChange: 'Change',
    opens: ['They pushed back on my claim', 'I got a message from them', 'A call or visit is coming up', 'I’m deep in a claim and stuck'],
    pasteAsk: 'Paste what they sent below. I’ll explain it in plain words and suggest what to ask for in your reply.',
    pastePrivacy: 'What you paste is sent to the AI to read and is not saved. Leave out anything you don’t want to share, like account numbers.',
    pasteHolder: 'Paste their message here', holder: 'Type what happened in your own words, or paste their message', holderFree: 'Ask a question, or tell me what to change',
    reading: 'Reading their message…', explainedRight: 'I’ve put what their message says, in plain words, at the top of your paper.',
    suggest: 'For your reply, I’d ask them to:', suggested: 'suggested', ask: 'Show how the number was figured, line by line',
    pickIf: 'Pick this if you can’t tell how they reached their number.', otherAsk: 'Pick a different ask',
    askRole: 'Do you own the home, or rent it?', roles: ['I own it', 'I rent it', 'Not sure'],
    writingReply: 'Writing your reply…',
    replyDone: 'Your reply is ready, under the plain explanation of their message. Fill in anything in [brackets] before you send it.',
    doneEdit: 'To change it, type on the letter or tell me here.', doneMobile: 'Tap the card above to open it. To change it, type on it or tell me here.',
    next: 'Send it by email so there’s a record. The 15 days is your request, not a legal deadline. If you are still stuck, call the California Department of Insurance: ',
    src: 'Source: ', srcName: 'CDI wildfire page', another: 'Write another letter',
    kReply: 'Their message and your reply', pinExplained: 'Their message, explained', pinReply: 'Your reply', tap: 'Tap to open',
    close: 'Close', copy: 'Copy', email: 'Open in email', pdf: 'Download PDF', explainH: 'What their message says',
    noteBlanks: 'Fill in anything in [brackets], then tap Copy and paste it into an email to your adjuster.',
    paperfine: 'A draft. Check every date, number and name before you send it.',
    plain: 'You received a message from your insurer stating that they have completed their review of your claim and are offering $42,300 as their estimate of covered damage. They excluded damage to the underground water lines because it was not visible during their inspection. They are asking you to let them know if you accept this settlement.',
    letterEs: null
  };
  var CDI = '1-800-927-4357';
  // the film: the story and the clouds over the finished street; the last second (its dissolve back) is left out
  var FILM_END = 13;

  // fixed words on the frame
  $('dkKind').textContent = D.kReply; $('dkClose').textContent = D.close; $('dkCopy').textContent = D.copy;
  $('dkEmail').textContent = D.email; $('dkPdf').textContent = D.pdf; $('dkFine').textContent = D.paperfine; $('dkPinA').textContent = D.tap;

  var timers = [], at = 0, resting = false, seen = false, glide = 0;
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function later(ms, fn) { timers.push(setTimeout(fn, ms)); }
  function blanks(p, t) { t.split(/(\[[^\]]+\])/).forEach(function (part) { if (/^\[/.test(part)) p.appendChild(el('span', 'blank', part)); else if (part) p.appendChild(document.createTextNode(part)); }); return p; }
  function last(sel) { var all = thread.querySelectorAll(sel); return all[all.length - 1]; }
  function me(text, paste) { var m = el('div', 'dk-u' + (paste ? ' paste' : '')); m.appendChild(el('p', '', text)); thread.appendChild(m); }
  function say(lines, extra) { var m = el('div', 'dk-a'); lines.forEach(function (x) { m.appendChild(typeof x === 'string' ? el('p', 'tx', x) : x); }); if (extra) m.appendChild(extra); thread.appendChild(m); return m; }
  function status(text) { var m = say([text]); m.classList.add('st'); }
  function choices(list, inline) {
    var c = el('div', 'dk-ch' + (inline ? ' inl' : ''));
    list.forEach(function (o) { var b = el('span', 'dk-c', typeof o === 'string' ? o : o.l); if (o.tag) b.appendChild(el('span', 'tag', o.tag)); if (o.n) b.appendChild(el('small', '', o.n)); c.appendChild(b); });
    return c;
  }
  function pick(i) { var c = last('.dk-ch'); if (c) c.children[i].classList.add('on'); }
  function unpick() { var c = last('.dk-ch'); if (c) c.remove(); }
  function opening(hazard) {
    var o = el('div', 'dk-open');
    o.appendChild(el('p', 'h', hazard ? D.hzQ : D.open));
    o.appendChild(el('p', 'sub', hazard ? D.hzSub : D.openSub));
    if (!hazard) { var l = el('p', 'hz-line'); l.appendChild(el('span', '', D.hz[0])); l.appendChild(el('span', 'chg', D.hzChange)); o.appendChild(l); }
    o.appendChild(choices(hazard ? D.hz : D.opens));
    thread.innerHTML = ''; thread.appendChild(o); dk.classList.add('opening');
  }
  function composer(text, tall) { input.textContent = text; input.classList.remove('typed'); box.classList.toggle('tall', !!tall); send.classList.remove('on'); }
  // the paper: the explanation first, the reply eases in under it, the Spanish copy under that
  function paperExplain() {
    sheet.innerHTML = '';
    var ex = el('div', 'exp'); ex.appendChild(el('h3', '', D.explainH)); ex.appendChild(el('p', '', D.plain)); sheet.appendChild(ex);
    dk.classList.add('has-paper'); dk.classList.remove('has-letter'); note.hidden = true; scroller.scrollTop = 0;
  }
  function paperReply(fast) {
    var lt = el('div', 'lt');
    LETTER.forEach(function (t, i) { var p = blanks(el('p', i === 0 ? 'subj' : ''), t); if (!fast) { p.classList.add('in'); p.style.animationDelay = (i * 110) + 'ms'; } lt.appendChild(p); });
    sheet.appendChild(lt); sheet.querySelector('.exp').classList.add('withletter');
    if (D.letterEs) {
      var es = el('div', 'es'); es.appendChild(el('h3', '', D.esH)); es.appendChild(el('p', 'es-note', D.esNote));
      D.letterEs.forEach(function (t, i) { es.appendChild(blanks(el('p', i === 0 ? 'subj' : ''), t)); });
      sheet.appendChild(es);
    }
    dk.classList.add('has-letter'); note.textContent = D.noteBlanks; note.hidden = false;
  }
  // a gentle scroll of the paper, as a reader would, to the letter or to the Spanish copy
  function glideTo(target, fast) {
    var y = target.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop;
    var to = Math.max(0, Math.min(y - 14, scroller.scrollHeight - scroller.clientHeight)), from = scroller.scrollTop, t0 = null, me = ++glide;
    if (fast) { scroller.scrollTop = to; return; }
    function f(ts) { if (me !== glide) return; if (t0 == null) t0 = ts; var k = Math.min(1, (ts - t0) / 1100); scroller.scrollTop = from + (to - from) * (k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2); if (k < 1) requestAnimationFrame(f); }
    requestAnimationFrame(f);
  }
  function reply() {
    var m = say([D.replyDone + ' ' + (phone() ? D.doneMobile : D.doneEdit)]);
    var n = el('p', 'tx', D.next); n.appendChild(el('span', 'num', CDI)); n.appendChild(document.createTextNode('.')); m.appendChild(n);
    var s = el('p', 'src', D.src); s.appendChild(el('span', 'lnk', D.srcName)); m.appendChild(s);
    m.appendChild(choices([D.another], true));
  }

  /* The path, step by step. Each step is a list of [wait in ms, action]. The first action is the step's prompt, so
     going back to a step shows its question at once. `fast` builds a state instantly (rewind, reduced motion);
     actions marked `live` only happen while it plays. Step 0 is the film. */
  var STEPS = [
    null,
    [[0, function () { opening(true); composer(D.holder); }], [1500, function () { pick(0); }], [450, function () { opening(false); }]],
    [[0, function () { if (!thread.querySelector('.dk-open')) opening(false); }], [1700, function () { pick(1); }],
     [450, function () { thread.innerHTML = ''; dk.classList.remove('opening'); me(D.opens[1]); }]],
    [[500, function () { var m = say([D.pasteAsk]); m.appendChild(el('p', 'note', D.pastePrivacy)); composer(D.pasteHolder, true); }],
     [2000, function () { input.textContent = PASTE; input.classList.add('typed'); send.classList.add('on'); }],
     [900, function () { composer(D.holder); me(PASTE, true); }]],
    [[400, function () { status(D.reading); }],
     [1400, function () { last('.dk-a.st').remove(); paperExplain(); $('dkPinK').textContent = D.pinExplained; pin.hidden = false;
       // side by side the explanation is on the paper; on a phone the paper is tucked away, so the chat says it (as the Desk does)
       say([phone() ? D.plain : D.explainedRight]); }],
     [800, function () { say([D.suggest], choices([{ l: D.ask, tag: D.suggested, n: D.pickIf }, D.otherAsk])); }]],
    // the suggested ask waits a little longer: it is the moment this path is about
    [[0, function () {}], [2900, function () { pick(0); }], [450, function () { unpick(); me(D.ask); }]],
    [[500, function () { say([D.askRole], choices(D.roles, true)); }], [1400, function () { pick(0); }], [450, function () { unpick(); me(D.roles[0]); }]],
    [[400, function () { status(D.writingReply); }],
     [1500, function (fast) {
       last('.dk-a.st').remove(); paperReply(fast); reply(); composer(D.holderFree);
       $('dkPinK').textContent = D.pinReply; pin.hidden = false;
       if (phone()) dk.classList.add('paper-open');
     }],
     [function () { return phone() ? 1500 : 500; }, function (fast) { glideTo(sheet.querySelector('.lt'), fast); }],
     [3000, function () { if (D.letterEs) glideTo(sheet.querySelector('.es')); }, 'live'],
     [function () { return D.letterEs ? 3000 : 0; }, function () { if (phone()) $('dkClose').classList.add('on'); }, 'live'],
     [function () { return phone() ? 450 : 0; }, function () { $('dkClose').classList.remove('on'); dk.classList.remove('paper-open'); }, 'live']]
  ];
  var END = STEPS.length;

  function stop() { timers.forEach(clearTimeout); timers = []; glide++; if (!film.paused) film.pause(); }
  function reset() {
    stop(); thread.innerHTML = ''; sheet.innerHTML = ''; note.hidden = true; pin.hidden = true; scroller.scrollTop = 0;
    dk.classList.remove('has-paper', 'has-letter', 'paper-open', 'opening', 'turn');
    composer(D.holder);
  }
  // Everything before step n, built at once, then step n's question.
  function show(n) {
    reset(); dk.classList.remove('filming');
    for (var i = 1; i < Math.min(n, END); i++) STEPS[i].forEach(function (a) { if (!a[2]) a[1](true); });
    if (n < END) STEPS[n][0][1](true);
    at = n;
  }
  function finished() {
    show(END); resting = true; dk.classList.remove('filming');
    // under reduced motion and when it rests, the finished paper is what shows, on a phone over the chat
    if (phone()) dk.classList.add('paper-open');
  }

  /* ---------- the film ---------- */
  var filmBroken = false, filmWatch;
  function filmOK() { var f = root.dataset.film; return !filmBroken && !reduced && f !== 'reduced-motion' && f !== 'data-saver' && f !== 'blocked' && f !== 'failed' && f !== 'too-slow'; }
  function filmFail() { filmBroken = true; clearTimeout(filmWatch); film.pause(); dk.classList.remove('filming'); if (at === 0) { if (seen) playFrom(1); else show(1); } }
  function filmSrc() {
    if (film.getAttribute('src')) return;
    // the same files as the hero, so a browser that already has the film does not fetch it again
    var tall = dk.clientWidth / Math.max(1, dk.clientHeight) <= 0.8 ? '-phone' : '';
    film.poster = '/hero/start' + tall + '.jpg?v=2'; film.src = '/hero/hero' + tall + '.mp4?v=2'; film.hidden = false;
  }
  film.addEventListener('error', filmFail);
  film.addEventListener('playing', function () { clearTimeout(filmWatch); });
  film.addEventListener('waiting', function () { if (at === 0 && seen) { clearTimeout(filmWatch); filmWatch = setTimeout(filmFail, 6000); } });
  film.addEventListener('timeupdate', function () { if (at === 0 && seen && film.currentTime >= FILM_END) endFilm(); });
  function endFilm() {
    clearTimeout(filmWatch); film.pause();
    // the film fades away and the Desk's first question is already under it
    playFrom(1); dk.classList.remove('filming');
  }
  function startFilm(resume) {
    if (!filmOK()) return playFrom(1);
    reset(); resting = false; at = 0; filmSrc(); dk.classList.add('filming');
    if (!resume) { try { film.currentTime = 0; } catch (e) {} }
    clearTimeout(filmWatch); filmWatch = setTimeout(filmFail, 8000);
    var p = film.play(); if (p && p.catch) p.catch(function (e) { if (e.name !== 'AbortError') filmFail(); });
  }

  // Play on from step n: everything before it is already on screen.
  function playFrom(n, resume) {
    if (reduced) return finished();
    if (n === 0) return startFilm(resume);
    show(n); resting = false;
    var t = 0;
    for (var i = n; i < END; i++) (function (i) {
      STEPS[i].forEach(function (a, k) {
        if (i === n && k === 0) return;
        t += typeof a[0] === 'function' ? a[0]() : a[0];
        later(t, function () { if (k === 0) at = i; a[1](false); });
      });
    })(i);
    later(t, function () { at = END; rest(); });
  }
  // Rest on the finished reply, then the film comes back over it and it all starts again.
  function rest() {
    resting = true;
    later(5000, function () {
      if (filmOK()) { filmSrc(); try { film.currentTime = 0; } catch (e) {} dk.classList.add('filming'); later(800, function () { startFilm(false); }); }
      else { dk.classList.add('turn'); later(400, function () { playFrom(1); }); }
    });
  }

  // Nothing moves until the demo is on screen. Off screen it stops; back on screen it picks up at the same step.
  reset();
  if (reduced) finished();
  else {
    if (filmOK()) { dk.classList.add('filming'); filmSrc(); }
    else show(1);
    back.setAttribute('aria-label', W.back); back.title = W.back; back.hidden = false;
    back.addEventListener('click', function () { seen = true; if (at === 0) playFrom(0); else playFrom(at - 1); });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) {
      var e = es[es.length - 1];
      if (reduced) return;
      if (!e.isIntersecting) { seen = false; stop(); }
      else if (!seen && e.intersectionRatio >= 0.3) { seen = true; if (resting) rest(); else playFrom(at, at === 0); }
    }, { threshold: [0, 0.3] }).observe(dk);
    else { seen = true; playFrom(0); }
  }
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', function (e) {
    reduced = e.matches; back.hidden = reduced;
    if (reduced) { stop(); finished(); } else if (seen) playFrom(0);
  });
  // phone and computer lay the same step out differently, so a change of width builds the step again
  phoneMQ.addEventListener('change', function () { if (reduced || resting) finished(); else if (at > 0) { if (seen) playFrom(at); else show(at); } });
  window.__demo = {
    finished: finished, play: function (n) { seen = true; playFrom(n || 0); }, show: function (n) { stop(); show(n); }, at: function () { return at; },
    resting: function () { return resting; }, moving: function () { return timers.length > 0 || !film.paused; }, filming: function () { return dk.classList.contains('filming'); },
    end: END, words: D, paste: PASTE, letter: LETTER
  };
})();
