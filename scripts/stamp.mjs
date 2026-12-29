// Puts a fingerprint of each file's contents on the end of its address: /styles.css?v=3f2a91c04b
// _headers lets browsers keep these files for a long time, so the address has to change when the file does.
// It also writes styles.min.css (styles.css without its notes, half the size) and puts that inside the home page, so the
// home page can show its text without a second trip. Edit styles.css, never those two.
//   node scripts/stamp.mjs    after changing any .css, .js or picture. tests/stamp.test.mjs fails if you forget.
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, dirname, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

export const root = join(dirname(fileURLToPath(import.meta.url)), '..');
// the demos are samples of other businesses' sites and keep the short default; the rest aren't pages
const SKIP = new Set(['demos', 'node_modules', 'functions', 'tests', 'scripts', 'workers', 'migrations']);

export function pages(dir = root) {
    return readdirSync(dir, { withFileTypes: true }).flatMap(e => {
        if (e.name.startsWith('.') || SKIP.has(e.name)) return [];
        const p = join(dir, e.name);
        return e.isDirectory() ? pages(p) : e.name.endsWith('.html') ? [p] : [];
    });
}

// text files are checked out with either kind of line ending; the fingerprint has to match on both
const text = /\.(css|js)$/;
export function fingerprint(file) {
    const raw = readFileSync(file);
    return createHash('sha256').update(text.test(file) ? raw.toString('utf8').replace(/\r\n/g, '\n') : raw).digest('hex').slice(0, 10);
}

export const small = css => css.replace(/\r\n/g, '\n').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s*\n\s*/g, '\n').trim() + '\n';
const minified = () => small(readFileSync(join(root, 'styles.css'), 'utf8'));

export function stamp(html, page) {
    if (page === join(root, 'index.html'))
        html = html.replace(/(<style id="styles">)[\s\S]*?(<\/style>)/, (_, a, b) => a + minified().trim() + b);
    // href, src, srcset and imagesrcset only, and only our own files: full https:// addresses are left alone
    return html.replace(/(\s(?:href|src|srcset|imagesrcset)=")([^"]+)"/g, (all, name, value) =>
        name + value.replace(/([^\s,"?]+\.(?:css|js|webp))(\?v=[\w]+)?(?=[\s,]|$)/g, (one, path) => {
            if (/^(https?:)?\/\//.test(path)) return one;
            const file = path.startsWith('/') ? join(root, path) : join(dirname(page), path);
            return existsSync(file) ? `${path}?v=${fingerprint(file)}` : one;
        }) + '"');
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
    writeFileSync(join(root, 'styles.min.css'), minified());
    let n = 0;
    for (const page of pages()) {
        const html = readFileSync(page, 'utf8'), next = stamp(html, page);
        if (next !== html) { writeFileSync(page, next); n++; console.log(relative(root, page).split(sep).join('/')); }
    }
    console.log(`${n} page(s) updated`);
}
