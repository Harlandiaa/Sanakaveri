let audio = null;
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (!msg || msg.target !== 'sanakaveri-offscreen') return false;
  if (audio) audio.pause();
  audio = new Audio(msg.url);
  audio.play().then(() => sendResponse(true), (e) => sendResponse({ __sanakaveriError: String(e && e.message || e) }));
  return true;
});
