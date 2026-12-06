/* The landing page: its words in English or Spanish, and the two settings.
   This script runs at the end of the page, before it paints, so a Spanish reader never sees English first.
   The demo is the recorded video (a plain <video> in index.html), so nothing here plays it. Nothing here calls the AI. */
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
})();
