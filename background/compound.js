/*
 * Finnish compound word splitter.
 *
 * Finds the best ways to cut a word into dictionary words, e.g.
 *   rautatieasemalla -> rautatie + asema(lla)
 *   kirkonkello      -> kirkko(n, genitive) + kello
 *   ihmisoikeus      -> ihminen (ihmis-) + oikeus
 *
 * Non-final members may be in nominative, genitive or a compounding stem;
 * the final member may be inflected (it carries the case ending of the word).
 * Exposed as globalThis.FiCompound.
 */
(function (root) {
  'use strict';
  const SHORT_OK = new Set(['yö', 'uu']);
  const D = root.FiDeinflect || (typeof require !== 'undefined' ? require('./deinflect.js') : null);

  /**
   * @param {string} word
   * @param {object} opts
   * @param {(t:string)=>boolean} opts.has      headword existence test (lower-case)
   * @param {(t:string)=>Array<{l:string,t:string}>} [opts.formsOf] exact inflected-form index
   * @param {number} [opts.topK]
   * @returns {Array<{score:number, lemma:string, parts:Array<{surface,lemma,reasons,how}>}>}
   */
  function split(word, opts) {
    const w = word.toLowerCase();
    const has = opts.has;
    const formsOf = opts.formsOf || (() => []);
    const topK = opts.topK || 3;
    const n = w.length;
    if (n < 4) return [];

    const finalMemo = new Map();
    const memberMemo = new Map();

    function memberOption(seg) {
      if (memberMemo.has(seg)) return memberMemo.get(seg);
      let best = null;
      if (has(seg)) best = { lemma: seg, reasons: [], cost: 0, how: 'word' };
      if (!best) {
        for (const f of formsOf(seg)) {
          if (/genitive|nominative/.test(f.t) && has(f.l)) { best = { lemma: f.l, reasons: [f.t], cost: 2, how: 'form' }; break; }
        }
      }
      if (!best) {
        for (const [term, reasons] of D.compoundMemberCandidates(seg)) {
          if (term === seg || !has(term)) continue;
          const c = { lemma: term, reasons, cost: 3, how: 'stem', lcp: commonPrefix(seg, term) };
          if (!best || c.lcp > best.lcp || (c.lcp === best.lcp && term.length > best.lemma.length)) best = c;
        }
      }
      memberMemo.set(seg, best);
      return best;
    }

    function finalOption(seg) {
      if (finalMemo.has(seg)) return finalMemo.get(seg);
      let best = null;
      if (has(seg)) best = { lemma: seg, reasons: [], cost: 0, how: 'word' };
      if (!best) {
        for (const f of formsOf(seg)) {
          if (has(f.l)) { best = { lemma: f.l, reasons: [f.t], cost: 1, how: 'form' }; break; }
        }
      }
      if (!best && seg.length >= 3) {
        const c = D.lookupCandidates(seg, has)[0];
        if (c) best = { lemma: c.term, reasons: c.reasons, cost: 2 + c.reasons.length, how: 'rule' };
      }
      finalMemo.set(seg, best);
      return best;
    }

    function partScore(seg, opt) {
      const len = seg.length;
      let s = len * len - opt.cost * 2 - 4;
      if (len <= 2) s -= 14;
      else if (len === 3) s -= 3;
      return s;
    }

    const memo = new Map();
    // best segmentations of w[i:]
    function best(i) {
      if (i === n) return [{ score: 0, parts: [] }];
      if (memo.has(i)) return memo.get(i);
      const results = [];
      for (let j = i + 2; j <= n; j++) {
        const seg = w.slice(i, j);
        if (seg.includes('-')) break;
        // two-letter members are nearly always abbreviations or noise (ti, to, rs);
        // yö ("night", yöjuna) is the common exception
        if (seg.length < 3 && !SHORT_OK.has(seg)) continue;
        const isFinal = j === n;
        let next = j;
        if (!isFinal && w[j] === '-') next = j + 1;
        const atEnd = next === n;
        // the very first segment must not be the whole word
        if (i === 0 && atEnd) continue;
        const opt = atEnd ? finalOption(seg) : memberOption(seg);
        if (!opt) continue;
        const ps = partScore(seg, opt);
        for (const rest of best(next)) {
          results.push({ score: ps + rest.score, parts: [{ surface: seg, ...opt }, ...rest.parts] });
        }
      }
      results.sort((a, b) => b.score - a.score);
      const top = results.slice(0, topK + 2);
      memo.set(i, top);
      return top;
    }

    const seen = new Set();
    const out = [];
    for (const r of best(0)) {
      if (r.parts.length < 2 || r.parts.length > 6) continue;
      const key = r.parts.map((p) => p.lemma).join('+');
      if (seen.has(key)) continue;
      if (out.length && r.score < out[0].score * 0.6) break; // hide far-fetched alternatives
      seen.add(key);
      const last = r.parts[r.parts.length - 1];
      // dictionary form of the whole compound: members as written + base form of the head
      const lemma = r.parts.slice(0, -1).map((p) => p.surface).join('') + last.lemma;
      out.push({ score: r.score, lemma: w.includes('-') ? hyphenate(w, r.parts, last) : lemma, parts: r.parts });
      if (out.length >= topK) break;
    }
    return out;
  }

  function commonPrefix(a, b) {
    let i = 0;
    while (i < a.length && i < b.length && a[i] === b[i]) i++;
    return i;
  }

  function hyphenate(w, parts, last) {
    // keep original hyphens: rebuild from the surfaces
    let pos = 0, out = '';
    for (const p of parts) {
      const idx = w.indexOf(p.surface, pos);
      out += w.slice(pos, idx) + (p === last ? p.lemma : p.surface);
      pos = idx + p.surface.length;
    }
    return out;
  }

  const api = { split };
  root.FiCompound = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
