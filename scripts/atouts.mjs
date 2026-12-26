/**
 * CE QU'IL FAUT SAVOIR AVANT D'OUVRIR UNE APP : faut-il un compte, marche-t-elle
 * hors ligne ? L'accueil disait « la plupart restent utilisables hors ligne »
 * sans dire lesquelles, et rien n'annonçait les écrans de connexion.
 *
 * UNE SEULE SOURCE, `RELEVE` (page-a-propos.mjs), que lit déjà la page « À
 * propos ». Une app qu'il ne range nulle part n'a pas d'étiquette : mieux vaut
 * se taire que promettre. C'est le cas des outils Supabase (il faut un compte
 * chez Supabase), de la télécommande Miss Ticket (il faut l'application de
 * bureau) et, pour le compte, de Miss Arcade (on y joue sans, on l'administre
 * avec).
 */
import { RELEVE } from './page-a-propos.mjs';

/** Les étiquettes possibles et leur clé de traduction (voir `libellesClient`). */
export const ATOUTS = {
  'sans-compte': { cle: 'atoutSansCompte', fr: 'Sans compte' },
  compte: { cle: 'atoutCompte', fr: 'Compte requis' },
  'hors-ligne': { cle: 'atoutHorsLigne', fr: 'Hors ligne' },
};

/** Synchronisées, mais sous une identité anonyme : aucune inscription. */
const ANONYMES = ['mister-puzzle', 'mister-qowa'];

/**
 * @param {string} id  l'identifiant de l'app au catalogue
 * @returns {(keyof typeof ATOUTS)[]}
 */
export function atoutsDe(id, releve = RELEVE) {
  const { local, sansSaisie } = releve.stockage;
  const sansCompte = [...local, ...sansSaisie, ...ANONYMES, ...releve.compteFacultatif];
  return [
    ...(releve.compteObligatoire.includes(id) ? ['compte'] : sansCompte.includes(id) ? ['sans-compte'] : []),
    ...(releve.horsLigne.includes(id) ? ['hors-ligne'] : []),
  ];
}
