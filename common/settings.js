/* Shared settings defaults + helpers (background, content, options, popup). */
(function (root) {
  'use strict';
  const DEFAULTS = {
    enabled: true,
    modifier: 'shift', // shift | alt | ctrl | none (hover)
    hoverDelay: 250,
    maxResults: 5,
    compoundMode: 'auto', // auto: when no confident match | always | never
    theme: 'auto', // auto | light | dark
    fontSize: 14,
    popupWidth: 420,
    popupHeight: 380,
    selectText: true,
    showExamples: true,
    showEtymology: false,
    showFrequency: true, // frequency rank box next to the headword
    autoPlayAudio: false,
    spoken: true, // recognise spoken Finnish (puhekieli): mä, mulla, punanen, kaupast, nään ...
    tapLookup: true, // touch screens: tap a word to look it up
    googleDocs: true, // ask Google Docs to expose its canvas text so it can be scanned
    anki: {
      enabled: false,
      server: 'http://127.0.0.1:8765',
      key: '',
      deck: '',
      model: '',
      fields: {},
      tags: 'sanakaveri',
      duplicateScope: 'deck', // deck | collection
      allowDuplicates: false,
      checkDuplicates: true,
    },
  };

  function merge(defaults, value) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return value === undefined ? defaults : value;
    const out = { ...defaults };
    for (const k of Object.keys(value)) {
      out[k] = defaults && typeof defaults[k] === 'object' && defaults[k] && !Array.isArray(defaults[k]) && k !== 'fields'
        ? merge(defaults[k], value[k]) : value[k];
    }
    return out;
  }

  async function load() {
    const { settings } = await browser.storage.local.get('settings');
    return merge(DEFAULTS, settings || {});
  }

  async function save(settings) {
    await browser.storage.local.set({ settings });
  }

  root.FiSettings = { DEFAULTS, load, save, merge };
})(typeof globalThis !== 'undefined' ? globalThis : this);
