import assert from 'node:assert/strict';
import { test } from 'node:test';
import { rendreAccueil } from '../scripts/accueil.mjs';
import { TEXTES, TUS, choisirProjets, textesDuSite } from '../scripts/projets.mjs';
import { donneesFactices } from './catalogue-factice.mjs';

const depot = (name, plus = {}) => ({
  name,
  html_url: `https://github.com/exemple/${name}`,
  description: `Description de ${name}`,
  license: { spdx_id: 'MIT' },
  fork: false,
  has_pages: false,
  ...plus,
});
const choisir = depots =>
  choisirProjets(depots, {
    compte: 'exemple',
    soi: 'exemple.github.io',
    catalogue: new Set(['miss-app']),
  });

test('projets : un nouveau dépôt public paraît de lui-même, et ses textes sont demandés', () => {
  const { projets, sansTextes } = choisir([depot('tout-neuf'), depot('vscode-sops-diff')]);
  assert.deepEqual(projets.map(p => p.id), ['vscode-sops-diff', 'tout-neuf']);
  assert.equal(projets[1].fr, 'Description de tout-neuf');
  assert.equal(projets[0].nom, 'SOPS Diff');
  assert.deepEqual(sansTextes, ['tout-neuf']);
});

test('projets : ni application, ni site, ni dépôt du compte, ni fork, ni dépôt tu', () => {
  const { projets, ecartes } = choisir([
    depot('miss-app'),
    depot('un-site', { has_pages: true }),
    depot('exemple'),
    depot('exemple.github.io'),
    depot('.github'),
    depot('copie', { fork: true }),
    ...[...TUS.keys()].map(n => depot(n)),
  ]);
  assert.deepEqual(projets, []);
  assert.deepEqual(ecartes, []);
});

test('projets : sans description ou sans licence, un dépôt attend', () => {
  const { projets, ecartes } = choisir([
    depot('sans-licence', { license: null }),
    depot('sans-texte', { description: null }),
  ]);
  assert.deepEqual(projets, []);
  assert.deepEqual(ecartes, ['sans-licence', 'sans-texte']);
});

test('projets : chaque texte existe dans les deux langues', () => {
  for (const [id, t] of Object.entries(TEXTES)) {
    for (const v of [t.nom, t.fr, t.en, t.genre.fr, t.genre.en]) assert.ok(v?.trim(), id);
    assert.notEqual(t.fr, t.en, id);
  }
});

test('accueil : les projets ont leur section, traduite, échappée et cherchable', () => {
  const { pages } = rendreAccueil(donneesFactices());
  const section = (chemin, id) => {
    const html = pages.find(p => p.chemin === chemin).texte;
    return html.match(new RegExp(`<section class="${id}"[\\s\\S]*?</section>`))[0];
  };
  const fr = section('/', 'projets');
  assert.match(fr, /<h2 id="projets">Autres projets<\/h2>/);
  assert.match(fr, /L’&lt;outil&gt; &quot;piégé&quot;/);
  assert.match(fr, /href="https:\/\/exemple\.org\/outil\/" class="action action-ouvrir">Modules Firefox</);
  assert.match(fr, /href="https:\/\/github\.com\/exemple\/outil-piege" class="action action-source">Code source</);
  assert.match(fr, /data-recherche="outil-piege [^"]*x extension"/);
  const en = section('/en/', 'projets');
  assert.match(en, /Other projects/);
  assert.match(en, />A tool</);
  assert.match(en, />X extension</);
  // L'infrastructure rejoint les coulisses, pas les outils.
  assert.doesNotMatch(fr, /Générateur/);
  assert.match(section('/', 'coulisses'), /Générateur/);
});

test('accueil : sans projet, pas de section vide', () => {
  const { pages } = rendreAccueil(donneesFactices({ projets: [], coulisses: [] }));
  assert.doesNotMatch(pages[0].texte, /<section class="(?:projets|coulisses)"/);
});

test('coulisses : un site connu a ses textes dans les deux langues, un site neuf garde les siens', () => {
  for (const nom of ['dev-pwa-config', 'parc-dashboard', 'pwa-starter-kit']) {
    const t = textesDuSite({ nom, titre: 'Titre du site', desc: 'Description du dépôt' });
    assert.ok(t.fr && t.en && t.fr !== t.en, nom);
    assert.ok(t.genre.fr && t.genre.en, nom);
  }
  assert.deepEqual(textesDuSite({ nom: 'site-neuf', titre: null, desc: null }), { nom: 'site-neuf', fr: '', en: '' });
  assert.equal(textesDuSite({ nom: 'site-neuf', titre: 'Neuf', desc: 'Un site' }).nom, 'Neuf');
});
