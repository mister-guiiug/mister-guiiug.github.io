/**
 * L'ACCUEIL DU HUB, RENDU SANS RÉSEAU.
 *
 * `rendreAccueil(donnees)` reçoit ce que la collecte a lu (catalogue du socle,
 * sondes des sites, pages de contenu) et rend `index.html`, encore porteur des
 * JETONS de date que `dater` remplace après le calcul de l'empreinte. Elle ne
 * lit ni le réseau ni l'horloge : un test l'appelle sur un catalogue factice.
 *
 * La feuille de style et le script client sont de vrais fichiers,
 * `accueil/hub.css` et `accueil/hub-client.js`, insérés dans la page tels quels
 * (indentés de six espaces, comme le gabarit qui les contenait). Le script
 * porte quatre jetons, `__HUB_I18N__`, `__HUB_HASARD__`, `__HUB_ROBOT__` et
 * `__HUB_ORIGINE__`, remplacés ici par des valeurs déjà échappées pour un
 * élément `<script>`.
 */
import { readFileSync } from 'node:fs';
import { JETON_ACTIVITE } from './activite.mjs';
import { ADRESSES, LANGUES, fichierDe } from './adresses.mjs';
import { ATOUTS, atoutsDe as atoutsDuReleve } from './atouts.mjs';
import { JETON_CSP } from './csp.mjs';
import { JETON_DECOUVRIR, NB_NOUVEAUTES, choisirVedette, jourEtMois } from './decouvrir.mjs';
import { echappe } from './echappe.mjs';
import { entreeGuide, lienGuideDeCarte, regrouperGuides } from './guides.mjs';
import { MOTS_CLES, descriptionDuHub } from './mots-cles.mjs';
import { poserPalettes } from './palette.mjs';
import { JETONS, entiteEditeur, entiteSite, jsonLdTexte } from './pages-hub.mjs';
import { MOTIF_ROBOT } from './seo-hub.mjs';
import { traduire } from './traduire.mjs';

/** La feuille de style, palettes posées (voir palette.mjs). */
const CSS = poserPalettes(readFileSync(new URL('./accueil/hub.css', import.meta.url), 'utf8'));
const SCRIPT = readFileSync(new URL('./accueil/hub-client.js', import.meta.url), 'utf8');

/** Indente de `n` espaces chaque ligne non vide : la forme qu'avait le gabarit. */
const indente = (texte, n) =>
  texte
    .replace(/\n$/, '')
    .split('\n')
    .map(l => (l ? ' '.repeat(n) + l : l))
    .join('\n');

/** Pose une valeur à la place d'un jeton, sans interpréter ses `$`. */
const pose = (texte, jeton, valeur) => texte.split(jeton).join(valeur);

/**
 * Les applications du catalogue sans description anglaise. Le socle la porte
 * dans `FAMILY_APPS` (`descriptionEn`, depuis sa 6.26.0) ; sans elle, la page
 * anglaise afficherait une carte en français. La construction s'arrête et les
 * nomme (voir build-site.mjs).
 *
 * @param {{ id: string, descriptionEn?: string }[]} apps
 */
export const appsSansDescriptionEn = apps =>
  apps.filter(a => typeof a.descriptionEn !== 'string' || !a.descriptionEn.trim()).map(a => a.id);

/**
 * Un lien vers une page du hub, apparié : la traduction pose l'adresse de la
 * langue de la page (voir traduire.mjs).
 */
const lienDePage = (ctx, page, texte, attrs = '') => lienApparie(ctx, ADRESSES[page], texte, attrs);
const lienApparie = (ctx, { fr, en }, texte, attrs = '') =>
  `<a href="${ctx.origine}${fr}" data-fr-href="${ctx.origine}${fr}" data-en-href="${ctx.origine}${en}"${attrs}>${texte}</a>`;

// ---------------------------------------------------------------------------
// Données structurées — le site, son éditeur, et la liste de ses applications
// ---------------------------------------------------------------------------

/**
 * Un `WebSite`, son éditeur et un `ItemList` : ce que la page EST (l'accueil
 * d'une famille d'applications), qui la publie, et ce qu'elle liste. Chaque
 * application porte déjà son propre `WebApplication` (socle, `pwaSeoPlugin`) ;
 * ici on ne fait que les nommer et les relier, par leur URL.
 *
 * L'ÉDITEUR EST UNE SEULE ENTITÉ, `#org`, la même sur toutes les pages du hub
 * (scripts/pages-hub.mjs) et celle que le socle référencera par son `@id`.
 *
 * `<` est échappé : une description contenant `</script>` fermerait le bloc.
 */
const donneesStructurees = ({ origine, compte, apps, pageDeBureau, surOrigine }, langue = 'fr') => ({
  '@context': 'https://schema.org',
  '@graph': [
    {
      ...entiteSite({ origine, compte }),
      potentialAction: {
        '@type': 'ViewAction',
        target: `${origine}${ADRESSES.accueil[langue]}`,
        name: langue === 'en' ? `Apps by ${compte}` : `Les applications de ${compte}`,
      },
    },
    entiteEditeur({ origine, compte }),
    {
      '@type': 'ItemList',
      name: langue === 'en' ? `Apps by ${compte}` : `Applications de ${compte}`,
      inLanguage: langue,
      // Les apps servies sur l'origine, et les apps de bureau par leur page du
      // hub : l'adresse d'un dépôt GitHub n'est pas une page du parc.
      itemListElement: apps
        .filter(a => surOrigine(a.appUrl) || pageDeBureau.has(a.id))
        .map((a, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          url: surOrigine(a.appUrl) ? a.appUrl : `${origine}${pageDeBureau.get(a.id).chemins[langue]}`,
          name: a.name,
        })),
    },
  ],
});

// ---------------------------------------------------------------------------
// index.html — groupé par catégorie, dans l'ordre du catalogue
// ---------------------------------------------------------------------------

const maturite = (libellesFr, m) =>
  m === 'stable'
    ? ''
    : ` <span class="badge badge-${echappe(m)}" data-i18n-maturity="${echappe(m)}">${echappe(libellesFr.maturity?.[m] ?? m)}</span>`;

/**
 * UN LIEN DE LA FAMILLE S'OUVRE SUR PLACE, COMME TOUT LIEN. Il portait
 * `target=_blank` partout : dans un onglet, 160 liens sur 179 ouvraient un
 * nouvel onglet sans le dire. Seul le hub INSTALLÉ a besoin d'en sortir, pour
 * que chaque app reste installable à part : le script y pose `target=_blank`
 * sur les liens marqués `data-hors-shell`, et le dit pour l'oreille (voir
 * hub-client.js).
 *
 * L'APP SAIT QU'ON VIENT DU HUB, ET RIEN DE PLUS. `referrerpolicy="origin"` ne
 * transmet que `https://mister-guiiug.github.io/` : ni la page du hub, ni la
 * recherche tapée (`?q=`). Jusqu'au 19/11/2026, ces liens portaient
 * `rel="noreferrer"` : aucune adresse ne partait, et la mesure des apps comptait
 * chaque arrivée par le hub comme un accès direct. La balise
 * `<meta name="referrer" content="origin">` de la page couvre le reste, dont
 * le bouton « Au hasard » du hub installé (`window.open`).
 */
const lienHorsShell = (url, texte, attrs = '') =>
  `<a href="${echappe(url)}" referrerpolicy="origin" data-hors-shell${attrs}>${texte}</a>`;

/**
 * La vignette d'une app : la miniature de son image de partage. Son `alt` la
 * décrit (« Aperçu de Miss Dice ») : vide, Bing la comptait parmi les images
 * sans texte de remplacement, vingt sur la page. Le bascule FR/EN le traduit.
 *
 * NE PROPOSE QUE CE QUI EXISTE. Les miniatures sont écrites avant le rendu
 * (build-site.mjs) : `webp` dit si la version WebP l'a été. Une <source> qui
 * répond 404 ne retombe pas sur l'<img> : l'image était cassée, au lieu du
 * repli sur l'icône.
 *
 * SUR MOBILE, L'ICÔNE. En liste compacte, la carte montre l'icône de l'app ;
 * une <source media> la choisit, et le navigateur ne télécharge que l'image
 * retenue. `prioritaire` : l'image du projecteur, chargée tout de suite.
 */
const visuelPreview = (origine, id, nom, { webp = false, icone = null, prioritaire = false } = {}) => `
            <span class="visuel">
              <picture>${
                icone
                  ? `
                <source media="(max-width: 40rem)" srcset="${echappe(icone)}" width="192" height="192" />`
                  : ''
              }${
                webp
                  ? `
                <source type="image/webp" srcset="${origine}/previews/${echappe(id)}.webp" />`
                  : ''
              }
                <img
                  class="visuel-img"
                  src="${origine}/previews/${echappe(id)}.jpg"
                  alt="${echappe(`Aperçu de ${nom}`)}"
                  data-alt-fr="${echappe(`Aperçu de ${nom}`)}"
                  data-alt-en="${echappe(`Preview of ${nom}`)}"
                  width="640"
                  height="336"${
                    prioritaire
                      ? `
                  fetchpriority="high"`
                      : `
                  loading="lazy"`
                  }
                  decoding="async"
                />
              </picture>
            </span>`;

const visuelMono = nom => {
  const initiale = [...String(nom ?? '?')][0]?.toUpperCase() ?? '?';
  return `
            <span class="visuel visuel-mono" aria-hidden="true">
              <span class="mono-lettre">${echappe(initiale)}</span>
            </span>`;
};

/** L'icône de l'app, lue dans son manifeste : repli quand og-image manque, avant le monogramme. */
const visuelIcone = icone => `
            <span class="visuel visuel-icone" aria-hidden="true">
              <img
                class="visuel-icone-img"
                src="${echappe(icone)}"
                alt=""
                width="192"
                height="192"
                loading="lazy"
                decoding="async"
              />
            </span>`;

/**
 * Le lien principal d'une carte. Une app web s'ouvre hors du shell du hub ;
 * une app de bureau mène à SA PAGE DU HUB, qui dit ce qu'elle est et comment
 * l'obtenir : c'est une page du hub, elle s'ouvre donc sur place.
 */
const lienPrincipal = (ctx, app, texte, attrs) => {
  const page = ctx.pageDeBureau.get(app.id);
  return page
    ? lienApparie(ctx, page.chemins, texte, attrs)
    : lienHorsShell(app.appUrl, texte, attrs);
};

/** « Sans compte · Hors ligne », sous la description (voir atouts.mjs). */
const atoutsHtml = atouts =>
  atouts.length
    ? `
              <p class="atouts">${atouts
                .map(a => `<span data-i18n="${ATOUTS[a].cle}">${ATOUTS[a].fr}</span>`)
                .join('')}</p>`
    : '';
/** Les mêmes, pour la recherche : « hors ligne » les trouve toutes. */
const libellesClientAtouts = {
  fr: { 'sans-compte': 'sans compte', compte: 'compte requis', 'hors-ligne': 'hors ligne' },
  en: { 'sans-compte': 'no account', compte: 'account needed', 'hors-ligne': 'offline' },
};

const carteApp = (ctx, app) => {
  const {
    origine,
    pagesParApp,
    apercus,
    iconeParApp,
    enPanne,
    pageDeBureau,
    libellesFr,
    libellesEn,
    surOrigine,
  } = ctx;
  const bureau = app.platform === 'desktop';
  const extension = app.platform === 'extension';
  const pages = pagesParApp.get(app.id) ?? [];
  const apercu = apercus.get(app.id);
  const icone = iconeParApp.get(app.id) ?? app.iconUrl ?? null;
  const horsLigne = surOrigine(app.appUrl) && enPanne.some(x => x.startsWith(`${app.id} (`));
  const lienGuide = lienGuideDeCarte(regrouperGuides(pages));
  const plateforme = app.platform === 'desktop' || app.platform === 'extension' ? app.platform : 'web';
  const atouts = ctx.atoutsDe(app.id);
  const libelleOuvrir = pageDeBureau.has(app.id)
    ? '<span data-i18n="presentation">Présentation</span>'
    : extension
      ? '<span data-i18n="modulesFirefox">Modules Firefox</span>'
      : '<span data-i18n="ouvrir">Ouvrir</span>';
  const actions = `
            <p class="actions">
              ${lienPrincipal(ctx, app, libelleOuvrir, ' class="action action-ouvrir"')}
              ${lienGuide}
            </p>`;
  const recherche = [
    app.name,
    app.description,
    app.descriptionEn,
    libellesFr.categories?.[app.category] ?? '',
    libellesEn.categories?.[app.category] ?? '',
    app.maturity,
    plateforme,
    extension ? 'firefox extension' : '',
    ...atouts.map(a => `${libellesClientAtouts.fr[a]} ${libellesClientAtouts.en[a]}`),
    MOTS_CLES[app.id] ?? '',
    // Chercher « yahtzee » trouve Miss Dice : le titre de ses guides en parle.
    ...pages.map(p => p.titre),
  ]
    .join(' ')
    .toLowerCase();
  const visuel = apercu
    ? visuelPreview(origine, app.id, app.name, { webp: apercu.webp, icone })
    : icone
      ? visuelIcone(icone)
      : visuelMono(app.name);
  const badgeBureau = bureau
    ? ` <span class="badge" data-i18n="badgeDesktop">${echappe('Application de bureau')}</span>`
    : '';
  const badgeExtension = extension
    ? ` <span class="badge" data-i18n="badgeExtension">${echappe('Extension Firefox')}</span>`
    : '';
  const badgePanne = horsLigne
    ? ` <span class="badge badge-panne" data-i18n="badgePanne">${echappe('Non vérifiée')}</span>`
    : '';
  const classes = [
    'carte',
    bureau ? 'carte-bureau' : '',
    extension ? 'carte-extension' : '',
    horsLigne ? 'carte-panne' : '',
  ]
    .filter(Boolean)
    .join(' ');
  const rang =
    app.maturity === 'stable' ? '0' : app.maturity === 'beta' ? '1' : '2';
  return `          <li class="${classes}" data-search="${echappe(recherche)}" data-maturity="${echappe(app.maturity)}" data-platform="${plateforme}" data-atouts="${atouts.join(' ')}" data-cat="${echappe(app.category)}" data-name="${echappe(app.name.toLowerCase())}" data-rang="${rang}">
            ${lienPrincipal(ctx, app, '', ` class="carte-hit" tabindex="-1" aria-hidden="true"`)}
${visuel}
            <div class="corps">
              <h3><span class="nom">${echappe(app.name)}</span>${maturite(libellesFr, app.maturity)}${badgeBureau}${badgeExtension}${badgePanne}</h3>
              <p data-fr="${echappe(app.description)}" data-en="${echappe(app.descriptionEn)}">${echappe(app.description)}</p>${atoutsHtml(atouts)}${actions}
            </div>
          </li>`;
};

const ordreApps = (a, b) => {
  const rang = m => (m === 'stable' ? 0 : m === 'beta' ? 1 : 2);
  return rang(a.maturity) - rang(b.maturity) || a.name.localeCompare(b.name, 'fr');
};

const sectionsHtml = ctx =>
  ctx.categories
    .map(cat => {
      const dansCat = ctx.apps.filter(a => a.category === cat).slice().sort(ordreApps);
      if (!dansCat.length) return null;
      return `      <section data-cat-section="${echappe(cat)}" aria-labelledby="cat-${cat}">
        <h2 id="cat-${cat}" data-i18n-cat="${echappe(cat)}">${echappe(ctx.libellesFr.categories?.[cat] ?? cat)}</h2>
        <ul data-grille>
${dansCat.map(a => carteApp(ctx, a)).join('\n')}
        </ul>
      </section>`;
    })
    .filter(Boolean);

const projecteurHtml = (ctx, vedette) => {
  const { origine, pagesParApp, apercus, iconeParApp } = ctx;
  const icone = iconeParApp.get(vedette.id) ?? null;
  const guide = lienGuideDeCarte(regrouperGuides(pagesParApp.get(vedette.id) ?? []));
  return `
        <div class="projecteur">
          <p class="projecteur-label" data-i18n="projecteur">Coup de projecteur</p>
          <div class="projecteur-carte">
            ${lienPrincipal(ctx, vedette, '', ` class="carte-hit" tabindex="-1" aria-hidden="true"`)}
${visuelPreview(origine, vedette.id, vedette.name, { webp: apercus.get(vedette.id).webp, icone, prioritaire: true })}
            <div class="corps">
              <h3 class="projecteur-nom">${echappe(vedette.name)}</h3>
              <p data-fr="${echappe(vedette.description)}" data-en="${echappe(vedette.descriptionEn)}">${echappe(vedette.description)}</p>${atoutsHtml(ctx.atoutsDe(vedette.id))}
              <p class="actions">
                ${lienPrincipal(ctx, vedette, '<span data-i18n="ouvrir">Ouvrir</span>', ' class="action action-ouvrir"')}
                ${guide}
              </p>
            </div>
          </div>
        </div>`;
};

/** Les apps nées ou enrichies depuis peu : leur icône, leur nom, le jour. */
const nouveautesHtml = (ctx, liste) => {
  if (!liste.length) return '';
  const genre = n => (langue, jour) =>
    langue === 'en' ? `${n ? 'New' : 'Updated'} · ${jour}` : `${n ? 'Nouvelle' : 'Mise à jour'} · ${jour}`;
  const lignes = liste.map(({ app, date, nouvelle }) => {
    const dire = genre(nouvelle);
    const [fr, en] = LANGUES.map(l => echappe(dire(l, jourEtMois(date, l))));
    const icone = ctx.iconeParApp.get(app.id) ?? app.iconUrl;
    const visuel = icone
      ? `<img class="nouveaute-img" src="${echappe(icone)}" alt="" width="40" height="40" decoding="async" loading="lazy" />`
      : `<span class="nouveaute-img nouveaute-mono" aria-hidden="true">${echappe([...app.name][0].toUpperCase())}</span>`;
    return `            <li>${lienPrincipal(
      ctx,
      app,
      `${visuel}<span class="nouveaute-texte"><span class="nouveaute-nom">${echappe(app.name)}</span><span class="nouveaute-date${nouvelle ? ' nouveaute-neuve' : ''}" data-fr="${fr}" data-en="${en}">${fr}</span></span>`,
      ' class="nouveaute"'
    )}</li>`;
  });
  return `
        <div class="nouveautes">
          <p class="projecteur-label" id="nouveautes-titre" data-i18n="nouveautes">Du nouveau</p>
          <ul class="nouveautes-liste" aria-labelledby="nouveautes-titre">
${lignes.join('\n')}
          </ul>
        </div>`;
};

/** La section posée à la place de `JETON_DECOUVRIR` (voir decouvrir.mjs). */
const decouvrirHtml = (ctx, vedette) => {
  const parId = new Map(ctx.apps.map(a => [a.id, a]));
  const nouvelles = (ctx.nouveautes ?? [])
    .filter(n => parId.has(n.id) && n.id !== vedette?.id)
    .slice(0, NB_NOUVEAUTES)
    .map(n => ({ ...n, app: parId.get(n.id) }));
  if (!vedette && !nouvelles.length) return '';
  return `<section class="decouvrir" id="decouvrir" aria-labelledby="decouvrir-titre">
        <h2 id="decouvrir-titre" class="sr-only" data-i18n="decouvrir">À découvrir</h2>${
          vedette ? projecteurHtml(ctx, vedette) : ''
        }${nouveautesHtml(ctx, nouvelles)}
      </section>`;
};

/**
 * Frise d’icônes du catalogue dans le hero : stables d’abord, au plus 12,
 * seulement celles dont l’icône a été collectée. Absent si aucune icône.
 */
const CONSTELLATION_MAX = 12;

const constellationHtml = ctx => {
  const { apps, iconeParApp } = ctx;
  const selection = apps
    .filter(a => iconeParApp.has(a.id))
    .slice()
    .sort(ordreApps)
    .slice(0, CONSTELLATION_MAX);
  if (!selection.length) return '';
  const pastilles = selection
    .map(app => {
      const icone = iconeParApp.get(app.id);
      const img = `<img
              class="constellation-img"
              src="${echappe(icone)}"
              alt=""
              width="48"
              height="48"
              decoding="async"
              loading="lazy"
            />`;
      return `        <li class="constellation-item" role="listitem">
          ${lienPrincipal(ctx, app, img, ` class="constellation-lien" aria-label="${echappe(app.name)}"`)}
        </li>`;
    })
    .join('\n');
  return `
    <aside class="constellation" aria-label="Aperçu des applications" data-i18n-aria="constellation">
      <ul class="constellation-liste" role="list">
${pastilles}
      </ul>
    </aside>`;
};

/** Le genre d'un projet ou d'un site (« Extension VS Code »), en étiquette. */
const etiquetteGenre = genre =>
  genre
    ? ` <span class="badge" data-fr="${echappe(genre.fr)}" data-en="${echappe(genre.en)}">${echappe(genre.fr)}</span>`
    : '';

const carteCoulisse = (ctx, s) => {
  const t = s.textes;
  // Le squelette a sa page de contenu : elle n'était liée de nulle part.
  const pages = ctx.pagesParSite.get(s.nom) ?? [];
  const lienGuide = lienGuideDeCarte(regrouperGuides(pages));
  // Pas une application : la recherche la lit (nom, textes, guides), les
  // filtres de maturité et de plateforme non.
  const recherche = [s.nom, t.nom, t.fr, t.en, t.genre?.fr, t.genre?.en, ...pages.map(p => p.titre)]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
  return `          <li class="carte" data-recherche="${echappe(recherche)}">
            ${lienHorsShell(`/${s.nom}/`, '', ` class="carte-hit" aria-label="${echappe(t.nom)}"`)}
            <div class="corps">
              <h3><span class="nom">${echappe(t.nom)}</span>${etiquetteGenre(t.genre)}</h3>
              <p data-fr="${echappe(t.fr)}" data-en="${echappe(t.en)}">${echappe(t.fr)}</p>${
                lienGuide
                  ? `
              <p class="actions">
                ${lienGuide}
              </p>`
                  : ''
              }
            </div>
          </li>`;
};

/**
 * Un projet sans site : sa carte mène là où on l'obtient, sinon à son dépôt.
 * Hors de l'origine dans les deux cas : un lien ordinaire, sans `referrerpolicy`
 * ni sortie du hub installé à prévoir (voir `lienHorsShell`).
 */
const carteProjet = p => {
  const recherche = [p.id, p.nom, p.fr, p.en, p.genre?.fr, p.genre?.en]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
  const badge = etiquetteGenre(p.genre);
  const obtenir = p.lien
    ? `
                <a href="${echappe(p.lien.url)}" class="action action-ouvrir" data-i18n="${p.lien.cle}">${echappe(p.lien.libelle)}</a>`
    : '';
  return `          <li class="carte" data-recherche="${echappe(recherche)}">
            <a href="${echappe(p.lien?.url ?? p.depot)}" class="carte-hit" tabindex="-1" aria-hidden="true"></a>
            <div class="corps">
              <h3><span class="nom">${echappe(p.nom)}</span>${badge}</h3>
              <p data-fr="${echappe(p.fr)}" data-en="${echappe(p.en)}">${echappe(p.fr)}</p>
              <p class="actions">${obtenir}
                <a href="${echappe(p.depot)}" class="action ${p.lien ? 'action-source' : 'action-ouvrir'}" data-i18n="codeSource">Code source</a>
              </p>
            </div>
          </li>`;
};

// ---------------------------------------------------------------------------
// Guides pratiques — TOUTES les pages de contenu, dans le HTML servi
// ---------------------------------------------------------------------------

/** « PWA Starter Kit - squelette… » → « PWA Starter Kit » : le nom, sans l'accroche. */
const nomCourt = titre => String(titre).split(/\s[-–—]\s/)[0].trim();

/**
 * LES GUIDES, TOUS, AVEC LEUR TITRE POUR ANCRE. Le hub ne liait que la
 * PREMIÈRE page de contenu de chaque app, sous l'ancre « Guide », qui ne dit
 * rien de la page ; les suivantes, et celle du squelette, n'avaient aucun lien
 * depuis l'origine. Groupés par catégorie, dans l'ordre du catalogue ; les
 * sites hors catalogue viennent en dernier.
 *
 * UN GUIDE PAR TRADUCTION APPARIÉE, dans la langue choisie : `scripts/guides.mjs`
 * dit comment, et pourquoi le HTML servi garde un lien vers chaque page.
 */
const groupesDeGuides = ctx =>
  [
    ...ctx.catsAvecApps.map(cat => ({
      cle: cat,
      libelle: ctx.libellesFr.categories?.[cat] ?? cat,
      attribut: `data-i18n-cat="${echappe(cat)}"`,
      entrees: ctx.apps
        .filter(a => a.category === cat)
        .slice()
        .sort(ordreApps)
        .flatMap(a =>
          regrouperGuides(ctx.pagesParApp.get(a.id) ?? []).map(guide => ({
            guide,
            nom: a.name,
            site: a.appUrl,
          }))
        ),
    })),
    {
      cle: 'coulisses',
      libelle: 'Dans les coulisses',
      attribut: 'data-i18n="coulisses"',
      entrees: ctx.coulisses.flatMap(s =>
        regrouperGuides(ctx.pagesParSite.get(s.nom) ?? []).map(guide => ({
          guide,
          nom: nomCourt(s.textes.nom),
          site: s.base,
        }))
      ),
    },
  ].filter(g => g.entrees.length);

/**
 * L'INDEX DES GUIDES, SUR SA PAGE (`/guides.html`, `/en/guides.html`). Il
 * occupait 2 201 px d'un accueil de 6 900 (mesuré le 05/10/2026) ; l'accueil
 * garde le lien « Guide » de chaque carte et un renvoi vers cette page.
 *
 * Les guides de la langue de la page passent en tête de leur groupe : c'était
 * le script qui les réordonnait au clic, c'est désormais la construction.
 */
const guidesSection = (groupesGuides, nbGuides, langue) => {
  if (!nbGuides) return '';
  const rang = e => (e.guide[langue] ? 0 : 1);
  return `
      <section class="guides" aria-labelledby="guides">
        <h1 id="guides" data-i18n="guides">Guides pratiques</h1>
        <p class="guides-intro" data-i18n="guidesIntro">Les pages de contenu des applications : méthodes pas à pas, règles et questions fréquentes.</p>
        <div class="guides-grille">
${groupesGuides
  .map(
    g => `          <section class="guides-groupe" aria-labelledby="guides-${g.cle}">
            <h2 id="guides-${g.cle}" ${g.attribut}>${echappe(g.libelle)}</h2>
            <ul class="guides-liste">
${g.entrees
  .map((e, ordre) => ({ e, ordre }))
  .sort((a, b) => rang(a.e) - rang(b.e) || a.ordre - b.ordre)
  .map(({ e, ordre }) => entreeGuide(e.guide, { nom: e.nom, site: e.site, ordre }))
  .join('\n')}
            </ul>
          </section>`
  )
  .join('\n')}
        </div>
      </section>`;
};

/** Le renvoi de l'accueil vers l'index des guides. `#guides` y mène toujours. */
const renvoiGuides = (ctx, nbGuides) =>
  nbGuides
    ? `
      <section class="guides-renvoi" data-repere="guides" aria-labelledby="guides">
        <h2 id="guides" data-i18n="guides">Guides pratiques</h2>
        <p class="guides-intro" data-i18n="guidesRenvoi">Les pages de contenu des applications.</p>
        <p class="actions">
          ${lienDePage(ctx, 'guides', 'Voir tous les guides', ' class="action action-guides" data-i18n="guidesTous"')}
        </p>
      </section>`
    : '';

/**
 * « Mis à jour le … » : la date du dernier VRAI changement de la page, pas celle
 * du build de la nuit. La page est engendrée avec un jeton à sa place ; la date
 * n'est posée qu'après le calcul de l'empreinte (voir « Dates de modification »
 * dans build-site.mjs).
 */
const majFr = `Mis à jour le ${JETONS.majFr}`;
const majEn = `Updated ${JETONS.majEn}`;

/**
 * UNE SEULE PHRASE D'INTRODUCTION, et rien que du vérifiable. « Hébergées en
 * Europe. Aucun compte n'est nécessaire » avait été retiré le 29/09/2026 : les
 * pages sont servies par GitHub Pages, et miss-uwh comme mister-doc demandent
 * un compte. Le code est public, sous licence MIT ; les apps sont gratuites ;
 * elles s'installent depuis le navigateur. Ce qui marche hors ligne ou sans
 * compte est écrit sur chaque carte (atouts.mjs).
 */
const chapeauFr =
  'Des applications gratuites et open source, à ouvrir ou installer depuis le navigateur, sans magasin.';
const chapeauEn = 'Free, open-source apps to open or install from the browser, with no app store.';

/** Les libellés du script client, en français et en anglais. */
const libellesClient = ctx => {
  const {
    compte,
    titrePage,
    titrePageEn,
    description,
    descriptionEn,
    nbApps,
    nbCats,
    plusieursLangues,
    languesGuides,
    nbGuides,
    libellesFr,
    libellesEn,
  } = ctx;
  /** Tant que tous les guides sont en français, l'anglais le dit. */
  const enFrancais = plusieursLangues || !languesGuides.has('fr') ? '' : ', in French';
  return {
    fr: {
      title: titrePage,
      description,
      titreGuides: `Guides pratiques des applications de ${compte}`,
      descriptionGuides: `${nbGuides} guides des applications de ${compte} : méthodes pas à pas, règles et questions fréquentes, par catégorie.`,
      skipGuides: 'Aller aux guides',
      guidesTous: 'Voir tous les guides',
      guidesRenvoi: `${nbGuides} pages de contenu des applications : méthodes pas à pas, règles et questions fréquentes.`,
      marque: 'GuiiuG',
      titre: `Les applications de ${compte}`,
      chapeau: chapeauFr,
      chapeauPwa:
        'Des applications gratuites et open source, sans magasin. Chacune s’ouvre en dehors de ce catalogue.',
      coulisses: 'Dans les coulisses',
      projets: 'Autres projets',
      projetsIntro: 'Des extensions, logiciels et outils open source, en dehors du catalogue.',
      codeSource: 'Code source',
      source: 'Code source sur',
      sponsorBefore: 'Ces applications sont gratuites et open source.',
      sponsorLink: "M'offrir un café",
      badgeDesktop: 'Application de bureau',
      badgeExtension: 'Extension Firefox',
      modulesFirefox: 'Modules Firefox',
      badgePanne: 'Non vérifiée',
      bandeauPanne:
        'Certaines applications du catalogue ne répondent pas pour le moment — leurs cartes restent listées, sans promesse d’ouverture.',
      langFr: 'Français',
      langEn: 'English',
      themeLight: 'Clair',
      themeDark: 'Sombre',
      themeSystem: 'Système',
      langue: 'Langue',
      themeLegende: 'Thème',
      recherche: 'Recherche et filtres',
      filtre: 'Rechercher une application',
      filtrePh: 'Rechercher…',
      sites: 'Navigation',
      siteCatalogue: 'Catalogue',
      sitesTechniques: 'Côté technique :',
      siteShowroom: 'Showroom',
      siteParc: 'Parc',
      filtreVide: 'Aucune application ne correspond.',
      filtreEffacer: 'Effacer le filtre',
      filtreSuggestions: 'Essayer une catégorie',
      filtresPlus: 'Filtres',
      atoutSansCompte: 'Sans compte',
      atoutCompte: 'Compte requis',
      atoutHorsLigne: 'Hors ligne',
      usageFiltre: 'Usage',
      usageTous: 'Tous',
      decouvrir: 'À découvrir',
      nouveautes: 'Du nouveau',
      navGuides: 'Guides',
      navCoulisses: 'Coulisses',
      ouvrir: 'Ouvrir',
      plateformeFiltre: 'Plateforme',
      plateformeTous: 'Toutes',
      plateformeWeb: 'PWA',
      plateformeDesktop: 'Bureau',
      plateformeExtension: 'Extension',
      triFiltre: 'Tri',
      triStable: 'Stables d’abord',
      triAz: 'A–Z',
      nouvelOnglet: '(nouvel onglet)',
      hasard: 'Au hasard',
      haut: 'Retour en haut',
      coulissesIntro: 'Infrastructure de la famille — pas des applications à installer.',
      licence: 'Licence MIT',
      nav: 'Catégories',
      guide: 'Guide',
      guideFr: 'Guide',
      guideEn: 'Guide (EN)',
      guides: 'Guides pratiques',
      guidesIntro:
        'Les pages de contenu des applications : méthodes pas à pas, règles et questions fréquentes.',
      aPropos: 'À propos',
      presentation: 'Présentation',
      skip: 'Aller aux applications',
      installer: 'Installer le catalogue',
      projecteur: 'Coup de projecteur',
      constellation: 'Aperçu des applications',
      maturiteTous: 'Toutes',
      maturiteFiltre: 'Maturité',
      compte: `${nbApps} applications · ${nbCats} catégories`,
      compteFiltre: '{n} sur ' + nbApps,
      compteProche: 'Rien d’exact. Résultats proches : {n}',
      maj: majFr,
      // Le titre de la FENÊTRE de l'app installée, et d'elle seule.
      titleCourt: 'GuiiuG',
      categories: libellesFr.categories,
      maturity: libellesFr.maturity,
    },
    en: {
      title: titrePageEn,
      description: descriptionEn,
      titreGuides: `Practical guides for ${compte}'s apps: methods and FAQs`,
      descriptionGuides: `${nbGuides} guides for ${compte}'s apps: step-by-step methods, rules and FAQs${enFrancais}, by category.`,
      skipGuides: 'Skip to guides',
      guidesTous: 'See all guides',
      guidesRenvoi: `${nbGuides} content pages from the apps: step-by-step methods, rules and FAQs${enFrancais}.`,
      marque: 'GuiiuG',
      titre: `Apps by ${compte}`,
      chapeau: chapeauEn,
      chapeauPwa: 'Free, open-source apps, with no app store. Each one opens outside this catalogue.',
      coulisses: 'Behind the scenes',
      projets: 'Other projects',
      projetsIntro: 'Open-source extensions, software and tools outside the catalogue.',
      codeSource: 'Source code',
      source: 'Source code on',
      sponsorBefore: 'These apps are free and open source.',
      sponsorLink: 'Buy me a coffee',
      badgeDesktop: 'Desktop app',
      badgeExtension: 'Firefox extension',
      modulesFirefox: 'Firefox Add-ons',
      badgePanne: 'Unverified',
      bandeauPanne:
        'Some catalog apps are unreachable right now — their cards stay listed, without promising they will open.',
      langFr: 'Français',
      langEn: 'English',
      themeLight: 'Light',
      themeDark: 'Dark',
      themeSystem: 'System',
      langue: 'Language',
      themeLegende: 'Theme',
      recherche: 'Search and filters',
      filtre: 'Search apps',
      filtrePh: 'Search…',
      sites: 'Navigation',
      siteCatalogue: 'Catalogue',
      sitesTechniques: 'Under the hood:',
      siteShowroom: 'Showroom',
      siteParc: 'Estate',
      filtreVide: 'No apps match.',
      filtreEffacer: 'Clear filter',
      filtreSuggestions: 'Try a category',
      filtresPlus: 'Filters',
      atoutSansCompte: 'No account',
      atoutCompte: 'Account needed',
      atoutHorsLigne: 'Offline',
      usageFiltre: 'Use',
      usageTous: 'All',
      decouvrir: 'Discover',
      nouveautes: 'What’s new',
      navGuides: 'Guides',
      navCoulisses: 'Backstage',
      ouvrir: 'Open',
      plateformeFiltre: 'Platform',
      plateformeTous: 'All',
      plateformeWeb: 'PWA',
      plateformeDesktop: 'Desktop',
      plateformeExtension: 'Extension',
      triFiltre: 'Sort',
      triStable: 'Stable first',
      triAz: 'A–Z',
      nouvelOnglet: '(new tab)',
      hasard: 'Feeling lucky',
      haut: 'Back to top',
      coulissesIntro: 'Family infrastructure — not apps to install.',
      licence: 'MIT license',
      nav: 'Categories',
      // « (FR) » seulement quand l'app n'a de guide qu'en français.
      guide: 'Guide',
      guideFr: 'Guide (FR)',
      guideEn: 'Guide',
      guides: 'Practical guides',
      guidesIntro: `Content pages from the apps: step-by-step methods, rules and FAQs${enFrancais}.`,
      aPropos: 'About',
      presentation: 'Overview',
      skip: 'Skip to apps',
      installer: 'Install this catalogue',
      projecteur: 'Spotlight',
      constellation: 'Apps at a glance',
      maturiteTous: 'All',
      maturiteFiltre: 'Maturity',
      compte: `${nbApps} apps · ${nbCats} categories`,
      compteFiltre: '{n} of ' + nbApps,
      compteProche: 'No exact match. Close results: {n}',
      maj: majEn,
      titleCourt: 'GuiiuG',
      categories: libellesEn.categories,
      maturity: libellesEn.maturity,
    },
  };
};

/**
 * L'accueil et l'index des guides, rendus dans chaque langue.
 *
 * @param {object} donnees
 * @param {string} donnees.origine        l'origine de la famille (`FAMILY_ORIGIN`)
 * @param {string} donnees.compte         le compte GitHub
 * @param {string} donnees.soi            le dépôt du hub (`<compte>.github.io`)
 * @param {string} donnees.theme          la couleur de thème
 * @param {string} donnees.sponsorUrl
 * @param {{ fr: { url: string, alt: string }, en: { url: string, alt: string } }} donnees.images
 *   l'image de partage de chaque langue (voir image-partage.mjs)
 * @param {object[]} donnees.apps         `FAMILY_APPS`, chacune avec sa `descriptionEn`
 *   (voir `appsSansDescriptionEn`)
 * @param {string[]} donnees.categories   `CATEGORIES`
 * @param {object} donnees.libellesFr     libellés du socle, en français
 * @param {object} donnees.libellesEn     libellés du socle, en anglais
 * @param {Map<string, object[]>} donnees.pagesParApp   id → pages de contenu
 * @param {Map<string, { webp: boolean }>} donnees.apercus  id → sa miniature, ÉCRITE
 *   dans previews/ (JPEG toujours, WebP si `webp`) ; absente, la carte prend l'icône
 * @param {Map<string, string>} donnees.iconeParApp     id → URL de son icône
 * @param {string[]} donnees.enPanne      « id (code) » des apps qui ne répondent pas
 * @param {Map<string, object>} donnees.pageDeBureau    id → page du hub d'une app de bureau
 * @param {object[]} donnees.coulisses    les sites publiés hors catalogue
 * @param {object[]} donnees.projets      les dépôts sans site ni catalogue (voir projets.mjs)
 * @param {Map<string, object[]>} donnees.pagesParSite  nom → pages de contenu
 * @param {number} [donnees.semaine]      le numéro de la semaine : l'app du projecteur en dépend
 * @param {{ id: string, date: string, nouvelle: boolean }[]} [donnees.nouveautes]
 *   voir `nouveautesDuParc` (decouvrir.mjs)
 * @param {(id: string) => string[]} [donnees.atoutsDe]  les étiquettes d'une app (atouts.mjs)
 * @param {boolean} [donnees.raccourci]  le socle publie `command.js` : la page
 *   charge le raccourci Ctrl+K et l'annonce ; sinon ni module, ni indication
 * @returns {{
 *   html: string,
 *   pages: { page: 'accueil'|'guides', langue: 'fr'|'en', chemin: string, fichier: string, texte: string }[],
 *   decouvrir: { fr: string, en: string },
 *   description: string, descriptionEn: string, vedetteId: string|null, nbSections: number, nbGuides: number
 * }} `html` est l'accueil français ; `pages`, les quatre pages, à écrire ;
 *   `decouvrir`, la section à poser sur `JETON_DECOUVRIR` après l'empreinte
 */
export function rendreAccueil(donnees) {
  const { origine, compte, apps, categories, apercus } = donnees;
  const surOrigine = url => url.startsWith(`${origine}/`);
  const catsAvecApps = categories.filter(cat => apps.some(a => a.category === cat));

  const vedette = choisirVedette(apps, apercus, donnees.semaine ?? 0);
  const ctx = { ...donnees, atoutsDe: donnees.atoutsDe ?? atoutsDuReleve, surOrigine, catsAvecApps };

  const navCats = catsAvecApps
    .map(
      cat =>
        `          <a href="#cat-${cat}" data-cat="${echappe(cat)}" data-i18n-cat="${echappe(cat)}">${echappe(ctx.libellesFr.categories?.[cat] ?? cat)}</a>`
    )
    .join('\n');

  const videSuggestions = catsAvecApps
    .slice(0, 3)
    .map(
      cat =>
        `        <button type="button" class="chip vide-cat" data-suggest-cat="${echappe(cat)}" data-i18n-cat="${echappe(cat)}">${echappe(ctx.libellesFr.categories?.[cat] ?? cat)}</button>`
    )
    .join('\n');

  const sections = sectionsHtml(ctx);
  const decouvrirBrut = decouvrirHtml(ctx, vedette);
  const constellation = constellationHtml(ctx);

  const urlsHasard = apps
    .filter(a => a.maturity === 'stable' && surOrigine(a.appUrl))
    .map(a => a.appUrl);
  const hasardJson = JSON.stringify(urlsHasard).replace(/</g, '\\u003c');

  const groupesGuides = groupesDeGuides(ctx);
  const nbGuides = groupesGuides.reduce((n, g) => n + g.entrees.length, 0);
  const languesGuides = new Set(
    groupesGuides.flatMap(g => g.entrees.flatMap(e => Object.keys(e.guide)))
  );
  /** Plusieurs langues : l'introduction anglaise ne dit plus « in French ». */
  const plusieursLangues = languesGuides.size > 1;

  const description = descriptionDuHub(apps, 'fr');
  const descriptionEn = descriptionDuHub(apps, 'en');

  // Bing SEO/GEO : titre ≥ 50 car. Le <title> reste descriptif, et le reste une
  // fois la page rendue (voir `appliqueTitre`). Le h1 dit lui aussi ce qu'est la
  // page ; la marque, « GuiiuG », reste visible au-dessus de lui.
  const titrePage = `Les applications de ${compte} - PWA installables sans magasin`;
  const titrePageEn = `${compte}'s apps - installable PWAs, no app store`;

  const nbApps = apps.length;
  const nbCats = catsAvecApps.length;

  const libelles = libellesClient({
    ...ctx,
    titrePage,
    titrePageEn,
    description,
    descriptionEn,
    nbApps,
    nbCats,
    nbGuides,
    plusieursLangues,
    languesGuides,
  });

  // Le ciel du fond est servi par l'origine (voir palette.mjs, ciel.mjs).
  const css = indente(pose(CSS, '__HUB_ORIGINE__', origine), 6);

  /** Le script de la page : SES libellés seulement, dans SA langue. */
  const scriptDe = t =>
    indente(
      [
        ['__HUB_ORIGINE__', origine],
        ['__HUB_I18N__', JSON.stringify(t).replace(/</g, '\\u003c')],
        ['__HUB_HASARD__', hasardJson],
        ['__HUB_ROBOT__', MOTIF_ROBOT.toString()],
      ].reduce((texte, [jeton, valeur]) => pose(texte, jeton, valeur), SCRIPT),
      6
    );

  const pages = [];
  for (const langue of LANGUES) {
    const t = libelles[langue];
    const commun = { ...ctx, langue, t, nbApps, nbCats, nbGuides, css };

    const accueil = pageHtml({
      ...commun,
      page: 'accueil',
      titre: t.title,
      descriptionPage: t.description,
      jsonLd: jsonLdTexte(donneesStructurees(ctx, langue)),
      navCats,
      constellationHtml: constellation,
      videSuggestions,
      sections,
      guidesHtml: renvoiGuides(ctx, nbGuides),
      bandeauPanne: libelles.fr.bandeauPanne,
      script: scriptDe(t),
    });
    pages.push({ page: 'accueil', langue, chemin: ADRESSES.accueil[langue], texte: traduire(accueil, t, langue) });

    if (nbGuides) {
      const tGuides = { ...t, title: t.titreGuides, description: t.descriptionGuides };
      const guides = pageGuidesHtml({
        ...commun,
        page: 'guides',
        titre: t.titreGuides,
        descriptionPage: t.descriptionGuides,
        jsonLd: jsonLdTexte(donneesGuides(ctx, langue, groupesGuides, t)),
        guidesHtml: guidesSection(groupesGuides, nbGuides, langue),
        script: scriptDe(tGuides),
      });
      pages.push({ page: 'guides', langue, chemin: ADRESSES.guides[langue], texte: traduire(guides, tGuides, langue) });
    }
  }
  for (const p of pages) p.fichier = fichierDe(p.chemin);

  return {
    html: pages[0].texte,
    pages,
    description,
    descriptionEn,
    decouvrir: Object.fromEntries(LANGUES.map(l => [l, traduire(decouvrirBrut, libelles[l], l)])),
    vedetteId: vedette?.id ?? null,
    nbSections: sections.length,
    nbGuides,
  };
}

/**
 * L'index des guides, en données structurées : une `CollectionPage` du site,
 * qui liste ses guides dans la langue de la page quand ils y existent.
 */
const donneesGuides = (ctx, langue, groupes, t) => {
  const { origine, compte } = ctx;
  const url = `${origine}${ADRESSES.guides[langue]}`;
  const guides = groupes.flatMap(g => g.entrees.map(e => e.guide[langue] ?? Object.values(e.guide)[0]));
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        '@id': `${url}#page`,
        url,
        name: t.titreGuides,
        description: t.descriptionGuides,
        inLanguage: langue,
        isPartOf: { '@id': `${origine}/#site` },
        publisher: { '@id': `${origine}/#org` },
        mainEntity: {
          '@type': 'ItemList',
          numberOfItems: guides.length,
          itemListElement: guides.map((g, i) => ({
            '@type': 'ListItem',
            position: i + 1,
            url: g.url,
            name: g.titre,
          })),
        },
      },
      entiteEditeur({ origine, compte }),
    ],
  };
};

/**
 * La tête de chaque page : sa langue, son adresse canonique, sa traduction
 * (`hreflang`, réciproques : chaque page nomme les deux), son manifeste.
 */
function teteHtml(ctx) {
  const { origine, compte, theme, images, langue, page, titre, descriptionPage, jsonLd, css, t } = ctx;
  const adresses = ADRESSES[page];
  const url = `${origine}${adresses[langue]}`;
  const image = images[langue].url;
  const manifeste = `${origine}${langue === 'en' ? '/en' : ''}/manifest.webmanifest`;
  return `<!doctype html>
<html lang="${langue}" data-theme="system">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
    <meta name="referrer" content="origin" />
    <meta http-equiv="Content-Security-Policy" content="${JETON_CSP}" />
    <title>${echappe(titre)}</title>
    <meta name="description" content="${echappe(descriptionPage)}" />
    <meta name="robots" content="index, follow" />
    <link rel="canonical" href="${url}" />
    <link rel="alternate" hreflang="fr" href="${origine}${adresses.fr}" />
    <link rel="alternate" hreflang="en" href="${origine}${adresses.en}" />
    <link rel="alternate" hreflang="x-default" href="${origine}${adresses.fr}" />
    <link rel="manifest" href="${manifeste}" />
    <meta name="theme-color" content="${theme}" media="(prefers-color-scheme: light)" />
    <meta name="theme-color" content="#0f1220" media="(prefers-color-scheme: dark)" />
    <meta name="theme-color" content="${theme}" id="theme-color" />
    <meta name="mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-title" content="GuiiuG" />
    <link rel="apple-touch-icon" href="${origine}/apple-touch-icon.png" />
    <link rel="icon" href="${origine}/favicon.svg" type="image/svg+xml" />
    <link rel="icon" href="${origine}/favicon.ico" sizes="any" />
    <meta property="og:type" content="website" />
    <meta property="og:locale" content="${langue === 'en' ? 'en_GB' : 'fr_FR'}" />
    <meta property="og:locale:alternate" content="${langue === 'en' ? 'fr_FR' : 'en_GB'}" />
    <meta property="og:site_name" content="${echappe(langue === 'en' ? `Apps by ${compte}` : `Les applications de ${compte}`)}" />
    <meta property="og:title" content="${echappe(titre)}" />
    <meta property="og:description" content="${echappe(descriptionPage)}" />
    <meta property="og:url" content="${url}" />
    <meta property="og:image" content="${image}" />
    <meta property="og:image:type" content="image/jpeg" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content="${echappe(images[langue].alt)}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${echappe(titre)}" />
    <meta name="twitter:description" content="${echappe(descriptionPage)}" />
    <meta name="twitter:image" content="${image}" />
    <script type="application/ld+json">${jsonLd}</script>
    <script>
      (function () {
        // Le fondu des miniatures n'existe qu'avec le script : sans lui, elles
        // s'affichent d'emblée (voir .visuel-img dans hub.css). La LANGUE n'est
        // plus une préférence : c'est l'adresse de la page.
        document.documentElement.classList.add('js');
        try {
          document.documentElement.dataset.theme = localStorage.getItem('hub-theme') || 'system';
        } catch (e) {}
        var mac = /Mac|iPhone|iPad/.test(navigator.platform || '') || /Mac/.test(navigator.userAgent || '');
        document.documentElement.dataset.mod = mac ? 'meta' : 'ctrl';
        if (window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone) {
          document.documentElement.dataset.pwa = '1';
        }
      })();
    </script>
    <style>
${css}
    </style>
  </head>`;
}

/**
 * L'en-tête : l'identité, les préférences, les pages du parc. La langue se
 * choisit par deux LIENS vers la même page dans chaque langue : un robot les
 * suit, et le script n'a plus rien à réécrire.
 */
function enteteHtml(ctx) {
  const { origine, compte, page, langue, constellationHtml: constellation = '' } = ctx;
  const adresses = ADRESSES[page];
  const lienLangue = (l, nom, drapeau) =>
    `<a href="${origine}${adresses[l]}" hreflang="${l}" lang="${l}" aria-label="${nom}" title="${nom}"${l === langue ? ' aria-current="page"' : ''} data-lien-langue>
              <span class="drapeau" aria-hidden="true">${drapeau}</span>
            </a>`;
  const accueil = page === 'accueil';
  // Sur l'accueil, le h1 dit ce qu'est la page ; ailleurs, il est le titre de
  // la page, et l'identité ramène à l'accueil.
  const titre = accueil
    ? `<h1 class="titre" data-i18n="titre">Les applications de ${compte}</h1>`
    : `<p class="titre">${lienDePage(ctx, 'accueil', `Les applications de ${compte}`, ' data-i18n="titre"')}</p>`;
  return `
    <a class="skip" href="${accueil ? '#catalogue' : '#guides'}" data-i18n="${accueil ? 'skip' : 'skipGuides'}">${accueil ? 'Aller aux applications' : 'Aller aux guides'}</a>

    <header class="entete">
      <div class="topbar">
        <div class="identite">
          <img
            class="hero-icone"
            src="${origine}/icon-192.png"
            width="44"
            height="44"
            alt=""
            decoding="async"
          />
          <div class="identite-texte">
            <p class="marque" data-i18n="marque">GuiiuG</p>
            ${titre}
          </div>
        </div>
        <div class="prefs">
          <nav class="langues" data-i18n-aria="langue" aria-label="Langue">
            ${lienLangue('fr', 'Français', '🇫🇷')}
            ${lienLangue('en', 'English', '🇬🇧')}
          </nav>
          <fieldset>
            <legend data-i18n="themeLegende">Thème</legend>
            <button type="button" data-set-theme="light" data-i18n-aria="themeLight" aria-label="Clair" aria-pressed="false" title="Clair">
              <span class="ico" aria-hidden="true">
                <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>
              </span>
            </button>
            <button type="button" data-set-theme="dark" data-i18n-aria="themeDark" aria-label="Sombre" aria-pressed="false" title="Sombre">
              <span class="ico" aria-hidden="true">
                <svg viewBox="0 0 24 24"><path d="M21 14.5A8.5 8.5 0 0 1 9.5 3 7 7 0 1 0 21 14.5z"/></svg>
              </span>
            </button>
            <button type="button" data-set-theme="system" data-i18n-aria="themeSystem" aria-label="Système" aria-pressed="true" title="Système">
              <span class="ico" aria-hidden="true">
                <svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/></svg>
              </span>
            </button>
          </fieldset>
        </div>
      </div>
${
        accueil
          ? `
      <div class="hero">
        <div class="hero-texte">
          <p class="chapeau" id="chapeau" data-i18n="chapeau">${echappe(chapeauFr)}</p>
          <p class="hero-actions">
            <button type="button" class="chip" id="hasard" data-i18n="hasard">Au hasard</button>
            <button type="button" class="installer" id="installer" data-i18n="installer" hidden>Installer le catalogue</button>
          </p>
        </div>
${constellation}
      </div>`
          : `
      <nav class="sites" data-i18n-aria="sites" aria-label="Navigation">
        ${lienDePage(ctx, 'accueil', 'Catalogue', ' data-i18n="siteCatalogue"')}
      </nav>`
      }
    </header>`;
}

/** Le pied de page, et le bouton de retour en haut. */
function piedHtml(ctx) {
  const { origine, compte, soi, sponsorUrl, page, nbGuides } = ctx;
  const accueil = page === 'accueil';
  return `
    <footer>
      <p>
        ${lienDePage(ctx, 'aPropos', 'À propos', ' data-i18n="aPropos"')}${
          accueil && nbGuides
            ? `
        ·
        ${lienDePage(ctx, 'guides', 'Guides pratiques', ' data-i18n="guides"')}`
            : ''
        }${
          accueil
            ? ''
            : `
        ·
        ${lienDePage(ctx, 'accueil', 'Catalogue', ' data-i18n="siteCatalogue"')}`
        }
      </p>
      <p>
        <span data-i18n="source">Code source sur</span>
        <a href="https://github.com/${compte}">github.com/${compte}</a>.
      </p>
      <p>
        <span data-i18n="sitesTechniques">Côté technique :</span>
        <a href="${origine}/dev-pwa-config/" data-i18n="siteShowroom">Showroom</a>
        ·
        <a href="${origine}/parc-dashboard/" data-i18n="siteParc">Parc</a>
      </p>
      <p>
        <span data-i18n="sponsorBefore">Ces applications sont gratuites et open source.</span>
        <a class="sponsor" href="${sponsorUrl}" rel="noopener noreferrer">
          <span class="ico" aria-hidden="true">
            <svg viewBox="0 0 24 24"><path d="M4 8h12v8a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V8z"/><path d="M16 9h2.5a2.5 2.5 0 0 1 0 5H16"/><path d="M8 5c0 1.5 1.2 2 2 3 .8-1 2-1.5 2-3a2 2 0 1 0-4 0z"/></svg>
          </span>
          <span data-i18n="sponsorLink">M'offrir un café</span>
        </a>
      </p>
      <p>
        <span data-i18n="maj">${majFr}</span>
        ·
        <a href="https://github.com/${compte}/${soi}/blob/main/LICENSE" data-i18n="licence">Licence MIT</a>
      </p>
    </footer>
    <a class="haut" id="haut" href="${accueil ? '#catalogue' : '#guides'}" data-i18n-aria="haut" aria-label="Retour en haut">
      <span class="ico" aria-hidden="true">
        <svg viewBox="0 0 24 24"><path d="M12 19V5M5 12l7-7 7 7"/></svg>
      </span>
    </a>`;
}

/** L'index des guides : l'en-tête et le pied de l'accueil, les guides entre les deux. */
function pageGuidesHtml(ctx) {
  const { guidesHtml, script } = ctx;
  return `${teteHtml(ctx)}
  <body>${enteteHtml(ctx)}

    <main id="index-guides">
${guidesHtml}
    </main>
${piedHtml(ctx)}
<script>
${script}
    </script>
  </body>
</html>
`;
}

function pageHtml(ctx) {
  const {
    origine,
    enPanne,
    coulisses,
    projets,
    navCats,
    nbApps,
    nbCats,
    videSuggestions,
    sections,
    guidesHtml,
    bandeauPanne,
    script,
    raccourci,
  } = ctx;
  const outils = projets.filter(p => !p.coulisses);
  const infra = projets.filter(p => p.coulisses);
  // Après les catégories : ce qui n'en est pas une, si la page le montre.
  const reperes = [
    [guidesHtml, 'guides', 'navGuides', 'Guides'],
    [outils.length, 'projets', 'projets', 'Autres projets'],
    [coulisses.length || infra.length, 'coulisses', 'navCoulisses', 'Coulisses'],
  ]
    .filter(([present]) => present)
    .map(
      ([, id, cle, libelle]) =>
        `          <a href="#${id}" data-cat="${id}" class="repere" data-i18n="${cle}">${libelle}</a>`
    );
  return `${teteHtml(ctx)}
  <body>${enteteHtml(ctx)}

    <search class="collant" id="collant" data-i18n-aria="recherche" aria-label="Recherche et filtres">
      <div class="collant-ligne">
        <label class="filtre${raccourci ? ' filtre-raccourci' : ''}">
          <span class="sr-only" data-i18n="filtre">Rechercher une application</span>
          <span class="filtre-ico" aria-hidden="true">
            <svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.2-3.2"/></svg>
          </span>
          <input
            type="search"
            id="filtre"
            data-i18n-placeholder="filtrePh"
            placeholder="Rechercher…"${raccourci ? `
            aria-keyshortcuts="Control+K Meta+K"` : ''}
            autocomplete="off"
            spellcheck="false"
            enterkeyhint="search"
          />${raccourci ? `
          <kbd class="filtre-kbd" aria-hidden="true">
            <span data-mod="ctrl">Ctrl</span>
            <span data-mod="meta">⌘</span>
            <span>K</span>
          </kbd>` : ''}
        </label>
        <button type="button" class="filtres-toggle" id="filtres-toggle" aria-expanded="false" aria-controls="sommaire-wrap filtres-panel">
          <span class="ico" aria-hidden="true">
            <svg viewBox="0 0 24 24"><path d="M4 5h16l-6.2 7.2V19l-3.6 2v-8.8z"/></svg>
          </span>
          <span data-i18n="filtresPlus">Filtres</span>
          <span class="filtres-badge" id="filtres-badge"></span>
        </button>
      </div>
      <div class="sommaire-wrap" id="sommaire-wrap">
        <nav class="sommaire" data-i18n-aria="nav" aria-label="Catégories">
${[navCats, ...reperes].join('\n')}
        </nav>
      </div>
      <div class="filtres-panel" id="filtres-panel" inert>
        <div class="filtres-panel-inner">
          <div class="maturite" role="group" data-i18n-aria="maturiteFiltre" aria-label="Maturité">
            <span class="rail-label" aria-hidden="true" data-i18n="maturiteFiltre">Maturité</span>
            <button type="button" class="chip" data-maturity-filter="" aria-pressed="true" data-i18n="maturiteTous">Toutes</button>
            <button type="button" class="chip" data-maturity-filter="stable" aria-pressed="false" data-i18n-maturity="stable">Stable</button>
            <button type="button" class="chip" data-maturity-filter="alpha" aria-pressed="false" data-i18n-maturity="alpha">Alpha</button>
            <button type="button" class="chip" data-maturity-filter="beta" aria-pressed="false" data-i18n-maturity="beta">Bêta</button>
          </div>
          <div class="maturite usage" role="group" data-i18n-aria="usageFiltre" aria-label="Usage">
            <span class="rail-label" aria-hidden="true" data-i18n="usageFiltre">Usage</span>
            <button type="button" class="chip" data-usage-filter="" aria-pressed="true" data-i18n="usageTous">Tous</button>
            <button type="button" class="chip" data-usage-filter="sans-compte" aria-pressed="false" data-i18n="atoutSansCompte">Sans compte</button>
            <button type="button" class="chip" data-usage-filter="hors-ligne" aria-pressed="false" data-i18n="atoutHorsLigne">Hors ligne</button>
          </div>
          <div class="maturite plateforme" role="group" data-i18n-aria="plateformeFiltre" aria-label="Plateforme">
            <span class="rail-label" aria-hidden="true" data-i18n="plateformeFiltre">Plateforme</span>
            <button type="button" class="chip" data-platform-filter="" aria-pressed="true" data-i18n="plateformeTous">Toutes</button>
            <button type="button" class="chip" data-platform-filter="web" aria-pressed="false" data-i18n="plateformeWeb">PWA</button>
            <button type="button" class="chip" data-platform-filter="desktop" aria-pressed="false" data-i18n="plateformeDesktop">Bureau</button>
            <button type="button" class="chip" data-platform-filter="extension" aria-pressed="false" data-i18n="plateformeExtension">Extension</button>
          </div>
          <div class="maturite tri" role="group" data-i18n-aria="triFiltre" aria-label="Tri">
            <span class="rail-label" aria-hidden="true" data-i18n="triFiltre">Tri</span>
            <button type="button" class="chip" data-sort="stable" aria-pressed="true" data-i18n="triStable">Stables d’abord</button>
            <button type="button" class="chip" data-sort="az" aria-pressed="false" data-i18n="triAz">A–Z</button>
          </div>
        </div>
      </div>
    </search>

    <main id="catalogue">
      ${JETON_DECOUVRIR}
      <p class="compte" id="compte" data-i18n="compte" aria-live="polite">${nbApps} applications · ${nbCats} catégories</p>
      <div class="vide" id="filtre-vide" role="status">
        <p data-i18n="filtreVide">Aucune application ne correspond.</p>
        <button type="button" class="vide-effacer" id="filtre-effacer" data-i18n="filtreEffacer">Effacer le filtre</button>
        <p class="vide-suggestions-label" data-i18n="filtreSuggestions">Essayer une catégorie</p>
        <div class="vide-suggestions">
${videSuggestions}
        </div>
      </div>
${
  enPanne.length
    ? `      <p class="bandeau-panne" role="status" data-i18n="bandeauPanne">${echappe(bandeauPanne)}</p>\n`
    : ''
}${sections.join('\n\n')}
${guidesHtml}
${
  outils.length
    ? `
      <section class="projets" data-repere="projets" aria-labelledby="projets">
        <h2 id="projets" data-i18n="projets">Autres projets</h2>
        <p class="section-intro" data-i18n="projetsIntro">Des extensions, logiciels et outils open source, en dehors du catalogue.</p>
        <ul>
${outils.map(carteProjet).join('\n')}
        </ul>
      </section>`
    : ''
}
${
  coulisses.length || infra.length
    ? `
      <section class="coulisses" data-repere="coulisses" aria-labelledby="coulisses">
        <h2 id="coulisses" class="coulisses-titre">
          <span class="ico" aria-hidden="true">
            <svg viewBox="0 0 24 24"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.1-3.1a5.2 5.2 0 0 1-7.4 7.4L6 21a2.1 2.1 0 0 1-3-3l7.4-7.4a5.2 5.2 0 0 1 4.3-4.3z"/></svg>
          </span>
          <span data-i18n="coulisses">Dans les coulisses</span>
        </h2>
        <p class="section-intro" data-i18n="coulissesIntro">Infrastructure de la famille — pas des applications à installer.</p>
        <ul>
${[...coulisses.map(s => carteCoulisse(ctx, s)), ...infra.map(carteProjet)].join('\n')}
        </ul>
      </section>`
    : ''
}
      ${JETON_ACTIVITE}
    </main>
${piedHtml(ctx)}
<script>
${script}
    </script>${raccourci ? `
    <script type="module" src="${origine}/hub-command.js"></script>` : ''}
  </body>
</html>
`;
}
