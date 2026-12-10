/* Chrome (Manifest V3) background service worker: loads the same background scripts that
 * Firefox runs as a background page. */
importScripts(
  '/common/compat.js',
  '/common/settings.js',
  '/common/shard.js',
  '/background/db.js',
  '/background/deinflect.js',
  '/background/colloquial.js',
  '/background/compound.js',
  '/background/anki.js',
  '/background/chrome-audio.js',
  '/background/background.js',
);
