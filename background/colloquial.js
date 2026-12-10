/*
 * Spoken Finnish (puhekieli) -> standard Finnish (yleiskieli).
 *
 * FiColloquial.variants(word) returns standard-language spellings that a spoken
 * form may stand for: "punasta" -> "punaista", "kaupast" -> "kaupasta",
 * "meijän" -> "meidän", "nään" -> "näen". Nothing here checks the dictionary;
 * the lookup keeps only the variants it can find.
 *
 * Two sources:
 *  - a word list for pronouns, numerals, particles and common irregular verbs;
 *  - sound rules (shortened endings, -nen for -inen, long vowels for -ea/-oa,
 *    dropped final -n, -ij- for -id-, tt for ts, ...), applied at most twice.
 */
(function (root) {
  'use strict';
  const VOW = 'aeiouyäö';
  const isV = (c) => VOW.includes(c);
  const back = (w) => /[aou]/.test(w);
  /** Pick a/ä, o/ö, u/y to match the word's vowel harmony. */
  const harm = (w, s) => (back(w) ? s : s.replace(/[aou]/g, (c) => ({ a: 'ä', o: 'ö', u: 'y' })[c]));

  // spoken -> standard (several when ambiguous)
  const WORDS = {
    mä: ['minä'], mää: ['minä'], mie: ['minä'], sä: ['sinä'], sää: ['sinä'], sie: ['sinä'],
    hää: ['hän'], se: ['se', 'hän'], ne: ['ne', 'he'], niitten: ['niiden', 'heidän'],
    mut: ['mutta', 'minut'], sut: ['sinut'], mun: ['minun', 'minut'], sun: ['sinun', 'sinut'],
    tää: ['tämä'], toi: ['tuo'], nää: ['nämä', 'näe'], noi: ['nuo'], tuo: ['tuo'],
    tän: ['tämän'], ton: ['tuon'], näit: ['näitä'], noit: ['noita'],
    kaks: ['kaksi'], yks: ['yksi'], viis: ['viisi'], kuus: ['kuusi'], seittemän: ['seitsemän'], kaheksan: ['kahdeksan'],
    yheksän: ['yhdeksän'], kymmene: ['kymmenen'], kakstoist: ['kaksitoista'], yheksänkyt: ['yhdeksänkymmentä'],
    meil: ['meillä'], teil: ['teillä'], heil: ['heillä'], niil: ['niillä'], meilt: ['meiltä'], teilt: ['teiltä'], niilt: ['niiltä'],
    kakskyt: ['kaksikymmentä'], kolkyt: ['kolmekymmentä'], nelkyt: ['neljäkymmentä'], viiskyt: ['viisikymmentä'],
    vähä: ['vähän'], paljo: ['paljon'], enemmä: ['enemmän'], ainaki: ['ainakin'], kans: ['kanssa'], niinku: ['niin kuin'], niiku: ['niin kuin'], ku: ['kun', 'kuin'], et: ['että'], vaik: ['vaikka'],
    sit: ['sitten'], sillon: ['silloin'], tällon: ['tällöin'], kato: ['katso'], kattoo: ['katsoa', 'katsoo'], nii: ['niin'], kyl: ['kyllä'],
    ainii: ['ai niin'], ees: ['edes'], viel: ['vielä'], sillee: ['silleen', 'sillä lailla'], tällee: ['tälleen', 'tällä lailla'],
    miks: ['miksi'], mis: ['missä'], mist: ['mistä'], mihi: ['mihin'], siel: ['siellä'], sielt: ['sieltä'],
    tääl: ['täällä'], täält: ['täältä'], tual: ['tuolla'], tuol: ['tuolla'], jotai: ['jotain'], jotaa: ['jotain'],
    mitää: ['mitään'], mikää: ['mikään'], kukaa: ['kukaan'], missää: ['missään'], koskaa: ['koskaan'],
    oon: ['olen'], oot: ['olet'], ootte: ['olette'], ollaa: ['ollaan'], ollu: ['ollut'],
    tuu: ['tule', 'tulee'], tuun: ['tulen'], tuut: ['tulet'], tuutte: ['tulette'], tullaa: ['tullaan'], tullu: ['tullut'],
    meen: ['menen'], meet: ['menet'], meette: ['menette'], mennää: ['mennään'], menny: ['mennyt'],
    paan: ['panen'], paat: ['panet'], nään: ['näen', 'nähdään'], näät: ['näet'],
    tiiän: ['tiedän'], tiiät: ['tiedät'], tiiä: ['tiedä'], tiietään: ['tiedetään'],
    syyä: ['syödä'], juua: ['juoda'], viiä: ['viedä'], tuua: ['tuoda'], käyä: ['käydä'], lyyä: ['lyödä'],
    syyään: ['syödään'], juuaan: ['juodaan'], käyään: ['käydään'],
    pitää: ['pitää'], pitäis: ['pitäisi'], ois: ['olisi'], vois: ['voisi'],
  };

  // 1st/2nd person singular pronoun stems: mulla, mul, sulle, multa, mua, sua ...
  const PRON = { mu: 'minu', su: 'sinu' };
  // demonstrative tuo: tossa, tos, tolla, tol, tost, tota, tonne, tohon
  const DEMO_ENDINGS = { ssa: 'ssa', s: 'ssa', sta: 'sta', st: 'sta', lla: 'lla', l: 'lla', lta: 'lta', lt: 'lta', lle: 'lle', ta: 'ta', nne: 'nne', hon: 'hon', ho: 'hon', n: 'n', ks: 'ksi', ksi: 'ksi' };
  const PRON_ENDINGS = { n: 'n', a: 'a', lla: 'lla', l: 'lla', lle: 'lle', lta: 'lta', lt: 'lta', ssa: 'ssa', s: 'ssa', sta: 'sta', st: 'sta', ks: 'ksi', t: 't', hun: 'un' };
  const LONG = { ee: ['ea', 'eä'], oo: ['oa'], öö: ['öä'], uu: ['ua'], yy: ['yä'], ii: ['ia', 'iä'] }; // [back, front]

  /** Known spoken words: the word list plus pronoun forms (mulla, sulle, tossa ...). */
  function listed(w) {
    const out = [...(WORDS[w] || [])];
    for (const [sp, std] of Object.entries(PRON)) {
      if (w.startsWith(sp) && PRON_ENDINGS[w.slice(2)]) out.push(std + PRON_ENDINGS[w.slice(2)].replace(/^un$/, 'hun'));
    }
    if (w.startsWith('to') && DEMO_ENDINGS[w.slice(2)]) out.push('tuo' + DEMO_ENDINGS[w.slice(2)]);
    return out;
  }

  /** One step of spoken -> standard changes. */
  function step(w) {
    const out = [];
    let weak = false;
    const add = (s) => { if (s && s !== w && s.length >= 2) out.push({ form: s, weak }); };
    listed(w).forEach(add);

    weak = true;
    // clitics: onks -> onko, tuutsä -> tuut, mullaki -> mullakin
    let m;
    if ((m = /^(.{2,}?)kse?$/.exec(w))) { add(m[1]); add(m[1] + harm(m[1], 'ko')); }
    if ((m = /^(.{2,}[^aeiouyäö])sää?$/.exec(w))) add(m[1]);
    if ((m = /^(.{2,}?)k(?:sä|sää)$/.exec(w))) { add(m[1]); add(m[1] + harm(m[1], 'ko')); } // tuuksä -> tuu(ko) sä
    if ((m = /^(.{2,})ki$/.exec(w))) { add(m[1] + 'kin'); add(m[1]); }
    if ((m = /^(.{2,})kyt$/.exec(w))) for (const n of WORDS[m[1]] || [m[1]]) add(n + 'kymmentä');

    weak = false;
    // -nen for -inen: punanen, punasta, suomalanen, tämmösiä
    if ((m = /^(.*[aeouyäö])(nen|s(?:en|et|ta|tä|t|ia|iä|ii|iin|ille|illa|illä|issa|issä|ista|istä|elle|ella|ellä|essa|essä|esta|estä|eksi|ilta|iltä|eltä|elta)?)$/.exec(w)) && m[1].length >= 3) {
      add(m[1] + 'i' + m[2]);
    }

    // long vowel for vowel + a/ä: isoo -> isoa, kauheesti -> kauheasti, lapsii -> lapsia
    const re = /(?<=[^aeiouyäö])(ee|oo|öö|uu|yy|ii)/g;
    let last = null;
    while ((m = re.exec(w))) last = m;
    if (last && last.index >= 1) {
      const rest = w.slice(0, last.index) + w.slice(last.index + 2);
      const opts = LONG[last[0]];
      const r = opts.length > 1 ? opts[back(rest) ? 0 : 1] : opts[0];
      add(w.slice(0, last.index) + r + w.slice(last.index + 2));
    }

    weak = true;
    // dropped final -n: mennää, vähä, paljo, ainaki, sanottii
    if (isV(w[w.length - 1])) add(w + 'n');
    // past participle -nut/-nyt: ollu -> ollut, nähny -> nähnyt
    if (/.n[uy]$/.test(w)) add(w + 't');
    // conditional -is: menis -> menisi
    if (/[^aeiouyäö]is$/.test(w)) add(w + 'i');
    // plural partitive -oi: kirjoi -> kirjoja
    if ((m = /^(.*[^aeiouyäö])([oö])i$/.exec(w))) add(m[1] + m[2] + harm(w, 'ja'));
    // shortened endings: talos(sa), kaupast(a), autol(la), kavereit(a)
    if ((m = /^(.+[aeiouyäö])s$/.exec(w))) add(m[1] + 's' + harm(w, 'sa'));
    if (/.{2,}st$/.test(w) || /.{2,}lt$/.test(w)) add(w + harm(w, 'a'));
    if ((m = /^(.+[aeiouyäö])l$/.exec(w))) add(m[1] + 'l' + harm(w, 'la'));
    if (/.{3,}it$/.test(w)) add(w + harm(w, 'a'));

    weak = false;
    // -ij- for -id-: meijän -> meidän; tiiän -> tiedän
    if (w.includes('ij')) add(w.replace(/ij/g, 'id'));
    if ((m = /ii([aä])/.exec(w)) && m.index > 0) add(w.slice(0, m.index) + 'ied' + w.slice(m.index + 2));
    // dropped d after h: tehä -> tehdä, nähään -> nähdään
    if ((m = /([aeiouyäö])h([aeiouyäö])/.exec(w))) add(w.slice(0, m.index + 2) + 'd' + w.slice(m.index + 2));
    weak = true;
    // tt for ts: kattoo -> katsoo, mettä -> metsä
    for (let i = w.indexOf('tt'); i >= 0; i = w.indexOf('tt', i + 1)) add(w.slice(0, i) + 'ts' + w.slice(i + 2));
    return out;
  }

  /**
   * Standard-language candidates for a (possibly) spoken word.
   * `weak` marks variants made with rules that also fit many standard words
   * (dropped -n, shortened case endings, clitics, tt for ts).
   * @returns {Array<{form:string, listed:boolean, weak:boolean, depth:number}>}
   */
  function variants(word, opts = {}) {
    const w = String(word || '').toLowerCase();
    const max = opts.max || 40;
    const seen = new Map();
    const known = listed(w);
    let frontier = [{ form: w, weak: false }];
    for (let depth = 1; depth <= 2 && seen.size < max; depth++) {
      const next = [];
      for (const f of frontier) {
        for (const { form: v, weak } of step(f.form)) {
          if (v === w || seen.has(v)) continue;
          const item = { form: v, listed: depth === 1 && known.includes(v), weak: weak || f.weak, depth };
          seen.set(v, item);
          next.push(item);
          if (seen.size >= max) break;
        }
      }
      frontier = next;
    }
    return [...seen.values()];
  }

  const api = { variants, listed };
  root.FiColloquial = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof self !== 'undefined' ? self : this);
