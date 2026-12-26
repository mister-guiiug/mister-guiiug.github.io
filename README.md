# mister-guiiug.github.io

La page d'accueil du parc, servie à la **racine** de
[`https://mister-guiiug.github.io/`](https://mister-guiiug.github.io/).

## Pourquoi ce dépôt existe

GitHub Pages n'offre que deux formes pour un compte :

| dépôt                                | servi à                                    |
| ------------------------------------ | ------------------------------------------ |
| `mister-guiiug.github.io` (celui-ci) | `https://mister-guiiug.github.io/`         |
| tout autre dépôt avec Pages          | `https://mister-guiiug.github.io/<dépôt>/` |

Les sites du parc sont tous dans la seconde forme. Personne n'occupait la
première, et trois choses en dépendaient :

1. **`robots.txt`.** Un robots.txt n'est lu **qu'à la racine** d'une origine.
   Celui d'un sous-chemin — `/miss-dice/robots.txt` — est ignoré, et le plan de
   site qu'il déclare avec lui. Aucun plan de site du parc n'était donc annoncé.
2. **La validation Search Console et Bing Webmaster Tools.** Une propriété
   _préfixe d'URL_ couvre tout ce qui est sous elle : validée à la racine, elle
   couvre tous les sites d'un coup, au lieu d'une propriété par application.
3. **Des liens entrants suivables.** Le champ « Website » d'un dépôt GitHub
   porte `rel="nofollow"` : il ne transmet rien. Cette page est le premier
   endroit d'où un robot peut réellement atteindre les applications.

Hormis les pages de contenu des applications (socle 6.17.0), c'est aussi la
seule page du parc dont le **corps est servi tel quel** : les applications sont
rendues par React, et un robot qui n'exécute pas le JavaScript n'y lit que leur
titre et leur description, servis par le socle depuis sa version 6.11.0.

## D'où vient le contenu

**La liste des applications vient du catalogue du socle**, `FAMILY_APPS`
(`@mister-guiiug/dev-pwa-config/apps-catalog`) — celle que chaque application
affiche déjà dans sa grille « Nos autres applications ». Mêmes noms, mêmes
descriptions, mêmes catégories, même maturité : une seule vérité. Elle est lue
**à la dernière version publiée** du socle, avec les libellés français de ses
catégories.

L'API GitHub ne sert plus qu'à trouver la dernière version publiée du socle, et
à ce que le catalogue ignore :

- l'**index des plans de site**, qui nomme le plan de _tous_ les sites publiés,
  infrastructure comprise ;
- la section **« Dans les coulisses »** : les sites publiés qui ne sont pas des
  applications du catalogue. Calculée, jamais écrite à la main — un nouveau site
  d'infrastructure y apparaît de lui-même ;
- la section **« Autres projets »** : les dépôts publics sans site ni place au
  catalogue (extension VS Code, outil Windows, skills…). Calculée elle aussi
  (`scripts/projets.mjs`) : un nouveau dépôt public y paraît de lui-même dès
  qu'il a une **description et une licence**, avec sa description GitHub, et la
  construction demande par un `::warning::` ses textes français et anglais. Ceux
  marqués `coulisses` (générateur, serveur MCP) vont « Dans les coulisses » ;
- la dernière version publiée d'une application de bureau, pour sa page du hub.

**La section « À découvrir »** ouvre le catalogue (`scripts/decouvrir.mjs`) :

- **la vedette de la semaine** : les applications stables qui ont une miniature,
  chacune son tour, du lundi au dimanche ;
- **« Du nouveau »** : jusqu'à quatre applications créées ou enrichies depuis
  moins de 60 jours, d'après la date de création de leur dépôt et leur dernier
  commit `feat` (hors intendance : `seo`, `consent`, `ci`…). Un dépôt illisible
  n'y perd que sa ligne.

Elle est posée APRÈS le calcul de l'empreinte de la page, comme l'extrait de
Mister Contrib : ni la date « Mis à jour le » ni IndexNow ne bougent avec elle.

**Chaque carte dit si l'application demande un compte et si elle sert hors
ligne** (`scripts/atouts.mjs`). Tout vient de `RELEVE`, le relevé daté de la page
« À propos » (`scripts/page-a-propos.mjs`) ; une application qu'il ne range pas
n'a pas d'étiquette. Le filtre « Usage » lit les mêmes.

**La recherche lit aussi des mots-clés**, français et anglais, qui ne s'affichent
pas (`scripts/mots-cles.mjs`) : « grossesse » trouve Miss Contraction. Une faute
de frappe est tolérée quand rien ne correspond exactement. La construction
signale par un `::warning::` une application du catalogue sans mots-clés. Le même
module écrit la description de la page pour les moteurs : à quoi servent les
applications, en 160 caractères au plus.

**Le bas de l'accueil montre un extrait de Mister Contrib** : les contributions
et les dépôts des 12 derniers mois, et les 26 dernières semaines en calendrier,
d'une année à l'autre s'il le faut, avec un lien vers le calendrier complet. Il est lu dans
`/mister-contrib/donnees.json` et rendu en SVG à la construction : ni script ni
requête chez le visiteur (`scripts/activite.mjs`). Il est posé APRÈS le calcul
de l'empreinte de la page : le relevé quotidien ne change ni la date « Mis à
jour le » ni les signalements IndexNow. Fichier illisible : l'accueil paraît
sans lui.

Chaque carte d'application porte aussi un lien « Guide » vers sa première
**page de contenu** en français (socle 6.17.0 : `content/pages/<slug>.md` →
`<slug>.html`), lue dans le plan de site de l'app, avec son titre en infobulle.
**L'index des guides a sa page**, `/guides.html` (`/en/guides.html` en anglais) :
il les liste TOUS, français et anglais, avec leur titre (`<h1>`) pour ancre,
groupés par catégorie ; celui du squelette y figure aussi. Il occupait 2 201 px
d'un accueil de 6 900 : l'accueil garde le lien « Guide » de chaque carte et un
renvoi vers l'index (`#guides` y mène toujours). Chaque carte affiche une miniature de l'**image de
partage** de l'app (`og-image.jpg`, 1200×630), sondée à la construction puis
réduite à 640 px en JPEG et en WebP dans `previews/`, avec un `alt` qui la
décrit. Les miniatures sont écrites avant le rendu, qui ne propose que ce qui
l'a été (le WebP exige sharp, voir plus bas) ; sans miniature, la carte montre
l'icône de l'app, lue dans son manifeste, puis son initiale. Sur mobile (sous
40rem), les cartes passent en liste compacte : l'icône, le nom, deux lignes de
description, les étiquettes, le guide et « Ouvrir ».

**L'image de partage de la racine est refaite à chaque construction**
(`scripts/image-partage.mjs`) : la mosaïque des icônes que servent les
applications web, posée sur un fond versionné, un par langue
(`static/partage/fond-fr.jpg`, `fond-en.jpg`, dessinés par `fond.html`). Le fond
ne porte aucun nombre. Mêmes icônes, même image au bit près : son empreinte
entre dans son adresse, donc dans celle de chaque page du hub. Une icône
illisible, ou sharp absent : l'image en ligne est reprise telle quelle.

Des **pages statiques**, sans script, s'ajoutent à l'accueil
(`scripts/pages-hub.mjs`, `scripts/page-a-propos.mjs`), chacune en français et
en anglais (`scripts/adresses.mjs`) :

- `a-propos.html` (`en/about.html`) : qui publie ces applications, pourquoi, et
  ce que chacune fait de vos données. Les faits sont dans `RELEVE`, sous une
  seule date : la changer, c'est revérifier toutes les applications. Les textes
  sont dans `a-propos-fr.mjs` et `a-propos-en.mjs`, à tenir ensemble : un test
  compare leurs blocs, leurs liens et les applications qu'ils nomment ;
- `mister-quota.html` (`en/mister-quota.html`) : la page de l'application de
  bureau, qui n'a pas de site Pages ; sa carte y mène ;
- `404.html`, en `noindex`, en français seulement : GitHub Pages la sert pour
  toute URL inconnue sous la racine.

L'éditeur est une seule entité JSON-LD, `https://mister-guiiug.github.io/#org`
(`alternateName` « GuiiuG », `logo`, `sameAs` GitHub), la même sur toutes les
pages.

Le hub est lui-même **installable** (manifest + service worker + icônes
192/512) : sur Android Chrome, menu ⋮ → « Installer l'application ». Dans un
onglet, un lien vers une app ou un guide s'ouvre sur place, comme tout lien.
Dans le hub **installé** seulement, le script les ouvre hors du shell
(`target=_blank`, annoncé « nouvel onglet » pour l'oreille), pour que chaque
PWA reste installable séparément (même origine `github.io`).

**Son service worker ne touche qu'au hub** (`scripts/hub-sw.mjs`). Servi depuis
`/sw.js`, il a pour portée toute l'origine, apps comprises. Il ne supprime donc
que ses propres caches (`hub-*`), et ne répond qu'aux fichiers de premier
niveau du hub et à `/previews/`. Tout ce qui est sous `/<app>/`, et toute autre
origine, passe sans lui. Jusqu'à `hub-v4`, il vidait le précache Workbox des
apps à chaque activation. Il ne précache que `/` : `/index.html`, adresse de
lancement de l'app installée, est rangée sous la même clé.

Le `<title>` reste le titre long : le titre court « GuiiuG » ne s'affiche que
dans la fenêtre de l'app installée, et jamais pour un robot.

**L'anglais est rendu à la construction, sous `/en/`.** L'accueil et l'index des
guides existent dans chaque langue, à leur adresse : `/` et `/en/`,
`/guides.html` et `/en/guides.html`. Chaque page nomme sa traduction par des
`hreflang` réciproques (`x-default` : le français, l'adresse publiée depuis
toujours), et a sa canonique. Jusqu'au 06/10/2026, le HTML servi était
français et le script le réécrivait en anglais au clic : `/en/` répondait 404,
et un robot ou un aperçu de lien ne voyait jamais l'anglais.

- **Les gabarits gardent leur forme** : un texte français marqué par la clé du
  dictionnaire qui le traduit (`data-i18n`, `data-fr`/`data-en`…).
  `scripts/traduire.mjs` fait, une fois par page et par langue, ce que faisait
  le script, puis retire les marqueurs. Un élément marqué qui contiendrait
  autre chose que du texte fait échouer la construction.
- **La langue se choisit par deux liens**, vers la même page dans l'autre
  langue ; la recherche en cours suit le lien.
- **Le script ne garde que la préférence d'affichage** : le thème
  (**clair / sombre / système**, dans `localStorage`), les filtres et le
  chapeau déplié. Il n'embarque que les libellés de SA page.
- **L'anglais a son manifeste**, `/en/manifest.webmanifest` : une autre
  application installable, de portée `/en/`, qui ne couvre elle non plus
  aucune app.

Les catégories, les maturités et les descriptions anglaises viennent du socle :
chaque app de `FAMILY_APPS` porte sa `descriptionEn`, depuis la 6.26.0. Si une
app n'en a pas, la construction s'arrête et la nomme dans un `::error::` : sinon,
la page anglaise afficherait sa carte en français. Les palettes vivent dans
`scripts/palette.mjs`, écrites une fois.

**Le fond est un ciel.** En haut de la page, trois nuages de nébuleuse en dégradés : une aube pastel en clair, violet, bleu et rose en sombre. Ils s'effacent en descendant. Par-dessus, des constellations aux traits fins sur une poussière d'étoiles.
- **Un fichier par thème.** `ciel-clair.svg` et `ciel-sombre.svg` sont engendrés par `scripts/ciel.mjs`, à partir d'une graine fixe : le même fichier à chaque construction.
- **Pourquoi des fichiers et pas des images `data:`.** La politique de la page n'admet que l'origine en `img-src`. Servi depuis l'origine, le ciel se met en cache, et chaque visiteur ne télécharge que celui de son thème.
- **La lisibilité est vérifiée.** `test/ciel.test.mjs` contrôle que le texte gris garde 4,5:1 même là où les trois nuages se superposeraient.

**Une politique de sécurité du contenu**, en `<meta>`, est calculée à chaque
construction (`scripts/csp.mjs`) : l'empreinte SHA-256 de chaque script et de
chaque style écrits dans la page, l'adresse exacte des seuls fichiers
autorisés (worker, manifeste, module Ctrl+K), et `'none'` pour tout le reste.
`'self'` y autoriserait les scripts des vingt apps servies sous la même
origine.

**La recherche Ctrl+K** vient du module `command.js` du socle, lu à la même
étiquette publiée que le catalogue, et nulle part ailleurs : ni sur `main`, ni
dans une copie locale, sauf demande explicite (`HUB_SOCLE_LOCAL=1`, qui lit
`../dev-pwa-config/command.js`). Absent à l'étiquette, l'accueil se construit
sans le raccourci (ni module, ni indication « Ctrl K ») et un `::warning::` le
dit ; il revient de lui-même à la première version du socle qui le livre.

**Les guides suivent la langue de la page** (`scripts/guides.mjs`). Chaque page de
contenu déclare sa traduction (`<link rel="alternate" hreflang>`, posé par le
socle) : une page et sa traduction ne font qu'**un** guide, montré dans la
langue de la page. Sous un guide traduit, « Read in English » ou « Lire en
français » mène à l'autre version ; un guide d'une seule langue porte une
étiquette (« FR ») quand elle diffère de celle de la page. En anglais, les
guides traduits passent en tête de leur groupe, et le lien « Guide » d'une
carte mène au premier guide anglais de l'app (« Guide (FR) » s'il n'en a pas).
Chaque index lie **toutes** les pages, l'une par son titre, sa traduction par
« Read in English » ou « Lire en français » : aucune ne perd le seul lien qui
la relie à l'origine.

## Publication

**Rien n'est commité.** Le workflow [`pages.yml`](.github/workflows/pages.yml)
engendre la page et ses fichiers (`index.html`, `a-propos.html`,
`mister-quota.html`, leurs traductions sous `en/`, `404.html`, `robots.txt`, `llms.txt`, `sitemap.xml`,
`sitemap-hub.xml`, `seo-state.json`, manifeste, service worker, page hors
ligne, vérifications Google et Bing, clé IndexNow, miniatures, icônes, et
`command.js` avec `hub-command.js` quand le socle publie le raccourci) au
moment de publier et les téléverse comme artefact Pages — aucun `git push`,
donc la protection de `main` reste entière.

Il tourne **chaque nuit**, à chaque fusion, et à la demande. Sur une PR, il
construit sans publier.

**Pour les robots :**

- `robots.txt` autorise tout, à tous, et l'écrit robot par robot : moteurs de
  recherche et de réponse d'un côté, robots d'entraînement de l'autre. Il ne
  déclare qu'un plan de site, l'index.
- `/llms.txt` est le catalogue en Markdown, au format de
  [llmstxt.org](https://llmstxt.org) : une section par catégorie, une ligne par
  application (nom, adresse, description française puis anglaise), tirée de
  `FAMILY_APPS` comme l'accueil. `robots.txt` le nomme en **commentaire** :
  la convention ne définit aucune directive, et une ligne inconnue serait
  signalée par les validateurs. Il reste hors du worker, comme `robots.txt`.
- `/sitemap.xml` est un **index** : il nomme `/sitemap-hub.xml` (les pages du
  hub) et le plan de chaque site publié sous l'origine.
- Le `lastmod` d'une page du hub vient de l'**empreinte de son contenu**, date
  affichée exclue. `seo-state.json` garde, pour chaque URL, son empreinte et
  son `lastmod`. Il est relu en ligne avant chaque construction : même
  empreinte, même date. « Mis à jour le … » affiche cette date, celle du
  dernier vrai changement.
- **IndexNow** ne reçoit que les pages du hub dont le contenu a changé à cette
  publication (`scripts/indexnow.mjs`), après avoir attendu qu'elles répondent
  200. Chaque application signale les siennes à son propre déploiement.

**Publication partielle.** Si une application du catalogue ne répond pas, la
construction continue : la carte porte un badge « Non vérifiée », un bandeau
l’explique, et le hub reste à jour pour les autres. `HUB_STRICT=1` (ou
`--strict`) restaure l’ancien fail-safe total (rien n’est déployé). Le repli
visuel d’une carte sans `og-image` est l'icône de son manifeste (à défaut,
`icon-192.png`), puis un monogramme.

## Construire en local

```bash
node --test test/*.test.mjs   # sans réseau : accueil rendu sur un catalogue factice,
                              # politique de sécurité, worker, plans de site, pages
node scripts/build-site.mjs _site
```

La construction a trois couches : `scripts/collecte.mjs` lit le réseau (en
parallèle, huit requêtes au plus en vol), `scripts/accueil.mjs` rend l'accueil
sans réseau (`rendreAccueil`, que les tests appellent), et
`scripts/accueil/hub.css` et `scripts/accueil/hub-client.js` sont la feuille
de style et le script insérés dans la page. `build-site.mjs` orchestre.

Aucune dépendance obligatoire : Node et le réseau suffisent. **Les miniatures
WebP exigent sharp** : pour des miniatures identiques à celles de la CI (640 px,
JPEG et WebP), installer d'abord sharp à la même version
(`npm install --no-save --ignore-scripts sharp@0.34.4`). Sans lui, les images
sont recopiées en taille réelle, en JPEG seulement, et les cartes ne proposent
aucune source WebP. Un `GITHUB_TOKEN` (ou `GH_TOKEN`) dans l'environnement
relève la limite de l'API : la construction en fait une trentaine (une par
application, pour « Du nouveau »), et GitHub en accorde soixante par heure sans
jeton ; la
construction le retire de son environnement avant d'exécuter les modules du
catalogue.

Pour **voir une construction** ailleurs qu'à la racine de l'origine,
`HUB_APERCU=<adresse>` réécrit vers cette adresse les fichiers du hub
(miniatures, icônes, manifeste, worker), politique de sécurité comprise ; les
liens vers les apps restent ceux de l'origine :

```bash
HUB_APERCU=http://localhost:8080 node scripts/build-site.mjs /tmp/apercu
# puis servir /tmp/apercu à la racine de http://localhost:8080
``` La construction relit aussi `seo-state.json` en ligne : sans réseau vers
l'origine, les pages du hub sont datées du jour, sans échec. Le dossier `_site/` est ignoré par git.
