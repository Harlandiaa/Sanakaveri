/*
 * IndexedDB storage for the imported dictionary. Shared by the background
 * page (lookups) and the options page (import). Both run on the extension
 * origin, so they see the same database.
 *
 * Stores:
 *   entries  {w, word, pos, senses[], ipa, audio, etym, comp[]}   index "w"
 *   forms    {f, l, p, t}  inflected form -> lemma (+ grammatical tags)  index "f"
 *   meta     {k, v}        headword list, import statistics
 */
(function (root) {
  'use strict';
  const DB_NAME = 'sanakaveri-dictionary';
  const DB_VERSION = 1;

  function req(r) {
    return new Promise((resolve, reject) => {
      r.onsuccess = () => resolve(r.result);
      r.onerror = () => reject(r.error);
    });
  }

  function txDone(tx) {
    return new Promise((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error || new Error('transaction aborted'));
    });
  }

  function open() {
    return new Promise((resolve, reject) => {
      const r = indexedDB.open(DB_NAME, DB_VERSION);
      r.onupgradeneeded = () => {
        const db = r.result;
        if (!db.objectStoreNames.contains('entries')) {
          db.createObjectStore('entries', { autoIncrement: true }).createIndex('w', 'w');
        }
        if (!db.objectStoreNames.contains('forms')) {
          db.createObjectStore('forms', { autoIncrement: true }).createIndex('f', 'f');
        }
        if (!db.objectStoreNames.contains('meta')) db.createObjectStore('meta', { keyPath: 'k' });
      };
      r.onsuccess = () => resolve(r.result);
      r.onerror = () => reject(r.error);
      r.onblocked = () => reject(new Error('Database is blocked by another open tab of this extension'));
    });
  }

  async function clear(db) {
    const tx = db.transaction(['entries', 'forms', 'meta'], 'readwrite');
    tx.objectStore('entries').clear();
    tx.objectStore('forms').clear();
    tx.objectStore('meta').clear();
    await txDone(tx);
  }

  async function getMeta(db, k) {
    const tx = db.transaction('meta', 'readonly');
    const rec = await req(tx.objectStore('meta').get(k));
    return rec ? rec.v : undefined;
  }

  async function putMeta(db, k, v) {
    const tx = db.transaction('meta', 'readwrite');
    tx.objectStore('meta').put({ k, v });
    await txDone(tx);
  }

  /** Look up many keys on one index in a single transaction. */
  async function getMany(db, store, index, keys) {
    const out = new Map();
    const uniq = [...new Set(keys)].filter(Boolean);
    if (!uniq.length) return out;
    const tx = db.transaction(store, 'readonly');
    const idx = tx.objectStore(store).index(index);
    await Promise.all(uniq.map(async (k) => {
      const rows = await req(idx.getAll(k));
      if (rows.length) out.set(k, rows);
    }));
    return out;
  }

  const getEntries = (db, words) => getMany(db, 'entries', 'w', words);
  const getForms = (db, forms) => getMany(db, 'forms', 'f', forms);

  async function putBatch(db, entries, forms) {
    const stores = forms.length ? ['entries', 'forms'] : ['entries'];
    const tx = db.transaction(stores, 'readwrite');
    const es = tx.objectStore('entries');
    for (const e of entries) es.add(e);
    if (forms.length) {
      const fs = tx.objectStore('forms');
      for (const f of forms) fs.add(f);
    }
    await txDone(tx);
  }

  const api = { open, clear, getMeta, putMeta, getEntries, getForms, putBatch, req, txDone };
  root.FiDB = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
