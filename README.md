# Sanakaveri – Finnish popup dictionary for Firefox and Chrome

A Yomitan-style popup dictionary built specifically for Finnish:

- **Hover lookup.** Hold **Shift** (configurable) over any Finnish word to see its Wiktionary definitions, IPA and pronunciation audio.
- **Inflection analysis.** Shows the dictionary form of inflected words with the grammar spelled out, e.g. *talossanikin* → **talo** « inessive singular · 1st person sg. possessive · clitic -kin ». This uses the inflection tables in the Wiktionary dump plus a rule-based Finnish deinflector (cases, plurals, possessive suffixes, clitics, verb endings, consonant gradation).
- **Compound splitting.** When a word **isn't in the dictionary**, it's split into dictionary words, with a gloss for each part:
  *rautatieasemalla* → **rautatie** (railway) + **asema** (station), « adessive singular ».
  Genitive and compounding forms are understood (*kirkon*kello → kirkko + kello, *ihmis*oikeus → ihminen + oikeus), and the last part can be inflected. Click any part to look it up.
  For words that *are* in the dictionary, compound parts from the Wiktionary etymology are shown too.
- **Clickable grammar.** Every grammar term in the popup (cases, plural, possessive suffixes, clitics, tenses, moods, the passive, infinitives, participles, comparison) opens a side panel explaining what the form is, how it's formed and what it's used for, with examples. A link goes to the full lesson on [uusikielemme.fi](https://uusikielemme.fi/finnish-grammar).
- **Suffixes explained.** Derived words show what they're formed from, e.g. *liikkumattomuus* = liikkumaton + **-uus**. Click the suffix to see Wiktionary's explanation, with a link to uusikielemme.fi's page on that ending where one exists.
- **Spoken Finnish (puhekieli).** Casual spoken and texted forms are looked up under their standard word: *mä nään sut* → **minä**, **nähdä** (*näen*), **sinä**; *onks sulla* → **olla**, **sinä**; *punanen*, *kaupast*, *meijän*, *tiiäks*, *mennää*, *kakskyt*. The popup says « spoken Finnish for *kaupasta* », and clicking that opens a short overview of how puhekieli differs from written Finnish. It can be turned off in the settings.
- **Word frequency.** A **frequency: 268** box next to the word shows how common it is (1 = most common). It's counted by dictionary form: every inflected form in the Kotus [Parole corpus frequency list](https://kaino.kotus.fi/sanat/taajuuslista/parole.php) (17.6 million words) is added to its lemma, so *talo* includes *talossa*, *talot*, *talossani* and so on. Rebuild with `node tools/build-freq.js parole_frek_3.txt`. The Kotus list, and so `dict/freq.txt`, is licensed under the [EUPL v1.1](http://ec.europa.eu/idabc/en/document/7774.html) (text in `dict/freq-LICENSE-EUPL-1.1.txt`).
- **Multi-word expressions**, such as *pidän kiinni* → **pitää kiinni**.
- **Anki integration** through AnkiConnect: a ＋ button on every result (compounds included), a ✓ for words already in your deck (click it to open them in Anki's browser), configurable field templates, the sentence from the page, cloze fields and Wiktionary audio.
- **Search page** (Alt+Shift+D) with a reading area where you can paste text and hover it.
- **Firefox for Android:** tap a word to look it up. The popup keeps a readable size when the page is zoomed, and grammar panels open on top of it. For Anki on a phone, use AnkiDroid with the *AnkiConnect Android* app.

## 1. Install the extension

**Firefox, for testing (until Firefox restarts):** open `about:debugging#/runtime/this-firefox`, click
**Load Temporary Add-on…** and choose `dist/sanakaveri-firefox-<version>.xpi` (or `manifest.json` in this folder).

**Chrome / Edge, for testing:** unzip `dist/sanakaveri-chrome-<version>.zip` into a folder, open `chrome://extensions`,
turn on **Developer mode**, click **Load unpacked** and choose that folder.

**Publishing:** see [`store/LISTING.md`](store/LISTING.md) for step-by-step store submission, with all the listing
texts, permission justifications and reviewer notes ready to paste. Screenshots are in `store/screenshots/`.

### Building the packages
```
node tools/package.js
```
This creates, in `dist/`:
- `sanakaveri-firefox-<version>.xpi`: Firefox (Manifest V2; uses `manifest.json` as is)
- `sanakaveri-chrome-<version>.zip`: Chrome and Edge (Manifest V3; the manifest is generated from `manifest.json`)
- `sanakaveri-source-<version>.zip`: the source without the generated dictionary, for reviewers or GitHub

The same code runs in both browsers. `common/compat.js` provides Firefox's `browser` API on top of Chrome's
`chrome` API. In Chrome the background runs as a service worker (`background/sw.js`) and plays audio through an
offscreen page (`offscreen/`).

## 2. Dictionary: built in, nothing to import

The extension ships with the complete Finnish section of English Wiktionary, pre-processed from
[kaikki.org](https://kaikki.org/dictionary/Finnish/). It works the moment it's installed. At startup it loads only the
word list; definitions and inflection tables are stored as small files inside the extension and read
on demand, so there's no import step and no waiting.

**Optional:** to use a different dump (a newer one, or the Finnish-Wiktionary extract with Finnish glosses),
import it under Settings → Dictionary. It replaces the built-in data until you click
*Remove imported dictionary*. Note that importing the full 4.7 GB kaikki file in the browser is slow.

**Rebuilding the built-in data** (e.g. after a new kaikki.org release):
```
curl -O https://kaikki.org/dictionary/Finnish/kaikki.org-dictionary-Finnish.jsonl
node --max-old-space-size=8000 tools/build-dict.js kaikki.org-dictionary-Finnish.jsonl
```
This regenerates `dict/`. Possessive forms (*taloni, talosi…*) are left out of the form index on purpose,
because the analyser strips possessive suffixes itself. That keeps the extension small.

Grammar explanations in the side panel are written for this extension; the full lessons belong to and are linked
to [Uusi kielemme](https://uusikielemme.fi). Dictionary data: Wiktionary contributors, licensed [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/),
extracted with [wiktextract](https://github.com/tatuylonen/wiktextract).

## 3. Set up Anki (optional)

1. In Anki, install **AnkiConnect** (Tools → Add-ons → Get Add-ons → code `2055492159`) and restart Anki.
2. In Sanakaveri's Settings → Anki, tick **Enable**, then click **Connect to Anki**. The first time, Anki asks whether to allow the extension. Click **Yes**.
3. Pick a deck and note type. Fields are pre-filled from their names; you can edit them with these markers:

| Marker | Value |
|---|---|
| `{expression}` | dictionary form (for unknown compounds, the compound's base form, e.g. *rautatieasema*) |
| `{scanned}` | the word exactly as on the page |
| `{glossary}` / `{glossary-brief}` / `{glossary-first}` | definitions (HTML list / first three / first one) |
| `{pos}`, `{ipa}`, `{etymology}`, `{examples}` | from Wiktionary |
| `{audio}` | Wiktionary pronunciation, downloaded into Anki |
| `{inflection}` | e.g. *inessive plural · 1st person sg. possessive* |
| `{compound}` / `{compound-plain}` | *talo (house) + ovi (door)* / *talo + ovi* |
| `{sentence}` / `{sentence-plain}` | the sentence from the page (word in bold / plain) |
| `{cloze-prefix}` `{cloze-body}` `{cloze-suffix}` | for cloze cards: `{cloze-prefix}{{c1::{cloze-body}}}{cloze-suffix}` |
| `{url}`, `{title}` | the page |

## Usage tips
- Press **Esc** or click elsewhere to close the popup. Click blue words in the popup to look them up, and use ← to go back.
- The toolbar button turns scanning on or off (or press Alt+Shift+S).
- Results marked **guessed** come from the rule-based analyser rather than the inflection tables, so check them.
- **Google Docs** works too: Docs normally draws text as an image, so Sanakaveri asks Docs to also include the text invisibly (the same accessibility mode other popup dictionaries use). Reload open Docs tabs after installing. In Docs, hold the key while *moving* the mouse. You can turn this off in the settings (Scanning → Work in Google Docs).

## Files
```
manifest.json          Firefox manifest (MV2); the Chrome MV3 manifest is generated from it by tools/package.js
dict/                  built-in dictionary (generated by tools/build-dict.js)
tools/                 build-dict.js (dictionary), build-freq.js (word frequency) and package.js (store packages)
common/compat.js       Firefox/Chrome API compatibility
offscreen/             Chrome only: plays pronunciation audio
store/                 store listing texts, reviewer notes, screenshots
LICENSE, PRIVACY.md    MIT (code) + CC BY-SA 4.0 (dictionary data) + EUPL 1.1 (frequency data); privacy policy
background/            dictionary loading, deinflector, spoken-Finnish rules, compound splitter, AnkiConnect, message router
content/               page scanner + popup renderer (closed shadow DOM, so page CSS can't interfere)
options/               settings page + streaming importer
search/  popup/        search page, toolbar popup
test/                  dev-only tests, demo page and a sample dictionary (not included in the packages)
```

Run the logic tests with `node test/deinflect.test.js` and `node test/compound.test.js`.
