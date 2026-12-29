import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { pages, stamp, fingerprint, small, root } from '../scripts/stamp.mjs';

const headers = readFileSync(join(root, '_headers'), 'utf8');

test('every stylesheet, script and picture address matches its contents', () => {
    for (const page of pages()) {
        const html = readFileSync(page, 'utf8');
        assert.equal(stamp(html, page) === html, true, `${page}: run node scripts/stamp.mjs`);
    }
});

test('styles.min.css is up to date with styles.css', () => {
    const read = f => readFileSync(join(root, f), 'utf8').replace(/\r\n/g, '\n');
    assert.equal(read('styles.min.css') === small(read('styles.css')), true, 'run node scripts/stamp.mjs');
});

test('a changed file gets a new address, and other addresses are left alone', () => {
    const page = join(root, 'index.html');
    const v = fingerprint(join(root, 'me.webp'));
    assert.equal(stamp('<img src="/me.webp?v=old" alt="">', page), `<img src="/me.webp?v=${v}" alt="">`);
    assert.equal(stamp('<img srcset="/me.webp 1x, /me.webp?v=1 2x">', page), `<img srcset="/me.webp?v=${v} 1x, /me.webp?v=${v} 2x">`);
    for (const same of ['<a href="https://x.com/a.js">', '<a href="/work/">', '<img src="/not-there.webp">'])
        assert.equal(stamp(same, page), same);
});

test('fonts are kept for a year, so a changed font needs a new file name', () => {
    assert.match(headers, /\/fonts\/\*\r?\n\s+Cache-Control: public, max-age=31536000, immutable/);
    const known = JSON.parse(readFileSync(join(root, 'fonts/fingerprints.json'), 'utf8'));
    for (const f of readdirSync(join(root, 'fonts')).filter(f => f.endsWith('.woff2')))
        assert.equal(fingerprint(join(root, 'fonts', f)), known[f], `${f}: rename it, then add the new name to fonts/fingerprints.json`);
});
