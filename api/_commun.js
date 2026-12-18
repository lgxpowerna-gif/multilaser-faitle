// Code partagé (les fichiers qui commencent par _ ne sont pas des routes).
import crypto from 'node:crypto';

export const SESSION_RE = /^cs_(live|test)_[A-Za-z0-9]{10,200}$/;

// Produits numériques : chaque lien de paiement Stripe -> son fichier zip dans le Blob privé.
// Paires de variables d'environnement : PAYMENT_LINK_ID + ZIP_PATHNAME (coffre),
// PAYMENT_LINK_ID_2 + ZIP_PATHNAME_2 (présentoir 3 mm), ... jusqu'à _9.
export function produits(env = process.env) {
  const map = new Map();
  for (const sfx of ['', '_2', '_3', '_4', '_5', '_6', '_7', '_8', '_9']) {
    const link = (env['PAYMENT_LINK_ID' + sfx] || '').trim();
    const zip = (env['ZIP_PATHNAME' + sfx] || '').trim();
    if (/^plink_[A-Za-z0-9]{8,100}$/.test(link) && zip) map.set(link, zip);
  }
  // 4 nouveaux lots : jumelage fixe (liens de paiement Stripe -> zip livré avec la fonction).
  for (const [link, zip] of Object.entries(LOCAUX)) {
    if (!map.has(link)) map.set(link, LOCAL_PREFIX + zip);
  }
  return map;
}

// Préfixe des zips livrés avec la fonction (api/_zips/), au lieu du Blob privé.
export const LOCAL_PREFIX = 'local:';

const LOCAUX = {
  plink_1UnpH8BkdCjtxhW0maFh7IVh: 'boite-tenons-couvercle_MultiLaser.zip',
  plink_1UnpHABkdCjtxhW0xJ1XIHuC: 'porte-cles-mural_MultiLaser.zip',
  plink_1UnpHCBkdCjtxhW0xmFtwtQN: 'boite-6pack_MultiLaser.zip',
  plink_1UnpHDBkdCjtxhW0GYXZtJmH: 'gnomes-noel-decoupes_MultiLaser.zip',
};

export function markerPath(sessionId) {
  return `paid/${sessionId}.json`;
}

// Vérifie l'en-tête Stripe-Signature (schéma v1, HMAC-SHA256), tolérance 5 min.
export function verifyStripeSignature(rawBody, header, secret, toleranceSec = 300, nowSec = Math.floor(Date.now() / 1000)) {
  if (!header || !secret) return false;
  let t = null;
  const v1 = [];
  for (const part of header.split(',')) {
    const i = part.indexOf('=');
    if (i < 0) continue;
    const k = part.slice(0, i).trim();
    const v = part.slice(i + 1).trim();
    if (k === 't') t = v;
    if (k === 'v1') v1.push(v);
  }
  if (!t || !/^\d+$/.test(t) || v1.length === 0) return false;
  if (Math.abs(nowSec - Number(t)) > toleranceSec) return false;
  const expected = crypto.createHmac('sha256', secret).update(`${t}.${rawBody}`, 'utf8').digest('hex');
  const eb = Buffer.from(expected, 'utf8');
  return v1.some((sig) => {
    const sb = Buffer.from(sig, 'utf8');
    return sb.length === eb.length && crypto.timingSafeEqual(sb, eb);
  });
}

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function page(status, title, bodyHtml, extraHead = '') {
  const html = `<!doctype html><html lang="fr"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow">
<title>${esc(title)} – MultiLaser Créations</title>${extraHead}
<style>body{font-family:system-ui,sans-serif;max-width:560px;margin:3rem auto;padding:0 1rem;color:#222;line-height:1.5}
h1{font-size:1.4rem}a.btn{display:inline-block;background:#222;color:#fff;padding:.7rem 1.2rem;border-radius:6px;text-decoration:none}
small{color:#666}</style></head><body><h1>${esc(title)}</h1>${bodyHtml}
<p><small>MultiLaser Créations – <a href="https://multilaser.faitle.net/">multilaser.faitle.net</a></small></p></body></html>`;
  return new Response(html, {
    status,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
      'X-Robots-Tag': 'noindex, nofollow',
      'Referrer-Policy': 'no-referrer',
    },
  });
}

export { esc };
