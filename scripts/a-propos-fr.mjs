/**
 * LE TEXTE FRANÇAIS DE LA PAGE « À PROPOS ». Sa traduction est
 * `a-propos-en.mjs`, à tenir en même temps : un test compare leurs titres,
 * leurs liens et les applications que chaque paragraphe nomme.
 *
 * Les listes viennent du relevé (`RELEVE`, page-a-propos.mjs), jamais d'ici. Une
 * application n'est nommée en dur que dans une phrase gardée par `aussi`, qui
 * disparaît si elle quitte le catalogue.
 */
import { echappe } from './echappe.mjs';

export const nom = 'À propos';
export const catalogue = 'Catalogue';
export const titre = compte => `À propos de ${compte} (GuiiuG) : qui, pourquoi, vos données`;
export const description = compte =>
  `Qui publie les applications de ${compte} (GuiiuG), pourquoi elles sont gratuites et open source, et ce que chacune fait de vos données.`;
export const h1 = compte => `À propos de ${echappe(compte)}`;
export const chapeau = compte =>
  `${echappe(compte)}, alias GuiiuG, publie les applications de ce catalogue. Qui est derrière, pourquoi elles existent, et ce que chacune fait de vos données.`;

/** Les mots de liaison et la tournure « toutes sauf », pour les listes. */
export const et = 'et';
export const toutesSauf = noms => `Toutes les applications web sauf ${noms}`;

/** Revenir sur son choix de mesure : ce que le relevé permet d'en dire. */
function mesure(f) {
  const effacer = `effacer les données du site dans le navigateur, ce qui efface aussi celles de toutes les applications de la famille, servies à la même adresse (${f.hote}), connexions comprises`;
  const oubli = f.avecOubli.length
    ? ` ${f.oubliPartout ? 'Le retrait' : `Chez ${f.noms(f.avecOubli)}, le retrait`} efface aussi du navigateur l’identifiant de visite de PostHog.`
    : '';
  const revoir = f.avecRetrait.length
    ? `Votre choix est gardé treize mois, et se change à tout moment : ${
        f.retraitPartout
          ? 'chacune affiche, dans ses réglages ou l’écran qui en tient lieu,'
          : `${f.noms(f.avecRetrait)} affichent, dans leurs réglages ou l’écran qui en tient lieu,`
      } une section « Mesure d’audience ». Si vous avez accepté, « Retirer mon consentement » arrête la mesure d’un clic, sans vous reposer la question ; si vous avez refusé, « Modifier mon choix » la repose.${oubli}${
        f.retraitPartout ? '' : ` Pour ${f.noms(f.sansRetrait)}, il faut encore ${effacer}.`
      }`
    : `Votre choix est gardé treize mois ; pour le revoir plus tôt, il faut ${effacer}.`;
  const commun = f.projetCommun
    ? ` Le choix vaut pour l’application où il est fait : le retirer dans l’une ne le retire pas dans les autres. L’identifiant de visite, lui, est commun aux applications qui mesurent : elles écrivent au même projet PostHog et le rangent sous le même nom, dans le stockage de ${f.hote}. Accepter dans deux applications, c’est y être le même visiteur${
        f.avecOubli.length
          ? ` ; ${f.oubliPartout ? 'un retrait' : `chez ${f.noms(f.avecOubli)}, un retrait`} efface cet identifiant du navigateur pour toutes, et une application où l’accord tient en crée un nouveau à sa prochaine ouverture`
          : ''
      }.`
    : '';
  return revoir + commun;
}

function sections(f) {
  const { aussi, liens, noms } = f;
  const { local, sansSaisie, supabase, firebase, outils, bureau, extensions } = f.releve.stockage;
  return [
    aussi(
      local,
      `
      <h3>Stockées sur l’appareil</h3>
      <p>${liens(local)} gardent vos saisies dans le stockage de votre navigateur (<code>localStorage</code> ou IndexedDB), sur votre appareil, sans compte ni base de données en ligne. Effacer les données du site dans le navigateur les supprime, avec celles de toutes les applications de la famille (voir plus haut). Ce qui sort malgré tout de l’appareil (services extérieurs, mesure d’audience, erreurs) est décrit plus bas.${aussi(
        ['mister-molkky'],
        ` Mister Mölkky propose deux options qui passent par Supabase, sans compte : le mode direct, dont la partie diffusée, noms des joueurs compris, se lit avec son code à six caractères, donc par quiconque l’a reçu, et disparaît 24 heures après le dernier lancer ; et la synchronisation entre vos appareils, lisible par qui en détient la clé.`
      )}</p>`
    ),
    aussi(
      sansSaisie,
      `
      <h3>Rien à saisir</h3>
      <p>${liens(sansSaisie)} affiche un calendrier de contributions déjà public et ne vous demande rien : seuls vos réglages, la langue et le thème, restent dans le navigateur.</p>`
    ),
    aussi(
      supabase,
      `
      <h3>Synchronisées par Supabase</h3>
      <p>${liens(supabase)} enregistrent dans <a href="https://supabase.com/">Supabase</a>, un service de base de données hébergé, ce qu’elles partagent entre vos appareils ou entre les membres d’un groupe.${aussi(
        f.releve.compteObligatoire,
        ` ${noms(f.releve.compteObligatoire)} demandent un compte pour s’en servir${aussi(
          ['miss-uwh', 'mister-doc'],
          ' : chez Miss UWH, ce sont les clubs qui créent les comptes de leurs membres, et chez Mister Doc, un administrateur valide chaque inscription'
        )}.`
      )}${aussi(
        f.releve.compteFacultatif,
        ` ${noms(f.releve.compteFacultatif)} s’utilisent sans compte : vos données restent alors sur l’appareil, et un compte, facultatif, les synchronise.`
      )}</p>${aussi(
        ['miss-arcade', 'miss-bonus-quest', 'mister-miss-koh', 'mister-uwh-tactic'],
        `
      <ul>${aussi(
        ['miss-arcade'],
        `
        <li>Miss Arcade se joue sans compte ; seul l’organisateur du jeu en a un. Un joueur n’y laisse ses coordonnées que s’il coche la case d’accord : l’organisateur les consulte, et choisit leur durée de conservation, de 30 jours à 5 ans.</li>`
      )}${aussi(
        ['miss-bonus-quest'],
        `
        <li>Miss Bonus Quest : le code d’invitation d’un foyer synchronisé suffit à le lire, prénoms compris, sans compte.</li>`
      )}${aussi(
        ['mister-miss-koh'],
        `
        <li>Mister &amp; Miss Koh : le partage de photo, facultatif, dépose l’image sur le serveur jusqu’à sa première ouverture, un jour au plus.</li>`
      )}${aussi(
        ['mister-uwh-tactic'],
        `
        <li>Mister UWH Tactic : un schéma partagé voyage dans le lien lui-même, dans la partie de l’adresse que le navigateur n’envoie pas au serveur.</li>`
      )}
      </ul>`
      )}`
    ),
    aussi(
      firebase,
      `
      <h3>Synchronisées par Firebase</h3>
      <p>${liens(firebase)} synchronisent en temps réel par <a href="https://firebase.google.com/">Firebase</a>, le service de Google, sous une identité anonyme créée automatiquement : aucune inscription.${aussi(
        ['miss-ticket-pwa'],
        ' Miss Ticket demande seulement un pseudo.'
      )}${aussi(['mister-puzzle'], ' Une partie de Mister Puzzle, photos comprises, est lisible par quiconque connaît son code.')}</p>`
    ),
    aussi(
      outils,
      `
      <h3>Des outils pour vos propres projets Supabase</h3>
      <p>${liens(outils)} n’ont pas de base de données à elles : elles agissent sur <em>vos</em> projets Supabase, avec les accès que vous leur donnez, et leurs appels à l’API de gestion de Supabase passent par un relais du projet.${aussi(
        ['miss-supatool'],
        ' Miss Supatool garde vos clés en mémoire, sans jamais les enregistrer.'
      )}${aussi(
        ['miss-supaboss'],
        ' Miss Supaboss s’ouvre sur des données de démonstration ; en mode réel, votre jeton d’accès est gardé dans le navigateur, en clair sauf si vous activez son chiffrement.'
      )}</p>`
    ),
    aussi(
      bureau,
      `
      <h3>Une application de bureau</h3>
      <p>${liens(bureau)} garde tout sur l’ordinateur : ses données dans une base locale, les clés d’API chiffrées par le trousseau du système. Elle n’appelle que les services dont elle suit la consommation, avec vos clés, et n’embarque ni mesure d’audience ni remontée d’erreurs.</p>`
    ),
    aussi(
      extensions,
      `
      <h3>${f.nb(extensions) === 1 ? 'Une extension Firefox' : 'Des extensions Firefox'}</h3>
      <p>${liens(extensions)} s’installent depuis Modules Firefox. ${
        f.nb(extensions) === 1 ? 'Elle garde' : 'Elles gardent'
      } réglages et données dans le navigateur ; aucune mesure d’audience, aucune publicité.</p>`
    ),
    f.nonRelevees.length
      ? `
      <p class="note">Pas encore relevées : ${f.enumere(f.nonRelevees.map(f.lien))}.</p>`
      : '',
  ].filter(Boolean);
}

function services(f) {
  const { aussi, noms } = f;
  return [
    aussi(
      ['mister-cim10'],
      `<li>Mister CIM10 envoie le texte à coder à l’API de la classification de l’OMS (<code>id.who.int</code>), par un relais du projet ; sa dictée vocale, si vous l’acceptez, passe par le service de reconnaissance vocale du navigateur.</li>`
    ),
    aussi(
      ['miss-genius'],
      `<li>Miss Genius, si vous importez vos notes depuis Pronote, envoie l’adresse de l’établissement, l’identifiant et le mot de passe saisis à un relais du projet, qui interroge Pronote à votre place.</li>`
    ),
    aussi(
      ['miss-devises'],
      `<li>Miss Devises lit ses taux chez <code>api.frankfurter.dev</code>, <code>cdn.jsdelivr.net</code> et <code>currency-api.pages.dev</code> : ils voient l’adresse IP du visiteur et les dates demandées, jamais un montant. Les photos de billets, si vous les affichez, viennent de Wikimedia Commons.</li>`
    ),
    aussi(
      ['miss-lookhouse'],
      `<li>Miss LookHouse envoie les adresses saisies à la Base Adresse Nationale (<code>api-adresse.data.gouv.fr</code>).</li>`
    ),
    aussi(
      ['mister-family-map', 'mister-miss-koh'],
      `<li>Mister FamilyMap et Mister &amp; Miss Koh chargent leurs cartes chez OpenStreetMap ; Mister FamilyMap envoie aussi ses recherches de lieu à Nominatim, son service de recherche.</li>`
    ),
    aussi(
      ['miss-devises', 'miss-uwh', 'mister-qowa'],
      `<li>Miss Devises, Miss UWH et Mister Qowa peuvent appeler un service d’IA avec <em>votre</em> clé (Anthropic pour la première ; Anthropic, OpenAI, OpenRouter, Mistral ou Groq pour la deuxième ; Gemini ou Anthropic pour la troisième) : la requête part de votre navigateur, directement chez ce fournisseur.</li>`
    ),
    aussi(
      ['mister-doc'],
      `<li>Mister Doc envoie ses notifications, si vous les activez, par le service de notification du navigateur (Web Push).</li>`
    ),
    aussi(
      f.releve.googleFonts,
      `<li>${noms(f.releve.googleFonts)} chargent leurs polices chez Google Fonts, qui reçoit donc l’adresse IP du visiteur.</li>`
    ),
  ].filter(Boolean);
}

/** Le corps de la page. `f` : les faits et les listes (voir page-a-propos.mjs). */
export function corps(f) {
  const { compte, aussi, noms, enumere } = f;
  const svc = services(f);
  const applications = enumere(
    [
      `${f.nbWeb} applications web installables`,
      f.nbBureau && (f.nbBureau === 1 ? 'une application de bureau' : `${f.nbBureau} applications de bureau`),
      f.nbExtensions && (f.nbExtensions === 1 ? 'une extension Firefox' : `${f.nbExtensions} extensions Firefox`),
    ].filter(Boolean)
  );
  return `
      <section class="carte" aria-labelledby="en-bref">
        <h2 id="en-bref" style="margin-top: 0">En bref</h2>
        <dl class="faits">
          <dt>Éditeur</dt>
          <dd>${echappe(compte)}, alias GuiiuG</dd>
          <dt>Applications</dt>
          <dd>${applications}</dd>
          <dt>Code</dt>
          <dd>public sur <a href="https://github.com/${compte}">GitHub</a>, sous licence MIT</dd>
          <dt>Prix</dt>
          <dd>gratuit, sans publicité ni achat intégré</dd>
          <dt>Mesure d’audience</dt>
          <dd>PostHog, seulement après votre accord${f.retraitPartout ? ', qui se retire d’un clic' : ''}</dd>
          <dt>Erreurs</dt>
          <dd>Sentry, dès l’ouverture, dans ${f.nb(f.releve.sentry)} applications</dd>
          <dt>Pages servies par</dt>
          <dd>GitHub Pages</dd>
          <dt>Contact</dt>
          <dd>les <a href="#contact">issues GitHub</a> de chaque application</dd>
        </dl>
      </section>

      <h2>Qui publie ces applications</h2>
      <p>Toutes les applications du catalogue sont publiées sous le nom <strong>${echappe(compte)}</strong>, qui signe aussi <strong>GuiiuG</strong>, depuis un même compte GitHub : <a href="https://github.com/${compte}">github.com/${compte}</a>. Le code de chacune y est public, avec son historique et ses issues.</p>

      <h2>Pourquoi ces applications</h2>
      <p>Chacune répond à un besoin précis : chronométrer des contractions, calculer une moyenne avec ses coefficients, compter les points d’une partie de Mölkky, tenir les comptes d’un club, partager des dépenses entre proches… L’idée est la même partout : une application qui s’ouvre d’un lien, dans le navigateur, et que l’on installe sur son écran d’accueil si on le souhaite, sans passer par un magasin d’applications.</p>
      <p>Elles partagent un même socle technique, <a href="https://github.com/${compte}/dev-pwa-config">dev-pwa-config</a>, public lui aussi : configuration, composants et vérifications communs, pour qu’une correction profite à toutes.</p>

      <h2>Gratuites, open source, sans publicité</h2>
      <p>Les applications sont gratuites : ni abonnement, ni achat intégré, ni publicité. Leur code est publié sous licence MIT : chacun peut le lire, le réutiliser et proposer une correction. Pour soutenir le projet, le lien <a href="${echappe(f.sponsorUrl)}">« M’offrir un café »</a>, au bas du catalogue, mène à Buy Me a Coffee.</p>

      <h2 id="donnees">Vos données, selon le type d’application</h2>
      <p>Ce qu’une application fait de vos données dépend de l’endroit où elle les range. Tout ce qui suit a été relevé le ${f.date}, dans le code des applications et sur leurs sites publiés.</p>
      <p id="meme-adresse">Les applications web de la famille sont toutes servies à la même adresse, <code>${f.hote}</code> : pour le navigateur, elles forment un seul site. Effacer les données de ce site efface donc celles de <strong>toutes</strong> les applications de la famille, réglages, saisies et connexions comprises, pas seulement celles de l’application visée.</p>
${sections(f).join('\n')}${
    svc.length
      ? `

      <h3>Les services extérieurs appelés par certaines applications</h3>
      <ul>
        ${svc.join('\n        ')}
      </ul>`
      : ''
  }

      <h3>Mesure d’audience : PostHog, seulement si vous l’acceptez</h3>
      <p>${f.parmiLeWeb(f.releve.posthog)} affichent un bandeau de consentement : tant que vous n’avez pas choisi « Accepter », rien n’est chargé ni envoyé. Si vous acceptez, <a href="https://posthog.com/">PostHog</a>, sur ses serveurs européens, reçoit les pages vues et quelques événements d’usage (une partie lancée, un export…)${aussi(
        ['miss-contraction'],
        ', et, pour Miss Contraction, des mesures de vitesse de la page'
      )}, sans cookie : son identifiant reste dans le stockage du navigateur. Ni enregistrement des sessions, ni capture automatique des clics. ${mesure(f)}</p>

      <h3>Remontée d’erreurs : Sentry, dès l’ouverture</h3>
      <p>${f.parmiLeWeb(f.releve.sentry)} démarrent <a href="https://sentry.io/">Sentry</a> à l’ouverture, sans consentement préalable, sur ses serveurs situés en Allemagne. Quand une erreur survient, Sentry reçoit un rapport technique : le message et la pile d’appels, la page, le navigateur, et le fil des dernières actions (clics, navigation, requêtes réseau avec leur adresse, messages de la console) ; comme tout envoi, il porte l’adresse IP du navigateur.${aussi(
        f.releve.sessionsSentry,
        ` ${noms(f.releve.sessionsSentry)} lui envoient aussi, à chaque ouverture, un signal de session sans erreur, qui sert à mesurer leur stabilité.`
      )} Ni enregistrement des sessions, ni mesure de performance.</p>
      <p>Le catalogue lui-même, ces pages comprises, n’a ni mesure d’audience ni remontée d’erreurs.</p>

      <h3>L’hébergement des pages</h3>
      <p>Le catalogue et les applications web sont servis par GitHub Pages. Comme le <a href="https://docs.github.com/fr/pages/getting-started-with-github-pages/about-github-pages#data-collection">documente GitHub</a>, l’adresse IP de chaque visiteur y est enregistrée et conservée à des fins de sécurité.</p>

      <h2 id="contact">Contact</h2>
      <p>Une question, un bug, une idée : ouvrez une issue sur le dépôt GitHub de l’application concernée. Pour le catalogue lui-même, c’est le dépôt <a href="https://github.com/${compte}/${f.depotHub}/issues">${echappe(f.depotHub)}</a>.</p>
      <ul class="colonnes">
${f.contacts}
      </ul>`;
}
