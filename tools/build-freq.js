#!/usr/bin/env node
/*
 * Builds dict/freq.txt: how common each dictionary form (lemma) is.
 *
 * Input: a word-form frequency list of the Kotus Parole corpus
 * (https://kaino.kotus.fi/sanat/taajuuslista/parole.php, e.g. parole_frek_3.txt from
 * the "narrow" zip). Each line is "rank count form (percent %)", ISO-8859-1.
 *
 *   node tools/build-freq.js parole_frek_3.txt [dict]
 *
 * The Parole list counts word forms as written ("talossa", "talot", "oli"). To get the
 * frequency of a dictionary form, every form's count is added to its lemma, using the
 * dictionary's own inflected-form index (dict/f) plus the clitic / possessive-suffix
 * stripper:  talo = talo + talon + talossa + talossani + talot + ...
 *
 * A form that belongs to several lemmas ("tuli": the noun "fire", or "came" from tulla)
 * has its count shared out in proportion to how common each lemma is from its
 * unambiguous forms (six refinement passes). A form that is a headword itself gets a
 * head start, and rare readings (instructive, dialectal, archaic, ...) get little.
 *
 * Output: "lemma<TAB>rank<TAB>count" per line, rank 1 = most common; # lines are comments.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const FiShard = require('../common/shard.js');
const FiDeinflect = require('../background/deinflect.js');

const [input, dictDir = path.join(__dirname, '..', 'dict')] = process.argv.slice(2);
if (!input) {
  console.error('usage: node tools/build-freq.js <parole_frek_N.txt> [dict dir]');
  process.exit(1);
}

// ------------------------------------------------------------- read the Parole list
const AFFIX_HEADS = [...new Set(fs.readFileSync(path.join(dictDir, 'headwords.txt'), 'utf8').split('\n').filter((h) => h.startsWith('-')))];
// "-vuotiaana" is an inflected form of the suffix entry "-vuotias": keep the hyphen when some
// suffix headword shares its stem
const formIsAffixForm = (f) => AFFIX_HEADS.some((h) => h.length >= 5 && f.startsWith(h.slice(0, Math.max(4, h.length - 2))));
const raw = fs.readFileSync(input);
let text = raw.toString('utf8');
if (text.includes('�')) text = raw.toString('latin1'); // the Kotus files are ISO-8859-1
const headwordsEarly = new Set(fs.readFileSync(path.join(dictDir, 'headwords.txt'), 'utf8').split('\n').filter(Boolean));
const counts = new Map(); // form -> count
let total = 0;
for (const line of text.split(/\r?\n/)) {
  const m = /^\s*\d+\s+(\d+)\s+(\S+)/.exec(line);
  if (!m) continue;
  let form = m[2].toLowerCase();
  // "50-vuotias", "3-osainen": count the suffix word ("-vuotias" when that is a headword)
  const dm = /^[\d_]+-([\p{L}][\p{L}:'-]*)$/u.exec(form);
  if (dm) form = headwordsEarly.has('-' + dm[1]) || formIsAffixForm('-' + dm[1]) ? '-' + dm[1] : dm[1];
  if (!/^-?[\p{L}][\p{L}:'-]*$/u.test(form)) continue; // skip numbers, codes, "_"-joined digit groups
  const c = +m[1];
  counts.set(form, (counts.get(form) || 0) + c);
  total += c;
}
console.log(`${counts.size.toLocaleString('en')} word forms, ${total.toLocaleString('en')} running words`);

// ------------------------------------------------------------- dictionary data
const headwords = new Set(fs.readFileSync(path.join(dictDir, 'headwords.txt'), 'utf8').split('\n').filter(Boolean));
const weak = new Set(fs.existsSync(path.join(dictDir, 'weak.txt'))
  ? fs.readFileSync(path.join(dictDir, 'weak.txt'), 'utf8').split('\n').filter(Boolean) : []);
const meta = JSON.parse(fs.readFileSync(path.join(dictDir, 'meta.json'), 'utf8'));

// forms we need to look up: every Parole form, plus what's left after stripping clitics / possessives
const stripped = new Map(); // form -> [bases]
const need = new Set();
for (const form of counts.keys()) {
  const bases = [...FiDeinflect.stripAffixes(form).keys()];
  stripped.set(form, bases);
  for (const b of bases) need.add(b);
}
const byShard = new Map();
for (const f of need) {
  const k = FiShard.shardKey(f);
  if (!byShard.has(k)) byShard.set(k, []);
  byShard.get(k).push(f);
}
const formIndex = new Map(); // form -> Map(lemma -> tags)
for (const [k, forms] of byShard) {
  const file = path.join(dictDir, 'f', `${k}.json${meta.gzip ? '.gz' : ''}`);
  if (!fs.existsSync(file)) continue;
  let buf = fs.readFileSync(file);
  if (meta.gzip) buf = zlib.gunzipSync(buf);
  const shard = JSON.parse(buf.toString('utf8'));
  for (const f of forms) {
    const rows = shard[f];
    if (!rows) continue;
    const m = new Map();
    for (const r of rows) {
      const [l, t] = Array.isArray(r) ? r : [r.l, r.t];
      if (headwords.has(l) && !m.has(l)) m.set(l, t || '');
    }
    formIndex.set(f, m);
  }
}

// Parts of speech of headwords that are also inflected forms of something else: a word that
// never inflects (että, kuin, esiin, mutta) is almost always itself in running text.
const UNINFLECTED = new Set(['conj', 'adv', 'intj', 'particle', 'postp', 'prep', 'interj', 'adverb', 'conjunction', 'interjection', 'postposition', 'preposition']);
const ambiguousHeads = [...counts.keys()].filter((f) => headwords.has(f) && formIndex.has(f) && [...formIndex.get(f).keys()].some((l) => l !== f));
const posOf = new Map();
const headShards = new Map();
for (const f of ambiguousHeads) {
  const k = FiShard.shardKey(f);
  if (!headShards.has(k)) headShards.set(k, []);
  headShards.get(k).push(f);
}
for (const [k, words] of headShards) {
  const file = path.join(dictDir, 'e', `${k}.json${meta.gzip ? '.gz' : ''}`);
  if (!fs.existsSync(file)) continue;
  let buf = fs.readFileSync(file);
  if (meta.gzip) buf = zlib.gunzipSync(buf);
  const shard = JSON.parse(buf.toString('utf8'));
  for (const w of words) posOf.set(w, new Set((shard[w] || []).map((e) => e.pos)));
}
const isParticle = (w) => posOf.has(w) && posOf.get(w).size > 0 && [...posOf.get(w)].every((p) => UNINFLECTED.has(p));

// ------------------------------------------------------------- form -> candidate lemmas
// Readings that are possible but rarely what a running-text form means: "kuin" as the
// instructive plural of "kuu", "että" as the partitive of "esi", dialect forms.
const RARE = /\b(instructive|comitative|abessive|dialectal|archaic|obsolete|poetic|rare|nonstandard)\b/;
const PRONOUNS = new Set(['minä', 'sinä', 'hän', 'me', 'te', 'he', 'mä', 'sä', 'mää', 'sää', 'mie', 'sie']);
const PRIOR_SELF = 10; // an uninflected word (conjunction, adverb, ...) counts mostly for itself
function lemmasOf(form) {
  const out = new Map(); // lemma -> prior weight
  const bases = stripped.get(form);
  // the unchanged form first: only fall back to clitic/possessive readings when it gives nothing
  for (const pass of [bases.slice(0, 1), bases.slice(1)]) {
    for (const b of pass) {
      const particle = b === form && isParticle(form);
      if (headwords.has(b)) out.set(b, Math.max(out.get(b) || 0, particle ? PRIOR_SELF : 1));
      // other readings of an uninflected word ("esiin", "että") need to be far more common to take its count
      const other = particle ? 0.1 : 1;
      for (const [l, tags] of formIndex.get(b) || []) if (l !== b || !out.has(l)) out.set(l, Math.max(out.get(l) || 0, (RARE.test(tags) ? 0.05 : 1) * other));
    }
    if (out.size) break;
  }
  // Wiktionary's personal-pronoun tables list singular and plural together ("hänen" also
  // under "he"): among pronouns keep the one that matches the written form best
  if ([...out.keys()].filter((l) => PRONOUNS.has(l)).length > 1) {
    const pre = (l) => { let i = 0; while (i < l.length && l[i] === form[i]) i++; return i; };
    const best = Math.max(...[...out.keys()].filter((l) => PRONOUNS.has(l)).map(pre));
    for (const l of [...out.keys()]) if (PRONOUNS.has(l) && pre(l) < best) out.delete(l);
  }
  // prefer ordinary words over abbreviations, names and archaic spellings
  const all = [...out];
  const strong = all.filter(([l]) => !weak.has(l));
  return strong.length ? strong : all;
}

const cand = new Map(); // form -> [[lemma, prior]]
let matched = 0, matchedTokens = 0;
for (const [form, c] of counts) {
  const ls = lemmasOf(form);
  if (!ls.length) continue;
  cand.set(form, ls);
  matched++;
  matchedTokens += c;
}
console.log(`${matched.toLocaleString('en')} forms (${(100 * matchedTokens / total).toFixed(1)} % of running words) matched a dictionary word`);

// ------------------------------------------------------------- share counts out
// start from the forms that can only belong to one lemma, then share out the others in
// proportion to (lemma frequency so far) x (prior of that reading), and repeat
let freq = new Map();
for (const [form, ls] of cand) if (ls.length === 1) freq.set(ls[0][0], (freq.get(ls[0][0]) || 0) + counts.get(form));
for (let pass = 0; pass < 6; pass++) {
  const next = new Map();
  for (const [form, ls] of cand) {
    const c = counts.get(form);
    const w = ls.map(([l, prior]) => ((freq.get(l) || 0) + 1) * prior);
    const sum = w.reduce((a, b) => a + b, 0);
    ls.forEach(([l], i) => next.set(l, (next.get(l) || 0) + c * w[i] / sum));
  }
  freq = next;
}

// FREQ_DEBUG=he,mää node tools/build-freq.js ... : which forms feed a lemma
for (const want of (process.env.FREQ_DEBUG || '').split(',').filter(Boolean)) {
  const contrib = [];
  for (const [form, ls] of cand) {
    const c = counts.get(form);
    const w = ls.map(([l, prior]) => ((freq.get(l) || 0) + 1) * prior);
    const sum = w.reduce((a, b) => a + b, 0);
    ls.forEach(([l], i) => { if (l === want) contrib.push([form, Math.round(c * w[i] / sum), ls.map((x) => x[0]).join('/')]); });
  }
  contrib.sort((a, b) => b[1] - a[1]);
  console.log(`${want}:`, contrib.slice(0, 12).map(([f, n, ls]) => `${f} ${n} (${ls})`).join(', '));
}

const rows = [...freq].map(([lemma, c]) => [lemma, Math.round(c)]).filter(([, c]) => c >= 3)
  .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'fi'));
const lines = [
  '# How common each dictionary form is: rank (1 = most common) and number of occurrences,',
  '# all inflected forms counted together. Computed by tools/build-freq.js from the word-form',
  '# frequency list of the Parole corpus (17.6 million words of 1990s Finnish), published by',
  '# Kotimaisten kielten keskus (Kotus): https://kaino.kotus.fi/sanat/taajuuslista/parole.php',
  '# The Kotus list is licensed under the European Union Public Licence (EUPL) v1.1, and so is',
  '# this file, which is derived from it: see freq-LICENSE-EUPL-1.1.txt in this folder.',
  '# lemma<TAB>rank<TAB>count',
  ...rows.map(([l, c], i) => `${l}\t${i + 1}\t${c}`),
];
fs.writeFileSync(path.join(dictDir, 'freq.txt'), lines.join('\n') + '\n');
console.log(`dict/freq.txt: ${rows.length.toLocaleString('en')} dictionary forms ranked`);
console.log('top 40:', rows.slice(0, 40).map(([l]) => l).join(', '));
