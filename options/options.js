(async () => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  let settings = await FiSettings.load();

  // ------------------------------------------------------------ generic binding
  const getPath = (o, p) => p.split('.').reduce((a, k) => (a == null ? a : a[k]), o);
  const setPath = (o, p, v) => { const ks = p.split('.'); const last = ks.pop(); ks.reduce((a, k) => a[k], o)[last] = v; };

  let savedTimer;
  async function save() {
    await FiSettings.save(settings);
    flash('Saved', 1200);
  }
  function flash(text, ms = 2500) {
    const el = $('saved');
    el.textContent = text;
    el.hidden = false;
    clearTimeout(savedTimer);
    savedTimer = setTimeout(() => { el.hidden = true; }, ms);
  }

  function bindAll() {
    for (const el of document.querySelectorAll('[data-k]')) {
      const k = el.dataset.k;
      const v = getPath(settings, k);
      if (el.type === 'checkbox') el.checked = !!v;
      else if (el.tagName !== 'SELECT' || [...el.options].some((o) => o.value === v)) el.value = v == null ? '' : v;
      if (el.dataset.bound) continue;
      el.dataset.bound = '1';
      el.addEventListener('change', async () => {
        let val = el.type === 'checkbox' ? el.checked : el.value;
        if (el.type === 'number') val = Number(val);
        setPath(settings, k, val);
        await save();
        if (k === 'anki.model') await loadFields();
        if (k === 'modifier') updateGuideKey();
      });
    }
  }
  bindAll();

  // ------------------------------------------------------------ guide / about
  const keyNames = { shift: 'Shift', ctrl: 'Ctrl', alt: 'Alt' };
  function updateGuideKey() {
    const el = $('guideKey');
    if (settings.modifier === 'none') { el.textContent = 'no key'; return; }
    el.textContent = keyNames[settings.modifier] || 'Shift';
  }
  updateGuideKey();
  $('version').textContent = 'v' + browser.runtime.getManifest().version;
  if (browser.runtime.getManifest().manifest_version === 3) document.documentElement.classList.add('is-chrome');

  // ------------------------------------------------------------ dictionary
  async function refreshStatus() {
    const st = await browser.runtime.sendMessage({ action: 'status' });
    const el = $('dictStatus');
    const s = st.stats;
    if (st.headwords && s && s.source === 'imported') {
      el.className = 'status ok';
      el.textContent = `Using your imported dictionary: ${s.headwords.toLocaleString()} headwords`
        + (s.indexForms ? `, ${s.forms.toLocaleString()} inflected forms` : ', no form index')
        + ` — ${s.fileName} (${new Date(s.importedAt).toLocaleString()})`;
      $('deleteBtn').hidden = false;
    } else if (st.headwords && s) {
      el.className = 'status ok';
      el.textContent = `Using the built-in dictionary: ${s.headwords.toLocaleString()} headwords, ${s.forms.toLocaleString()} inflected forms`
        + ` — ${s.source === 'bundled' ? 'Wiktionary data built ' + new Date(s.builtAt).toLocaleDateString() : ''}. Nothing to import.`;
      $('deleteBtn').hidden = true;
    } else {
      el.className = 'status err';
      el.textContent = 'No dictionary available — import a Wiktionary file below.';
      $('deleteBtn').hidden = true;
    }
  }
  refreshStatus();

  $('file').addEventListener('change', () => { $('importBtn').disabled = !$('file').files.length; });

  $('importBtn').addEventListener('click', async () => {
    const file = $('file').files[0];
    if (!file) return;
    const buttons = [$('importBtn'), $('deleteBtn'), $('file')];
    buttons.forEach((b) => { b.disabled = true; });
    $('progressWrap').hidden = false;
    const t0 = Date.now();
    const mb = (b) => (b / 1048576).toFixed(1);
    try {
      const info = await FiImporter.importFile(file, { indexForms: $('indexForms').checked }, (p) => {
        $('progress').value = p.total ? p.bytes / p.total : 0;
        $('progressText').textContent = `${p.phase}… ${mb(p.bytes)} / ${mb(p.total)} MB — ${p.entries.toLocaleString()} entries, ${p.forms.toLocaleString()} forms — ${Math.round((Date.now() - t0) / 1000)} s`;
      });
      $('progress').value = 1;
      $('progressText').textContent = `Done in ${Math.round((Date.now() - t0) / 1000)} s: ${info.entries.toLocaleString()} entries (${info.skipped.toLocaleString()} non-Finnish/empty skipped${info.errors ? `, ${info.errors} unreadable lines` : ''}).`;
      await browser.runtime.sendMessage({ action: 'reloadDictionary' });
    } catch (e) {
      $('progressText').textContent = `Import failed: ${e.message}`;
    } finally {
      buttons.forEach((b) => { b.disabled = false; });
      refreshStatus();
    }
  });

  $('deleteBtn').addEventListener('click', async () => {
    if (!confirm('Remove your imported dictionary and go back to the built-in one?')) return;
    const db = await FiDB.open();
    await FiDB.clear(db);
    db.close();
    await browser.runtime.sendMessage({ action: 'reloadDictionary' });
    refreshStatus();
  });

  // ------------------------------------------------------------ Anki
  const anki = (action, params) => browser.runtime.sendMessage({ action: 'ankiInvoke', anki: settings.anki, ankiAction: action, params });
  let lastField = null;

  function fillSelect(sel, values, current) {
    sel.innerHTML = '';
    for (const v of ['', ...values]) {
      const o = document.createElement('option');
      o.value = v; o.textContent = v || '— choose —';
      sel.append(o);
    }
    sel.value = values.includes(current) ? current : '';
  }

  function guessMarker(field) {
    const f = field.toLowerCase();
    if (/^(front|word|expression|term|vocab|sana|finnish|target)/.test(f)) return '{expression}';
    if (/(back|meaning|definition|gloss|english|translation|merkitys)/.test(f)) return '{glossary}';
    if (/cloze/.test(f)) return '{cloze-prefix}{{c1::{cloze-body}}}{cloze-suffix}';
    if (/sentence|lause|example|context/.test(f)) return '{sentence}';
    if (/audio|sound/.test(f)) return '{audio}';
    if (/ipa|pronunciation|reading/.test(f)) return '{ipa}';
    if (/(pos|part.?of.?speech)/.test(f)) return '{pos}';
    if (/compound|parts/.test(f)) return '{compound}';
    if (/inflect|grammar|form/.test(f)) return '{inflection}';
    if (/source|url/.test(f)) return '{url}';
    return '';
  }

  async function loadFields() {
    const tbody = document.querySelector('#fields tbody');
    tbody.innerHTML = '';
    lastField = null;
    $('fieldsEmpty').hidden = false;
    if (!settings.anki.model) return;
    let names;
    try { names = await anki('modelFieldNames', { modelName: settings.anki.model }); } catch (e) { return; }
    const prev = settings.anki.fields || {};
    const fields = {};
    names.forEach((n, i) => {
      fields[n] = n in prev ? prev[n] : (guessMarker(n) || (i === 0 ? '{expression}' : i === 1 ? '{glossary}' : ''));
    });
    settings.anki.fields = fields;
    await save();
    $('fieldsEmpty').hidden = names.length > 0;
    for (const n of names) {
      const tr = document.createElement('tr');
      const td1 = document.createElement('td'); td1.textContent = n;
      const td2 = document.createElement('td');
      const inp = document.createElement('input');
      inp.type = 'text'; inp.value = fields[n]; inp.setAttribute('list', 'markers');
      inp.addEventListener('change', async () => { settings.anki.fields[n] = inp.value; await save(); });
      inp.addEventListener('focus', () => { lastField = inp; });
      td2.append(inp); tr.append(td1, td2); tbody.append(tr);
    }
  }

  async function connect() {
    const st = $('ankiStatus');
    st.className = 'status'; st.textContent = 'Connecting…';
    try {
      const perm = await anki('requestPermission');
      if (perm && perm.permission === 'denied') throw new Error('Anki denied access — see “Anki denied access” under Troubleshooting below.');
      const version = await anki('version');
      const [decks, models] = await Promise.all([anki('deckNames'), anki('modelNames')]);
      fillSelect($('deck'), decks.sort(), settings.anki.deck);
      fillSelect($('model'), models.sort(), settings.anki.model);
      st.className = 'status ok'; st.textContent = `Connected (AnkiConnect v${version}).`;
      await loadFields();
    } catch (e) {
      st.className = 'status err'; st.textContent = e.message;
      fillSelect($('deck'), settings.anki.deck ? [settings.anki.deck] : [], settings.anki.deck);
      fillSelect($('model'), settings.anki.model ? [settings.anki.model] : [], settings.anki.model);
    }
  }
  $('ankiConnect').addEventListener('click', connect);

  // ------------------------------------------------------------ markers
  const copy = (text) => (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject(new Error('no clipboard')));

  function insertMarker(m) {
    const inp = lastField && lastField.isConnected ? lastField : null;
    if (!inp) {
      copy(m).then(() => flash(`Copied ${m} — paste it into a field, or click a field first to insert directly.`),
        () => flash('Click into a card field first, then click the marker.'));
      return;
    }
    const s = inp.selectionStart ?? inp.value.length;
    const e = inp.selectionEnd ?? s;
    inp.value = inp.value.slice(0, s) + m + inp.value.slice(e);
    inp.focus();
    inp.setSelectionRange(s + m.length, s + m.length);
    inp.dispatchEvent(new Event('change'));
  }

  const dl = $('markers');
  const mtb = document.querySelector('#markerTable tbody');
  for (const [m, [desc, ex]] of Object.entries(FiAnki.MARKERS)) {
    const o = document.createElement('option'); o.value = m; o.label = desc; dl.append(o);
    const tr = document.createElement('tr');
    const a = document.createElement('td');
    const btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'marker'; btn.textContent = m;
    btn.title = 'Insert into the field you last clicked';
    btn.addEventListener('mousedown', (ev) => ev.preventDefault()); // keep the field's cursor position
    btn.addEventListener('click', () => insertMarker(m));
    a.append(btn);
    const b = document.createElement('td'); b.textContent = desc;
    const c = document.createElement('td'); c.className = 'ex'; c.textContent = ex;
    tr.append(a, b, c); mtb.append(tr);
  }

  $('copyCloze').addEventListener('click', () => {
    copy($('clozeRecipe').textContent).then(() => flash('Copied'), () => flash('Could not copy — select the text instead.'));
  });

  fillSelect($('deck'), settings.anki.deck ? [settings.anki.deck] : [], settings.anki.deck);
  fillSelect($('model'), settings.anki.model ? [settings.anki.model] : [], settings.anki.model);
  if (settings.anki.enabled) connect();
})();
