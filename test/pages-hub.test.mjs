/**
 * Les pages statiques du hub : sans script, avec leur canonique, leur JSON-LD
 * valide et une seule entité éditrice ; la 404 hors des moteurs ; et aucune des
 * deux affirmations retirées le 29/09/2026.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ADRESSES, adressesBureau } from '../scripts/adresses.mjs';
import { RELEVE, appsNonRelevees, pageAPropos } from '../scripts/page-a-propos.mjs';
import {
  JETONS,
  dater,
  entiteEditeur,
  page404,
  pageMisterQuota,
} from '../scripts/pages-hub.mjs';

// Une URL interpolée dans un motif : ses points (et le reste) au sens littéral
// (CodeQL js/incomplete-hostname-regexp).
const re = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const ORIGINE = 'https://mister-guiiug.github.io';
const COMPTE = 'mister-guiiug';
const IMAGE = { url: `${ORIGINE}/og-image.jpg?v=0a1b2c3d`, alt: 'mosaïque' };

/** Une app du catalogue, réduite à ce que les pages lisent. */
const app = (id, name, extra = {}) => ({
  id,
  name,
  platform: 'web',
  category: 'outils',
  description: `Description de ${name}.`,
  adresse: `${ORIGINE}/${id}/`,
  repoUrl: `https://github.com/${COMPTE}/${id}`,
  ...extra,
});

/** Les noms que l'identifiant ne donne pas : les textes les citent tels quels. */
const NOMS = {
  'miss-uwh': 'Miss UWH',
  'miss-lookhouse': 'Miss LookHouse',
  'miss-ticket-pwa': 'Miss Ticket',
  'mister-cim10': 'Mister CIM10',
  'mister-family-map': 'Mister FamilyMap',
  'mister-miss-koh': 'Mister & Miss Koh',
  'mister-molkky': 'Mister Mölkky',
  'mister-uwh-tactic': 'Mister UWH Tactic',
};

const APPS = Object.values(RELEVE.stockage)
  .flat()
  .map(id =>
    id === 'mister-quota'
      ? app(id, 'Mister Quota', { platform: 'desktop', category: 'dev', adresse: `${ORIGINE}/mister-quota.html` })
      : app(id, NOMS[id] ?? id.replace(/(^|-)(\w)/g, (_, s, c) => `${s ? ' ' : ''}${c.toUpperCase()}`))
  );

/** Les blocs JSON-LD d'une page, parsés : un bloc invalide fait échouer le test. */
const jsonLds = html =>
  [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(m =>
    JSON.parse(m[1])
  );

/** Un `<script>` qui s'exécuterait : tout sauf le JSON-LD. */
const scriptsExecutables = html =>
  [...html.matchAll(/<script\b([^>]*)>/gi)].filter(m => !/type="application\/ld\+json"/.test(m[1]));

const titre = html => /<title>([^<]*)<\/title>/.exec(html)?.[1];
const description = html => /<meta name="description" content="([^"]*)"/.exec(html)?.[1];
// &quot; d'abord : décoder &amp; en premier ferait de « &amp;quot; » un guillemet
// (CodeQL js/double-escaping).
const decode = t => t.replace(/&quot;/g, '"').replace(/&amp;/g, '&');

test('entiteEditeur : #org, GuiiuG, le logo et GitHub', () => {
  assert.deepEqual(entiteEditeur({ origine: ORIGINE, compte: COMPTE }), {
    '@type': 'Organization',
    '@id': `${ORIGINE}/#org`,
    name: COMPTE,
    alternateName: 'GuiiuG',
    url: `${ORIGINE}/`,
    logo: `${ORIGINE}/icon-512.png`,
    sameAs: [`https://github.com/${COMPTE}`],
  });
});

test('dater remplace chaque jeton par la date du dernier changement', () => {
  const texte = `${JETONS.majFr} | ${JETONS.majEn} | ${JETONS.majIso} | ${JETONS.majFr}`;
  assert.equal(dater(texte, '2026-09-29'), '29 septembre 2026 | 29 September 2026 | 2026-09-29 | 29 septembre 2026');
});

test('À propos : page statique, indexable, JSON-LD AboutPage relié à #org et #site', () => {
  const html = pageAPropos({
    origine: ORIGINE,
    compte: COMPTE,
    imagePartage: IMAGE,
    apps: APPS,
    avecIssues: new Set(APPS.map(a => a.id)),
    sponsorUrl: 'https://buymeacoffee.com/mister.guiiug',
  });
  assert.deepEqual(scriptsExecutables(html), []);
  assert.match(html, new RegExp(`<link rel="canonical" href="${re(ORIGINE)}/a-propos\\.html" />`));
  assert.match(html, /<meta name="robots" content="index, follow" \/>/);
  assert.match(html, /<meta property="og:locale" content="fr_FR" \/>/);
  // Une app ouverte d'ici apprend qu'on vient du hub, pas de quelle page.
  assert.match(html, /<meta name="referrer" content="origin" \/>/);
  const t = decode(titre(html));
  const d = decode(description(html));
  assert.ok(t.length >= 50 && t.length <= 70, `titre de ${t.length} caractères : ${t}`);
  assert.ok(d.length >= 70 && d.length <= 160, `description de ${d.length} caractères : ${d}`);

  const [bloc] = jsonLds(html);
  const types = bloc['@graph'].map(n => n['@type']);
  assert.deepEqual(types, ['AboutPage', 'Organization', 'WebSite', 'BreadcrumbList']);
  const [page, org, site] = bloc['@graph'];
  assert.equal(page.about['@id'], `${ORIGINE}/#org`);
  assert.equal(page.isPartOf['@id'], `${ORIGINE}/#site`);
  assert.equal(page.dateModified, JETONS.majIso, 'la date reste un jeton jusqu’à `dater`');
  assert.equal(org.alternateName, 'GuiiuG');
  assert.equal(site.publisher['@id'], `${ORIGINE}/#org`);

  // Chaque app relevée est nommée, et le contact passe par les issues.
  for (const a of APPS) assert.ok(html.includes(`${a.repoUrl}/issues`), `${a.id} sans lien d’issues`);
  assert.match(html, /seulement après votre accord/);
  assert.match(html, /Toutes les applications web sauf Miss Bonus Quest et Mister Doc affichent un bandeau/);
  // Une seule date de relevé, dite une fois.
  assert.equal(html.split('24 décembre 2026').length, 2);
  assert.ok(!html.includes('Pas encore relevées'));
});

test('À propos : le choix de mesure se retire depuis chaque application, plus en effaçant tout', () => {
  // Jusqu'au 30/09/2026, la page disait vrai : on ne pouvait revoir son choix
  // qu'en effaçant les données du site, et avec elles celles de l'application.
  // Chaque application qui mesure porte désormais la section du socle.
  const html = pageAPropos({
    origine: ORIGINE,
    compte: COMPTE,
    imagePartage: IMAGE,
    apps: APPS,
    avecIssues: new Set(),
    sponsorUrl: 'https://buymeacoffee.com/mister.guiiug',
  });
  assert.match(
    html,
    /chacune affiche, dans ses réglages ou l’écran qui en tient lieu, une section « Mesure d’audience »/
  );
  assert.match(html, /« Retirer mon consentement » arrête la mesure d’un clic/);
  assert.match(html, /« Modifier mon choix » la repose/);
  assert.match(html, /seulement après votre accord, qui se retire d’un clic/);
  assert.doesNotMatch(html, /pour le revoir plus tôt, il faut effacer/);
  assert.ok(html.includes('Le retrait efface aussi du navigateur l’identifiant de visite de PostHog.'));
});

test('À propos : l’identifiant effacé au retrait ne se dit que là où le relevé l’a vu', () => {
  // Le socle 6.21.1 efface l'identifiant de PostHog au retrait. La page ne le
  // dit qu'au vu du code que sert chaque site, et nomme les applications tant
  // que le relevé ne les couvre pas toutes.
  const rendre = () =>
    pageAPropos({
      origine: ORIGINE,
      compte: COMPTE,
      imagePartage: IMAGE,
      apps: APPS,
      avecIssues: new Set(),
      sponsorUrl: 'https://buymeacoffee.com/mister.guiiug',
    });
  const phrase = 'efface aussi du navigateur l’identifiant de visite de PostHog.';
  const releve = RELEVE.oubliAuRetrait;
  try {
    RELEVE.oubliAuRetrait = [];
    assert.ok(!rendre().includes('efface aussi du navigateur'), 'rien de relevé, rien d’affirmé');

    RELEVE.oubliAuRetrait = ['mister-cim10', 'miss-dice'];
    assert.ok(rendre().includes(`Chez Miss Dice et Mister CIM10, le retrait ${phrase}`));

    RELEVE.oubliAuRetrait = [...RELEVE.retraitConsentement];
    assert.ok(rendre().includes(`Le retrait ${phrase}`));
  } finally {
    RELEVE.oubliAuRetrait = releve;
  }
});

test('À propos : une seule adresse pour toutes, effacer le site efface toutes les apps', () => {
  const rendre = () =>
    pageAPropos({
      origine: ORIGINE,
      compte: COMPTE,
      imagePartage: IMAGE,
      apps: APPS,
      avecIssues: new Set(),
      sponsorUrl: 'https://buymeacoffee.com/mister.guiiug',
    });
  const html = rendre();
  assert.match(
    html,
    /servies à la même adresse, <code>mister-guiiug\.github\.io<\/code> : pour le navigateur, elles forment un seul site\./
  );
  assert.match(
    html,
    /efface donc celles de <strong>toutes<\/strong> les applications de la famille, réglages, saisies et connexions comprises/
  );
  assert.match(html, /les supprime, avec celles de toutes les applications de la famille/);
  // La phrase de repli, pour une app qui n'offrirait pas le retrait, le dit aussi.
  const retrait = RELEVE.retraitConsentement;
  try {
    RELEVE.retraitConsentement = retrait.filter(id => id !== 'miss-dice');
    assert.match(
      rendre(),
      /Pour Miss Dice, il faut encore effacer les données du site dans le navigateur, ce qui efface aussi celles de toutes les applications de la famille, servies à la même adresse \(mister-guiiug\.github\.io\), connexions comprises\./
    );
  } finally {
    RELEVE.retraitConsentement = retrait;
  }
});

test('À propos : le choix est gardé par application, l’identifiant PostHog est commun', () => {
  const rendre = () =>
    pageAPropos({
      origine: ORIGINE,
      compte: COMPTE,
      imagePartage: IMAGE,
      apps: APPS,
      avecIssues: new Set(),
      sponsorUrl: 'https://buymeacoffee.com/mister.guiiug',
    });
  const html = rendre();
  assert.match(html, /Le choix vaut pour l’application où il est fait : le retirer dans l’une ne le retire pas dans les autres\./);
  assert.ok(
    html.includes(
      `L’identifiant de visite, lui, est commun aux applications qui mesurent : elles écrivent au même projet PostHog et le rangent sous le même nom, dans le stockage de mister-guiiug.github.io.`
    )
  );
  assert.match(
    html,
    /Accepter dans deux applications, c’est y être le même visiteur ; un retrait efface cet identifiant du navigateur pour toutes, et une application où l’accord tient en crée un nouveau à sa prochaine ouverture\./
  );
  const commun = RELEVE.projetPostHogCommun;
  try {
    RELEVE.projetPostHogCommun = false;
    assert.ok(!rendre().includes('est commun aux applications qui mesurent'), 'rien de relevé, rien d’affirmé');
  } finally {
    RELEVE.projetPostHogCommun = commun;
  }
});

test('le relevé de l’identifiant effacé ne nomme que des applications qui offrent le retrait', () => {
  const avecRetrait = new Set(RELEVE.retraitConsentement);
  assert.deepEqual(
    RELEVE.oubliAuRetrait.filter(id => !avecRetrait.has(id)),
    [],
    'effacer au retrait suppose un retrait'
  );
});

test('le relevé du retrait ne nomme que des applications qui mesurent', () => {
  const mesurent = new Set(RELEVE.posthog);
  assert.deepEqual(
    RELEVE.retraitConsentement.filter(id => !mesurent.has(id)),
    [],
    'un retrait sans mesure ne veut rien dire'
  );
});

test('les affirmations retirées ne reviennent pas', () => {
  const pages = [
    pageAPropos({
      origine: ORIGINE,
      compte: COMPTE,
      imagePartage: IMAGE,
      apps: APPS,
      avecIssues: new Set(),
      sponsorUrl: 'https://buymeacoffee.com/mister.guiiug',
    }),
    pageMisterQuota({
      origine: ORIGINE,
      compte: COMPTE,
      app: APPS.find(a => a.id === 'mister-quota'),
      version: null,
      avecIssues: new Set(),
      imagePartage: IMAGE,
    }),
  ];
  for (const html of pages) {
    assert.doesNotMatch(html, /h[ée]berg[ée]es? en Europe|hosted in Europe/i);
    assert.doesNotMatch(html, /aucun compte n.est n[ée]cessaire|no account needed/i);
  }
});

test('À propos : une app hors du relevé n’est jamais classée par défaut', () => {
  const nouvelle = app('miss-nouvelle', 'Miss Nouvelle');
  assert.deepEqual(appsNonRelevees([...APPS, nouvelle]), [nouvelle]);
  const html = pageAPropos({
    origine: ORIGINE,
    compte: COMPTE,
    imagePartage: IMAGE,
    apps: [...APPS, nouvelle],
    avecIssues: new Set(),
    sponsorUrl: 'https://buymeacoffee.com/mister.guiiug',
  });
  assert.match(html, /Pas encore relevées : <a href="[^"]+">Miss Nouvelle<\/a>/);
});

test('Mister Quota : SoftwareApplication, et aucun téléchargement tant qu’aucune version n’existe', () => {
  const quota = APPS.find(a => a.id === 'mister-quota');
  const sans = pageMisterQuota({
    origine: ORIGINE,
    compte: COMPTE,
    app: quota,
    version: null,
    avecIssues: new Set(['mister-quota']),
    imagePartage: IMAGE,
  });
  assert.deepEqual(scriptsExecutables(sans), []);
  assert.match(sans, /<link rel="canonical" href="https:\/\/mister-guiiug\.github\.io\/mister-quota\.html" \/>/);
  assert.match(sans, /Aucun installateur n’est publié à ce jour/);
  assert.match(sans, /href="https:\/\/github\.com\/mister-guiiug\/mister-quota\/releases"/);
  const t = decode(titre(sans));
  const d = decode(description(sans));
  assert.ok(t.length >= 50 && t.length <= 70, `titre de ${t.length} caractères : ${t}`);
  assert.ok(d.length >= 70 && d.length <= 160, `description de ${d.length} caractères : ${d}`);
  const logiciel = jsonLds(sans)[0]['@graph'].find(n => n['@type'] === 'SoftwareApplication');
  assert.equal(logiciel.operatingSystem, 'Windows, macOS, Linux');
  assert.equal(logiciel.applicationCategory, 'DeveloperApplication');
  assert.equal(logiciel.publisher['@id'], `${ORIGINE}/#org`);
  assert.equal(logiciel.downloadUrl, undefined);
  assert.equal(logiciel.offers, undefined);

  const avec = pageMisterQuota({
    origine: ORIGINE,
    compte: COMPTE,
    app: quota,
    version: { tag: 'v0.2.0', url: 'https://github.com/mister-guiiug/mister-quota/releases/tag/v0.2.0', date: '2026-10-01' },
    avecIssues: new Set(),
    imagePartage: IMAGE,
  });
  const publie = jsonLds(avec)[0]['@graph'].find(n => n['@type'] === 'SoftwareApplication');
  assert.equal(publie.softwareVersion, '0.2.0');
  assert.equal(publie.downloadUrl, 'https://github.com/mister-guiiug/mister-quota/releases/tag/v0.2.0');
  assert.doesNotMatch(avec, /Aucun installateur/);
});

test('404 : noindex, sans canonique ni Open Graph ni script, liens absolus vers le catalogue', () => {
  const html = page404({
    origine: ORIGINE,
    compte: COMPTE,
    apps: APPS.map(a => ({ nom: a.name, url: a.adresse })),
  });
  assert.match(html, /<meta name="robots" content="noindex" \/>/);
  assert.doesNotMatch(html, /rel="canonical"|property="og:|application\/ld\+json/);
  assert.deepEqual(scriptsExecutables(html), []);
  assert.ok(!Object.values(JETONS).some(j => html.includes(j)), 'la 404 n’a pas de date à poser');
  // Servie à n'importe quelle profondeur : aucun lien relatif.
  for (const [, href] of html.matchAll(/href="([^"]+)"/g)) {
    assert.ok(/^(https:\/\/|#)/.test(href), `lien non absolu : ${href}`);
  }
  assert.match(html, new RegExp(`href="${re(ORIGINE)}/"`));
  assert.ok(html.includes(`${ORIGINE}/mister-quota.html`));
});

// ---------------------------------------------------------------------------
// Les deux langues
// ---------------------------------------------------------------------------

const QUOTA = APPS.find(a => a.id === 'mister-quota');
const rendreAPropos = (langue, apps = APPS) =>
  pageAPropos({
    origine: ORIGINE,
    compte: COMPTE,
    langue,
    imagePartage: IMAGE,
    apps: apps.map(a => (a === QUOTA ? { ...a, adresse: `${ORIGINE}${adressesBureau(a.id)[langue]}` } : a)),
    avecIssues: new Set(apps.map(a => a.id)),
    sponsorUrl: 'https://buymeacoffee.com/mister.guiiug',
  });
const rendreQuota = (langue, version = null) =>
  pageMisterQuota({
    origine: ORIGINE,
    compte: COMPTE,
    langue,
    app: { ...QUOTA, descriptionEn: 'AI usage tracker.' },
    version,
    avecIssues: new Set(['mister-quota']),
    imagePartage: IMAGE,
  });

const PAIRES = [
  ['À propos', ADRESSES.aPropos, rendreAPropos],
  ['Mister Quota', adressesBureau('mister-quota'), rendreQuota],
  [
    'Mister Quota publié',
    adressesBureau('mister-quota'),
    l => rendreQuota(l, { tag: 'v0.2.0', url: 'https://example.org/v0.2.0', date: '2026-10-01' }),
  ],
];

test('chaque page statique et sa traduction se nomment et se lient', () => {
  for (const [nom, adresses, rendre] of PAIRES) {
    for (const [langue, autre, mot] of [
      ['fr', 'en', 'English'],
      ['en', 'fr', 'Français'],
    ]) {
      const html = rendre(langue);
      const de = l => re(`${ORIGINE}${adresses[l]}`);
      assert.match(html, new RegExp(`<html lang="${langue}">`), nom);
      assert.match(html, new RegExp(`<link rel="canonical" href="${de(langue)}" />`), nom);
      for (const l of ['fr', 'en']) {
        assert.match(html, new RegExp(`<link rel="alternate" hreflang="${l}" href="${de(l)}" />`), nom);
      }
      assert.match(html, new RegExp(`hreflang="x-default" href="${de('fr')}"`), nom);
      assert.match(html, new RegExp(`<a href="${de(autre)}" hreflang="${autre}" lang="${autre}">${mot}</a>`), nom);
      assert.equal(jsonLds(html)[0]['@graph'][0].inLanguage, langue, nom);
      const t = decode(titre(html));
      const d = decode(description(html));
      assert.ok(t.length >= 45 && t.length <= 70, `${nom} (${langue}) : titre de ${t.length} caractères`);
      assert.ok(d.length >= 70 && d.length <= 160, `${nom} (${langue}) : description de ${d.length} caractères`);
    }
  }
});

/** Le contenu d'une page, réduit à ce que les deux langues ont en commun. */
function ossature(html, adresses, langue) {
  const main = /<main id="contenu">([\s\S]*?)<\/main>/.exec(html)[1];
  const neutre = href => {
    for (const [cle, a] of Object.entries({ ...ADRESSES, soi: adresses, quota: adressesBureau('mister-quota') })) {
      if (href === `${ORIGINE}${a[langue]}`) return `<${cle}>`;
    }
    return href.replace('docs.github.com/fr/', 'docs.github.com/en/');
  };
  return {
    balises: [...main.matchAll(/<(h1|h2|h3|p|li|dt|dd|code|strong)\b/g)].map(m => m[1]).join(' '),
    liens: [...main.matchAll(/href="([^"]+)"/g)].map(m => neutre(m[1])).sort(),
    // Quelle application chaque bloc nomme : une phrase oubliée d'un côté se voit.
    apps: main
      .split(/<(?=h2|h3|p|li|dd)/)
      .map(b => APPS.filter(a => b.includes(a.name.replaceAll('&', '&amp;'))).map(a => a.id).join(',')),
  };
}

test('les deux langues disent la même chose : mêmes blocs, mêmes liens, mêmes applications', () => {
  for (const [nom, adresses, rendre] of PAIRES) {
    assert.deepEqual(ossature(rendre('en'), adresses, 'en'), ossature(rendre('fr'), adresses, 'fr'), nom);
  }
  // Et quand une partie du relevé manque.
  const garder = { ...RELEVE };
  try {
    RELEVE.retraitConsentement = garder.retraitConsentement.filter(id => id !== 'miss-dice');
    RELEVE.oubliAuRetrait = ['mister-cim10', 'miss-genius'];
    const [en, fr] = ['en', 'fr'].map(l => ossature(rendreAPropos(l), ADRESSES.aPropos, l));
    assert.deepEqual(en, fr);
  } finally {
    Object.assign(RELEVE, garder);
  }
  const neuve = [...APPS, app('miss-nouvelle', 'Miss Nouvelle')];
  const [en, fr] = ['en', 'fr'].map(l => ossature(rendreAPropos(l, neuve), ADRESSES.aPropos, l));
  assert.deepEqual(en, fr);
  assert.match(rendreAPropos('en', neuve), /Not surveyed yet: <a href="[^"]+">Miss Nouvelle<\/a>/);
});

test('la page anglaise ne garde pas de français', () => {
  for (const [nom, , rendre] of PAIRES) {
    const html = rendre('en');
    // Les textes du corps, qui n'a ni script ni style ; « Français » est le
    // lien vers l'autre langue.
    const texte = [...html.slice(html.indexOf('<body>')).matchAll(/>([^<]+)/g)]
      .map(m => m[1].trim())
      .filter(t => t && t !== 'Français')
      .join(' ');
    assert.ok(texte.length > 1000, nom);
    const francais = texte.match(/(?<![\p{L}’])(?:les|des|une|est|sont|avec|vous|votre|vos|pour|dans|sans|ou|chez)(?!\p{L})|[àéèêçù]/giu);
    assert.deepEqual(francais, null, nom);
  }
});

test('le relevé : une application une seule fois, et un compte seulement chez Supabase', () => {
  const ids = Object.values(RELEVE.stockage).flat();
  assert.equal(new Set(ids).size, ids.length);
  for (const cle of ['compteObligatoire', 'compteFacultatif']) {
    assert.deepEqual(RELEVE[cle].filter(id => !RELEVE.stockage.supabase.includes(id)), [], cle);
  }
  assert.deepEqual(RELEVE.compteObligatoire.filter(id => RELEVE.compteFacultatif.includes(id)), []);
  for (const cle of ['posthog', 'sentry', 'sessionsSentry', 'googleFonts']) {
    assert.deepEqual(RELEVE[cle].filter(id => !ids.includes(id)), [], cle);
  }
  assert.match(RELEVE.date, /^\d{4}-\d{2}-\d{2}$/);
});
