import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { SITE_PAUSED, PAUSE_NOTICE } from '../site-config.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const NOTICE = "Nos activités sont à l'arrêt pour le moment. Nous n'acceptons plus de commandes. Merci à tous pour votre soutien!";
const PAGES = [
  'index.html',
  'panier.html',
  'fichiers.html',
  'affiche-personnalisee.html',
  'ensemble-animaux.html',
  'ensemble-gnomes.html',
  'ensemble-textes.html',
];

function htmlFiles() {
  return readdirSync(root).filter((name) => name.endsWith('.html'));
}

test('pause flag and official notice', () => {
  assert.equal(SITE_PAUSED, true);
  assert.equal(PAUSE_NOTICE.fr, NOTICE);
});

test('notice is on the shop, cart, product and digital pages', () => {
  for (const page of PAGES) {
    const html = readFileSync(path.join(root, page), 'utf8');
    assert.ok(html.includes(NOTICE), `${page} missing notice`);
    assert.ok(html.includes('>MultiLaser Créations<'), `${page} missing brand`);
    assert.ok(html.includes('mailto:multilaser@faitle.net'), `${page} missing email`);
    assert.ok(html.includes('https://www.instagram.com/multilasercreat/'), `${page} missing Instagram`);
    assert.ok(html.includes('https://www.youtube.com/@multilasercreations'), `${page} missing YouTube`);
    assert.ok(html.includes('/pause.css'), `${page} missing pause.css`);
    assert.ok(html.includes('/pause.js'), `${page} missing pause.js`);
    assert.equal(html.includes('Geneviève'), false, page);
    assert.equal(/\bJim\b/.test(html), false, page);
  }
});

test('pause layout hides shop chrome and keeps it for reopening', () => {
  const css = readFileSync(path.join(root, 'pause.css'), 'utf8');
  assert.match(css, /html\.site-open \.pause-banner\{display:none\}/);
  assert.match(css, /html:not\(\.site-open\) #navCart/);
  assert.match(css, /html:not\(\.site-open\) \.price/);
  assert.match(css, /html:not\(\.site-open\) \.noel-tag/);
  assert.match(css, /html:not\(\.site-open\) #temps-des-fetes/);
  assert.match(css, /html:not\(\.site-open\) \.order-control/);
  assert.match(css, /html\.site-open \.when-paused/);

  const index = readFileSync(path.join(root, 'index.html'), 'utf8');
  assert.match(index, /class="when-open" data-i18n="sec_phys"/);
  assert.match(index, /20,00 \$ CAD/);
  assert.match(index, /Temps des Fêtes 2026/);
  assert.match(index, /id="navCart"/);

  const cart = readFileSync(path.join(root, 'panier.html'), 'utf8');
  assert.match(cart, /class="shop-block"/);
  assert.match(cart, /id="payBtn"/);
  assert.match(cart, /data-pause-i18n="cart_title"/);
});

test('html does not expose a live Stripe Checkout link', () => {
  for (const page of htmlFiles()) {
    const html = readFileSync(path.join(root, page), 'utf8');
    assert.equal(/(?<![\w-])href\s*=\s*["']https:\/\/buy\.stripe\.com/i.test(html), false, page);
  }
});

test('purchase controls stay behind order-control', () => {
  const cta = /Ajouter au panier|Acheter le fichier|Payer avec Stripe|Envoyer la commande|Commander mon affiche/;
  let seen = 0;
  for (const page of htmlFiles()) {
    const html = readFileSync(path.join(root, page), 'utf8');
    const tags = html.match(/<(?:button|a)\b[^>]*>[\s\S]*?<\/(?:button|a)>/gi) || [];
    for (const tag of tags) {
      const text = tag.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
      if (!cta.test(text)) continue;
      seen += 1;
      assert.match(tag, /\border-control\b/, `${page}: ${text}`);
    }
  }
  assert.ok(seen >= 15, `expected the purchase buttons to still be in the markup, saw ${seen}`);
});

test('custom-order form cannot post until the shop is reopened', () => {
  const index = readFileSync(path.join(root, 'index.html'), 'utf8');
  assert.doesNotMatch(index, /<form[^>]*\saction=/i);
  assert.match(index, /data-order-action="https:\/\/formsubmit\.co\/multilaser@faitle\.net"/);
  assert.match(index, /onsubmit="return window\.SITE_PAUSED===false"/);
});

test('create-checkout refuses a new Stripe session while paused', async () => {
  process.env.STRIPE_SECRET_KEY = 'sk_test_pause_should_not_be_used';
  const { POST, GET } = await import('../api/create-checkout.js');
  const req = new Request('https://multilaser.faitle.net/api/create-checkout', {
    method: 'POST',
    headers: { 'content-type': 'application/json', host: 'multilaser.faitle.net' },
    body: JSON.stringify({
      items: [{ id: 'noel', qty: 1, meta: {} }],
      method: 'pickup',
    }),
  });
  const res = await POST(req);
  assert.equal(res.status, 503);
  const body = await res.json();
  assert.equal(body.code, 'site_paused');
  assert.equal(body.error, NOTICE);
  assert.equal(body.url, undefined);

  const getRes = await GET();
  assert.equal(getRes.status, 405);
});
