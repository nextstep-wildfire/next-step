// One pack per kind of disaster, on the one shared core in lib/core.js.
// A pack is the set of sources in public/sources.json whose "hazards" list names it, plus the few prompt lines below.
// Everything else (the asks, the letter rules, every guard) is shared. California only: the region is a field on
// each pack, so a state can be added later as new packs with their own checked sources.
// Research for every non-wildfire fact is in docs/disasters/<name>.md. A pack with no checked sources gives general
// claim help only, and its answers pass through generalOnly() below.

export const HAZARDS = ['wildfire', 'earthquake', 'storm', 'flood', 'mudslide', 'other', 'outside'];

export const PACKS = {
  wildfire: { region: 'CA', checked: true },
  earthquake: {
    region: 'CA', checked: true, cdi: '26',
    after: 'after an earthquake in California',
    who: 'a person in California whose home was damaged in an earthquake',
    scope: 'earthquake damage',
    rule4: 'The notes are about earthquake claims in California. Earthquake damage is covered by a separate earthquake policy, not a homeowners or renters policy, except as the notes say (for example fire after an earthquake). Never say a person is or is not covered: say what the notes say and that their own policy decides. Today is November 2026.',
  },
  storm: {
    region: 'CA', checked: true, cdi: '30',
    after: 'after wind or storm damage in California',
    who: 'a person in California whose home was damaged by wind or a storm',
    scope: 'wind and storm damage',
    rule4: 'The notes are about wind, rain, fallen trees and winter storm damage in California. Rising flood water and mudslides are different claims; if the person describes one, say the rules differ and suggest they choose that kind of disaster in Next Step. Never say a person is or is not covered: say what the notes say and that their own policy decides. Today is November 2026.',
  },
  flood: {
    region: 'CA', checked: true, cdi: null,
    after: 'after a flood in California',
    who: 'a person in California whose home was damaged by a flood',
    scope: 'flood damage',
    rule4: 'The notes are about flood claims in California. Most flood policies are federal (the National Flood Insurance Program, run by FEMA), and the California Department of Insurance does not regulate them: never send a flood policy dispute to the California Department of Insurance, and never apply California claim rules to a flood policy. Rain that came in through a roof or window damaged by wind may be a homeowners claim instead, as the notes say. Never say a person is or is not covered. Today is November 2026.',
  },
  mudslide: {
    region: 'CA', checked: true, cdi: '29',
    after: 'after a mudslide or debris flow in California',
    who: 'a person in California whose home was damaged by a mudslide or debris flow',
    scope: 'mudslide, mudflow and debris flow damage',
    rule4: 'The notes are about mudslides, mudflows, debris flows and landslides in California. Homeowners policies generally exclude them, but the notes explain when a wildfire that caused the flow can make it a covered loss; that depends on the facts, so never say a person is or is not covered. Use no rule meant for fire damage itself. Today is November 2026.',
  },
  other: {
    region: 'CA', checked: false,
    after: 'after a disaster in California',
    who: 'a person in California whose home was damaged in a disaster',
    scope: 'insurance claims after a disaster',
  },
  outside: {
    region: 'outside', checked: false,
    after: 'after a disaster',
    who: 'a person whose home was damaged in a disaster',
    scope: 'insurance claims after a disaster',
  },
};

// No hazard sent: an older page, before the question existed, when every claim was a wildfire claim.
export function hazardOf(v) {
  return HAZARDS.indexOf(v) !== -1 ? v : 'wildfire';
}
export function isGeneral(hz) {
  return !PACKS[hazardOf(hz)].checked;
}

// The sources this pack may use. A source with no "hazards" list is a wildfire source (the original 25).
export function packSources(SOURCES, hz) {
  const h = hazardOf(hz);
  const out = {};
  for (const k of Object.keys(SOURCES)) {
    const list = SOURCES[k].hazards || ['wildfire'];
    if (list.indexOf(h) !== -1) out[k] = SOURCES[k];
  }
  return out;
}

// The fixed first line of every answer in a pack without checked sources. Said by us, never by the model.
export const GENERAL_LINE = { en: 'General help. Rules depend on your policy.', es: 'Ayuda general. Las reglas dependen de su póliza.' };
export const OUTSIDE_LINE = { en: 'The rules here are for California.', es: 'Las reglas de aquí son para California.' };
export function generalLead(hz, lang) {
  const es = lang === 'es';
  return (hazardOf(hz) === 'outside' ? (es ? OUTSIDE_LINE.es : OUTSIDE_LINE.en) + ' ' : '') + (es ? GENERAL_LINE.es : GENERAL_LINE.en);
}

// General help only: a sentence that states a number, a time limit, a law or right, a program or agency, or whether
// something is covered is dropped. 911 and 988 (the crisis lines) are the only numbers kept.
const L = '(?<![\\p{L}])';
const R = '(?![\\p{L}])';
const GENERAL_BAN = new RegExp([
  '\\d', '\\$', '%', '\\[',
  L + '(percent|deadlines?|within|days?|weeks?|months?|years?|hours?|law|laws|legal(ly)?|statutes?|regulations?|regulat\\w*|code|entitled|rights?|required?|requires|must|obligat\\w*|guarante\\w*|covers?|covered|coverage|cover|exclu\\w*|pays?|paid|reimburs\\w*|fema|nfip|fair plan|commissioner|department of insurance|cdi|earthquake authority|cea|state of emergency|advance|bulletin)' + R,
  // Spanish
  L + '(por ciento|plazos?|dentro de|d[ií]as?|semanas?|meses|mes|años?|horas?|ley|leyes|legal(mente)?|reglamentos?|regula\\w*|c[oó]digo|derechos?|obligad\\w*|obligaci[oó]n|debe|deben|requiere\\w*|requisito\\w*|garant\\w*|cubre|cubren|cubiert\\w*|cobertura|excl\\w*|paga|pagan|pagar[áa]n?|reembols\\w*|departamento de seguros|comisionad\\w*|estado de emergencia|adelanto|bolet[ií]n)' + R,
].join('|'), 'iu');
export function generalOnly(text) {
  return dropSentences(text, (s) => GENERAL_BAN.test(s.replace(/(?<!\d)(911|988)(?!\d)/g, '')));
}

// Facts that are only true for wildfires (the wildfire pack's sources). A sentence carrying one is dropped from any
// other pack's answer. The mudslide pack may still say a wildfire caused a flow: that is its own sourced rule.
export const WILDFIRE_ONLY = new RegExp([
  'four months', '\\b4 months', '\\b30 ?%', '30 percent', '\\$?250,000', '\\b60 ?%', '60 percent', '\\$?350,000', '24 months', '36 months',
  'two renewal', 'moratorium', '\\bsmoke', '\\bash\\b', '\\bsoot', 'SB ?495', '2025-2\\b', 'Los Angeles County', 'within 15 (calendar )?days of notice', '\\b40 days',
  L + '(humo|ceniza|holl[ií]n|cuatro meses|moratoria)' + R,
].join('|'), 'iu');
// And the other way: words that belong to another pack's rules never reach a wildfire answer.
export const NOT_WILDFIRE = /Flood Control Number|efficient proximate|proximate cause|530\.5|Earthquake Authority|\bCEA\b|crawl spaces?|1-?800-?638-?6620|difference in conditions|National Flood Insurance|\bNFIP\b|within 48 hours|60 calendar days/i;

// Drops each sentence that fails a test, keeping the paragraphs.
export function dropSentences(text, bad) {
  return String(text || '')
    .split(/\n{2,}/)
    .map((p) => p.split(/(?<=[.?!])\s+/).filter((s) => s.trim() && !bad(s)).join(' ').trim())
    .filter(Boolean)
    .join('\n\n');
}
