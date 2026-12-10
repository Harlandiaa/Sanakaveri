/*
 * Imports a Wiktionary dump produced by wiktextract (e.g. the Finnish
 * dictionary from kaikki.org). Accepts:
 *   - JSON Lines (one entry object per line) – what kaikki.org distributes
 *   - a JSON array of entry objects
 * Works with both the English-Wiktionary and the Finnish-Wiktionary extracts.
 * The file is streamed, so even very large dumps import without loading the
 * whole thing into memory (JSON arrays must be parsed in one go, though).
 */
(function (root) {
  'use strict';

  const SKIP_SENSE_TAGS = new Set(['form-of', 'alt-of', 'no-gloss', 'morpheme', 'error-unknown-tag']);
  const SKIP_FORM_TAGS = new Set(['table-tags', 'inflection-template', 'class', 'romanization', 'canonical', 'error-unknown-tag', 'word-tags']);
  const COMPOUND_TEMPLATES = new Set(['compound', 'com', 'affix', 'af', 'yhdyssana', 'yhd']);

  // "first-person indicative past singular" -> "first-person singular past indicative"
  const TAG_ORDER = ['nominative', 'genitive', 'partitive', 'inessive', 'elative', 'illative', 'adessive', 'ablative',
    'allative', 'essive', 'translative', 'abessive', 'instructive', 'comitative',
    'first-person', 'second-person', 'third-person', 'impersonal', 'singular', 'plural', 'connegative', 'negative',
    'present', 'past', 'perfect', 'pluperfect', 'indicative', 'conditional', 'potential', 'imperative',
    'active', 'passive', 'participle', 'infinitive'];
  function orderTags(tags) {
    const rank = (t) => { const i = TAG_ORDER.indexOf(t); return i < 0 ? 100 : i; };
    return [...tags].sort((a, b) => rank(a) - rank(b));
  }

  function lastString(arr) {
    if (!Array.isArray(arr)) return '';
    for (let i = arr.length - 1; i >= 0; i--) if (typeof arr[i] === 'string' && arr[i].trim()) return arr[i].trim();
    return '';
  }

  function compoundParts(e) {
    for (const t of e.etymology_templates || []) {
      if (!t || !t.args) continue;
      // strip Wiktionary inline modifiers: "epä-<naf>", "talo<t:house>"
      const arg = (i) => (typeof t.args[String(i)] === 'string' ? t.args[String(i)].replace(/<[^>]*>/g, '').trim() : '');
      // suffix / suf: base + -suffix(es)   e.g. {2: kaunis, 3: uus} -> kaunis + -uus
      if (t.name === 'suffix' || t.name === 'suf') {
        const base = arg(2) || (t.args.alt1 || '').trim();
        const parts = base ? [base] : [];
        for (let i = 3; i < 8 && arg(i); i++) parts.push(arg(i).startsWith('-') ? arg(i) : '-' + arg(i));
        if (parts.length >= 2) return parts;
        continue;
      }
      // prefix / pre: prefix- + base   e.g. {2: epä, 3: selvä} -> epä- + selvä
      if (t.name === 'prefix' || t.name === 'pre') {
        const pre = arg(2), base = arg(3);
        if (pre && base) return [pre.endsWith('-') ? pre : pre + '-', base];
        continue;
      }
      if (!COMPOUND_TEMPLATES.has(t.name)) continue;
      const parts = [];
      for (let i = 2; i < 12; i++) {
        const a = arg(i);
        if (!a) break;
        parts.push(a);
      }
      if (parts.length >= 2) return parts;
    }
    // Fallback: "talo +‎ ovi" style etymology text
    const et = (e.etymology_text || '').replace(/‎/g, '');
    const m = /^([\p{L}-]+)\s*\+\s*([\p{L}-]+)(?:\s*\+\s*([\p{L}-]+))?/u.exec(et);
    if (m) return m.slice(1).filter(Boolean);
    return null;
  }

  // Words that should never be used as a compound member or a guessed lemma:
  // abbreviations (ti, rs), symbols, proper names, archaic/dialectal/slang-only words (uksi)
  const WEAK_POS = new Set(['abbrev', 'symbol', 'character', 'letter', 'name', 'punct', 'romanization', 'contraction', 'suffix', 'prefix', 'affix', 'infix', 'interfix', 'circumfix']);
  const WEAK_TAGS = new Set(['abbreviation', 'initialism', 'acronym', 'clipping', 'archaic', 'obsolete', 'dialectal', 'rare', 'nonstandard', 'colloquial', 'slang', 'Internet', 'misspelling', 'proscribed', 'pronunciation-spelling']);
  function isWeak(e, senses) {
    if (WEAK_POS.has(e.pos)) return true;
    if (e.word !== e.word.toLowerCase()) return true; // proper nouns, initialisms
    return senses.every((s) => (s.tags || []).some((t) => WEAK_TAGS.has(t))
      || /^(abbreviation|initialism|acronym|clipping|symbol|contraction|misspelling|obsolete|archaic|dialectal)\b/i.test(s.g || ''));
  }

  /** Convert one wiktextract entry into our compact format. */
  function convertEntry(e) {
    if (!e || typeof e.word !== 'string' || !e.word.trim()) return null;
    if (e.lang_code && e.lang_code !== 'fi') return null;
    if (!e.lang_code && e.lang && !/^(finnish|suomi)$/i.test(e.lang)) return null;

    const senses = [];
    for (const s of e.senses || []) {
      if (senses.length >= 16) break;
      const g = lastString(s.raw_glosses) || lastString(s.glosses);
      const of = [...(s.form_of || []), ...(s.alt_of || [])].map((f) => f && f.word).filter(Boolean);
      if (!g && !of.length) continue;
      const sense = { g };
      const tags = (s.tags || []).filter((t) => !SKIP_SENSE_TAGS.has(t)).slice(0, 6);
      if (tags.length) sense.tags = tags;
      if (of.length) sense.of = of.slice(0, 3);
      if (s.form_of && s.form_of.length) sense.isForm = true;
      const ex = (s.examples || []).find((x) => x && x.text && x.text.length < 300);
      if (ex && senses.length < 8) sense.ex = { t: ex.text, e: ex.english || ex.translation || '' };
      senses.push(sense);
    }
    if (!senses.length) return null;

    const word = e.word.trim();
    const entry = { w: word.toLowerCase(), word, pos: e.pos || '', senses };
    if (isWeak(e, senses)) entry.weak = true;
    const sounds = e.sounds || [];
    const ipa = sounds.find((s) => s.ipa && s.ipa.startsWith('/')) || sounds.find((s) => s.ipa);
    if (ipa) entry.ipa = ipa.ipa;
    const audio = sounds.find((s) => s.mp3_url) || sounds.find((s) => s.ogg_url);
    if (audio) entry.audio = audio.mp3_url || audio.ogg_url;
    if (e.etymology_text) entry.etym = e.etymology_text.replace(/‎/g, '').slice(0, 500);
    const comp = compoundParts(e);
    if (comp) entry.comp = comp;

    // Inflected forms -> lemma index
    const formMap = new Map();
    for (const f of e.forms || []) {
      if (!f || typeof f.form !== 'string') continue;
      const form = f.form.trim().toLowerCase();
      if (!form || form === entry.w || form === '-' || /\s/.test(form) || form.length > 60) continue;
      const tags = f.tags || [];
      if (tags.some((t) => SKIP_FORM_TAGS.has(t))) continue;
      // possessive forms (taloni, talosi…) are recovered by the deinflector from the
      // plain form; accusative rows duplicate nominative/genitive ones
      if (tags.some((t) => t.includes('possessive') || t === 'accusative')) continue;
      const t = orderTags(tags).join(' ').replace(/-/g, ' ');
      const prev = formMap.get(form);
      if (prev === undefined) formMap.set(form, t);
      else if (t && !prev.split(' / ').includes(t) && prev.length < 80) formMap.set(form, prev ? prev + ' / ' + t : t);
    }
    const forms = [...formMap].map(([f, t]) => ({ f, l: entry.w, p: entry.pos, t }));
    return { entry, forms };
  }

  async function* jsonLines(file, onBytes) {
    const reader = file.stream().getReader();
    const decoder = new TextDecoder('utf-8');
    let buf = '';
    let bytes = 0;
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      buf += decoder.decode(value, { stream: true });
      let nl;
      let start = 0;
      while ((nl = buf.indexOf('\n', start)) !== -1) {
        const line = buf.slice(start, nl);
        start = nl + 1;
        if (line.trim()) yield line;
      }
      buf = buf.slice(start);
      onBytes(bytes);
    }
    buf += decoder.decode();
    if (buf.trim()) yield buf;
  }

  /**
   * @param {File} file
   * @param {{indexForms:boolean}} opts
   * @param {(p:{bytes:number,total:number,entries:number,forms:number,phase:string})=>void} onProgress
   */
  async function importFile(file, opts, onProgress) {
    const db = await root.FiDB.open();
    onProgress({ phase: 'clearing', bytes: 0, total: file.size, entries: 0, forms: 0 });
    await root.FiDB.clear(db);

    const head = (await file.slice(0, 64).text()).trimStart();
    const headwords = new Set();
    const weak = new Set(), strong = new Set();
    let entries = [], forms = [];
    const stats = { entries: 0, forms: 0, skipped: 0, errors: 0 };
    let bytes = 0;
    const report = (phase) => onProgress({ phase, bytes, total: file.size, entries: stats.entries, forms: stats.forms });

    const flush = async () => {
      if (!entries.length && !forms.length) return;
      await root.FiDB.putBatch(db, entries, forms);
      entries = []; forms = [];
      report('importing');
    };

    const handle = async (obj) => {
      const c = convertEntry(obj);
      if (!c) { stats.skipped++; return; }
      entries.push(c.entry);
      headwords.add(c.entry.w);
      if (c.entry.weak) weak.add(c.entry.w); else strong.add(c.entry.w);
      stats.entries++;
      if (opts.indexForms) { for (const f of c.forms) forms.push(f); stats.forms += c.forms.length; }
      if (entries.length >= 1000 || forms.length >= 20000) await flush();
    };

    if (head.startsWith('[')) {
      report('parsing');
      const arr = JSON.parse(await file.text());
      bytes = file.size;
      for (const obj of arr) await handle(obj);
    } else {
      for await (const line of jsonLines(file, (b) => { bytes = b; })) {
        let obj;
        try { obj = JSON.parse(line); } catch (_) { stats.errors++; continue; }
        await handle(obj);
      }
    }
    await flush();
    if (!stats.entries) throw new Error('No Finnish entries found. Is this a wiktextract / kaikki.org JSON file?');

    report('finalizing');
    await root.FiDB.putMeta(db, 'headwords', [...headwords]);
    await root.FiDB.putMeta(db, 'weak', [...weak].filter((w) => !strong.has(w)));
    const info = { ...stats, headwords: headwords.size, fileName: file.name, importedAt: new Date().toISOString(), indexForms: !!opts.indexForms };
    await root.FiDB.putMeta(db, 'stats', info);
    db.close();
    report('done');
    return info;
  }

  const api = { importFile, convertEntry, orderTags };
  root.FiImporter = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
