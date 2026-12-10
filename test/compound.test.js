require('../background/deinflect.js');
const C = require('../background/compound.js');
const dict = new Set(`talo ovi rauta tie rautatie asema kirkko kello ihminen oikeus linja auto kauppa keskus kaupunki suuri suur- koulu opettaja lapsi kirja kirjasto hylly maa ilma laiva kenttä työ paikka sana kirja juna lippu ja on se ne ei olla asua kone hammas lääkäri`.split(/\s+/));
const has = (t) => dict.has(t);
for (const w of ['rautatieasemalla','kirkonkello','ihmisoikeuksia','linja-autossa','kauppakeskuksessa','suurkaupungissa','koulunopettajan','kirjastohyllyyn','lentokenttä','työpaikkoja','junalippu','hammaslääkärille','ilmalaivassa']) {
  const r = C.split(w, { has });
  console.log(w.padEnd(20), r.length ? r.map(x => x.lemma + ' = ' + x.parts.map(p => p.surface + (p.lemma!==p.surface?'→'+p.lemma:'')).join(' + ') + ` (${x.score})`).join('  ||  ') : '(none)');
}
