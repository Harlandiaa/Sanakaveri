/* Lets the same code run in Firefox and Chrome.
 * Firefox provides the promise-based `browser` namespace natively, so this file does nothing there.
 * In Chrome (Manifest V3) it builds a `browser` object on top of `chrome` that behaves the way the
 * rest of the code expects: message listeners may return a promise, and errors thrown in the
 * background reach the caller as a rejected promise. */
(function (root) {
  'use strict';
  if (typeof root.browser !== 'undefined' && root.browser.runtime) return;
  const c = root.chrome;
  if (!c || !c.runtime) return;
  const ERR = '__sanakaveriError';

  const runtime = Object.create(c.runtime);
  runtime.sendMessage = async (msg) => {
    const r = await c.runtime.sendMessage(msg);
    if (r && typeof r === 'object' && ERR in r) throw new Error(r[ERR]);
    return r;
  };
  runtime.onMessage = {
    addListener(fn) {
      c.runtime.onMessage.addListener((msg, sender, sendResponse) => {
        let r;
        try { r = fn(msg, sender); } catch (e) { sendResponse({ [ERR]: String(e && e.message || e) }); return false; }
        if (r && typeof r.then === 'function') {
          r.then((v) => sendResponse(v), (e) => sendResponse({ [ERR]: String(e && e.message || e) }));
          return true; // keep the channel open for the async reply
        }
        return false; // not handled here
      });
    },
  };

  root.browser = {
    runtime,
    storage: c.storage,
    tabs: c.tabs,
    commands: c.commands,
    scripting: c.scripting,
    offscreen: c.offscreen,
    browserAction: c.action,
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
