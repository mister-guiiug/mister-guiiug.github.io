/**
 * « À DÉCOUVRIR » : l'app de la semaine et les nouveautés, en tête du
 * catalogue. Le coup de projecteur était fixé sur Miss Contraction, et rien
 * n'invitait à revenir.
 *
 * HORS DE L'EMPREINTE DE LA PAGE, comme l'extrait de Mister Contrib : l'accueil
 * arrive avec `JETON_DECOUVRIR`, que `build-site.mjs` remplace APRÈS le calcul
 * de l'empreinte. Une vedette qui change le lundi, ou une app mise à jour, ne
 * change ni « Mis à jour le » ni les signalements IndexNow du hub.
 *
 * Module pur : ni réseau, ni horloge. La collecte lui donne les dates.
 */

/** Remplacé par la section, après le calcul de l'empreinte de l'accueil. */
export const JETON_DECOUVRIR = '<!--@@DECOUVRIR@@-->';

/** Combien de nouveautés, et jusqu'à quel âge. */
export const NB_NOUVEAUTES = 4;
const JOURS_RECENTS = 60;

const JOUR = 86_400_000;
const enJours = date => Math.floor(Date.parse(`${date}T00:00:00Z`) / JOUR);

/** Le numéro de la semaine d'un jour, du lundi au dimanche (le 01/01/1970 est un jeudi). */
export const semaineDe = date => Math.floor((enJours(date) + 3) / 7);

/**
 * L'app de la semaine : chacune son tour, parmi les apps stables dont la
 * miniature a été écrite. L'ordre est celui des identifiants, pas celui du
 * catalogue : une app insérée ne rebat pas toutes les cartes.
 */
export function choisirVedette(apps, apercus, semaine) {
  const candidates = apps
    .filter(a => a.maturity === 'stable' && apercus.has(a.id))
    .sort((a, b) => (a.id < b.id ? -1 : 1));
  return candidates.length ? candidates[semaine % candidates.length] : null;
}

/** Des « feat » d'intendance, qu'un visiteur ne verrait pas comme une nouveauté. */
const INTENDANCE = new Set(['seo', 'consent', 'confidentialite', 'ci', 'deps', 'tests', 'e2e']);

/** Le message d'un commit annonce-t-il une fonction ? (Conventional Commits) */
export function estNouveaute(message) {
  const m = /^feat(?:\(([^)]+)\))?!?:/.exec(String(message ?? ''));
  return Boolean(m) && !INTENDANCE.has(m[1]);
}

/**
 * Les apps nées ou enrichies depuis peu, la plus récente d'abord.
 *
 * @param {object} p
 * @param {{ id: string }[]} p.apps
 * @param {Map<string, string>} p.creation  id → jour de création du dépôt
 * @param {Map<string, string>} p.derniere  id → jour de la dernière fonction
 * @param {string} p.aujourdhui             AAAA-MM-JJ
 * @returns {{ id: string, date: string, nouvelle: boolean }[]}
 */
export function nouveautesDuParc({ apps, creation, derniere, aujourdhui }) {
  const limite = enJours(aujourdhui) - JOURS_RECENTS;
  const recente = date => Boolean(date) && enJours(date) >= limite;
  return apps
    .map(({ id }) => {
      const [nee, maj] = [creation.get(id), derniere.get(id)];
      const date = [nee, maj].filter(recente).sort().at(-1);
      return date ? { id, date, nouvelle: recente(nee) } : null;
    })
    .filter(Boolean)
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : a.id < b.id ? -1 : 1));
}

/** « 15 décembre », « 15 December ». */
export const jourEtMois = (date, langue) =>
  new Intl.DateTimeFormat(langue === 'en' ? 'en-GB' : 'fr-FR', {
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  }).format(new Date(`${date}T00:00:00Z`));
