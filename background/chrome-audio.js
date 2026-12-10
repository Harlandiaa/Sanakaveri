/* Chrome only (loaded by background/sw.js, left out of the Firefox package): a service worker can't
 * play sound, so pronunciations are played from an offscreen document (offscreen/offscreen.html). */
let offscreenReady = null;
self.sanakaveriPlayAudio = async function (url) {
  if (!offscreenReady) {
    offscreenReady = (async () => {
      if (!(await chrome.offscreen.hasDocument())) {
        await chrome.offscreen.createDocument({
          url: 'offscreen/offscreen.html',
          reasons: ['AUDIO_PLAYBACK'],
          justification: 'Play Wiktionary pronunciation recordings when the user clicks the speaker button.',
        });
      }
    })().catch((e) => { offscreenReady = null; throw e; });
  }
  await offscreenReady;
  const r = await chrome.runtime.sendMessage({ target: 'sanakaveri-offscreen', url });
  if (r && r.__sanakaveriError) throw new Error(r.__sanakaveriError);
};
