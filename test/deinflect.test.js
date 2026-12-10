const D = require('../background/deinflect.js');
const dict = new Set(`talo kissa koira kieli käsi vesi ihminen vastaus puhelin huone rikas kaunis kevät olut kauneus isompi iso maa puu tie työ katu jalka pöytä reikä luku
puhua tulla mennä purra nousta saada juoda syödä haluta avata pelätä tarvita vanheta ostaa ajatella juosta kansi varsi asema rautatie kirkko kello kirja auto ovi kuningas hammas tavoite kirves lapsi kauppa`.split(/\s+/));
const cases = {
  talossa:'talo', taloissa:'talo', kissoissa:'kissa', koirien:'koira', kielellä:'kieli', kädessä:'käsi', vedessä:'vesi', ihmisen:'ihminen', ihmistä:'ihminen',
  vastauksen:'vastaus', puhelimella:'puhelin', huoneessa:'huone', huoneeseen:'huone', rikkaassa:'rikas', kauniissa:'kaunis', keväällä:'kevät', oluen:'olut',
  kauneuden:'kauneus', isommassa:'isompi', maahan:'maa', maihin:'maa', puihin:'puu', teillä:'tie', töissä:'työ', kadulla:'katu', jalassa:'jalka', pöydällä:'pöytä',
  reiän:'reikä', luvun:'luku', puhun:'puhua', puhuu:'puhua', puhuin:'puhua', puhuisin:'puhua', puhutaan:'puhua', puhuttiin:'puhua', puhunut:'puhua', tulee:'tulla', tuli:'tulla', tullut:'tulla',
  menen:'mennä', mennyt:'mennä', nousen:'nousta', noussut:'nousta', saan:'saada', juon:'juoda', haluan:'haluta', halusin:'haluta', avaan:'avata', pelkään:'pelätä', tarvitsen:'tarvita', vanhenen:'vanheta',
  ostin:'ostaa', ajattelen:'ajatella', juoksen:'juosta', kannen:'kansi', varren:'varsi', talossani:'talo', talossaan:'talo', talonsa:'talo', talokin:'talo', talossakin:'talo', taloonsa:'talo', kuninkaan:'kuningas', hampaat:'hammas', tavoitteen:'tavoite',
  taloon:'talo', kirjoja:'kirja', kirjat:'kirja', kaupassa:'kauppa', autoon:'auto', ovesta:'ovi', puhuakseni:'puhua', puhumassa:'puhua', onkohan:null,
};
let fail = 0;
for (const [w, exp] of Object.entries(cases)) {
  if (!exp) continue;
  const r = D.lookupCandidates(w, (t) => dict.has(t));
  const ok = r.some((c) => c.term === exp);
  if (!ok) { fail++; console.log('FAIL', w, '->', exp, 'got', r.slice(0,4).map(c=>c.term)); }
  else if (r[0].term !== exp) console.log('rank', w, '->', r.slice(0,3).map(c => c.term + ' [' + c.reasons.join(', ') + ']').join(' | '));
}
console.log('candidates for rautatieasemalla:', D.deinflect('rautatieasemalla').size);
console.log(fail ? fail + ' failures' : 'all ok');
