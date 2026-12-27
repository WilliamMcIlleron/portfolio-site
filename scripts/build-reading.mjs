// Rewrites the plain book list and the count in reading/index.html from reading/books.js.
// Run after every change to books.js: node scripts/build-reading.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const at = (p) => new URL(`../reading/${p}`, import.meta.url);
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const day = (d) => new Date(`${d}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

export function loadBooks() {
    const window = {};
    new Function('window', readFileSync(at('books.js'), 'utf8'))(window);
    return window.BOOKS;
}

export function render(html, books) {
    const read = books.filter((b) => b.status === 'read').sort((a, b) => (a.finished < b.finished ? 1 : -1));
    const years = [...new Set(read.map((b) => b.finished.slice(0, 4)))];
    const groups = [
        ['Reading now', books.filter((b) => b.status === 'now')],
        ...years.map((y) => [y, read.filter((b) => b.finished.startsWith(y))]),
        ['To read', books.filter((b) => b.status === 'todo')],
    ];
    const item = (b) => `<li><b>${esc(b.title)}</b> by ${esc(b.author)}${b.finished ? `, finished ${b.when || day(b.finished)}` : ''}${b.loved ? '. Loved it.' : ''}`
        + (b.quotes || []).map((q) => `<blockquote>${esc(q[0] === '“' ? q : `“${q}”`)}</blockquote>`).join('') + '</li>';
    const list = groups.filter(([, g]) => g.length).map(([n, g]) => `<h2>${n}</h2>\n<ul>\n${g.map(item).join('\n')}\n</ul>`).join('\n');
    return html
        .replace(/<!--count-->.*?<!--\/count-->/s, () => `<!--count-->${read.length}<!--/count-->`)
        .replace(/<!--books-->.*?<!--\/books-->/s, () => `<!--books-->\n${list}\n<!--/books-->`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
    const html = readFileSync(at('index.html'), 'utf8');
    const books = loadBooks();
    writeFileSync(at('index.html'), render(html, books));
    console.log(`${books.length} books written`);
}
