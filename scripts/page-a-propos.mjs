/**
 * LA PAGE « À PROPOS » DU HUB : qui publie ces applications, pourquoi, et ce
 * que chacune fait de vos données. En français (`/a-propos.html`) et en anglais
 * (`/en/about.html`) : ce fichier tient les FAITS et la page, `a-propos-fr.mjs`
 * et `a-propos-en.mjs` les disent.
 *
 * N'Y ÉCRIRE QUE CE QUI SE VÉRIFIE. Le hub a affiché jusqu'au 29/09/2026
 * « hébergées en Europe » et « aucun compte n'est nécessaire pour commencer » :
 * rien n'étayait la première phrase, et cinq applications contredisaient la
 * seconde. Tout ce que cette page dit des applications vient de `RELEVE`,
 * établi dans le code des dépôts, dans les noms des variables de leur
 * déploiement ET dans ce que servent leurs sites ; la page affiche sa date.
 *
 * UNE SEULE DATE, DONC TOUT À REVÉRIFIER. Le relevé en a porté quatre, une par
 * question. Le 24/12/2026, les vingt-cinq applications web ont été relevées
 * ensemble, et trois phrases ne tenaient plus. Changer la date, c'est refaire
 * le relevé de toutes les applications, textes compris, pas des seules
 * nouvelles.
 *
 * LE CATALOGUE NE SUFFIT PAS. Son champ `backend` dit ce que le code SAIT
 * faire, pas ce que l'application publiée utilise : mister-footcoach et
 * mister-family-map y sont `supabase`, mais leur déploiement ne reçoit aucune
 * variable Supabase et tourne en local ; mister-molkky aussi, Supabase n'y
 * servant qu'à deux options. Une application absente du relevé n'est donc
 * jamais classée par défaut : la page la dit « pas encore relevée ».
 */
import * as EN from './a-propos-en.mjs';
import * as FR from './a-propos-fr.mjs';
import { ADRESSES } from './adresses.mjs';
import {
  JETONS,
  echappeHtml,
  entiteEditeur,
  entiteSite,
  filJsonLd,
  pageStatique,
} from './pages-hub.mjs';
import { jourAffiche } from './seo-hub.mjs';

const TEXTES = { fr: FR, en: EN };

/** Les applications web qui mesurent : toutes ont le retrait et l'oubli. */
const MESURENT = [
  'miss-arcade',
  'miss-badminton',
  'miss-carbook',
  'miss-contraction',
  'miss-devises',
  'miss-dice',
  'miss-genius',
  'miss-holi-voyage',
  'miss-lookhouse',
  'miss-supaboss',
  'miss-supatool',
  'miss-ticket-pwa',
  'miss-uwh',
  'mister-cim10',
  'mister-contrib',
  'mister-family-map',
  'mister-footcoach',
  'mister-miss-koh',
  'mister-molkky',
  'mister-puzzle',
  'mister-qowa',
  'mister-settle',
  'mister-uwh-tactic',
];

/**
 * CE QUE FONT LES APPLICATIONS PUBLIÉES : code de `main`, noms des variables de
 * déploiement (`gh variable list`), et morceaux que sert chaque site (page
 * d'accueil, précache). À refaire quand une application ajoute ou retire un
 * service.
 */
export const RELEVE = {
  date: '2026-12-24',
  /** Où vivent les données de l'application publiée. */
  stockage: {
    local: [
      'miss-badminton',
      'miss-contraction',
      'miss-devises',
      'miss-dice',
      'miss-genius',
      'mister-cim10',
      'mister-family-map',
      'mister-footcoach',
      'mister-molkky',
    ],
    /** Rien à saisir : seuls la langue, le thème et le choix de mesure restent. */
    sansSaisie: ['mister-contrib'],
    supabase: [
      'miss-arcade',
      'miss-bonus-quest',
      'miss-carbook',
      'miss-holi-voyage',
      'miss-lookhouse',
      'miss-uwh',
      'mister-doc',
      'mister-miss-koh',
      'mister-settle',
      'mister-uwh-tactic',
    ],
    firebase: ['miss-ticket-pwa', 'mister-puzzle', 'mister-qowa'],
    outils: ['miss-supaboss', 'miss-supatool'],
    bureau: ['mister-quota'],
    extensions: ['mister-gamemasters-notifs', 'mister-no-noise', 'mister-no-prices'],
  },
  /**
   * Un compte est nécessaire pour s'en servir : l'écran de connexion garde
   * l'application entière, ou, chez mister-settle, sa fonction principale (les
   * espaces de dépenses).
   */
  compteObligatoire: ['miss-carbook', 'miss-lookhouse', 'miss-uwh', 'mister-doc', 'mister-settle'],
  /**
   * Sans compte, tout reste sur l'appareil ; un compte synchronise. miss-arcade
   * n'est dans aucune des deux listes : on y joue sans compte, on l'administre
   * avec.
   */
  compteFacultatif: ['miss-bonus-quest', 'miss-holi-voyage', 'mister-miss-koh', 'mister-uwh-tactic'],
  /**
   * L'essentiel marche sans réseau : l'étiquette « Hors ligne » des cartes de
   * l'accueil (atouts.mjs). Relevé SUR LES SITES PUBLIÉS le 26/12/2026 :
   * ouverte, puis rechargée réseau coupé, l'app garde sa fonction principale.
   * S'ouvrir ne suffit pas : mister-doc ou miss-uwh s'ouvrent aussi, sur leur
   * connexion ; mister-family-map et mister-miss-koh ne montrent que ce qui a
   * déjà été consulté.
   */
  horsLigne: [
    'miss-arcade',
    'miss-badminton',
    'miss-contraction',
    'miss-devises',
    'miss-dice',
    'miss-genius',
    'mister-cim10',
    'mister-footcoach',
    'mister-molkky',
    'mister-uwh-tactic',
  ],
  /**
   * Clé PostHog posée au déploiement : le bandeau de consentement s'affiche.
   * mister-doc et miss-bonus-quest n'en ont pas.
   */
  posthog: MESURENT,
  /**
   * Le choix se change depuis l'application : une section « Mesure
   * d'audience » (`ConsentSection` du socle, 6.20) dans ses réglages ou
   * l'écran qui en tient lieu, « Retirer mon consentement » si l'on a
   * accepté, « Modifier mon choix » si l'on a refusé. Relevé SUR LES SITES
   * PUBLIÉS, pas dans les PR : c'est ce qu'un visiteur trouve.
   */
  retraitConsentement: MESURENT,
  /**
   * « Retirer mon consentement » efface aussi l'identifiant de visite que
   * PostHog garde dans le navigateur : `opt_out_persistence_by_default`, posé
   * par le socle depuis la 6.21.1. Relevé dans le code que sert chaque site.
   */
  oubliAuRetrait: MESURENT,
  /**
   * UN SEUL PROJET POSTHOG, SUR UNE SEULE ORIGINE. Les applications qui mesurent
   * portent toutes la même clé de projet dans le code que sert leur site.
   * PostHog range l'identifiant de visite (`ph_<clé>_posthog`) et sa mémoire du
   * refus (`__ph_opt_in_out_<clé>`) sous des noms qui ne portent que cette
   * clé : dans le stockage commun de l'origine, ils sont communs à toutes. Le
   * CHOIX du visiteur, lui, est rangé application par application
   * (`dwc_consent:/<app>/`, `appScopedKey` du socle) : un retrait coupe la
   * mesure de l'application où il est fait, et efface l'identifiant commun ;
   * une application où l'accord tient le rétablit à sa prochaine ouverture
   * (`aligneApresChargement`, socle), avec un identifiant neuf.
   */
  projetPostHogCommun: true,
  /** DSN Sentry posé au déploiement : Sentry démarre à l'ouverture. */
  sentry: [
    'miss-badminton',
    'miss-carbook',
    'miss-contraction',
    'miss-dice',
    'miss-genius',
    'miss-lookhouse',
    'miss-supaboss',
    'miss-supatool',
    'miss-ticket-pwa',
    'miss-uwh',
    'mister-cim10',
    'mister-footcoach',
    'mister-miss-koh',
    'mister-molkky',
    'mister-puzzle',
    'mister-qowa',
    'mister-settle',
  ],
  /** `release` passé à Sentry : une session part à chaque ouverture, erreur ou non. */
  sessionsSentry: [
    'miss-genius',
    'miss-lookhouse',
    'miss-supaboss',
    'miss-supatool',
    'miss-uwh',
    'mister-cim10',
    'mister-miss-koh',
  ],
  /** Polices chargées chez Google Fonts. */
  googleFonts: [
    'miss-contraction',
    'miss-genius',
    'miss-uwh',
    'mister-cim10',
    'mister-qowa',
    'mister-settle',
  ],
};

/** Les applications du catalogue que le relevé ne couvre pas : à relever. */
export function appsNonRelevees(apps) {
  const relevees = new Set(Object.values(RELEVE.stockage).flat());
  return apps.filter(a => !relevees.has(a.id));
}

/**
 * Les faits et les listes que les textes mettent en phrases, dans une langue.
 * Les mêmes pour les deux : une application ne peut pas être dite d'une façon
 * en français et d'une autre en anglais.
 */
function faits({ origine, compte, apps, avecIssues, sponsorUrl, langue }) {
  const { et, toutesSauf } = TEXTES[langue];
  const parId = new Map(apps.map(a => [a.id, a]));
  const parNom = (a, b) => a.name.localeCompare(b.name, langue);
  /** « A, B et C » */
  const enumere = mots =>
    mots.length <= 1 ? (mots[0] ?? '') : `${mots.slice(0, -1).join(', ')} ${et} ${mots.at(-1)}`;
  /** Les apps d'une liste d'identifiants, présentes au catalogue, par ordre alphabétique. */
  const choisir = ids =>
    ids
      .map(id => parId.get(id))
      .filter(Boolean)
      .sort(parNom);
  /** Une app, liée : son site, ou sa page du hub. */
  const lien = a => `<a href="${echappeHtml(a.adresse)}">${echappeHtml(a.name)}</a>`;
  const noms = ids => enumere(choisir(ids).map(a => echappeHtml(a.name)));
  const { bureau: _bureau, extensions: _extensions, ...web } = RELEVE.stockage;
  const webRelevees = Object.values(web).flat();

  // Revenir sur son choix : ce que la page dit dépend du relevé, application
  // par application. Tant qu'une application qui mesure n'offre pas le retrait,
  // elle garde la seule voie qui existe chez elle : effacer les données du site.
  const presentes = ids => choisir(ids).map(a => a.id);
  const avecRetrait = presentes(RELEVE.retraitConsentement);
  const sansRetrait = presentes(RELEVE.posthog.filter(id => !RELEVE.retraitConsentement.includes(id)));
  // Effacer l'identifiant au retrait suppose un retrait.
  const avecOubli = presentes(
    RELEVE.oubliAuRetrait.filter(id => RELEVE.retraitConsentement.includes(id))
  );
  const parPlateforme = p => apps.filter(a => a.platform === p).length;
  return {
    compte,
    sponsorUrl,
    depotHub: `${compte}.github.io`,
    releve: RELEVE,
    date: jourAffiche(RELEVE.date, langue),
    // UNE SEULE ORIGINE. Le navigateur range les données par adresse de site, et
    // toutes les applications web de la famille sont servies sous la même : les
    // effacer pour l'une les efface pour toutes, connexions comprises.
    hote: echappeHtml(new URL(origine).host),
    enumere,
    lien,
    liens: ids => enumere(choisir(ids).map(lien)),
    noms,
    nb: ids => choisir(ids).length,
    /** Un texte, si l'une au moins de ces applications est au catalogue. */
    aussi: (ids, texte) => (choisir(ids).length ? texte : ''),
    /** « Toutes les applications web sauf X » quand c'est plus court que la liste. */
    parmiLeWeb(ids) {
      const sans = presentes(webRelevees).filter(id => !ids.includes(id));
      return sans.length && sans.length < choisir(ids).length ? toutesSauf(noms(sans)) : noms(ids);
    },
    nbWeb: parPlateforme('web'),
    nbBureau: parPlateforme('desktop'),
    nbExtensions: parPlateforme('extension'),
    nonRelevees: appsNonRelevees(apps),
    avecRetrait,
    sansRetrait,
    retraitPartout: avecRetrait.length > 0 && sansRetrait.length === 0,
    avecOubli,
    oubliPartout: avecOubli.length === avecRetrait.length,
    projetCommun: RELEVE.projetPostHogCommun,
    contacts: apps
      .filter(a => avecIssues.has(a.id))
      .sort(parNom)
      .map(a => `        <li><a href="${echappeHtml(a.repoUrl)}/issues">${echappeHtml(a.name)}</a></li>`)
      .join('\n'),
  };
}

/**
 * @param {object} p
 * @param {string} p.origine
 * @param {string} p.compte
 * @param {'fr'|'en'} [p.langue]
 * @param {{ url: string, alt: string }} p.imagePartage  celle de la langue
 * @param {Array<{ id: string, name: string, platform: string, adresse: string, repoUrl: string }>} p.apps
 *   `adresse` : son site, ou sa page du hub dans la langue de la page
 * @param {Set<string>} p.avecIssues   les dépôts qui acceptent des issues
 * @param {string} p.sponsorUrl
 */
export function pageAPropos({ origine, compte, langue = 'fr', imagePartage, apps, avecIssues, sponsorUrl }) {
  const t = TEXTES[langue];
  const chemins = ADRESSES.aPropos;
  const url = `${origine}${chemins[langue]}`;
  const titre = t.titre(compte);
  const description = t.description(compte);
  const fil = [
    { nom: t.catalogue, url: `${origine}${ADRESSES.accueil[langue]}` },
    { nom: t.nom, url },
  ];
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'AboutPage',
        '@id': url,
        url,
        name: titre,
        description,
        inLanguage: langue,
        isPartOf: { '@id': `${origine}/#site` },
        about: { '@id': `${origine}/#org` },
        mainEntity: { '@id': `${origine}/#org` },
        breadcrumb: { '@id': `${url}#fil` },
        dateModified: JETONS.majIso,
      },
      entiteEditeur({ origine, compte }),
      entiteSite({ origine, compte }),
      filJsonLd(url, fil),
    ],
  };
  return pageStatique({
    origine,
    compte,
    langue,
    chemins,
    titre,
    description,
    jsonLd,
    fil,
    imagePartage,
    h1: t.h1(compte),
    chapeau: t.chapeau(compte),
    corps: t.corps(faits({ origine, compte, apps, avecIssues, sponsorUrl, langue })),
  });
}
