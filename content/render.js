/*
 * Popup UI renderer shared by the in-page popup (inside a closed shadow root)
 * and the extension's search page. Everything from the dictionary is escaped
 * before it is put into HTML.
 */
(function (root) {
  'use strict';

  const esc = (s) => String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

  /* Second line of defence: the popup markup is parsed in a separate, inert document and only a
   * short list of formatting tags and harmless attributes is kept before anything reaches the page.
   * Anything else (scripts, event handlers, links, styles, images…) is dropped, so even a malformed
   * dictionary entry can't run code or load anything. */
  const SAFE_TAGS = new Set(['B', 'I', 'U', 'EM', 'STRONG', 'SMALL', 'SUB', 'SUP', 'CODE', 'BR', 'SPAN', 'DIV', 'P', 'H4',
    'OL', 'UL', 'LI', 'TABLE', 'THEAD', 'TBODY', 'TR', 'TH', 'TD', 'BUTTON']);
  const SAFE_ATTR = /^(class|title|hidden|disabled|colspan|rowspan|data-[a-z-]+)$/;
  function sanitize(node) {
    for (const child of [...node.childNodes]) {
      if (child.nodeType === 3) continue; // text
      if (child.nodeType !== 1 || !SAFE_TAGS.has(child.tagName)) {
        // unknown element: keep only its text; comments etc.: drop
        if (child.nodeType === 1 && !/^(SCRIPT|STYLE|TEMPLATE|IFRAME|OBJECT|EMBED|SVG|MATH)$/.test(child.tagName)) {
          child.replaceWith(child.ownerDocument.createTextNode(child.textContent));
        } else child.remove();
        continue;
      }
      for (const a of [...child.attributes]) if (!SAFE_ATTR.test(a.name)) child.removeAttribute(a.name);
      sanitize(child);
    }
  }
  function setHtml(el, html) {
    const doc = new DOMParser().parseFromString(`<!DOCTYPE html><body>${html}`, 'text/html');
    sanitize(doc.body);
    el.replaceChildren(...[...doc.body.childNodes].map((n) => document.importNode(n, true)));
  }

  const CSS = `
:host { all: initial; }
.fp-root {
  --bg: #ffffff; --fg: #1d1f24; --muted: #6b7280; --border: #d8dbe2; --accent: #1f5fbf;
  --accent-bg: #e8f0fc; --chip: #f2f4f7; --ok: #1a7f37; --warn: #b42318; --shadow: 0 8px 28px rgba(0,0,0,.18);
  font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  color: var(--fg); background: var(--bg); line-height: 1.4; text-align: left;
  box-sizing: border-box;
}
.fp-root.dark {
  --bg: #1e2026; --fg: #e6e8ec; --muted: #9aa1ad; --border: #3a3e48; --accent: #7fb0ff;
  --accent-bg: #23324d; --chip: #2a2d35; --ok: #5cc27a; --warn: #ff8a80; --shadow: 0 8px 28px rgba(0,0,0,.55);
}
.fp-root *, .fp-root *::before, .fp-root *::after { box-sizing: border-box; }
.fp-frame { border: 1px solid var(--border); border-radius: 8px; box-shadow: var(--shadow); overflow: auto; background: var(--bg); }
.fp-page .fp-frame { box-shadow: none; overflow: visible; }
.fp-header { display: flex; align-items: center; gap: 6px; padding: 6px 10px; border-bottom: 1px solid var(--border);
  font-size: .8em; color: var(--muted); position: sticky; top: 0; background: var(--bg); z-index: 1; }
.fp-header .fp-query { font-weight: 600; color: var(--fg); }
.fp-spacer { flex: 1; }
.fp-btn { all: unset; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; min-width: 24px; height: 24px;
  padding: 0 6px; border-radius: 5px; border: 1px solid var(--border); color: var(--fg); background: var(--bg); font-size: 13px; line-height: 1;
  font-family: inherit; }
.fp-btn:hover { background: var(--accent-bg); border-color: var(--accent); }
.fp-btn.fp-exists { color: var(--ok); border-color: var(--ok); }
.fp-btn.fp-error { color: var(--warn); border-color: var(--warn); }
.fp-btn[disabled] { opacity: .5; cursor: default; }
.fp-entry { padding: 9px 12px 10px; border-bottom: 1px solid var(--border); }
.fp-entry:last-child { border-bottom: 0; }
.fp-head { display: flex; align-items: baseline; gap: 8px; flex-wrap: wrap; }
.fp-word { font-size: 1.45em; font-weight: 650; }
.fp-ipa { color: var(--muted); font-size: .9em; }
.fp-freq { align-self: center; font-size: .72em; font-weight: 600; color: var(--fg); background: var(--chip); border: 1px solid var(--border);
  border-radius: 4px; padding: 1px 6px; white-space: nowrap; font-variant-numeric: tabular-nums; }
.fp-head .fp-actions { margin-left: auto; display: inline-flex; gap: 4px; align-self: center; }
.fp-reasons { font-size: .8em; color: var(--muted); margin-top: 2px; }
.fp-reasons b { color: var(--fg); font-weight: 600; }
.fp-pos { display: inline-block; margin-top: 6px; font-size: .75em; text-transform: uppercase; letter-spacing: .04em;
  color: var(--accent); background: var(--accent-bg); padding: 1px 6px; border-radius: 4px; }
.fp-senses { margin: 4px 0 0; padding-left: 1.5em; }
.fp-senses li { margin: 2px 0; }
.fp-tag { font-size: .75em; color: var(--muted); border: 1px solid var(--border); border-radius: 4px; padding: 0 4px; margin-right: 4px; white-space: nowrap; }
.fp-ex { font-size: .85em; color: var(--muted); margin: 1px 0 3px; }
.fp-ex i { font-style: italic; }
.fp-link { color: var(--accent); cursor: pointer; text-decoration: underline; text-decoration-style: dotted; text-underline-offset: 2px; }
.fp-comp, .fp-etym { font-size: .85em; margin-top: 6px; color: var(--muted); }
.fp-comp b { color: var(--fg); }
.fp-section { padding: 6px 12px; font-size: .75em; text-transform: uppercase; letter-spacing: .05em; color: var(--muted);
  background: var(--chip); border-bottom: 1px solid var(--border); }
.fp-parts { display: flex; flex-wrap: wrap; align-items: stretch; gap: 4px; margin-top: 6px; }
.fp-part { background: var(--chip); border: 1px solid var(--border); border-radius: 6px; padding: 3px 8px; max-width: 100%; }
.fp-part .fp-link { font-weight: 600; font-size: 1.05em; }
.fp-part-gloss { display: block; font-size: .8em; color: var(--muted); }
.fp-part-note { display: block; font-size: .72em; color: var(--muted); font-style: italic; }
.fp-plus { align-self: center; color: var(--muted); font-weight: 600; }
.fp-alt { opacity: .8; }
.fp-alt .fp-word { font-size: 1.15em; }
.fp-empty { padding: 14px 12px; color: var(--muted); }
.fp-toast { padding: 6px 12px; font-size: .8em; border-top: 1px solid var(--border); }
.fp-toast.ok { color: var(--ok); } .fp-toast.err { color: var(--warn); }
.fp-root { position: relative; }
.fp-gram { cursor: pointer; text-decoration: underline dotted; text-underline-offset: 2px; }
.fp-gram:hover { color: var(--accent); }
.fp-tag.fp-gram { text-decoration: none; }
.fp-tag.fp-gram:hover { border-color: var(--accent); }
.fp-affix { font-style: italic; }
.fp-side { position: absolute; top: 0; z-index: 2; background: var(--bg); color: var(--fg); border: 1px solid var(--border);
  border-radius: 8px; box-shadow: var(--shadow); overflow: auto; font-size: .93em; }
.fp-side-head { display: flex; align-items: baseline; gap: 8px; padding: 8px 10px 6px 12px; border-bottom: 1px solid var(--border);
  position: sticky; top: 0; background: var(--bg); }
.fp-side-title { font-weight: 650; font-size: 1.2em; }
.fp-side-fi { color: var(--muted); font-size: .85em; font-style: italic; }
.fp-side-head .fp-btn { margin-left: auto; align-self: center; }
.fp-side-body { padding: 6px 12px 12px; }
.fp-side-body p { margin: 6px 0; }
.fp-side-body h4 { margin: 10px 0 3px; font-size: .78em; text-transform: uppercase; letter-spacing: .05em; color: var(--accent); }
.fp-side-body ul { margin: 2px 0; padding-left: 1.3em; }
.fp-side-body li { margin: 2px 0; }
.fp-tbl { border-collapse: collapse; margin: 6px 0; width: 100%; }
.fp-tbl td { border-bottom: 1px solid var(--border); padding: 3px 6px 3px 0; vertical-align: top; }
.fp-more { font-size: .9em; color: var(--muted); }
.fp-side-links { margin-top: 12px; padding-top: 8px; border-top: 1px solid var(--border); display: flex; flex-direction: column; gap: 4px; font-size: .9em; }
`;

  const NICE_SOURCE = { exact: '', form: '', formof: '', rule: 'guessed', phrase: 'expression' };

  function senseHtml(s, opts) {
    const tags = (s.tags || []).map((t) => {
      const label = t.replace(/-/g, ' ');
      const topic = Gr() && Gr().topicFor(label);
      return topic ? `<span class="fp-tag fp-gram" data-gram="${topic}">${esc(label)}</span>` : `<span class="fp-tag">${esc(label)}</span>`;
    }).join('');
    // grammar terms in "inessive singular of talo"-style glosses are clickable
    let g = s.isForm && Gr() ? Gr().linkify(s.g || '') : esc(s.g || '');
    // make "form of X" targets clickable
    for (const target of s.of || []) {
      const e = esc(target);
      const re = new RegExp(`(^|[^\\p{L}])(${e.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})(?=$|[^\\p{L}])`, 'u');
      if (re.test(g)) g = g.replace(re, `$1<span class="fp-link" data-term="${e}">$2</span>`);
      else if (Gr() && Gr().isAffix(target)) g += ` → <span class="fp-link fp-affix" data-affix="${e}">${e}</span>`;
      else g += ` → <span class="fp-link" data-term="${e}">${e}</span>`;
    }
    const ex = opts.showExamples && s.ex ? `<div class="fp-ex">${esc(s.ex.t)}${s.ex.e ? ` — <i>${esc(s.ex.e)}</i>` : ''}</div>` : '';
    return `<li>${tags}${g}${ex}</li>`;
  }

  const Gr = () => root.FiGrammar;
  const isAffix = (t) => /^-[\p{L}]|[\p{L}]-$/u.test(String(t).trim());

  function compHtml(parts, glossMap) {
    return parts.map((c) => {
      const gl = glossMap && glossMap[c] ? ` <span>(${esc(glossMap[c])})</span>` : '';
      if (isAffix(c)) return `<span class="fp-link fp-affix" data-affix="${esc(c)}" title="What does this suffix do?"><b>${esc(c)}</b></span>${gl}`;
      return `<span class="fp-link" data-term="${esc(c)}"><b>${esc(c)}</b></span>${gl}`;
    }).join(' + ');
  }

  // word frequency rank of the dictionary form (Kotus Parole list; 1 = most common)
  const freqBox = (rank, st) => (rank && (!st || st.showFrequency !== false)
    ? `<span class="fp-freq" title="Frequency rank ${rank.toLocaleString('en')}: the ${ordinal(rank)} most common Finnish word (counted by dictionary form, Kotus Parole corpus)">frequency: ${rank.toLocaleString('en')}</span>` : '');
  const ordinal = (n) => n + (n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
  const reasonsHtml = (reasons) => `<div class="fp-reasons">« ${reasons.map((x) => `<b>${Gr() ? Gr().linkify(x) : esc(x)}</b>`).join(' · ')} »</div>`;

  class PopupView {
    /**
     * @param {HTMLElement} mount   element to render into
     * @param {object} host         {settings, getContext():ctx, onResize?(), onClose?()}
     */
    constructor(mount, host) {
      this.mount = mount;
      this.host = host;
      this.history = [];
      this.current = null;
      this.items = [];
      mount.addEventListener('click', (e) => this.onClick(e));
    }

    get settings() { return this.host.settings(); }

    themeClass() {
      const t = this.settings.theme;
      const dark = t === 'dark' || (t === 'auto' && root.matchMedia && root.matchMedia('(prefers-color-scheme: dark)').matches);
      return dark ? 'dark' : '';
    }

    show(result, { push = false } = {}) {
      if (push && this.current) this.history.push(this.current);
      if (!push) this.history = [];
      this.current = result;
      this.render();
    }

    async navigate(term) {
      const res = await browser.runtime.sendMessage({ action: 'lookup', text: term, following: [] });
      this.show(res, { push: true });
    }

    back() {
      if (!this.history.length) return;
      this.current = this.history.pop();
      this.render();
    }

    render() {
      const r = this.current;
      const st = this.settings;
      this.items = [];
      const out = [];
      const groups = r.groups || [];
      const compounds = r.compounds || [];
      out.push(`<div class="fp-header">${this.history.length ? '<button class="fp-btn" data-act="back" title="Back">←</button>' : ''}`
        + `<span class="fp-query">${esc(r.text)}</span><span class="fp-spacer"></span>`
        + `<button class="fp-btn" data-act="search" title="Open in search page">⌕</button>`
        + `<button class="fp-btn" data-act="options" title="Settings">⚙</button>`
        + (this.host.onClose ? '<button class="fp-btn" data-act="close" title="Close (Esc)">✕</button>' : '')
        + '</div>');

      if (r.noDictionary) {
        out.push('<div class="fp-empty">No dictionary available. <span class="fp-link" data-act="options">Open the settings</span> to import a Wiktionary JSON file.</div>');
      } else if (!groups.length && !compounds.length) {
        out.push(`<div class="fp-empty">No results for “${esc(r.text)}”.</div>`);
      }

      for (const g of groups) {
        const idx = this.items.push({ headword: g.headword, word: g.word, reasons: g.reasons, entries: g.entries, compGloss: g.compGloss, freq: g.freq }) - 1;
        const ipa = g.entries.map((e) => e.ipa).find(Boolean);
        const audio = g.entries.map((e) => e.audio).find(Boolean);
        const src = NICE_SOURCE[g.source] ? ` <span class="fp-tag">${NICE_SOURCE[g.source]}</span>` : '';
        out.push('<div class="fp-entry">');
        out.push(`<div class="fp-head"><span class="fp-word">${esc(g.word)}</span>${ipa ? `<span class="fp-ipa">${esc(ipa)}</span>` : ''}${freqBox(g.freq, st)}${src}`
          + '<span class="fp-actions">'
          + (audio ? `<button class="fp-btn" data-act="audio" data-url="${esc(audio)}" title="Play pronunciation">🔊</button>` : '')
          + (st.anki.enabled ? `<button class="fp-btn fp-anki" data-act="anki" data-i="${idx}" title="Add to Anki">＋</button>` : '')
          + '</span></div>');
        if (g.reasons && g.reasons.length) {
          out.push(reasonsHtml(g.reasons));
        }
        for (const e of g.entries) {
          if (e.pos) out.push(`<span class="fp-pos">${esc(e.pos)}</span>`);
          out.push(`<ol class="fp-senses">${e.senses.map((s) => senseHtml(s, st)).join('')}</ol>`);
          if (e.comp) {
            const derived = e.comp.some(isAffix);
            const label = derived ? 'Formed from' : `<span class="fp-gram" data-gram="compound">Compound</span>`;
            out.push(`<div class="fp-comp">${label}: ${compHtml(e.comp, g.compGloss)}</div>`);
          }
          if (st.showEtymology && e.etym) out.push(`<div class="fp-etym">${esc(e.etym)}</div>`);
        }
        out.push('</div>');
      }

      if (compounds.length) {
        const known = groups.length > 0;
        out.push(`<div class="fp-section">${known ? 'Compound analysis' : 'Not in dictionary — compound analysis'}</div>`);
        compounds.forEach((c, n) => {
          const last = c.parts[c.parts.length - 1];
          const idx = this.items.push({ headword: c.lemma, word: c.lemma, reasons: last.reasons || [], entries: [], compound: c }) - 1;
          out.push(`<div class="fp-entry${n ? ' fp-alt' : ''}">`);
          out.push(`<div class="fp-head"><span class="fp-word">${esc(c.lemma)}</span>${n ? '<span class="fp-tag">alternative</span>' : ''}`
            + '<span class="fp-actions">'
            + (st.anki.enabled ? `<button class="fp-btn fp-anki" data-act="anki" data-i="${idx}" title="Add to Anki">＋</button>` : '')
            + '</span></div>');
          if (last.reasons && last.reasons.length) {
            out.push(reasonsHtml(last.reasons));
          }
          out.push('<div class="fp-parts">');
          out.push(c.parts.map((p) => {
            const note = p.surface !== p.lemma ? `<span class="fp-part-note">${esc(p.surface)} → ${esc(p.lemma)}${p.reasons && p.reasons.length ? ` (${p.reasons.map((x) => (Gr() ? Gr().linkify(x) : esc(x))).join(', ')})` : ''}</span>` : '';
            return `<span class="fp-part"><span class="fp-link" data-term="${esc(p.lemma)}">${esc(p.word || p.lemma)}</span>`
              + `${p.gloss ? `<span class="fp-part-gloss">${esc(p.gloss)}</span>` : ''}${note}</span>`;
          }).join('<span class="fp-plus">+</span>'));
          out.push('</div></div>');
        });
      }
      out.push('<div class="fp-toast" hidden></div>');

      this.side = null; // re-rendering closes the side panel
      setHtml(this.mount, `<div class="fp-frame">${out.join('')}</div>`);
      this.mount.className = `fp-root ${this.themeClass()} ${this.mount.dataset.page ? 'fp-page' : ''}`;
      this.mount.style.fontSize = `${st.fontSize}px`;
      if (this.host.onRender) this.host.onRender();
      if (st.autoPlayAudio && !this.history.length) {
        const a = groups.flatMap((g) => g.entries).map((e) => e.audio).find(Boolean);
        if (a) browser.runtime.sendMessage({ action: 'playAudio', url: a }).catch(() => {});
      }
      this.checkAnki();
    }

    // ------------------------------------------------------------ side panel
    openSide(title, subtitle, bodyHtml, links) {
      if (!this.side || !this.side.isConnected) {
        this.side = document.createElement('div');
        this.side.className = 'fp-side';
        this.mount.appendChild(this.side);
      }
      const linkHtml = (links || []).filter(Boolean).map(([label, url]) =>
        `<span class="fp-link" data-act="open-url" data-url="${esc(url)}">${esc(label)} ↗</span>`).join('');
      setHtml(this.side, `<div class="fp-side-head"><span class="fp-side-title">${esc(title)}</span>`
        + (subtitle ? `<span class="fp-side-fi">${esc(subtitle)}</span>` : '')
        + '<button class="fp-btn" data-act="side-close" title="Close">✕</button></div>'
        + `<div class="fp-side-body">${bodyHtml}${linkHtml ? `<div class="fp-side-links">${linkHtml}</div>` : ''}</div>`);
      this.side.scrollTop = 0;
      this.placeSide();
    }

    placeSide() {
      const side = this.side;
      if (!side) return;
      const r = this.mount.getBoundingClientRect();
      // the popup may be scaled (pinch zoom): measure in its own units, against the visible area
      const k = (this.mount.offsetWidth && r.width / this.mount.offsetWidth) || 1;
      const vv = root.visualViewport;
      const visL = vv ? vv.offsetLeft : 0, visT = vv ? vv.offsetTop : 0;
      const visR = visL + (vv ? vv.width : root.innerWidth), visB = visT + (vv ? vv.height : root.innerHeight);
      const roomRight = (visR - r.right) / k - 16, roomLeft = (r.left - visL) / k - 16;
      const vh = (visB - visT) / k, topIn = (r.top - visT) / k;
      side.style.top = '0px';
      if (Math.max(roomRight, roomLeft) >= 260) {
        // beside the popup, on the side with more room (right preferred)
        const right = roomRight >= Math.min(380, roomLeft) || roomRight >= 380;
        const w = Math.min(380, right ? roomRight : roomLeft);
        side.style.width = `${w}px`;
        side.style.left = right ? `${r.width + 8}px` : `${-w - 8}px`;
      } else {
        side.style.left = '0px'; // no room: cover the popup (✕ returns to it)
        side.style.width = `${Math.max(r.width, 260)}px`;
      }
      const maxH = Math.max(200, Math.min(this.settings.popupHeight + 120, vh - Math.max(topIn, 0) - 8));
      side.style.maxHeight = `${maxH}px`;
    }

    openGrammar(id) {
      const t = Gr() && Gr().TOPICS[id];
      if (!t) return;
      this.openSide(t.title, t.fi, t.html, [t.url && ['Full lesson on uusikielemme.fi', t.url]]);
    }

    async openAffix(affix) {
      const res = await browser.runtime.sendMessage({ action: 'lookupAffix', affix });
      const st = this.settings;
      const body = [];
      if (!res.groups.length) body.push(`<p>No Wiktionary entry for <b>${esc(affix)}</b>.</p>`);
      for (const g of res.groups) {
        if (res.groups.length > 1) body.push(`<h4>${esc(g.affix)}</h4>`);
        for (const e of g.entries) {
          if (e.pos) body.push(`<span class="fp-pos">${esc(e.pos)}</span>`);
          body.push(`<ol class="fp-senses">${e.senses.map((s) => senseHtml(s, st)).join('')}</ol>`);
          if (st.showEtymology && e.etym) body.push(`<p class="fp-more">${esc(e.etym.slice(0, 300))}${e.etym.length > 300 ? '…' : ''}</p>`);
        }
      }
      const G = Gr();
      const page = G && [res.affix, ...res.groups.map((g) => g.affix)].map((a) => G.SUFFIX_PAGES[a]).find(Boolean);
      const kind = /^-/.test(res.affix) ? 'suffix' : 'prefix';
      this.openSide(res.affix, kind, body.join(''), [
        page ? ['Words with this ending on uusikielemme.fi', page] : G && ['Finnish derivational suffixes on uusikielemme.fi', G.DERIVATION_OVERVIEW],
        G && ['Wiktionary entry', G.wiktionaryUrl(res.affix)],
      ]);
    }

    toast(msg, kind) {
      const t = this.mount.querySelector('.fp-toast');
      if (!t) return;
      t.hidden = false;
      t.className = `fp-toast ${kind || ''}`;
      t.textContent = msg;
    }

    ankiButtons() { return [...this.mount.querySelectorAll('.fp-anki')]; }

    async checkAnki() {
      const st = this.settings;
      if (!st.anki.enabled || !this.items.length) return;
      const current = this.current;
      const ctx = this.host.getContext();
      try {
        const ok = await browser.runtime.sendMessage({ action: 'ankiCanAdd', list: this.items.map((item) => ({ item, ctx })) });
        if (current !== this.current) return;
        for (const b of this.ankiButtons()) {
          const can = ok[+b.dataset.i];
          if (!can) { b.classList.add('fp-exists'); b.textContent = '✓'; b.title = 'Already in Anki — click to view'; b.dataset.act = 'anki-view'; }
        }
      } catch (e) {
        for (const b of this.ankiButtons()) { b.classList.add('fp-error'); b.title = `Anki: ${e.message}`; }
      }
    }

    async onClick(e) {
      const el = e.target.closest('[data-act], [data-term], [data-gram], [data-affix]');
      if (!el || !this.mount.contains(el)) return;
      e.preventDefault();
      e.stopPropagation();
      const act = el.dataset.act;
      if (!act && el.dataset.gram) return this.openGrammar(el.dataset.gram);
      if (!act && el.dataset.affix) return this.openAffix(el.dataset.affix);
      if (!act && el.dataset.term) {
        if (isAffix(el.dataset.term)) return this.openAffix(el.dataset.term);
        return this.navigate(el.dataset.term);
      }
      try {
        if (act === 'side-close') { if (this.side) this.side.remove(); this.side = null; }
        else if (act === 'open-url') await browser.runtime.sendMessage({ action: 'openUrl', url: el.dataset.url });
        else if (act === 'back') this.back();
        else if (act === 'close') this.host.onClose();
        else if (act === 'options') await browser.runtime.sendMessage({ action: 'openOptions' });
        else if (act === 'search') await browser.runtime.sendMessage({ action: 'openSearch', q: this.current ? this.current.text : '' });
        else if (act === 'audio') await browser.runtime.sendMessage({ action: 'playAudio', url: el.dataset.url });
        else if (act === 'anki') {
          el.disabled = true;
          const item = this.items[+el.dataset.i];
          await browser.runtime.sendMessage({ action: 'ankiAdd', item, ctx: this.host.getContext() });
          el.disabled = false;
          el.classList.remove('fp-error');
          el.classList.add('fp-exists'); el.textContent = '✓'; el.title = 'Added — click to view in Anki'; el.dataset.act = 'anki-view';
          this.toast(`Added “${item.word}” to Anki`, 'ok');
        } else if (act === 'anki-view') {
          await browser.runtime.sendMessage({ action: 'ankiBrowse', item: this.items[+el.dataset.i], ctx: this.host.getContext() });
        }
      } catch (err) {
        el.disabled = false;
        if (act && act.startsWith('anki')) el.classList.add('fp-error');
        this.toast(err.message || String(err), 'err');
      }
    }
  }

  root.FiRender = { CSS, PopupView, esc, setHtml };
})(typeof globalThis !== 'undefined' ? globalThis : this);
