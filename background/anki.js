/*
 * AnkiConnect integration (https://foosoft.net/projects/anki-connect/).
 * Field values are templates using {markers}; see MARKERS below.
 */
(function (root) {
  'use strict';

  // marker -> [what it inserts, example output]. Examples assume the word
  // "talossani" scanned in "Asun talossani yksin." on a page titled "Blogi".
  const MARKERS = {
    '{expression}': ['The dictionary form of the word. For a compound that isn’t in the dictionary, the compound’s base form.', 'talo · rautatieasema'],
    '{scanned}': ['The word exactly as it appeared on the page.', 'talossani'],
    '{glossary}': ['All definitions, as a numbered list grouped by part of speech.', '(noun) 1. house 2. household'],
    '{glossary-brief}': ['The first three definitions on one line.', 'house; household'],
    '{glossary-first}': ['Only the first definition.', 'house'],
    '{pos}': ['Part of speech.', 'noun'],
    '{ipa}': ['IPA pronunciation from Wiktionary.', '/ˈtɑlo/'],
    '{audio}': ['Wiktionary’s pronunciation recording, downloaded into Anki. Only some words have one; otherwise the field stays empty.', '[sound:sanakaveri_talo.mp3]'],
    '{frequency}': ['Frequency rank of the dictionary form (1 = most common), from the Kotus Parole frequency list. Empty for words outside the list.', '268'],
    '{inflection}': ['How the word on the page was inflected.', 'inessive singular · 1st person sg. possessive'],
    '{compound}': ['The parts of a compound or derived word, with meanings.', 'rautatie (railway) + asema (station)'],
    '{compound-plain}': ['The parts only, without meanings.', 'rautatie + asema'],
    '{etymology}': ['The word’s origin, from Wiktionary.', 'From Proto-Finnic *taloi…'],
    '{examples}': ['Up to three example sentences from Wiktionary, with translations.', 'Talo on punainen. — The house is red.'],
    '{sentence}': ['The sentence from the page, with the word in bold.', 'Asun <b>talossani</b> yksin.'],
    '{sentence-plain}': ['The sentence from the page, without formatting.', 'Asun talossani yksin.'],
    '{cloze-prefix}': ['The part of the sentence before the word (for cloze cards).', 'Asun '],
    '{cloze-body}': ['The word itself, as on the page (for cloze cards).', 'talossani'],
    '{cloze-suffix}': ['The part of the sentence after the word (for cloze cards).', ' yksin.'],
    '{url}': ['A link back to the page you were reading.', '<a>Blogi</a>'],
    '{title}': ['The title of that page.', 'Blogi'],
  };

  const esc = (s) => String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  async function invoke(anki, action, params = {}) {
    const body = { action, version: 6, params };
    if (anki.key) body.key = anki.key;
    let res;
    try {
      res = await fetch(anki.server || 'http://127.0.0.1:8765', {
        method: 'POST',
        body: JSON.stringify(body),
      });
    } catch (e) {
      throw new Error('Could not reach AnkiConnect. Is Anki running with the AnkiConnect add-on installed?');
    }
    if (!res.ok) throw new Error(`AnkiConnect HTTP ${res.status}`);
    const data = await res.json();
    if (data && typeof data === 'object' && 'error' in data) {
      if (data.error) throw new Error(data.error);
      return data.result;
    }
    return data;
  }

  function glossaryHtml(item) {
    const parts = [];
    for (const e of item.entries || []) {
      const lis = e.senses.filter((s) => s.g).map((s) => {
        const tags = s.tags && s.tags.length ? `<i>(${esc(s.tags.join(', '))})</i> ` : '';
        return `<li>${tags}${esc(s.g)}</li>`;
      }).join('');
      if (lis) parts.push(`<div>${e.pos ? `<i>(${esc(e.pos)})</i>` : ''}<ol>${lis}</ol></div>`);
    }
    if (!parts.length && item.compound) {
      parts.push(`<div><i>(compound)</i> ${compoundText(item.compound, true, true)}</div>`);
    }
    return parts.join('');
  }

  function allGlosses(item) {
    const out = [];
    for (const e of item.entries || []) for (const s of e.senses) if (s.g) out.push(s.g);
    if (!out.length && item.compound) out.push(compoundText(item.compound, true, false));
    return out;
  }

  function compoundText(compound, withGloss, html) {
    if (!compound || !compound.parts) return '';
    return compound.parts.map((p) => {
      const g = withGloss && p.gloss ? ` (${p.gloss})` : '';
      return html ? `<b>${esc(p.lemma)}</b>${esc(g)}` : p.lemma + g;
    }).join(' + ');
  }

  function itemCompound(item) {
    if (item.compound) return item.compound;
    const e = (item.entries || []).find((x) => x.comp);
    return e ? { parts: e.comp.map((c) => ({ lemma: c, gloss: (item.compGloss || {})[c] || '' })) } : null;
  }

  function markerValues(item, ctx) {
    const entries = item.entries || [];
    const first = entries[0] || {};
    const glosses = allGlosses(item);
    const comp = itemCompound(item);
    const sentence = ctx.sentence || '';
    const pre = ctx.clozePrefix || '';
    const body = ctx.clozeBody || ctx.scanned || '';
    const suf = ctx.clozeSuffix || '';
    const examples = [];
    for (const e of entries) for (const s of e.senses) if (s.ex) examples.push(`${esc(s.ex.t)}${s.ex.e ? ` — <i>${esc(s.ex.e)}</i>` : ''}`);
    return {
      '{expression}': esc(item.word || item.headword),
      '{scanned}': esc(ctx.scanned || ''),
      '{glossary}': glossaryHtml(item),
      '{glossary-brief}': esc(glosses.slice(0, 3).join('; ')),
      '{glossary-first}': esc(glosses[0] || ''),
      '{pos}': esc([...new Set(entries.map((e) => e.pos).filter(Boolean))].join(', ') || (item.compound ? 'compound' : '')),
      '{ipa}': esc(first.ipa || ''),
      '{audio}': '',
      '{frequency}': item.freq ? String(item.freq) : '',
      '{inflection}': esc((item.reasons || []).join(' · ')),
      '{compound}': comp ? compoundText(comp, true, true) : '',
      '{compound-plain}': comp ? esc(comp.parts.map((p) => p.lemma).join(' + ')) : '',
      '{etymology}': esc(first.etym || ''),
      '{examples}': examples.slice(0, 3).join('<br>'),
      '{sentence}': sentence ? `${esc(pre)}<b>${esc(body)}</b>${esc(suf)}` : '',
      '{sentence-plain}': esc(sentence),
      '{cloze-prefix}': esc(pre),
      '{cloze-body}': esc(body),
      '{cloze-suffix}': esc(suf),
      '{url}': ctx.url ? `<a href="${esc(ctx.url)}">${esc(ctx.title || ctx.url)}</a>` : '',
      '{title}': esc(ctx.title || ''),
    };
  }

  function fill(template, values) {
    return String(template || '').replace(/\{[a-z-]+\}/g, (m) => (m in values ? values[m] : m));
  }

  function buildNote(anki, item, ctx) {
    const values = markerValues(item, ctx);
    const fields = {};
    const audioFields = [];
    for (const [name, tpl] of Object.entries(anki.fields || {})) {
      if (!tpl) continue;
      fields[name] = fill(tpl, values);
      if (tpl.includes('{audio}')) audioFields.push(name);
    }
    const note = {
      deckName: anki.deck,
      modelName: anki.model,
      fields,
      tags: String(anki.tags || '').split(/[\s,]+/).filter(Boolean),
      options: {
        allowDuplicate: !!anki.allowDuplicates,
        duplicateScope: anki.duplicateScope === 'collection' ? 'collection' : 'deck',
        duplicateScopeOptions: { deckName: anki.deck, checkChildren: false },
      },
    };
    const audioUrl = (item.entries || []).map((e) => e.audio).find(Boolean);
    if (audioUrl && audioFields.length) {
      const ext = (/\.(mp3|ogg|oga|wav)(?:$|\?)/i.exec(audioUrl) || [, 'mp3'])[1];
      const safe = (item.headword || 'word').replace(/[^\p{L}\p{N}_-]+/gu, '_');
      note.audio = [{ url: audioUrl, filename: `sanakaveri_${safe}.${ext}`, fields: audioFields }];
    }
    return note;
  }

  function validate(anki) {
    if (!anki.enabled) throw new Error('Anki integration is disabled in the settings');
    if (!anki.deck || !anki.model) throw new Error('Choose a deck and note type in the settings first');
    if (!Object.values(anki.fields || {}).some(Boolean)) throw new Error('Map at least one note field in the settings');
  }

  async function canAdd(anki, list) {
    validate(anki);
    const notes = list.map(({ item, ctx }) => buildNote(anki, item, ctx));
    if (!anki.checkDuplicates || anki.allowDuplicates) return notes.map(() => true);
    return invoke(anki, 'canAddNotes', { notes });
  }

  async function addNote(anki, item, ctx) {
    validate(anki);
    const note = buildNote(anki, item, ctx);
    const id = await invoke(anki, 'addNote', { note });
    if (!id) throw new Error('Anki did not create the note');
    return id;
  }

  async function browse(anki, item, ctx) {
    const note = buildNote(anki, item, ctx);
    const [firstField] = Object.keys(note.fields);
    const value = firstField ? note.fields[firstField].replace(/<[^>]+>/g, '') : item.headword;
    const q = (s) => `"${String(s).replace(/(["\\*_:])/g, '\\$1')}"`;
    const parts = [`deck:${q(anki.deck)}`];
    if (firstField) parts.push(`"${firstField.replace(/"/g, '')}:${value.replace(/(["\\*_])/g, '\\$1')}"`);
    return invoke(anki, 'guiBrowse', { query: parts.join(' ') });
  }

  root.FiAnki = { MARKERS, invoke, buildNote, canAdd, addNote, browse };
})(typeof globalThis !== 'undefined' ? globalThis : this);
