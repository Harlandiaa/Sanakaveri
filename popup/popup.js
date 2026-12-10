(async () => {
  const s = await FiSettings.load();
  const cb = document.getElementById('enabled');
  cb.checked = s.enabled;
  cb.addEventListener('change', async () => {
    const cur = await FiSettings.load();
    cur.enabled = cb.checked;
    await FiSettings.save(cur);
  });
  const mod = { shift: 'Shift', alt: 'Alt', ctrl: 'Ctrl', none: 'just hover' }[s.modifier] || s.modifier;
  const st = await browser.runtime.sendMessage({ action: 'status' });
  document.getElementById('status').textContent = st.headwords
    ? `${st.headwords.toLocaleString()} words loaded. ` + (matchMedia('(pointer: coarse)').matches && s.tapLookup !== false ? 'Tap a word to look it up.' : `Hold ${mod} over a word.`)
    : 'No dictionary available — open Settings.';
  document.getElementById('options').onclick = () => { browser.runtime.openOptionsPage(); window.close(); };
  document.getElementById('search').onclick = () => { browser.runtime.sendMessage({ action: 'openSearch' }); window.close(); };
  document.getElementById('f').onsubmit = (e) => {
    e.preventDefault();
    browser.runtime.sendMessage({ action: 'openSearch', q: document.getElementById('q').value });
    window.close();
  };
})();
