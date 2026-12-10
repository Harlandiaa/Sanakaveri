"""Writes test/sample-fi.jsonl: a tiny dictionary in kaikki.org / wiktextract format."""
import json, pathlib
W = 'https://upload.wikimedia.org/wikipedia/commons/x/xx/'
def forms(pairs):
    out = [{"form": "no-table-tags", "source": "declension", "tags": ["table-tags"]},
           {"form": "kotus", "source": "declension", "tags": ["inflection-template"]}]
    for f, tags in pairs:
        out.append({"form": f, "source": "declension", "tags": tags.split()})
    return out
def noun(word, glosses, fs=(), ipa=None, audio=False, etym=None, comp=None, ex=None, pos="noun"):
    e = {"word": word, "lang": "Finnish", "lang_code": "fi", "pos": pos,
         "senses": [{"glosses": [g], "raw_glosses": [g]} for g in glosses]}
    if ex: e["senses"][0]["examples"] = [{"text": ex[0], "english": ex[1], "type": "example"}]
    if fs: e["forms"] = forms(fs)
    if ipa: e["sounds"] = [{"ipa": ipa}] + ([{"audio": f"Fi-{word}.ogg", "ogg_url": W + f"Fi-{word}.ogg", "mp3_url": W + f"Fi-{word}.ogg.mp3"}] if audio else [])
    if etym: e["etymology_text"] = etym
    if comp: e["etymology_templates"] = [{"name": "compound", "args": {"1": "fi", **{str(i + 2): c for i, c in enumerate(comp)}}, "expansion": " + ".join(comp)}]
    return e
E = [
  noun("talo", ["house", "household"], [("talot","nominative plural"),("talon","genitive singular"),("talossa","inessive singular"),("taloissa","inessive plural"),("taloon","illative singular"),("talosta","elative singular")], "/ˈtɑlo/", True, "From Proto-Finnic *talo.", ex=("Talo on punainen.", "The house is red.")),
  noun("ovi", ["door"], [("oven","genitive singular"),("ovesta","elative singular"),("ovet","nominative plural")], "/ˈoʋi/"),
  noun("käsi", ["hand", "arm"], [("käden","genitive singular"),("kädessä","inessive singular"),("kättä","partitive singular")], "/ˈkæsi/"),
  noun("rauta", ["iron"], [("raudan","genitive singular")]),
  noun("tie", ["road, way"], [("tien","genitive singular"),("teillä","adessive plural")]),
  noun("rautatie", ["railway"], [("rautatien","genitive singular"),("rautatiellä","adessive singular")], comp=["rauta","tie"]),
  noun("asema", ["station", "position"], [("aseman","genitive singular"),("asemalla","adessive singular"),("asemalle","allative singular")], "/ˈɑsemɑ/"),
  noun("kirkko", ["church"], [("kirkon","genitive singular"),("kirkossa","inessive singular")]),
  noun("kello", ["clock", "bell"], [("kellon","genitive singular")]),
  noun("ihminen", ["human being, person"], [("ihmisen","genitive singular"),("ihmistä","partitive singular"),("ihmiset","nominative plural")]),
  noun("oikeus", ["right", "court of law", "justice"], [("oikeuden","genitive singular"),("oikeuksia","partitive plural")]),
  noun("kirjasto", ["library"], [("kirjaston","genitive singular"),("kirjastossa","inessive singular")], comp=["kirja","-sto"]),
  noun("kirja", ["book"], [("kirjan","genitive singular"),("kirjoja","partitive plural")]),
  noun("hylly", ["shelf"], [("hyllyn","genitive singular"),("hyllyistä","elative plural"),("hyllyyn","illative singular")]),
  noun("juna", ["train"], [("junan","genitive singular")]),
  noun("matka", ["journey, trip", "distance"], [("matkan","genitive singular"),("matkalla","adessive singular")]),
  noun("kauppa", ["shop, store", "trade"], [("kaupan","genitive singular"),("kaupassa","inessive singular")]),
  noun("keskus", ["centre, center"], [("keskuksen","genitive singular"),("keskuksessa","inessive singular")]),
  noun("tuli", ["fire"], [("tulen","genitive singular"),("tulessa","inessive singular")]),
  noun("ja", ["and"], pos="conj"),
  noun("kiinni", ["closed, shut", "attached, fastened"], pos="adv"),
  noun("puhua", ["to speak, talk"], [("puhun","first-person singular present indicative"),("puhuu","third-person singular present indicative"),("puhuin","first-person singular past indicative"),("puhuttiin","passive past indicative")], "/ˈpuhuɑˣ/", pos="verb"),
  noun("tulla", ["to come", "to become"], [("tulen","first-person singular present indicative"),("tuli","third-person singular past indicative"),("tullut","past active participle")], pos="verb"),
  noun("istua", ["to sit"], [("istun","first-person singular present indicative"),("istuimme","first-person plural past indicative")], pos="verb"),
  noun("jutella", ["to chat"], [("juttelen","first-person singular present indicative"),("juttelimme","first-person plural past indicative")], pos="verb"),
  noun("pitää", ["to hold", "to like (+ elative)", "to keep"], [("pidän","first-person singular present indicative"),("piti","third-person singular past indicative")], pos="verb"),
  noun("pitää kiinni", ["to hold on to (+ elative)"], pos="verb"),
  {"word": "talossa", "lang": "Finnish", "lang_code": "fi", "pos": "noun", "senses": [{"glosses": ["inessive singular of talo"], "tags": ["form-of", "inessive", "singular"], "form_of": [{"word": "talo"}]}]},
  {"word": "house", "lang": "English", "lang_code": "en", "pos": "noun", "senses": [{"glosses": ["a building"]}]},
]
p = pathlib.Path(__file__).with_name('sample-fi.jsonl')
p.write_text('\n'.join(json.dumps(e, ensure_ascii=False) for e in E) + '\n')
print('wrote', p, len(E), 'entries')
