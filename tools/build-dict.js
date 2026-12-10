#!/usr/bin/env node
/*
 * Builds the dictionary bundled with the extension from a wiktextract dump.
 *
 *   node tools/build-dict.js kaikki.org-dictionary-Finnish.jsonl [outDir=dict]
 *
 * Output (all ASCII file names):
 *   dict/meta.json        counts, source, list of shard files
 *   dict/headwords.txt    one lower-cased headword per line
 *   dict/e/<shard>.json.gz   { headword: [entry, ...] }  (gzip: AMO limits the unpacked size)
 *   dict/f/<shard>.json.gz   { inflected form: [[lemma, tags], ...] }
 * Shards are named by the first three letters of the key (common/shard.js).
 */
'use strict';
const fs = require('fs');
const path = require('path');
const readline = require('readline');
const zlib = require('zlib');
const { convertEntry, orderTags } = require('../options/importer.js');
const { shardKey } = require('../common/shard.js');

const input = process.argv[2];
const outDir = path.resolve(process.argv[3] || path.join(__dirname, '..', 'dict'));
if (!input) { console.error('usage: build-dict.js <wiktextract.jsonl> [outDir]'); process.exit(1); }

const entries = new Map(); // shard -> { w: [entry] }
const forms = new Map(); // shard -> Map(form -> Map(lemma -> Set(tags)))
const headwords = new Set();
const weak = new Set(), strong = new Set();
let nIn = 0, nEntries = 0, nFormOf = 0, nSkipped = 0, nBad = 0;

function addForm(form, lemma, tags) {
  form = form.toLowerCase();
  if (!form || form === lemma) return;
  const sk = shardKey(form);
  if (!forms.has(sk)) forms.set(sk, new Map());
  const m = forms.get(sk);
  if (!m.has(form)) m.set(form, new Map());
  const lm = m.get(form);
  if (!lm.has(lemma)) lm.set(lemma, new Set());
  if (tags) lm.get(lemma).add(tags);
}

const isFormOnly = (e) => e.senses.every((s) => s.isForm && s.of && s.of.length);

async function main() {
  const rl = readline.createInterface({ input: fs.createReadStream(input), crlfDelay: Infinity });
  for await (const line of rl) {
    if (!line.trim()) continue;
    nIn++;
    if (nIn % 100000 === 0) console.error(`${nIn} lines, ${nEntries} entries, ${nFormOf} form-of`);
    let obj;
    try { obj = JSON.parse(line); } catch (_) { nBad++; continue; }
    const c = convertEntry(obj);
    if (!c) { nSkipped++; continue; }
    const e = c.entry;
    // "talossa: inessive singular of talo" -> forms index only
    if (isFormOnly(e)) {
      nFormOf++;
      for (const s of e.senses) {
        const tags = orderTags(s.tags || []).join(' ').replace(/-/g, ' ') || s.g.replace(/\s+of\s+.*$/i, '');
        for (const target of s.of) addForm(e.w, target.toLowerCase(), tags);
      }
      continue;
    }
    nEntries++;
    headwords.add(e.w);
    if (e.weak) weak.add(e.w); else strong.add(e.w);
    delete e.weak;
    const sk = shardKey(e.w);
    if (!entries.has(sk)) entries.set(sk, {});
    const bucket = entries.get(sk);
    const { w, ...rest } = e;
    (bucket[w] = bucket[w] || []).push(rest);
    for (const f of c.forms) addForm(f.f, e.w, f.t);
  }

  fs.rmSync(outDir, { recursive: true, force: true });
  fs.mkdirSync(path.join(outDir, 'e'), { recursive: true });
  fs.mkdirSync(path.join(outDir, 'f'), { recursive: true });
  let bytesE = 0, bytesF = 0, nForms = 0, biggest = ['', 0];
  for (const [sk, obj] of entries) {
    const s = JSON.stringify(obj);
    bytesE += s.length;
    fs.writeFileSync(path.join(outDir, 'e', sk + '.json.gz'), zlib.gzipSync(s, { level: 9 }));
  }
  for (const [sk, m] of forms) {
    const obj = {};
    for (const [form, lm] of m) {
      obj[form] = [...lm].map(([l, tags]) => {
        const seen = new Map();
        for (const t of tags) { const k = t.split(' ').sort().join(' '); if (!seen.has(k)) seen.set(k, t); }
        return [l, [...seen.values()].join(' / ').slice(0, 120)];
      });
      nForms++;
    }
    const s = JSON.stringify(obj);
    bytesF += s.length;
    if (s.length > biggest[1]) biggest = [sk, s.length];
    fs.writeFileSync(path.join(outDir, 'f', sk + '.json.gz'), zlib.gzipSync(s, { level: 9 }));
  }
  fs.writeFileSync(path.join(outDir, 'weak.txt'), [...weak].filter((w) => !strong.has(w)).sort().join('\n') + '\n');
  fs.writeFileSync(path.join(outDir, 'headwords.txt'), [...headwords].sort().join('\n') + '\n');
  const meta = {
    source: 'English Wiktionary via kaikki.org (wiktextract)',
    sourceFile: path.basename(input),
    license: 'CC BY-SA 4.0 / GFDL — Wiktionary contributors',
    builtAt: new Date().toISOString(),
    entries: nEntries,
    forms: nForms,
    formOfEntries: nFormOf,
    entryShards: [...entries.keys()].sort(),
    formShards: [...forms.keys()].sort(),
    gzip: true,
  };
  fs.writeFileSync(path.join(outDir, 'meta.json'), JSON.stringify(meta));
  console.error(`done: ${nIn} lines, ${nEntries} entries, ${headwords.size} headwords, ${nForms} forms (${nFormOf} form-of entries folded in), ${nSkipped} skipped, ${nBad} bad lines`);
  console.error(`entries ${(bytesE / 1e6).toFixed(1)} MB in ${entries.size} files; forms ${(bytesF / 1e6).toFixed(1)} MB in ${forms.size} files; biggest forms shard ${biggest[0]} ${(biggest[1] / 1e6).toFixed(2)} MB`);
}
main();
