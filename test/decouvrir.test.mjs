/**
 * Ce qui aide à choisir : la vedette de la semaine, les nouveautés, les atouts
 * des cartes et les mots-clés de la recherche. Sans réseau.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
import { rendreAccueil } from '../scripts/accueil.mjs';
import { atoutsDe } from '../scripts/atouts.mjs';
import {
  JETON_DECOUVRIR,
  choisirVedette,
  estNouveaute,
  nouveautesDuParc,
  semaineDe,
} from '../scripts/decouvrir.mjs';
import { MOTS_CLES, appsSansMotsCles, descriptionDuHub } from '../scripts/mots-cles.mjs';
import { RELEVE } from '../scripts/page-a-propos.mjs';
import { ORIGINE, donneesFactices } from './catalogue-factice.mjs';

const CLIENT = readFileSync(new URL('../scripts/accueil/hub-client.js', import.meta.url), 'utf8');
const app = (id, plus = {}) => ({ id, name: id, maturity: 'stable', category: 'jeux', ...plus });

test('vedette : change chaque lundi, et passe par toutes les apps stables avec miniature', () => {
  assert.equal(semaineDe('2026-12-21'), semaineDe('2026-12-27'), 'du lundi au dimanche');
  assert.equal(semaineDe('2026-12-28'), semaineDe('2026-12-27') + 1, 'le lundi suivant');
  const apps = [app('c'), app('a'), app('b'), app('alpha', { maturity: 'alpha' }), app('nue')];
  const apercus = new Map(['a', 'b', 'c', 'alpha'].map(id => [id, { webp: true }]));
  const vues = [0, 1, 2, 3].map(s => choisirVedette(apps, apercus, s).id);
  assert.deepEqual([...new Set(vues)].sort(), ['a', 'b', 'c']);
  assert.equal(vues[3], vues[0], 'puis recommence');
  assert.equal(choisirVedette(apps, new Map(), 0), null);
});

test('nouveautés : une fonction, pas de l’entretien', () => {
  assert.equal(estNouveaute('feat(jeu): classer les équipes (#192)'), true);
  assert.equal(estNouveaute('feat: une fonction'), true);
  assert.equal(estNouveaute('feat!: une rupture'), true);
  for (const m of [
    'fix: un défaut',
    'chore(deps): node',
    'feat(seo): guides datés',
    'feat(consent): revenir sur son choix',
    'feat(confidentialite): vos données',
    'Une phrase sans type\n\nfeat: dans le corps',
  ]) {
    assert.equal(estNouveaute(m), false, m);
  }
});

test('nouveautés : les plus récentes d’abord, les anciennes et l’inconnu écartés', () => {
  const liste = nouveautesDuParc({
    apps: [app('neuve'), app('maj'), app('vieille'), app('muette'), app('neuve-et-maj')],
    creation: new Map([
      ['neuve', '2026-12-15'],
      ['maj', '2026-01-01'],
      ['vieille', '2026-01-01'],
      ['neuve-et-maj', '2026-12-01'],
    ]),
    derniere: new Map([
      ['maj', '2026-12-20'],
      ['vieille', '2026-06-01'],
      ['neuve-et-maj', '2026-12-25'],
    ]),
    aujourdhui: '2026-12-26',
  });
  assert.deepEqual(liste, [
    { id: 'neuve-et-maj', date: '2026-12-25', nouvelle: true },
    { id: 'maj', date: '2026-12-20', nouvelle: false },
    { id: 'neuve', date: '2026-12-15', nouvelle: true },
  ]);
});

test('à découvrir : hors de l’empreinte de la page, rendu dans chaque langue', () => {
  const { pages, decouvrir, vedetteId } = rendreAccueil(
    donneesFactices({ semaine: 3, nouveautes: [{ id: 'mister-beta', date: '2026-12-15', nouvelle: true }] })
  );
  assert.equal(vedetteId, 'miss-alpha');
  for (const p of pages) {
    assert.equal(p.texte.split(JETON_DECOUVRIR).length - 1, p.page === 'accueil' ? 1 : 0, p.chemin);
    // Ni le style ni le script n'écrivent `class="…"` : la page entière se lit telle quelle.
    assert.doesNotMatch(p.texte, /class="projecteur"|class="nouveautes/, p.chemin);
  }
  assert.match(decouvrir.fr, /Coup de projecteur/);
  assert.match(decouvrir.en, /Spotlight/);
  assert.match(decouvrir.fr, /Nouvelle · 15 décembre/);
  assert.match(decouvrir.en, /New · 15 December/);
  assert.doesNotMatch(decouvrir.fr + decouvrir.en, /\sdata-(?:i18n|fr|en)[\s=-]/);
  assert.doesNotMatch(decouvrir.fr, /\sstyle="|<script/);
  // Sans nouveauté lue, le projecteur seul ; sans vedette non plus, rien.
  assert.doesNotMatch(rendreAccueil(donneesFactices()).decouvrir.fr, /nouveautes/);
  assert.equal(rendreAccueil(donneesFactices({ apercus: new Map() })).decouvrir.fr, '');
});

test('atouts : tirés du relevé de la page « À propos », muets quand il ne sait pas', () => {
  assert.deepEqual(atoutsDe('miss-dice'), ['sans-compte', 'hors-ligne']);
  assert.deepEqual(atoutsDe('mister-doc'), ['compte']);
  assert.deepEqual(atoutsDe('mister-puzzle'), ['sans-compte']);
  // On y joue sans compte, on l'administre avec : aucune des deux étiquettes.
  assert.deepEqual(atoutsDe('miss-arcade'), ['hors-ligne']);
  assert.deepEqual(atoutsDe('miss-ticket-pwa'), []);
  assert.deepEqual(atoutsDe('inconnue'), []);
  const releves = new Set(Object.values(RELEVE.stockage).flat());
  for (const id of RELEVE.horsLigne) {
    assert.ok(releves.has(id), id);
    assert.ok(!RELEVE.compteObligatoire.includes(id), `${id} : une connexion la garde`);
  }
});

test('atouts : écrits sur la carte, dans la langue de la page, et lus par le filtre', () => {
  const { pages } = rendreAccueil(
    donneesFactices({ atoutsDe: id => (id === 'miss-alpha' ? ['sans-compte', 'hors-ligne'] : []) })
  );
  const fr = pages.find(p => p.chemin === '/').texte;
  const en = pages.find(p => p.chemin === '/en/').texte;
  assert.match(fr, /<p class="atouts"><span>Sans compte<\/span><span>Hors ligne<\/span><\/p>/);
  assert.match(en, /<p class="atouts"><span>No account<\/span><span>Offline<\/span><\/p>/);
  assert.equal(fr.match(/class="atouts"/g).length, 1, 'rien sur une carte sans atout');
  assert.match(fr, /data-atouts="sans-compte hors-ligne"/);
  for (const f of ['', 'sans-compte', 'hors-ligne']) assert.ok(fr.includes(`data-usage-filter="${f}"`), f);
});

test('mots-clés : chaque app relevée en a, dans les deux langues, et la carte les porte', () => {
  for (const id of Object.values(RELEVE.stockage).flat()) assert.ok(MOTS_CLES[id]?.trim(), id);
  assert.deepEqual(appsSansMotsCles([app('miss-dice'), app('miss-nouvelle')]), ['miss-nouvelle']);
  const dice = { ...app('miss-dice'), description: 'Dés.', descriptionEn: 'Dice.', appUrl: `${ORIGINE}/miss-dice/` };
  assert.match(rendreAccueil(donneesFactices({ apps: [dice] })).html, /data-search="[^"]*yahtzee/);
});

test('description : dit à quoi servent les apps, et tient dans un résultat de recherche', () => {
  const toutes = Object.keys(MOTS_CLES).map(id => app(id));
  for (const langue of ['fr', 'en']) {
    const d = descriptionDuHub(toutes, langue);
    assert.ok(d.length <= 160 && d.length >= 110, `${langue} : ${d.length} caractères — ${d}`);
  }
  assert.match(descriptionDuHub(toutes, 'fr'), /contractions/);
  // Une app sortie du catalogue n'y est plus promise.
  assert.doesNotMatch(descriptionDuHub(toutes.filter(a => a.id !== 'miss-contraction'), 'fr'), /contractions/);
  assert.ok(descriptionDuHub([], 'fr').length > 50);
});

const fonctions = noms => {
  const ctx = vm.createContext({});
  const source = noms.map(n => new RegExp(`  function ${n}\\([\\s\\S]*?\\n  }\\n`).exec(CLIENT)[0]).join('');
  vm.runInContext(`${source}${noms.map(n => `this.${n} = ${n};`).join('')}`, ctx);
  return ctx;
};

test('recherche : les mots d’un visiteur trouvent l’app', () => {
  const { plie, contient, proche } = fonctions(['plie', 'contient', 'distance', 'proche']);
  const trouve = (q, id) =>
    plie(q)
      .split(/\s+/)
      .every(m => [contient, proche].some(f => f(plie(`${id} ${MOTS_CLES[id]}`), m)));
  for (const [q, id] of [
    ['grossesse', 'miss-contraction'],
    ['accouchement', 'miss-contraction'],
    ['bébé', 'miss-contraction'],
    ['budget', 'mister-settle'],
    ['monnaie', 'miss-devises'],
    ['école', 'miss-genius'],
    ['quizz', 'mister-qowa'],
    ['batminton', 'miss-badminton'],
    ['pregnancy', 'miss-contraction'],
    ['currency', 'miss-devises'],
  ]) {
    assert.ok(trouve(q, id), `${q} → ${id}`);
  }
});

test('recherche : un mot court commence un mot, une faute est tolérée, pas une autre idée', () => {
  const { contient, proche } = fonctions(['contient', 'distance', 'proche']);
  assert.equal(contient('speciales et social', 'ia'), false, '« ia » au milieu d’un mot');
  assert.equal(contient('questions ia, vols', 'ia'), true);
  assert.equal(contient('suivi des note', 'notes'), true, 'pluriel');
  assert.equal(proche('miss badminton', 'badmintom'), true);
  assert.equal(proche('miss badminton', 'natation'), false);
  assert.equal(proche('des cartes', 'dec'), false, 'trop court pour deviner');
  // Le second passage ne sert que si le premier ne trouve rien, et le dit.
  assert.match(CLIENT, /compteProche/);
});

test('navigation : la première section visible est allumée, et aucune quand il n’y en a pas', () => {
  const { courante } = fonctions(['courante']);
  const ordre = ['dev', 'guides', 'projets'];
  // Deux sections courtes dans la bande : c'est celle du haut qu'on lit.
  assert.equal(courante(ordre, { projets: true, guides: true }), 'guides');
  assert.equal(courante(ordre, { dev: false, projets: true }), 'projets');
  assert.equal(courante(ordre, { dev: false }), null);
});
