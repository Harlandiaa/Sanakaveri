(async () => {
  let settings = await FiSettings.load();
  browser.storage.onChanged.addListener((c) => { if (c.settings) settings = FiSettings.merge(FiSettings.DEFAULTS, c.settings.newValue || {}); });
  const style = document.createElement('style');
  style.textContent = FiRender.CSS;
  document.head.append(style);
  const results = document.getElementById('results');
  const q = document.getElementById('q');
  let ctx = {};
  const view = new FiRender.PopupView(results, { settings: () => settings, getContext: () => ctx });

  async function search(text) {
    text = text.trim();
    if (!text) return;
    const words = text.split(/\s+/);
    ctx = { scanned: words[0], sentence: '', url: '', title: '' };
    const res = await browser.runtime.sendMessage({ action: 'lookup', text: words[0], following: words.slice(1, 3) });
    view.show(res);
    history.replaceState(null, '', `?q=${encodeURIComponent(text)}`);
  }

  document.getElementById('f').addEventListener('submit', (e) => { e.preventDefault(); search(q.value); });
  const initial = new URLSearchParams(location.search).get('q');
  if (initial) { q.value = initial; search(initial); }
})();
