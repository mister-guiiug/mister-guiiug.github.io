/**
 * LES MOTS QU'UN VISITEUR TAPE. La recherche ne lisait que le nom, la
 * description et les titres de guides : « grossesse », « budget », « monnaie »
 * ou « école » ne trouvaient rien, alors qu'une app y répond (relevé en ligne le
 * 26/12/2026). Ces mots entrent dans `data-search`, en français et en anglais,
 * sans jamais s'afficher.
 *
 * NE PAS Y PROMETTRE : un mot n'a sa place que si l'app fait la chose. Une app
 * née au catalogue sans mots-clés reste trouvable par son nom ; la construction
 * la signale (`appsSansMotsCles`).
 */
export const MOTS_CLES = {
  'miss-arcade': 'machine à sous casino roue de la fortune loterie tirage salon animation commerce prize wheel slot raffle booth',
  'miss-badminton': 'volant raquette match set tournoi club arbitre points marqueur shuttlecock racket scoreboard',
  'miss-bonus-quest': 'enfant famille tâches ménagères corvées récompenses temps d’écran parents éducation points chores rewards kids screen time',
  'miss-carbook': 'voiture auto automobile achat comparer occasion essai car buying',
  'miss-contraction': 'grossesse enceinte accouchement bébé naissance maternité sage-femme travail minuteur pregnancy labour labor birth baby midwife',
  'miss-devises': 'monnaie argent change euro dollar livre yen taux voyage currency money exchange rate travel',
  'miss-dice': 'dés dé jeu de société hasard yahtzee lancer tirage au sort board game roll random',
  'miss-genius': 'école collège lycée bulletin moyenne notes élève coefficient bac pronote brevet school grades student',
  'miss-holi-voyage': 'vacances itinéraire vol avion séjour famille road trip valise holiday travel itinerary flight',
  'miss-lookhouse': 'immobilier maison appartement logement achat annonces location house flat real estate',
  'miss-supaboss': 'supabase base de données postgres quota pause database',
  'miss-supatool': 'supabase migration base de données postgres copie sauvegarde database backup',
  'miss-ticket-pwa': 'télécommande bureau session ticket appairage remote control',
  'miss-uwh': 'hockey subaquatique piscine club trésorerie comptabilité adhérents cotisations budget pool accounting treasurer',
  'mister-cim10': 'médecin médical hôpital codage diagnostic pmsi dim maladie doctor medical hospital icd10 diagnosis',
  'mister-contrib': 'github gitlab git commits développeur statistiques calendrier activité developer stats',
  'mister-doc': 'médecin hôpital garde astreinte planning calendrier service doctor hospital shift schedule',
  'mister-family-map': 'sortie week-end enfants parc balade activité lieu localisation carte outing kids park map places',
  'mister-footcoach': 'football foot entraîneur match composition équipe joueurs tournoi soccer coach lineup',
  'mister-gamemasters-notifs': 'notification alerte prix stock jeux gamemasters alert price drop',
  'mister-miss-koh': 'koh-lanta tf1 émission télé aventure candidats épisode survivor tv show',
  'mister-molkky': 'quilles finlandaises lancer bois jardin points score plein air skittles throwing outdoor game',
  'mister-no-noise': 'historique firefox navigation nettoyer vie privée history clean privacy browser',
  'mister-no-prices': 'cadeau noël prix masquer boutique firefox gift christmas hide price shop browser',
  'mister-puzzle': 'puzzle pièces casse-tête famille progression collaboratif jigsaw pieces',
  'mister-qowa': 'quiz questionnaire culture générale soirée animation classe buzzer trivia party',
  'mister-quota': 'intelligence artificielle ia claude chatgpt consommation tokens ai usage',
  'mister-settle': 'budget dépenses comptes colocation vacances amis remboursement partage addition expenses roommates split bill',
  'mister-uwh-tactic': 'hockey subaquatique piscine entraîneur schéma stratégie palet pool coach strategy',
};

/** Les apps du catalogue sans mots-clés : à compléter. */
export const appsSansMotsCles = apps => apps.filter(a => !MOTS_CLES[a.id]).map(a => a.id);

/**
 * LA DESCRIPTION DE LA PAGE, celle qu'affichent Google et les aperçus de liens.
 * Elle énumérait les six premiers noms du catalogue, une app en alpha en tête :
 * des noms qui ne disent rien à qui ne les connaît pas. Elle dit désormais à
 * quoi servent les apps, une locution par app, tant que cela tient en 160
 * caractères. Une app sortie du catalogue n'y est plus promise.
 */
const USAGES = [
  ['miss-contraction', 'minuteur de contractions', 'contraction timer'],
  ['miss-badminton', 'scores de badminton', 'badminton scores'],
  ['mister-qowa', 'quiz en direct', 'live quizzes'],
  ['mister-settle', 'partage de dépenses', 'expense sharing'],
  ['miss-genius', 'moyennes scolaires', 'school grades'],
  ['miss-devises', 'conversion de devises', 'currency conversion'],
  ['miss-dice', 'lancer de dés', 'dice rolls'],
  ['mister-molkky', 'points de Mölkky', 'Mölkky scores'],
];
const LONGUEUR_MAX = 160;

export function descriptionDuHub(apps, langue) {
  const ids = new Set(apps.map(a => a.id));
  const en = langue === 'en';
  const usages = USAGES.filter(([id]) => ids.has(id)).map(u => u[en ? 2 : 1]);
  if (!usages.length) {
    return en
      ? 'Free, open-source web apps you install from the browser, without an app store.'
      : 'Applications web gratuites et open source, à installer depuis le navigateur, sans magasin.';
  }
  const phrase = liste =>
    en
      ? `Free web apps, no app store: ${liste.join(', ')} and more.`
      : `Applications web gratuites, sans magasin : ${liste.join(', ')} et plus.`;
  const retenus = [];
  for (const u of usages) {
    if (phrase([...retenus, u]).length > LONGUEUR_MAX) break;
    retenus.push(u);
  }
  return phrase(retenus);
}
