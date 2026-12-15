# Store submission kit

Everything to copy and paste when submitting Sanakaveri. Files to upload:

| Store | Upload | Images (from `sanakaveri-store-assets-<version>.zip`) |
|---|---|---|
| Firefox (addons.mozilla.org) | `dist/sanakaveri-firefox-<version>.xpi` | `firefox/screenshots/`, in numbered order (the `extra-` phone shots are optional) |
| Chrome Web Store | `dist/sanakaveri-chrome-<version>.zip` | `chrome/screenshots/`, `chrome/small-promo-tile-440x280.png`, `chrome/marquee-promo-tile-1400x560.png`, store icon `chrome/store-icon-128.png` |

Rebuild both after any change with `node tools/package.js`. **Bump `version` in `manifest.json` first**:
stores reject an upload whose version number they've already seen.

---

## Shared texts

**Name:** Sanakaveri – Finnish Popup Dictionary

**Short summary** (Firefox ≤ 250 characters; Chrome ≤ 132, so use the second line there)

> Hover over Finnish words to see their meaning, dictionary form and grammar. Breaks down compound words, explains cases and suffixes, and adds words to Anki in one click. Works offline.

> Hover Finnish words for meanings, grammar and compound breakdowns. Add words to Anki in one click. Works offline.

**Description**

> Sanakaveri ("word buddy") is a popup dictionary for people learning Finnish.
>
> Hold Shift and move your mouse over any Finnish word on a web page (on a phone, just tap the word). A popup shows:
>
> • the dictionary form, even for heavily inflected words: talossani → talo, « inessive singular · 1st person possessive »
> • meanings, pronunciation (IPA and audio) and example sentences from Wiktionary
> • a breakdown of long compound words that no dictionary lists: talvipyöräilijöille → talvi (winter) + pyöräilijä (cyclist)
> • how common each word is (frequency rank, counted by dictionary form)
> • spoken Finnish too: mä nään sut, onks sulla, kaupast and punanen are looked up as näen, onko, kaupasta and punainen
> • multi-word expressions such as pitää kiinni
>
> Learn the grammar as you read
> Click any grammar term (inessive, partitive, conditional, passive, …) and a side panel explains what it means, how it's formed and when it's used, with examples. Click a suffix like -uus or -ja to see what it does.
>
> Anki flashcards in one click
> With the free AnkiConnect add-on, the ＋ button creates a card with the word, its meaning, the sentence you found it in, and the pronunciation. You choose what goes in each field. Cloze cards are supported. A ✓ shows the words you've already added.
>
> Also
> • works on Firefox for Android: tap a word to look it up
> • works in Google Docs, text boxes and web apps
> • a search page where you can paste any text and read it with lookups
> • about 176,000 words and over 4 million inflected forms included, with nothing to download or import
> • works offline, with no account, tracking or ads
>
> The dictionary comes from English Wiktionary (CC BY-SA 4.0) via kaikki.org. Grammar lessons link to uusikielemme.fi.

**Category:** Firefox: *Language Support*. Chrome: *Education* (or *Tools*).

**Tags / keywords:** Finnish, suomi, dictionary, language learning, Anki, Wiktionary, popup dictionary, grammar

**Support / homepage:** your GitHub repository URL if you make one, otherwise an email address for support.

---

## Firefox (addons.mozilla.org)

1. Sign in at https://addons.mozilla.org/developers/ and choose **Submit a New Add-on**.
2. Choose **On this site** and upload `dist/sanakaveri-firefox-<version>.xpi`. Under **Compatibility**, tick both
   **Firefox** and **Firefox for Android**. Wait for the automatic
   validation. Warnings are fine; errors must be fixed.
3. **"Do you need to submit source code?"** Answer **No**. The JavaScript is hand-written and not minified.
   (If a reviewer asks about the `dict/` files, see the notes below and attach `dist/sanakaveri-source-<version>.zip`.)
4. Fill in the listing with the texts above and upload the screenshots.
5. **License:** choose *MIT License* (the code). The dictionary's CC BY-SA licence is explained in the LICENSE file
   inside the add-on and in the description.
6. **Privacy policy:** paste the contents of `PRIVACY.md`.
7. **Notes to reviewer:** paste the block below.

### Notes to reviewer (Firefox)
> • dict/ contains dictionary data (not code), generated from the kaikki.org Wiktionary extract (CC BY-SA 4.0) by tools/build-dict.js. The files in dict/e/ and dict/f/ are plain JSON compressed with gzip (`gunzip -c dict/e/tal.json.gz` shows the contents), to keep the unpacked add-on under the 250 MB limit; background/background.js unpacks them with the browser's DecompressionStream. The full source, including the build script, is attached / available on request. All JavaScript in the package is unminified, hand-written source.
> • Host permissions: 127.0.0.1 / localhost are used only to talk to the user's own Anki via the AnkiConnect add-on, and only if the user enables Anki integration. docs.google.com is used only for the optional Google Docs support below.
> • Google Docs support: Docs renders text to a canvas. content/google-docs.js (registered with browser.contentScripts only while the setting is on) sets window._docs_annotate_canvas_by_ext before Docs starts, which makes Docs add accessible SVG text annotations. These are only read locally to find the word under the pointer. This is the same mechanism other popup dictionaries use (e.g. Yomitan). Users can turn it off in the settings.
> • No data is collected or transmitted (data_collection_permissions: none). Pronunciation audio is fetched from upload.wikimedia.org only when the user clicks the speaker button.
> • To test: open any page with Finnish text, hold Shift and move the mouse over a word. On Android, tap a word.

---

## Chrome Web Store

1. Register at https://chrome.google.com/webstore/devconsole (one-time US$5 fee).
2. **Add new item** → upload `dist/sanakaveri-chrome-<version>.zip`.
3. **Store listing tab:** texts above, the 1280×800 screenshots, category, language *English*.
   - The *small promo tile* (440×280) is optional. Skip it.
4. **Privacy tab:**
   - **Single purpose:**
     > Look up Finnish words on web pages in a popup dictionary (meanings, grammar and compound-word analysis), and optionally save them as Anki flashcards.
   - **Permission justifications:**

| Permission | Justification |
|---|---|
| `storage` | Saves the user's settings (lookup key, popup size, Anki deck and field choices). |
| `unlimitedStorage` | Users can optionally import a newer Wiktionary dictionary file, which is stored locally in IndexedDB and can be several hundred MB. |
| `scripting` | Registers a small script on docs.google.com (only while the "Work in Google Docs" setting is on) that switches on Google Docs' accessible text annotations, so words in Docs can be looked up. |
| `offscreen` | Plays Wiktionary pronunciation recordings when the user clicks the speaker button (service workers cannot play audio). |
| Host `http://127.0.0.1/*`, `http://localhost/*` | Communicates with the user's own Anki program through the AnkiConnect add-on to create flashcards, only when the user enables Anki integration. |
| Host `*://docs.google.com/*` | Needed for the Google Docs support described under `scripting`. |
| Content script on all sites | Finds the word under the mouse pointer when the user holds the lookup key, and shows the dictionary popup. Page text is processed locally and never sent anywhere. |

   - **Remote code:** *No, I am not using remote code.*
   - **Data usage:** tick **none** of the data types. Page text is only read inside the browser to find
     the word under the pointer, and nothing is sent to you or to third parties.
     Then tick the three certification boxes.
   - **Privacy policy URL:** Chrome asks for a link. If you put the project on GitHub, link to
     `PRIVACY.md` there. Otherwise any public page with the text of `PRIVACY.md` works (for example a GitHub Gist).
5. **Distribution:** Public, all regions. Submit for review.

### Notes for the Chrome review
Chrome gives extensions that run on all sites an "in-depth review", so the first review can take a week or more.
If they ask, the same explanations as in the Firefox reviewer notes apply.

---

## Release notes for 1.6.0

> Word frequency: a "frequency: 268" box next to each word shows how common it is (1 = most common). Every inflected form is counted towards its dictionary form, using the Kotus frequency list of the Parole corpus (17.6 million words). Also available as a {frequency} Anki field, and can be turned off in the settings.

---

## Release notes for 1.5.0

> Spoken Finnish (puhekieli) is now recognised. Casual forms are looked up under their standard word, for example mä, mulla, oon, nään, onks, punanen, kaupast, meijän, tiiäks, mennää and kakskyt. The popup marks these « spoken Finnish for … », and clicking that opens a short overview of how spoken Finnish differs from written Finnish. You can turn this off in the settings (Scanning → Recognise spoken Finnish).

---

## After publishing
- Updates: bump the version in `manifest.json`, run `node tools/package.js`, then upload the new file to each store.
- Chrome users can also use the Chrome package in **Microsoft Edge** (Edge Add-ons store, free) without changes.
