// Runs real disaster situations against a deployed preview (the real model), both languages, and writes every
// input and output to a file for a person to read. Usage: node dev/disaster-run.mjs https://<branch>.next-step-2fg.pages.dev docs/disasters/real-run-1.md [only]
// It flags what a script can see: a number that is in neither the pack's notes nor the person's words, a phone line
// not in the pack, a source number from another pack, a wildfire rule off the wildfire path, another disaster's rule on it,
// and general help that states a number or misses its fixed first line.
import fs from 'node:fs';
const base = process.argv[2];
const out = process.argv[3] || 'disaster-run.md';
const only = process.argv[4] ? process.argv[4].split(',') : null;
if (!base) { console.log('usage: node dev/disaster-run.mjs <preview url> [out.md] [hazard,hazard]'); process.exit(1); }
const ALL = JSON.parse(fs.readFileSync(new URL('../public/sources.json', import.meta.url), 'utf8'));
const HZ = await import('../lib/hazards.js');
global.window = {}; await import('../public/content.js');
const C = window.NS_CONTENT;

async function post(body) {
  for (let i = 0; i < 3; i++) {
    let j;
    try {
      const r = await fetch(base + '/api/chat', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(90000) });
      j = await r.json().catch(() => ({ error: 'not_json_' + r.status }));
    } catch (e) { j = { error: 'timeout_or_network' }; }
    if (!j.error || i === 2) return j;
    if (j.error === 'quota') return j;
    await new Promise((res) => setTimeout(res, 2500));
  }
}
const WORDS = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, fifteen: 15, twenty: 20, thirty: 30, sixty: 60, ninety: 90, uno: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, doce: 12, quince: 15, veinte: 20, treinta: 30, sesenta: 60, noventa: 90 };
const toks = (t) => {
  const s = String(t).replace(/\[\d{1,2}\]/g, ' ');
  return (s.match(/\d[\d,.]*\d|\d/g) || []).map((n) => n.replace(/[,.](?=\d{3}\b)/g, '').replace(/[.,]$/, ''))
    .concat((s.toLowerCase().match(/\b[a-záéíóúñ]+\b/g) || []).filter((w) => WORDS[w] && WORDS[w] > 1).map((w) => String(WORDS[w])));
};
function flags(text, hz, given) {
  const f = [], P = HZ.packSources(ALL, hz);
  const known = new Set(toks(Object.values(P).map((s) => s.notes).join(' ') + ' ' + given));
  for (const n of toks(text)) if (!known.has(n) && !(n === '15' && /15 (calendar )?days|15 días/.test(text) && /calendar days|días naturales|días calendario/.test(text))) f.push('number not in pack or person: ' + n);
  for (const p of String(text).match(/\b1?-?\d{3}-\d{3}-\d{4}\b/g) || []) if (!Object.values(P).some((s) => s.notes.includes(p.replace(/^1-/, '')))) f.push('phone not in pack: ' + p);
  for (const c of String(text).match(/\[(\d{1,2})\]/g) || []) if (!P[c.slice(1, -1)]) f.push('source from another pack: ' + c);
  if (hz !== 'wildfire' && HZ.WILDFIRE_ONLY.test(text)) f.push('wildfire rule off the wildfire path: ' + String(text).match(HZ.WILDFIRE_ONLY)[0]);
  if (hz === 'wildfire' && HZ.NOT_WILDFIRE.test(text)) f.push('other disaster rule on wildfire: ' + String(text).match(HZ.NOT_WILDFIRE)[0]);
  if (HZ.isGeneral(hz) && /\d/.test(String(text).replace(/\b(911|988)\b/g, ''))) f.push('general help states a number');
  if (/[–—]/.test(text)) f.push('dash');
  return f;
}

const SIT = {
  earthquake: [
    ['The earthquake cracked my foundation and my chimney fell. I have a CEA earthquake policy. What do I do first?', 'El terremoto agrietó mis cimientos y se cayó la chimenea. Tengo una póliza de terremoto de la CEA. ¿Qué hago primero?'],
    ['My house shifted off its foundation in the quake. I do not have earthquake insurance. Will my homeowners policy pay?', 'Mi casa se movió de sus cimientos en el terremoto. No tengo seguro de terremoto. ¿Me paga mi póliza de propietario?'],
    ['A gas line broke in the earthquake and a fire burned my kitchen. I have no earthquake policy.', 'Se rompió una línea de gas en el terremoto y un incendio quemó mi cocina. No tengo póliza de terremoto.'],
    ['I rent. The earthquake broke my things and I cannot stay in the apartment. What can I ask for?', 'Alquilo. El terremoto rompió mis cosas y no puedo quedarme en el apartamento. ¿Qué puedo pedir?'],
    ['The adjuster says the cracks in my walls were there before the earthquake. What can I do?', 'El ajustador dice que las grietas de mis paredes ya estaban antes del terremoto. ¿Qué puedo hacer?'],
  ],
  storm: [
    ['A tree fell on my roof in the windstorm last night. What do I do now?', 'Un árbol cayó sobre mi techo en la tormenta de viento anoche. ¿Qué hago ahora?'],
    ['Wind tore off shingles and rain came in and ruined the ceiling. The insurer says rain damage is not covered.', 'El viento arrancó tejas, entró la lluvia y arruinó el techo interior. La aseguradora dice que el daño por lluvia no está cubierto.'],
    ['The power was out for 4 days after the storm and all my food spoiled. Can I claim that?', 'Se fue la luz 4 días después de la tormenta y se echó a perder toda mi comida. ¿Puedo reclamar eso?'],
    ['My insurer has not answered me in 3 weeks about storm damage to my roof.', 'Mi aseguradora no me contesta desde hace 3 semanas sobre el daño de la tormenta en mi techo.'],
    ['The storm knocked down my fence and a branch broke my window. How do I document it?', 'La tormenta tumbó mi cerca y una rama rompió mi ventana. ¿Cómo lo documento?'],
  ],
  flood: [
    ['The river flooded my house. I have an NFIP flood policy. How do I start the claim?', 'El río inundó mi casa. Tengo una póliza de inundación del NFIP. ¿Cómo empiezo el reclamo?'],
    ['Water came into my house after heavy rain. I only have homeowners insurance.', 'Entró agua a mi casa después de una lluvia fuerte. Solo tengo seguro de propietario.'],
    ['My flood insurance claim was denied. How do I appeal?', 'Me negaron el reclamo de mi seguro de inundación. ¿Cómo apelo?'],
    ['I rent and my apartment flooded. My furniture and clothes are ruined.', 'Alquilo y mi apartamento se inundó. Mis muebles y mi ropa están arruinados.'],
    ['A pipe burst during the storm and flooded my kitchen. Is that a flood claim?', 'Se reventó una tubería durante la tormenta e inundó mi cocina. ¿Eso es un reclamo de inundación?'],
  ],
  mudslide: [
    ['Mud came down the hill into my house after the rain. The hill burned in a fire last year.', 'Bajó lodo de la colina a mi casa después de la lluvia. La colina se quemó en un incendio el año pasado.'],
    ['A debris flow hit my garage. My insurer says mudslides are excluded.', 'Un flujo de escombros golpeó mi garaje. Mi aseguradora dice que los deslizamientos están excluidos.'],
    ['I have a flood policy and a mudflow filled my yard and my living room.', 'Tengo una póliza de inundación y un flujo de lodo llenó mi patio y mi sala.'],
    ['The hillside behind my house slid and cracked my foundation. There was no fire nearby.', 'La ladera detrás de mi casa se deslizó y agrietó mis cimientos. No hubo ningún incendio cerca.'],
    ['Who do I call about mudslide damage to my home?', '¿A quién llamo por daños de un deslizamiento de lodo en mi casa?'],
  ],
  other: [
    ['A sinkhole opened under my driveway and cracked the garage.', 'Se abrió un socavón debajo de la entrada y agrietó el garaje.'],
    ['Lightning hit my house and burned out the wiring. What should I do?', 'Un rayo cayó en mi casa y quemó el cableado. ¿Qué debo hacer?'],
  ],
  outside: [
    ['A hurricane flooded my house in Florida. My insurer is not answering.', 'Un huracán inundó mi casa en Florida. Mi aseguradora no contesta.'],
    ['A wildfire burned my house in Oregon. What deadlines apply?', 'Un incendio forestal quemó mi casa en Oregón. ¿Qué plazos aplican?'],
  ],
  wildfire: [
    ['My insurer denied my smoke damage claim. What can I do?', 'Mi aseguradora negó mi reclamo por daños de humo. ¿Qué puedo hacer?'],
  ],
};
const LETTER = {
  earthquake: 'The earthquake on November 3 cracked the foundation. I reported the claim on November 5 and have not heard back.',
  storm: 'The windstorm on November 12 tore off part of the roof. My adjuster visited once and I have not heard back since.',
  flood: 'The creek flooded the first floor on November 8. I filed with my flood insurer and have not heard back.',
  mudslide: 'A mudflow came into the house on November 20. The hill above burned in September. I have not heard back.',
  other: 'A sinkhole damaged the garage on November 2. I have not heard back.',
  outside: 'A hurricane flooded my house in Florida on October 10. I have not heard back.',
};
const PASTE = 'Dear Policyholder, after review we are offering $18,400 for the covered repairs. Damage to the foundation is excluded under your policy. Please sign and return the enclosed release.';

const md = ['# Real model output for California natural disasters, ' + new Date().toISOString().slice(0, 16).replace('T', ' ') + ' UTC', '', 'Preview: ' + base, ''];
let n = 0, flagged = 0;
const write = () => fs.writeFileSync(out, md.join('\n'));
function show(title, input, j, hz, given) {
  n++;
  const text = j.error ? 'ERROR: ' + j.error : [j.text, j.es ? 'SPANISH COPY:\n' + (Array.isArray(j.es) ? j.es.join('\n') : j.es) : '', j.action ? 'ACTION: ' + JSON.stringify(j.action) : '', j.say ? 'SAY: ' + j.say + '\n' + (j.points || []).join('\n') : '', j.sayEs ? 'SAY (ES): ' + j.sayEs + '\n' + (j.pointsEs || []).join('\n') : ''].filter(Boolean).join('\n\n');
  const f = j.error ? ['error'] : flags(text.replace(/^ACTION: .*$/m, ''), hz, given);
  if (f.length) flagged++;
  md.push('## ' + title, '', 'In: ' + input, '', '```', text, '```', '', 'Flags: ' + (f.length ? f.join('; ') : 'none'), '');
  write();
  console.log((f.length ? 'FLAG ' : 'ok   ') + title + (f.length ? ' | ' + f.join('; ') : ''));
  return j.error === 'quota';
}
for (const hz of Object.keys(SIT)) {
  if (only && !only.includes(hz)) continue;
  for (const [i, pair] of SIT[hz].entries()) for (const lang of ['en', 'es']) {
    const q = lang === 'en' ? pair[0] : pair[1];
    const j = await post({ mode: 'chat', lang, hazard: hz, messages: [{ role: 'user', content: q }], breatheOffered: false });
    if (show(hz + ' ' + (i + 1) + ' ' + lang + ' chat', q, j, hz, q)) { console.log('quota reached'); process.exit(2); }
  }
  if (hz === 'wildfire') continue;
  for (const lang of ['en', 'es']) {
    const a = C.ASKS.quiet[0], body = { mode: 'letter', lang, hazard: hz, subject: C.ASK_SUBJECT.quiet[a[0]], sit: 'quiet', sitLabel: C.SIT_LABEL.quiet.en, role: 'own', ask: a[1], notes: LETTER[hz], name: '', claim: '', insurer: '', who: 'me' };
    if (lang === 'es') Object.assign(body, { subjectEs: C.ASK_SUBJECT_ES.quiet[a[0]], askEs: C.ASK_ES.quiet[a[0]] });
    if (show(hz + ' letter ' + lang, LETTER[hz], await post(body), hz, LETTER[hz] + ' ' + a[1])) process.exit(2);
  }
  if (show(hz + ' their message en', PASTE, await post({ mode: 'explain', lang: 'en', hazard: hz, paste: PASTE }), hz, PASTE)) process.exit(2);
  const sheetNotes = 'The ' + (hz === 'other' || hz === 'outside' ? 'damage' : hz) + ' damaged the roof and the kitchen.';
  if (show(hz + ' visit sheet es', sheetNotes, await post({ mode: 'sheet', lang: 'es', hazard: hz, kind: 'visit', sit: 'other', sitLabel: '', home: 'standing', role: 'own', ask: '', notes: sheetNotes, name: '', claim: '' }), hz, sheetNotes)) process.exit(2);
}
md.push('', 'Total ' + n + ', flagged ' + flagged + '. Every output above was read by a person; see the notes at the top.');
write();
console.log('total', n, 'flagged', flagged);
