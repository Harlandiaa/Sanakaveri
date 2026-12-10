/*
 * Rule-based Finnish deinflector.
 *
 * Finnish morphology is far too rich to undo exactly with rules, so this
 * deliberately OVER-generates candidate lemmas (stripping clitics, possessive
 * suffixes, case / verb endings, rebuilding the dictionary form and undoing
 * consonant gradation) and lets the caller keep only the candidates that
 * actually exist in the dictionary. Candidates with fewer steps rank higher.
 *
 * Exposed as globalThis.FiDeinflect (and module.exports for Node tests).
 */
(function (root) {
  'use strict';

  const VOWELS = 'aeiouyäö';
  const isVowel = (c) => !!c && VOWELS.includes(c);

  // 'A' -> a/ä, 'O' -> o/ö, 'U' -> u/y. Returns back- and front-harmony variants.
  function expand(pattern) {
    if (!/[AOU]/.test(pattern)) return [pattern];
    return [
      pattern.replace(/A/g, 'a').replace(/O/g, 'o').replace(/U/g, 'u'),
      pattern.replace(/A/g, 'ä').replace(/O/g, 'ö').replace(/U/g, 'y'),
    ];
  }

  function rules(list) {
    const out = [];
    for (const [suffix, reason, extra] of list) {
      for (const s of expand(suffix)) out.push({ suffix: s, reason, ...(extra || {}) });
    }
    // Longest suffix first so the most specific analyses are generated first.
    return out.sort((a, b) => b.suffix.length - a.suffix.length);
  }

  const CLITICS = rules([
    ['kin', 'clitic -kin'],
    ['kAAn', 'clitic -kaan'],
    ['hAn', 'clitic -han'],
    ['pA', 'clitic -pa'],
    ['kO', 'question clitic -ko'],
    ['s', 'clitic -s'],
  ]);

  const POSSESSIVES = rules([
    ['ni', '1st person sg. possessive'],
    ['si', '2nd person sg. possessive'],
    ['mme', '1st person pl. possessive'],
    ['nne', '2nd person pl. possessive'],
    ['nsA', '3rd person possessive'],
  ]);

  // Nominal (noun / adjective / pronoun / participle) case endings.
  const NOMINAL = rules([
    ['ssA', 'inessive'],
    ['stA', 'elative'],
    ['llA', 'adessive'],
    ['ltA', 'ablative'],
    ['lle', 'allative'],
    ['nA', 'essive'],
    ['ksi', 'translative'],
    ['kse', 'translative'],
    ['ttA', 'abessive'],
    ['ttA', 'partitive'],
    ['tA', 'partitive'],
    ['A', 'partitive'],
    ['n', 'genitive'],
    ['en', 'genitive'],
    ['den', 'genitive plural', { plural: true }],
    ['tten', 'genitive plural', { plural: true }],
    ['ten', 'genitive plural', { plural: true }],
    ['in', 'instructive'],
    ['ine', 'comitative', { plural: true }],
    ['t', 'nominative plural', { plural: true }],
    ['seen', 'illative'],
    ['siin', 'illative plural', { plural: true }],
  ]);

  // Verb endings. `stems` lists what to append to the remaining stem.
  const V_STEMS = ['', 'e', 'a', 'ä'];
  const VERBAL = rules([
    ['n', '1st person sg.'],
    ['t', '2nd person sg.'],
    ['mme', '1st person pl.'],
    ['tte', '2nd person pl.'],
    ['vAt', '3rd person pl.'],
    ['in', 'past 1st person sg.', { stems: V_STEMS }],
    ['it', 'past 2nd person sg.', { stems: V_STEMS }],
    ['i', 'past 3rd person sg.', { stems: V_STEMS }],
    ['imme', 'past 1st person pl.', { stems: V_STEMS }],
    ['itte', 'past 2nd person pl.', { stems: V_STEMS }],
    ['ivAt', 'past 3rd person pl.', { stems: V_STEMS }],
    ['sin', 'past 1st person sg.'],
    ['sit', 'past 2nd person sg.'],
    ['si', 'past 3rd person sg.'],
    ['simme', 'past 1st person pl.'],
    ['sitte', 'past 2nd person pl.'],
    ['sivAt', 'past 3rd person pl.'],
    ['isin', 'conditional 1st person sg.', { stems: V_STEMS }],
    ['isit', 'conditional 2nd person sg.', { stems: V_STEMS }],
    ['isi', 'conditional', { stems: V_STEMS }],
    ['isimme', 'conditional 1st person pl.', { stems: V_STEMS }],
    ['isitte', 'conditional 2nd person pl.', { stems: V_STEMS }],
    ['isivAt', 'conditional 3rd person pl.', { stems: V_STEMS }],
    ['tAAn', 'passive present'],
    ['AAn', 'passive present', { stems: V_STEMS }],
    ['ttiin', 'passive past'],
    ['tiin', 'passive past', { stems: V_STEMS }],
    ['ttAisiin', 'passive conditional'],
    ['tAisiin', 'passive conditional', { stems: V_STEMS }],
    ['ttAkOOn', 'passive imperative'],
    ['kAA', 'imperative 2nd person pl.'],
    ['kOOn', 'imperative 3rd person'],
    ['kAAmme', 'imperative 1st person pl.'],
    ['mAAn', '3rd infinitive illative'],
    ['mAssA', '3rd infinitive inessive'],
    ['mAstA', '3rd infinitive elative'],
    ['mAllA', '3rd infinitive adessive'],
    ['mAttA', '3rd infinitive abessive'],
    ['minen', '4th infinitive / action noun'],
    ['mise', '4th infinitive / action noun'],
    ['essA', '2nd infinitive inessive'],
    ['en', '2nd infinitive instructive'],
    ['vA', 'present active participle'],
    ['vAn', 'present active participle'],
    ['nUt', 'past active participle'],
    ['nnUt', 'past active participle'],
    ['lUt', 'past active participle'],
    ['rUt', 'past active participle'],
    ['sUt', 'past active participle'],
    ['neet', 'past active participle plural'],
    ['nee', 'past active participle'],
    ['ttU', 'past passive participle'],
    ['tU', 'past passive participle', { stems: V_STEMS }],
    ['ttAvA', 'present passive participle'],
    ['tAvA', 'present passive participle'],
    ['jA', 'agent noun'],
    ['mA', 'agent participle'],
    ['mAtOn', 'negative participle'],
    ['ne', 'potential', { stems: V_STEMS }],
    ['kAA', 'imperative'],
  ]);

  // --- consonant gradation -------------------------------------------------
  // Each pair is [strong, weak]; we try both directions.
  const GRADATION = [
    ['kk', 'k'], ['pp', 'p'], ['tt', 't'],
    ['k', ''], ['p', 'v'], ['t', 'd'],
    ['nk', 'ng'], ['mp', 'mm'], ['nt', 'nn'], ['lt', 'll'], ['rt', 'rr'],
    ['ht', 'hd'], ['lk', 'l'], ['rk', 'r'], ['hk', 'h'], ['lp', 'lv'], ['rp', 'rv'],
    ['k', 'v'], ['lk', 'lj'], ['rk', 'rj'], ['k', 'j'],
  ];

  // Locate the consonant cluster preceding the last vowel run.
  function gradationSite(word) {
    let i = word.length;
    while (i > 0 && !isVowel(word[i - 1])) i--; // trailing consonants
    const vowelEnd = i;
    while (i > 0 && isVowel(word[i - 1])) i--; // final vowel run
    const vowelStart = i;
    if (vowelStart === vowelEnd) return null;
    while (i > 0 && !isVowel(word[i - 1])) i--; // the cluster
    // word-initial consonants never alternate: treat the cluster as empty
    if (i === 0) return { start: vowelStart, end: vowelStart, vowelStart, vowelEnd };
    return { start: i, end: vowelStart, vowelStart, vowelEnd };
  }

  function gradationVariants(word) {
    const out = [];
    const site = gradationSite(word);
    if (!site) return out;
    const cluster = word.slice(site.start, site.end);
    const before = word.slice(0, site.start);
    const after = word.slice(site.end);
    // match at the END of the cluster: kirkko has cluster 'rkk', whose 'kk' alternates
    for (const [strong, weak] of GRADATION) {
      if (cluster.endsWith(strong)) out.push(before + cluster.slice(0, cluster.length - strong.length) + weak + after);
      if (weak !== '' && cluster.endsWith(weak)) out.push(before + cluster.slice(0, cluster.length - weak.length) + strong + after);
    }
    // weak grade "k -> ∅" between two vowels: reiän -> reikä, luvun -> luku
    const vowels = word.slice(site.vowelStart, site.vowelEnd);
    if (vowels.length >= 2 && vowels[vowels.length - 1] !== vowels[vowels.length - 2]) {
      const p = site.vowelEnd - 1;
      out.push(word.slice(0, p) + 'k' + word.slice(p));
    }
    return out;
  }

  // --- stem -> dictionary form ---------------------------------------------
  const harmonyA = (s) => (/[aou]/.test(s) ? 'a' : 'ä');

  function reconstruct(s) {
    const out = new Set([s]);
    if (s.length < 2) return out;
    const last = s[s.length - 1];
    const A = harmonyA(s);
    const add = (x) => { if (x && x.length >= 2) out.add(x); };
    const swap = (suffix, repl) => { if (s.endsWith(suffix)) add(s.slice(0, -suffix.length) + repl); };

    if (!isVowel(last)) {
      // consonant stems: kiel(tä) -> kieli, ihmis(tä) -> ihminen, kät(tä) -> käsi
      add(s + 'i'); add(s + 'a'); add(s + 'ä'); add(s + 'e');
      swap('s', 'nen');
      swap('ks', 's'); // oikeuks(ia) -> oikeus
      swap('t', 'si');
      // consonant-stem verbs: tul(la) -> tulla, men(nä), pur(ra), nous(ta)
      swap('l', 'l' + 'l' + A);
      swap('n', 'n' + 'n' + A);
      swap('r', 'r' + 'r' + A);
      add(s + 't' + A);
    } else {
      add(s + 'a'); add(s + 'ä');
      add(s + last); // vowel lengthening: ma -> maa, pu -> puu
      add(s + 'd' + A); // saa -> saada, juo -> juoda
      swap('o', 'a'); swap('ö', 'ä');
      swap('e', 'a'); swap('e', 'ä'); swap('e', 'i');
      swap('i', 'a'); swap('i', 'ä'); swap('i', 'e');
      swap('de', 'si'); swap('te', 'si'); swap('nne', 'nsi'); swap('rre', 'rsi'); swap('lle', 'lsi');
      swap('se', 'nen'); swap('kse', 's');
      swap('me', 'n');
      swap('ee', 'e'); swap('ee', 'es');
      swap('aa', 'as'); swap('ää', 'äs');
      swap('aa', 'at'); swap('ää', 'ät');
      swap('ii', 'is');
      swap('ue', 'ut'); swap('ye', 'yt');
      swap('ude', 'us'); swap('yde', 'ys');
      swap('mma', 'mpi'); swap('mmä', 'mpi'); swap('mpa', 'mpi'); swap('mpä', 'mpi');
      swap('ime', 'in');
      // verbs
      swap('le', 'll' + A); swap('ne', 'nn' + A); swap('re', 'rr' + A);
      swap('se', 'st' + A); swap('kse', 'st' + A);
      swap('tse', 't' + A); swap('ne', 't' + A);
      if (s.length >= 3 && isVowel(s[s.length - 2]) && (last === 'a' || last === 'ä')) {
        add(s.slice(0, -1) + 't' + last); // halua -> haluta, avaa -> avata
      }
      // diphthong opening in short stems: te(illä) -> tie, tö(issä) -> työ
      const m = /^(.*[^aeiouyäö])([eoö])$/.exec(s);
      if (m && s.length <= 4) add(m[1] + { e: 'ie', o: 'uo', ö: 'yö' }[m[2]]);
    }
    return out;
  }

  // --- pipeline ------------------------------------------------------------
  function addCand(map, term, reasons) {
    if (!term || term.length < 2) return;
    const prev = map.get(term);
    if (!prev || prev.length > reasons.length) map.set(term, reasons);
  }

  function stripRules(map, ruleList, base, reasons, opts = {}) {
    for (const r of ruleList) {
      if (!base.endsWith(r.suffix)) continue;
      const stem = base.slice(0, -r.suffix.length);
      if (stem.length < (opts.minStem || 2)) continue;
      const rs = [...reasons, r.reason];
      for (const extra of r.stems || ['']) {
        addCand(map, stem + extra, rs);
        if (opts.onStem) opts.onStem(stem + extra, rs, r);
      }
    }
  }

  /**
   * Generate candidate dictionary forms for a (lower-cased) word.
   * @returns {Map<string, string[]>} term -> list of inflection reasons
   */
  /** Levels 1-2 only: strip clitics and possessive suffixes. */
  function stripAffixes(word) {
    word = word.toLowerCase();
    // Level 1: clitics (up to two, e.g. -kohan)
    const l1 = new Map([[word, []]]);
    for (let pass = 0; pass < 2; pass++) {
      for (const [base, rs] of [...l1]) stripRules(l1, CLITICS, base, rs, { minStem: 2 });
    }

    // Level 2: possessive suffixes
    const l2 = new Map(l1);
    for (const [base, rs] of l1) {
      const restore = (stem, reason) => {
        const r2 = [...rs, reason];
        addCand(l2, stem, r2);
        addCand(l2, stem + 'n', r2); // illative / genitive -n absorbed by the suffix
        if (stem.endsWith('kse')) addCand(l2, stem.slice(0, -1) + 'i', r2);
      };
      for (const r of POSSESSIVES) {
        if (base.endsWith(r.suffix) && base.length - r.suffix.length >= 2) restore(base.slice(0, -r.suffix.length), r.reason);
      }
      const m = /([aeiouyäö])\1n$/.exec(base); // talossaan -> talossa
      if (m && base.length > 4) restore(base.slice(0, -2), '3rd person possessive');
      const m2 = /([aeiouyäö])en$/.exec(base); // huoneeseen-sa style -en
      if (m2 && base.length > 4) restore(base.slice(0, -2), '3rd person possessive');
    }
    return l2;
  }

  function deinflect(word) {
    const l2 = stripAffixes(word);

    // Level 3: inflectional endings -> stems
    const stems = new Map(l2);
    for (const [base, rs] of l2) {
      stripRules(stems, NOMINAL, base, rs, {
        onStem(stem, r2, rule) {
          // plural marker -i-/-j- (talo-i-ssa, talo-j-en)
          if (stem.length > 2 && (stem.endsWith('i') || stem.endsWith('j'))) {
            const pl = rule.plural ? r2 : [...r2.slice(0, -1), r2[r2.length - 1] + ' plural'];
            addCand(stems, stem.slice(0, -1), pl);
          }
        },
      });
      // illative: talo-on, maa-han
      let m = /([aeiouyäö])\1n$/.exec(base);
      if (m && base.length > 3) {
        const stem = base.slice(0, -2);
        addCand(stems, stem, [...rs, 'illative']);
        if (stem.length > 2 && stem.endsWith('i')) addCand(stems, stem.slice(0, -1), [...rs, 'illative plural']);
      }
      m = /([aeiouyäö])h\1n$/.exec(base);
      if (m && base.length > 4) {
        const stem = base.slice(0, -3);
        addCand(stems, stem, [...rs, 'illative']);
        if (stem.length > 2 && stem.endsWith('i')) addCand(stems, stem.slice(0, -1), [...rs, 'illative plural']);
      }
      stripRules(stems, VERBAL, base, rs);
      // 3rd person sg. present: vowel lengthening (puhuu -> puhu)
      m = /([aeiouyäö])\1$/.exec(base);
      if (m && base.length > 3) addCand(stems, base.slice(0, -1), [...rs, '3rd person sg.']);
    }

    // Level 4/5: rebuild dictionary forms and undo consonant gradation
    const out = new Map();
    for (const [stem, rs] of stems) {
      for (const lemma of reconstruct(stem)) {
        addCand(out, lemma, rs);
        for (const g of gradationVariants(lemma)) addCand(out, g, rs);
      }
      for (const g of gradationVariants(stem)) {
        for (const lemma of reconstruct(g)) addCand(out, lemma, rs);
      }
    }
    for (const [k, v] of stems) addCand(out, k, v);
    return out;
  }

  /** Candidates that pass `has(term)`, fewest reasons first. */
  function lookupCandidates(word, has) {
    const res = [];
    for (const [term, reasons] of deinflect(word)) if (has(term)) res.push({ term, reasons });
    res.sort((a, b) => a.reasons.length - b.reasons.length || b.term.length - a.term.length);
    return res;
  }

  /**
   * Light analysis for a non-final compound member, which is usually in the
   * nominative (talo-), genitive (kirkon-), or a compounding stem
   * (ihmis- < ihminen, suur- < suuri).
   */
  function compoundMemberCandidates(seg) {
    const out = new Map();
    addCand(out, seg, []);
    addCand(out, seg + '-', ['compounding form']);
    if (seg.endsWith('s')) addCand(out, seg.slice(0, -1) + 'nen', ['compounding form']);
    if (!isVowel(seg[seg.length - 1])) { addCand(out, seg + 'i', ['compounding form']); addCand(out, seg + 'e', ['compounding form']); }
    if (seg.endsWith('n') && seg.length > 3) {
      const stem = seg.slice(0, -1);
      const rs = ['genitive'];
      const stems = [stem];
      if (stem.endsWith('e') && stem.length > 3) stems.push(stem.slice(0, -1));
      if ((stem.endsWith('i') || stem.endsWith('j')) && stem.length > 3) stems.push(stem.slice(0, -1));
      for (const st of stems) {
        for (const lemma of reconstruct(st)) {
          addCand(out, lemma, rs);
          for (const g of gradationVariants(lemma)) addCand(out, g, rs);
        }
        for (const g of gradationVariants(st)) for (const lemma of reconstruct(g)) addCand(out, lemma, rs);
      }
      if (seg.endsWith('ten') || seg.endsWith('den')) addCand(out, seg.slice(0, -3), ['genitive plural']);
    }
    return out;
  }

  const api = { deinflect, stripAffixes, lookupCandidates, compoundMemberCandidates, gradationVariants, reconstruct, isVowel };
  root.FiDeinflect = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
