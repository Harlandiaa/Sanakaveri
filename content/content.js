/* Content script: finds the word under the cursor and shows the popup. */
(function () {
  'use strict';
  if (window.__sanakaveriLoaded) return;
  window.__sanakaveriLoaded = true;

  let settings = FiSettings.DEFAULTS;
  FiSettings.load().then((s) => { settings = s; });
  browser.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && changes.settings) {
      settings = FiSettings.merge(FiSettings.DEFAULTS, changes.settings.newValue || {});
      if (!settings.enabled) hide();
    }
  });

  // \u00ad soft hyphen (common on news sites: liikku\u00admatto\u00admuudesta),
  // \u200c/\u200d zero-width (non-)joiner, \u2060 word joiner: invisible, part of the word
  const WORD_CHAR = /[\p{L}\p{M}\p{N}'’\-‑\u00ad\u200c\u200d\u2060]/u;
  const INVISIBLE = /[\u00ad\u200b-\u200d\u2060\ufeff]/g;
  const clean = (t) => t.replace(INVISIBLE, '');
  const LETTER = /\p{L}/u;
  const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEXTAREA', 'RT', 'RP']);

  let host = null, shadow = null, mount = null, view = null;
  let lastX = 0, lastY = 0;
  let current = null; // { key, ctx, range }
  let scanTimer = null;
  let scanSeq = 0;

  // ---------------------------------------------------------------- popup
  function ensurePopup() {
    if (host && host.isConnected) return;
    host = document.createElement('div');
    host.setAttribute('data-sanakaveri', '');
    host.style.cssText = 'all:initial;position:fixed;z-index:2147483647;left:0;top:0;display:none;';
    shadow = host.attachShadow({ mode: 'closed' });
    const style = document.createElement('style');
    style.textContent = FiRender.CSS + '.fp-frame{max-height:var(--fp-h);}';
    mount = document.createElement('div');
    shadow.append(style, mount);
    document.documentElement.appendChild(host);
    view = new FiRender.PopupView(mount, {
      settings: () => settings,
      getContext: () => (current ? current.ctx : {}),
      onClose: hide,
      onRender: position,
    });
  }

  let anchorRect = null;
  // The popup keeps the same on-screen size when the page is pinch-zoomed (common on phones, and on
  // desktop sites shown zoomed out): it is scaled by 1 / zoom and kept inside the visible area.
  function viewport() {
    const vv = window.visualViewport;
    if (!vv) return { left: 0, top: 0, width: window.innerWidth, height: window.innerHeight, scale: 1 };
    return { left: vv.offsetLeft, top: vv.offsetTop, width: vv.width, height: vv.height, scale: vv.scale || 1 };
  }
  function position() {
    if (!host || !anchorRect) return;
    const v = viewport();
    const k = 1 / v.scale; // CSS px per on-screen px
    const screenW = v.width / k, screenH = v.height / k; // visible area in on-screen px
    const w = Math.min(settings.popupWidth, screenW - 8);
    const maxH = Math.min(settings.popupHeight, Math.max(160, screenH * 0.6));
    host.style.width = `${w}px`;
    host.style.transformOrigin = '0 0';
    host.style.transform = Math.abs(k - 1) > 0.01 ? `scale(${k})` : '';
    mount.style.setProperty('--fp-h', `${maxH}px`);
    host.style.display = 'block';
    const h = Math.min(mount.firstElementChild ? mount.firstElementChild.offsetHeight : maxH, maxH);
    const W = w * k, H = h * k, gap = 6 * k, pad = 4 * k; // in CSS px
    const minL = v.left + pad, maxL = v.left + v.width - W - pad;
    const minT = v.top + pad, maxT = v.top + v.height - H - pad;
    const left = Math.max(minL, Math.min(anchorRect.left, maxL));
    let top = anchorRect.bottom + gap;
    if (top > maxT && anchorRect.top - H - gap >= minT) top = anchorRect.top - H - gap;
    top = Math.max(minT, Math.min(top, maxT));
    host.style.left = `${left}px`;
    host.style.top = `${top}px`;
  }

  function hide() {
    if (host) host.style.display = 'none';
    if (current && current.selected) {
      const sel = window.getSelection();
      if (sel && sel.rangeCount && current.range && rangesEqual(sel.getRangeAt(0), current.range)) sel.removeAllRanges();
    }
    current = null;
  }

  function rangesEqual(a, b) {
    try {
      return a.compareBoundaryPoints(Range.START_TO_START, b) === 0 && a.compareBoundaryPoints(Range.END_TO_END, b) === 0;
    } catch (_) { return false; }
  }

  const isVisible = () => host && host.style.display !== 'none';
  const inPopup = (e) => host && e.composedPath && e.composedPath().includes(host);

  // ---------------------------------------------------------------- text
  function caretAt(x, y) {
    if (document.caretPositionFromPoint) {
      const p = document.caretPositionFromPoint(x, y);
      return p ? { node: p.offsetNode, offset: p.offset } : null;
    }
    if (document.caretRangeFromPoint) {
      const r = document.caretRangeFromPoint(x, y);
      return r ? { node: r.startContainer, offset: r.startOffset } : null;
    }
    return null;
  }

  function charHit(node, offset, x, y) {
    const r = document.createRange();
    for (const o of [offset, offset - 1]) {
      if (o < 0 || o >= node.data.length) continue;
      r.setStart(node, o);
      r.setEnd(node, o + 1);
      for (const rect of r.getClientRects()) {
        if (x >= rect.left - 1 && x <= rect.right + 1 && y >= rect.top - 1 && y <= rect.bottom + 1) return true;
      }
    }
    return false;
  }

  function blockOf(node) {
    let el = node.parentElement;
    for (let i = 0; el && i < 10; i++) {
      const d = getComputedStyle(el).display;
      if (!d.startsWith('inline') && d !== 'contents' && d !== 'ruby') return el;
      el = el.parentElement;
    }
    return el || node.parentElement;
  }

  /** Text of the block around the node, with offset mapping back to text nodes. */
  function collect(node) {
    const block = blockOf(node);
    const nodes = [];
    let text = '';
    const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT, {
      acceptNode(n) {
        let p = n.parentElement;
        while (p && p !== block) { if (SKIP_TAGS.has(p.tagName)) return NodeFilter.FILTER_REJECT; p = p.parentElement; }
        return NodeFilter.FILTER_ACCEPT;
      },
    });
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      nodes.push({ node: n, start: text.length });
      text += n.data;
      if (text.length > 30000) break;
    }
    const me = nodes.find((x) => x.node === node);
    if (!me) return { text: node.data, nodes: [{ node, start: 0 }], base: 0 };
    return { text, nodes, base: me.start };
  }

  function locate(nodes, pos) {
    let lo = 0, hi = nodes.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (nodes[mid].start <= pos) lo = mid; else hi = mid - 1;
    }
    const n = nodes[lo];
    return { node: n.node, offset: Math.min(pos - n.start, n.node.data.length) };
  }

  function wordBounds(text, g) {
    if (!WORD_CHAR.test(text[g] || '')) {
      if (g > 0 && WORD_CHAR.test(text[g - 1])) g--; else return null;
    }
    let s = g, e = g;
    while (s > 0 && WORD_CHAR.test(text[s - 1])) s--;
    while (e < text.length && WORD_CHAR.test(text[e])) e++;
    while (s < e && /['’\-‑\u00ad]/.test(text[s])) s++;
    while (e > s && /['’\-‑\u00ad]/.test(text[e - 1])) e--;
    if (e <= s || !LETTER.test(text.slice(s, e))) return null;
    return [s, e];
  }

  function nextWords(text, e, count) {
    const out = [];
    let pos = e;
    for (let i = 0; i < count; i++) {
      const m = /^[ \t ]+/.exec(text.slice(pos, pos + 10));
      if (!m) break;
      const b = wordBounds(text, pos + m[0].length);
      if (!b || b[0] !== pos + m[0].length) break;
      out.push({ word: text.slice(b[0], b[1]), end: b[1] });
      pos = b[1];
    }
    return out;
  }

  function sentenceAround(text, s, e) {
    let a = s;
    while (a > 0 && s - a < 400) {
      const c = text[a - 1];
      if (c === '\n' || (/[.!?…]/.test(c) && /\s/.test(text[a] || ' '))) break;
      a--;
    }
    let b = e;
    while (b < text.length && b - e < 400) {
      const c = text[b];
      b++;
      if (c === '\n') { b--; break; }
      if (/[.!?…]/.test(c) && (b >= text.length || /\s/.test(text[b]))) break;
    }
    return { a, b };
  }

  function textAt(x, y) {
    if (IS_DOCS && settings.googleDocs !== false) {
      const d = docsTextAt(x, y);
      if (d) return d;
    }
    const c = caretAt(x, y);
    if (!c || !c.node) return null;
    let { node, offset } = c;
    if (node.nodeType === Node.ELEMENT_NODE && (node.tagName === 'INPUT' || node.tagName === 'TEXTAREA')) return inputTextAt(node, x, y, offset);
    if (node.nodeType !== Node.TEXT_NODE) return null;
    if (host && host.contains(node)) return null;
    if (!charHit(node, offset, x, y)) return null;
    const col = collect(node);
    const g = col.base + offset;
    const b = wordBounds(col.text, g);
    if (!b) return null;
    const [s, e] = b;
    const following = nextWords(col.text, e, 2);
    const sent = sentenceAround(col.text, s, e);
    const raw = col.text.slice(sent.a, sent.b);
    const lead = raw.length - raw.trimStart().length;
    const sentence = clean(raw.trim().replace(/\s+/g, ' '));
    const ws = (t) => clean(t.replace(/\s+/g, ' '));
    return {
      key: `${s}:${e}:${col.text.length}`,
      word: clean(col.text.slice(s, e)),
      following: following.map((f) => clean(f.word)),
      rangeFor(nWords) {
        const end = nWords > 1 && following[nWords - 2] ? following[nWords - 2].end : e;
        const r = document.createRange();
        const st = locate(col.nodes, s), en = locate(col.nodes, end);
        r.setStart(st.node, st.offset); r.setEnd(en.node, en.offset);
        return r;
      },
      ctx(nWords) {
        const end = nWords > 1 && following[nWords - 2] ? following[nWords - 2].end : e;
        return {
          scanned: clean(col.text.slice(s, end)),
          sentence,
          clozePrefix: ws(col.text.slice(sent.a + lead, s)).trimStart(),
          clozeBody: clean(col.text.slice(s, end)),
          clozeSuffix: ws(col.text.slice(end, sent.b)).trimEnd(),
          url: location.href,
          title: document.title,
        };
      },
    };
  }

  // ---------------------------------------------------------------- Google Docs
  // Docs paints text on a canvas. With the annotation mode switched on (content/google-docs.js)
  // each run of text also gets an invisible <rect aria-label="text" data-font-css="…"> on top,
  // grouped per paragraph. We rebuild the paragraph's text from those and measure where the
  // pointer is within the run.
  const IS_DOCS = location.hostname === 'docs.google.com';
  const DOCS_RECT = '.kix-canvas-tile-content svg > g > rect[aria-label]';
  let docsStyle = null, measureCtx = null;

  function docsRectAt(x, y) {
    if (!docsStyle) {
      docsStyle = document.createElement('style');
      // the overlay normally ignores the mouse; let the rects be hit-tested for a moment
      docsStyle.textContent = '.kix-canvas-tile-content{pointer-events:none!important}' + DOCS_RECT + '{pointer-events:all!important}';
      docsStyle.disabled = true;
      (document.head || document.documentElement).appendChild(docsStyle);
    }
    docsStyle.disabled = false;
    let el;
    try { el = document.elementsFromPoint(x, y).find((e) => e.matches && e.matches(DOCS_RECT)); }
    finally { docsStyle.disabled = true; }
    return el || null;
  }

  function measure(text, font) {
    measureCtx = measureCtx || document.createElement('canvas').getContext('2d');
    measureCtx.font = font || '16px sans-serif';
    return measureCtx.measureText(text).width;
  }

  function numAttr(el, a) { const v = parseFloat(el.getAttribute(a)); return Number.isFinite(v) ? v : null; }

  function docsTextAt(x, y) {
    const rect = docsRectAt(x, y);
    if (!rect) return null;
    const runs = [...rect.parentNode.children].filter((r) => r.matches && r.matches('rect[aria-label]') && r.getAttribute('aria-label'));
    let text = '', base = 0, prev = null;
    for (const r of runs) {
      const label = r.getAttribute('aria-label');
      if (prev && !/\s$/.test(text) && !/^\s/.test(label)) {
        if (prev.getAttribute('transform') !== r.getAttribute('transform')) {
          // next line: a word that was hyphenated at the line end continues without a space
          if (!/[­]$/.test(text)) text += ' ';
        } else {
          const px = numAttr(prev, 'x'), pw = numAttr(prev, 'width'), ph = numAttr(prev, 'height'), rx = numAttr(r, 'x');
          if (px !== null && pw !== null && ph && rx !== null && rx - (px + pw) > ph * 0.1 && !/^[.,;:!?)»”’]/.test(label)) text += ' ';
        }
      }
      if (r === rect) base = text.length;
      text += label;
      prev = r;
    }
    // where in this run is the pointer?
    const label = rect.getAttribute('aria-label');
    const font = rect.getAttribute('data-font-css') || '';
    const box = rect.getBoundingClientRect();
    const full = measure(label, font) || 1;
    const scale = box.width / full;
    const dx = x - box.left;
    let i = 0;
    while (i < label.length && measure(label.slice(0, i + 1), font) * scale < dx) i++;
    if (i >= label.length) i = label.length - 1;
    const b = wordBounds(text, base + i);
    if (!b) return null;
    const [s, e] = b;
    const following = nextWords(text, e, 2);
    const sent = sentenceAround(text, s, e);
    // popup anchor: the word's extent within this run (or the run itself if it spans runs)
    const ws = Math.max(s - base, 0), we = Math.min(e - base, label.length);
    const left = box.left + measure(label.slice(0, ws), font) * scale;
    const right = box.left + measure(label.slice(0, we), font) * scale;
    const norm = (t) => clean(t.replace(/\s+/g, ' '));
    return {
      key: `docs:${s}:${e}:${text.length}:${Math.round(box.top)}`,
      word: clean(text.slice(s, e)),
      following: following.map((f) => clean(f.word)),
      rangeFor: () => null,
      anchor: { left, right, top: box.top, bottom: box.bottom },
      ctx(nWords) {
        const end = nWords > 1 && following[nWords - 2] ? following[nWords - 2].end : e;
        return {
          scanned: clean(text.slice(s, end)),
          sentence: norm(text.slice(sent.a, sent.b).trim()),
          clozePrefix: norm(text.slice(sent.a, s)).trimStart(),
          clozeBody: clean(text.slice(s, end)),
          clozeSuffix: norm(text.slice(end, sent.b)).trimEnd(),
          url: location.href,
          title: document.title,
        };
      },
    };
  }

  function inputTextAt(el, x, y, offset) {
    const text = el.value || '';
    if (typeof offset !== 'number' || offset > text.length) return null;
    const b = wordBounds(text, offset);
    if (!b) return null;
    const [s, e] = b;
    const following = nextWords(text, e, 2);
    const sent = sentenceAround(text, s, e);
    return {
      key: `input:${s}:${e}`,
      word: clean(text.slice(s, e)),
      following: following.map((f) => clean(f.word)),
      input: el,
      rangeFor: () => null,
      anchor: { left: x, right: x, top: y - 10, bottom: y + 10 },
      ctx(nWords) {
        const end = nWords > 1 && following[nWords - 2] ? following[nWords - 2].end : e;
        return { scanned: clean(text.slice(s, end)), sentence: clean(text.slice(sent.a, sent.b).trim()), clozePrefix: clean(text.slice(sent.a, s).trimStart()), clozeBody: clean(text.slice(s, end)), clozeSuffix: clean(text.slice(end, sent.b).trimEnd()), url: location.href, title: document.title };
      },
    };
  }

  // ---------------------------------------------------------------- scanning
  async function scan(x, y, opts = {}) {
    if (!settings.enabled) return;
    const hit = textAt(x, y);
    if (!hit) return;
    if (current && current.key === hit.key && isVisible()) return;
    const seq = ++scanSeq;
    let res;
    try {
      res = await browser.runtime.sendMessage({ action: 'lookup', text: hit.word, following: hit.following });
    } catch (e) {
      console.warn('[sanakaveri] lookup failed', e);
      return;
    }
    if (seq !== scanSeq) return;
    if (!res.noDictionary && !res.groups.length && !res.compounds.length) return;
    const range = hit.rangeFor(res.matchedWords || 1);
    ensurePopup();
    if (current && current.selected) hide();
    current = { key: hit.key, ctx: hit.ctx(res.matchedWords || 1), range, selected: false };
    anchorRect = range ? range.getBoundingClientRect() : hit.anchor;
    if (range && settings.selectText && !opts.touch) {
      const sel = window.getSelection();
      if (sel) { sel.removeAllRanges(); sel.addRange(range); current.selected = true; }
    }
    view.show(res);
  }

  function modifierHeld(e) {
    switch (settings.modifier) {
      case 'shift': return e.shiftKey;
      case 'alt': return e.altKey;
      case 'ctrl': return e.ctrlKey || e.metaKey;
      case 'none': return true;
      default: return false;
    }
  }

  const MOD_KEYS = { shift: ['Shift'], alt: ['Alt'], ctrl: ['Control', 'Meta'] };

  // Touch screens send imitation mouse events after a tap; ignore those for hover scanning.
  let lastTouch = 0;
  const recentTouch = () => Date.now() - lastTouch < 1000;

  document.addEventListener('mousemove', (e) => {
    if (recentTouch()) return;
    lastX = e.clientX; lastY = e.clientY;
    if (!settings.enabled || inPopup(e)) return;
    if (!modifierHeld(e)) return;
    clearTimeout(scanTimer);
    const delay = settings.modifier === 'none' ? settings.hoverDelay : 30;
    scanTimer = setTimeout(() => scan(lastX, lastY), delay);
  }, { passive: true, capture: true });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && isVisible()) { hide(); return; }
    if (!settings.enabled || e.repeat) return;
    const keys = MOD_KEYS[settings.modifier];
    if (keys && keys.includes(e.key)) scan(lastX, lastY);
  }, true);

  // Close on a click or tap outside the popup.
  document.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'touch') lastTouch = Date.now();
    if (isVisible() && !inPopup(e)) hide();
  }, true);

  // ---------------------------------------------------------------- tap to look up (phones, tablets)
  // A short tap that doesn't move is a lookup, unless it lands on something tappable (a link, button,
  // form field…) or the user is selecting text. Scrolls and long presses are left alone.
  const TAPPABLE = 'a[href], button, input, textarea, select, label, summary, video, audio, [contenteditable=""], [contenteditable="true"], '
    + '[role="button"], [role="link"], [role="tab"], [role="menuitem"], [role="checkbox"], [role="switch"], [role="option"]';
  let tap = null;
  document.addEventListener('pointerdown', (e) => {
    tap = e.pointerType === 'touch' && e.isPrimary ? { id: e.pointerId, x: e.clientX, y: e.clientY, t: Date.now() } : null;
  }, { capture: true, passive: true });
  document.addEventListener('pointercancel', () => { tap = null; }, { capture: true, passive: true });
  document.addEventListener('pointerup', (e) => {
    const t = tap; tap = null;
    if (!t || e.pointerId !== t.id || e.pointerType !== 'touch') return;
    lastTouch = Date.now();
    if (!settings.enabled || settings.tapLookup === false || inPopup(e)) return;
    if (Date.now() - t.t > 500 || Math.hypot(e.clientX - t.x, e.clientY - t.y) > 10) return;
    const el = e.target && e.target.nodeType === 1 ? e.target : e.target && e.target.parentElement;
    if (el && el.closest && el.closest(TAPPABLE)) return;
    const sel = window.getSelection();
    if (sel && !sel.isCollapsed && !(current && current.selected)) return;
    lastX = e.clientX; lastY = e.clientY;
    scan(e.clientX, e.clientY, { touch: true });
  }, { capture: true, passive: true });

  window.addEventListener('blur', () => clearTimeout(scanTimer));
  // Close when the window changes width (e.g. rotating a phone) or the page is zoomed. Height-only
  // changes are ignored: mobile browsers resize the window when their toolbar slides in and out.
  let lastW = window.innerWidth;
  window.addEventListener('resize', () => {
    if (window.innerWidth !== lastW && isVisible()) hide();
    lastW = window.innerWidth;
  });
  if (window.visualViewport) {
    let lastScale = window.visualViewport.scale;
    window.visualViewport.addEventListener('resize', () => {
      const sc = window.visualViewport.scale;
      if (Math.abs(sc - lastScale) > 0.01 && isVisible()) hide();
      lastScale = sc;
    });
  }
})();
