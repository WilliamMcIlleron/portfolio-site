/* ==========================================================================
   Mistakes an owner would want to know about today: a call button that dials
   someone else, a WhatsApp link that can't work, a page hidden from Google,
   leftover template text, a hacked page. Pure, like checks.js.

   Every rule was tuned on 522 real South African business sites (Dec 2026).
   It only returns a fact when it FOUND a mistake (pass: false), so a clean
   page gets no extra lines. Evidence is capped text, never HTML.
   ========================================================================== */

const cut = (s, n = 60) => { const t = String(s ?? '').replace(/[\u0000-\u001f\u007f\u200b-\u200f]/g, ' ').replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n - 1).trimEnd() + '…' : t; };
const decode = (s) => String(s ?? '').replace(/&amp;/gi, '&').replace(/&#0?43;|&plus;/gi, '+').replace(/&nbsp;|&#160;/gi, ' ');
const unescape = (s) => { try { return decodeURIComponent(s); } catch { return s; } };

/** Links as { href, text }. Cuts the page at each </a, so the work grows with page size and no faster. */
function links(html) {
    const out = [];
    for (const part of html.split(/<\/a/i)) {
        if (out.length >= 600) break;
        const tail = part.slice(-4000), at = Math.max(tail.lastIndexOf('<a '), tail.lastIndexOf('<A '), tail.lastIndexOf('<a\n'));
        if (at < 0) continue;
        const end = tail.indexOf('>', at);
        if (end < 0) continue;
        const h = /\shref\s{0,9}=\s{0,9}(?:"([^"]*)"|'([^']*)')/i.exec(tail.slice(at, end));
        if (h) out.push({ href: decode(h[1] ?? h[2]).trim(), text: decode(tail.slice(end + 1).replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim() });
    }
    return out;
}

/** 082..., 27 82..., +27 (0)82... -> 082... */
function national(raw) {
    let d = String(raw).replace(/\D/g, '');
    if (d.startsWith('00')) d = d.slice(2);
    return d.startsWith('27') ? '0' + d.slice(2).replace(/^0+/, '') : d;
}
const SHOWN = /(?:\+?27[\s-]?\(?0?\)?|0)[\s-]?\(?\d{2}\)?[\s.-]?\d{3}[\s.-]?\d{4}(?!\d)/g;

const GAMBLING = /\b(?:online casino|casino online|casino bonus|slot gacor|situs (?:slot|judi)|judi online|togel|sbobet|deneme bonusu|hilbet|kalebet|1xbet|mostbet|sportwetten|buy viagra|cialis|sildenafil|replica watches|payday loans online)\b/gi;
const TEMPLATE = [
    /lorem ipsum(?: dolor sit amet)?/i,
    /\b(?:info|email|name|hello|contact|mail|support)@(?:website|example|yourdomain|mysite|yoursite|yourwebsite|yourcompany)\.com\b/i,
    /\(?\b[2-9]\d\d\)?[ .-]555[ .-]\d{4}\b/,
    /your content goes here/i,
    /add your (?:text|content|description) here/i,
    /this is a paragraph\. ?(?:double )?click/i,
    /just another wordpress site/i,
];
const BROKEN = [
    /there has been a critical error on this website/i,
    /error establishing a database connection/i,
    /this account has been suspended/i,
    /\[(?:rev_slider|gravityform|wpforms|contact-form-7|et_pb_\w+)\b[^\]]{0,120}\]/i,
];

/**
 * @param {object} p
 * @param {string} p.html
 * @param {string} p.text     visibleText(html)
 * @param {string} [p.robots] x-robots-tag header
 * @returns {{id:string, pass:false, what:string}[]}
 */
export function findMistakes({ html, text, robots = '' }) {
    const out = [], add = (id, what) => { if (!out.some((x) => x.id === id)) out.push({ id, pass: false, what: cut(what, 90) }); };

    const bare = html.replace(/<(script|style)\b[\s\S]*?<\/\1\s*>/gi, ' ');
    const spam = bare.match(GAMBLING) || [];
    if (spam.length >= 3) add('hacked', cut(spam[0], 30).toLowerCase());

    for (const re of BROKEN) { const m = re.exec(text); if (m) { add('page_error', m[0]); break; } }

    const metas = html.match(/<meta\b[^>]{0,400}>/gi) || [];
    // <meta name NAME="robots"> is a typo browsers ignore (the first name wins), and a page with no words is usually a bot-protection screen.
    const real = text.length > 40 || !/<script/i.test(html);
    if (real && metas.some((t) => !/\sname\s+name\s*=/i.test(t) && /name\s*=\s*["']?(?:robots|googlebot)\b/i.test(t) && /\bnoindex\b/i.test(t)) || (real && /\bnoindex\b/i.test(robots))) add('hidden', '');

    for (const { href, text: label } of links(html)) {
        if (/^tel:/i.test(href)) {
            const raw = unescape(href.slice(4)), dials = national(raw), shown = (label.match(SHOWN) || []).map(national);
            if (/[/,;]|ext|w|p/i.test(raw)) continue;                       // two numbers or an extension: not ours to judge
            if (shown.length === 1 && dials !== shown[0]) add('wrong_call', `shows ${label.match(SHOWN)[0].trim()} but dials ${raw.trim()}`);
            else if (/\d{3}/.test(dials) && !/^(?:0\d{9}|0?8[06]\d{7,8}|1\d{2,4}|[1-9]\d{8,14})$/.test(dials)) add('wrong_call', `dials ${raw.trim()}, which has the wrong number of digits`);
        }
        const wa = /(?:wa\.me\/+|(?:api|web)\.whatsapp\.com\/send\/?\?(?:[^"]*&)?phone=)([^?&/"]*)/i.exec(href);
        if (wa) {
            const raw = unescape(wa[1]), n = raw.replace(/\D/g, '');
            if ((!n && /text=/i.test(href)) || /^(?:message|qr)$/i.test(raw)) continue;   // a share button, or a short link
            if (!/^(?:27[1-8]\d{8}|(?!27|0)\d{9,15})$/.test(n)) add('wrong_whatsapp', n ? `goes to ${raw.trim()}` : 'has no number in it');
        }
        if (/^mailto:/i.test(href)) {
            const e = unescape(href.slice(7).split('?')[0]).replace(/[\s\u200b]+/g, '');
            if (e === '#' || /^your@email$/i.test(e)) add('wrong_email', label || href);
        }
    }

    for (const re of TEMPLATE) { const m = re.exec(text); if (m) { add('template_text', m[0]); break; } }

    if (/["']UA-\d{5,}-\d/.test(html) && !/["'/=]G-[A-Z0-9]{6,}|GTM-[A-Z0-9]{4,}|AW-\d{6,}|google-site-kit/.test(html)) add('dead_stats', '');
    return out;
}
