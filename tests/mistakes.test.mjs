import test from 'node:test';
import assert from 'node:assert/strict';
import { runChecks } from '../functions/_lib/checks.js';
import { buildReport } from '../functions/_lib/report.js';

const page = (body, head = '') => runChecks({ html: `<html><head>${head}</head><body>${body}</body></html>`, finalUrl: 'https://x.co.za/', year: 2026 });
const ids = (body, head) => page(body, head).facts.filter((f) => f.what !== undefined).map((f) => f.id);

test('a call button that dials another number, or the wrong length', () => {
    assert.deepEqual(ids('<a href="tel: 011 704 7295">011 794 7295</a>'), ['wrong_call']);
    assert.deepEqual(ids('<a href="tel:+2717065008">CALL</a>'), ['wrong_call']);
});
test('correct numbers are left alone, however they are typed', () => {
    for (const h of ['tel:0117947295', 'tel:+27117947295', 'tel:+27%2011%20794%207295', 'tel:+27(0)117947295', 'tel:0027117947295']) assert.deepEqual(ids(`<a href="${h}">+27 (0)11 794 7295</a>`), [], h);
    for (const h of ['tel:0861123456', 'tel:0800123456', 'tel:10111', 'tel:112', 'tel:+442071234567', 'tel:0111234567,12']) assert.deepEqual(ids(`<a href="${h}">Call us</a>`), [], h);
    assert.deepEqual(ids('<a href="tel:0111234567">011 123 4567 or 082 123 4567</a>'), []);
});
test('WhatsApp links that cannot work, and ones that can', () => {
    for (const h of ['https://wa.me/0719962847', 'https://wa.me/270676723362', 'https://wa.me/']) assert.deepEqual(ids(`<a href="${h}">Chat</a>`), ['wrong_whatsapp'], h);
    for (const h of ['https://wa.me/27719962847', 'https://wa.me/+27719962847?text=Hi', 'https://api.whatsapp.com/send?phone=27719962847&amp;text=x', 'https://wa.me/?text=Home%20https://x.co.za', 'https://wa.me/message/ABC123', 'https://wa.me/447700900123']) assert.deepEqual(ids(`<a href="${h}">Chat</a>`), [], h);
});
test('gambling spam needs three mentions, and ordinary words never count', () => {
    assert.deepEqual(ids('<div style="display:none">online casino togel slot gacor</div>'), ['hacked']);
    for (const t of ['We are specialists and specialised in this. Specialist. Socialise.', 'Book your slot online. Slot online. Slot online.', 'Ten minutes from the casino. Near the casino. Montecasino.', 'One online casino mention']) assert.deepEqual(ids(`<p>${t}</p>`), [], t);
});
test('hidden from Google by tag, in any order, but not by nofollow or max-snippet', () => {
    assert.deepEqual(ids('', '<meta content="noindex, nofollow" name="robots">'), ['hidden']);
    assert.deepEqual(ids('', '<meta name="robots" content="index, follow, max-snippet:-1">'), []);
    assert.equal(runChecks({ html: '<p>x</p>', finalUrl: 'https://x/', robots: 'noindex' }).facts.some((f) => f.id === 'hidden'), true);
});
test('template text, broken forms, blank emails, dead stats', () => {
    assert.deepEqual(ids('<p>Call 202-555-0188</p>'), ['template_text']);
    assert.deepEqual(ids('<p>[wpforms id="2000"]</p>'), ['page_error']);
    assert.deepEqual(ids('<a href="mailto:your@email">info@x.co.za</a>'), ['wrong_email']);
    assert.deepEqual(ids('<script>ga("create","UA-1234567-1")</script>'), ['dead_stats']);
    assert.deepEqual(ids('<script>ga("create","UA-1234567-1");gtag("config","G-ABCDEF12")</script>'), []);
});
test('mistakes come first in the report, as text an owner can read', () => {
    const r = buildReport({ host: 'x.co.za', ...page('<a href="tel:0117047295">011 794 7295</a>', '<meta name=robots content=noindex>'), checkedAt: '2026-12-24T18:00:00Z' });
    assert.deepEqual(r.worth.slice(0, 2).map((x) => x.id), ['hidden', 'wrong_call']);
    assert.equal(r.worth[1].text, 'Your call button is wrong: it shows 011 794 7295 but dials 0117047295.');
});
test('a huge hostile page finishes quickly', () => { const t = Date.now(); page('<a href="tel:'.repeat(60000) + '<a '.repeat(100000)); assert.ok(Date.now() - t < 3000, String(Date.now() - t)); });
test('one very long word does not stall the email check', () => { const t = Date.now(); page('<p>' + 'a'.repeat(400000) + '</p>'); assert.ok(Date.now() - t < 1500, String(Date.now() - t)); });
test('a mistyped robots tag and a bot-protection screen are not called hidden', () => {
    assert.deepEqual(ids('<p>Fresh meat every day in Craighall since we opened</p>', '<meta name NAME="robots" content="NOINDEX, NOFOLLOW">'), []);
    assert.deepEqual(ids('', '<META NAME="robots" CONTENT="noindex,nofollow"><script src="/_Incapsula_Resource?x"></script>'), []);
});
