/* Runs at document_start on docs.google.com (registered by the background page while the
 * "Google Docs" setting is on). Google Docs normally paints text onto a canvas, which no
 * extension can read. Docs has a built-in mode for approved extensions in which it also
 * renders the text as invisible, labelled SVG shapes; this flag switches that mode on.
 * The value is an ID on Docs' allow-list (the same one other popup dictionaries use). */
(function () {
  'use strict';
  const ID = 'ogmnaimimemjmbakcfefmnahgdfhfami';
  try {
    // Firefox: content scripts see the page through Xray wrappers; write to the real page object.
    if (window.wrappedJSObject) window.wrappedJSObject._docs_annotate_canvas_by_ext = ID;
    else window._docs_annotate_canvas_by_ext = ID;
  } catch (e) { /* ignore */ }
})();
