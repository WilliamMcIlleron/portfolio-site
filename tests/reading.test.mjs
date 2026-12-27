import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { loadBooks, render } from '../scripts/build-reading.mjs';

const books = loadBooks();
const root = new URL('../', import.meta.url);

test('the plain list in the page matches books.js', () => {
    const html = readFileSync(new URL('reading/index.html', root), 'utf8').replace(/\r\n/g, '\n');
    assert.equal(html, render(html, books), 'run: node scripts/build-reading.mjs');
});

test('every book has what the page needs', () => {
    const seen = new Set();
    for (const b of books) {
        assert.ok(b.title && b.author && b.genre && b.country && Number.isInteger(b.year), b.title);
        assert.ok(['read', 'now', 'todo'].includes(b.status), b.title);
        assert.ok(!seen.has(b.title), `twice: ${b.title}`);
        seen.add(b.title);
        if (b.status === 'read') assert.match(b.finished, /^\d{4}-\d\d-\d\d$/, b.title);
        if (b.status !== 'todo') assert.match(b.look, /^#[0-9a-f]{6} #[0-9a-f]{6} #[0-9a-f]{6} [0-4] [asb]$/, b.title);
        for (const p of [b.pic?.src, b.photo].filter(Boolean)) assert.ok(existsSync(new URL('.' + p, root)), p);
    }
});
