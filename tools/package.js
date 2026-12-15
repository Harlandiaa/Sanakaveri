#!/usr/bin/env node
/* Builds the store packages from this folder:
 *   dist/sanakaveri-firefox-<version>.xpi   Firefox (Manifest V2, uses manifest.json as is)
 *   dist/sanakaveri-chrome-<version>.zip    Chrome / Edge (Manifest V3, manifest generated below)
 *   dist/sanakaveri-source-<version>.zip    source without the generated dictionary
 * Usage: node tools/package.js        (needs the `zip` command) */
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, 'dist');
const fx = JSON.parse(fs.readFileSync(path.join(ROOT, 'manifest.json'), 'utf8'));
const V = fx.version;

const SHARED = ['README.md', 'LICENSE', 'PRIVACY.md', 'background', 'common', 'content', 'dict', 'icons', 'options', 'popup', 'search'];
const FIREFOX_SKIP = ['background/sw.js', 'background/chrome-audio.js']; // Chrome-only

function zip(cwd, out, items, exclude = []) {
  if (fs.existsSync(out)) fs.unlinkSync(out);
  const args = ['-q', '-r', '-9', out, ...items];
  if (exclude.length) args.push('-x', ...exclude);
  execFileSync('zip', args, { cwd, stdio: 'inherit' });
  console.log(`${path.relative(ROOT, out)}  ${(fs.statSync(out).size / 1048576).toFixed(1)} MB`);
}

const CHROME_SUMMARY = 'Hover Finnish words for meanings, grammar, word frequency and compound breakdowns. Understands spoken Finnish. One-click Anki cards.';
if (CHROME_SUMMARY.length > 132) throw new Error(`Chrome summary is ${CHROME_SUMMARY.length} characters; the limit is 132`);

function chromeManifest() {
  const g = fx.content_scripts[0];
  return {
    manifest_version: 3,
    name: fx.name,
    short_name: fx.short_name,
    version: V,
    // Chrome shows this as the store summary (max 132 characters)
    description: CHROME_SUMMARY,
    minimum_chrome_version: '116',
    icons: { 16: 'icons/icon-16.png', 32: 'icons/icon-32.png', 48: 'icons/icon-48.png', 128: 'icons/icon-128.png' },
    permissions: ['storage', 'unlimitedStorage', 'scripting', 'offscreen'],
    host_permissions: fx.permissions.filter((p) => p.includes('://')),
    background: { service_worker: 'background/sw.js' },
    content_scripts: [{ matches: g.matches, js: g.js, all_frames: g.all_frames, run_at: g.run_at }],
    action: { default_title: fx.browser_action.default_title, default_popup: fx.browser_action.default_popup, default_icon: fx.browser_action.default_icon },
    options_ui: fx.options_ui,
    commands: fx.commands,
  };
}

fs.mkdirSync(DIST, { recursive: true });

// Firefox
zip(ROOT, path.join(DIST, `sanakaveri-firefox-${V}.xpi`), ['manifest.json', ...SHARED], FIREFOX_SKIP);

// Chrome: staging folder of symlinks (zip follows them) plus the generated manifest and offscreen page
const stage = path.join(DIST, 'chrome-build');
fs.rmSync(stage, { recursive: true, force: true });
fs.mkdirSync(stage);
for (const item of [...SHARED, 'offscreen']) fs.symlinkSync(path.join(ROOT, item), path.join(stage, item));
fs.writeFileSync(path.join(stage, 'manifest.json'), JSON.stringify(chromeManifest(), null, 2) + '\n');
zip(stage, path.join(DIST, `sanakaveri-chrome-${V}.zip`), ['.']);

// Source (for reviewers / GitHub), without the 300 MB generated dictionary
zip(ROOT, path.join(DIST, `sanakaveri-source-${V}.zip`), ['manifest.json', 'store', 'test', 'tools', 'offscreen', ...SHARED.filter((s) => s !== 'dict')]);

// Store assets, sorted per store in the suggested upload order
const assets = path.join(DIST, 'store-assets');
fs.rmSync(assets, { recursive: true, force: true });
const S = (f) => path.join(ROOT, 'store', f);
const layout = {
  'firefox/screenshots/1-overview.png': S('screenshots/0-overview.png'),
  'firefox/screenshots/2-android-overview.png': S('screenshots/0-android-overview.png'),
  'firefox/screenshots/3-word-and-grammar.png': S('screenshots/1-word-and-grammar.png'),
  'firefox/screenshots/4-compound.png': S('screenshots/2-compound.png'),
  'firefox/screenshots/5-expression-anki.png': S('screenshots/3-expression-anki.png'),
  'firefox/screenshots/6-suffix.png': S('screenshots/4-suffix.png'),
  'firefox/screenshots/extra-android-tap.png': S('screenshots/android-1-tap.png'),
  'firefox/screenshots/extra-android-grammar.png': S('screenshots/android-2-grammar.png'),
  'chrome/screenshots/1-word-and-grammar.png': S('screenshots/1-word-and-grammar.png'),
  'chrome/screenshots/2-compound.png': S('screenshots/2-compound.png'),
  'chrome/screenshots/3-expression-anki.png': S('screenshots/3-expression-anki.png'),
  'chrome/screenshots/4-suffix.png': S('screenshots/4-suffix.png'),
  'chrome/small-promo-tile-440x280.png': S('promo/small-promo-440x280.png'),
  'chrome/marquee-promo-tile-1400x560.png': S('promo/marquee-promo-1400x560.png'),
  'chrome/store-icon-128.png': path.join(ROOT, 'icons/icon-128.png'),
  'LISTING.md': S('LISTING.md'),
  'PRIVACY.md': path.join(ROOT, 'PRIVACY.md'),
};
for (const [to, from] of Object.entries(layout)) {
  fs.mkdirSync(path.dirname(path.join(assets, to)), { recursive: true });
  fs.copyFileSync(from, path.join(assets, to));
}
zip(assets, path.join(DIST, `sanakaveri-store-assets-${V}.zip`), ['.']);
