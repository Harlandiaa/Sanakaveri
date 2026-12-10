// Minimal WebExtension `browser` API shim so the extension code can run in a plain page (tests only).
(function () {
  const listeners = [];
  const storeListeners = [];
  const store = {};
  window.__opened = [];
  window.browser = {
    runtime: {
      onMessage: { addListener: (f) => listeners.push(f) },
      async sendMessage(msg) {
        for (const f of listeners) {
          const r = f(JSON.parse(JSON.stringify(msg)), {});
          if (r !== undefined) { const v = await r; return v === undefined ? v : JSON.parse(JSON.stringify(v)); }
        }
      },
      getURL: (p) => '/' + p,
      getManifest: () => ({ version: 'test' }),
      openOptionsPage: async () => window.__opened.push('options'),
    },
    tabs: { create: async (o) => window.__opened.push(o.url) },
    storage: {
      local: {
        async get(k) { return { [k]: store[k] && JSON.parse(JSON.stringify(store[k])) }; },
        async set(o) {
          for (const [k, v] of Object.entries(o)) {
            const oldValue = store[k]; store[k] = JSON.parse(JSON.stringify(v));
            storeListeners.forEach((f) => f({ [k]: { oldValue, newValue: store[k] } }, 'local'));
          }
        },
      },
      onChanged: { addListener: (f) => storeListeners.push(f) },
    },
  };
  // the background's Audio() must not hit the network in tests
  window.Audio = function (url) { window.__audio = url; return { play: async () => {}, pause() {} }; };
})();
