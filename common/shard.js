/* Shard naming for the bundled dictionary (shared by the build script and the background). */
(function (root) {
  'use strict';
  const PREFIX = 3;
  // ASCII-only file names: 'kää' -> 'k_e4_e4'
  function shardKey(word) {
    const chars = [...String(word).toLowerCase()].slice(0, PREFIX);
    const key = chars.map((c) => (/[a-z0-9]/.test(c) ? c : '_' + c.codePointAt(0).toString(16))).join('');
    return key || '_';
  }
  const api = { shardKey, PREFIX };
  root.FiShard = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
