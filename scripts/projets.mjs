/**
 * LES PROJETS QUE LE CATALOGUE N'A PAS : les dépôts publics du compte sans site
 * Pages. Le catalogue du socle ne liste que des applications, et « Dans les
 * coulisses » que des sites publiés : une extension VS Code, un outil Windows
 * ou un serveur MCP n'apparaissaient nulle part (relevé du 24/12/2026 : neuf
 * dépôts).
 *
 * LA LISTE EST CALCULÉE, SEULS LES TEXTES SONT ÉCRITS ICI. Un nouveau dépôt
 * public y paraît de lui-même, avec sa description GitHub, et un
 * `::warning::` demande ses textes. Pour paraître, un dépôt porte une
 * description et une licence : sans elles, il n'est pas prêt à être montré. Le
 * jour où une application entre au catalogue, elle quitte cette liste.
 */

/**
 * Les textes, dans les deux langues. Les trois derniers dépôts ont un site
 * Pages : leur carte y mène (voir `textesDuSite`), et ils ne passent pas par
 * `choisirProjets`. `coulisses` : c'est de l'infrastructure,
 * rangée avec les sites de « Dans les coulisses ». `lien` : où l'obtenir, s'il
 * y a mieux que le dépôt.
 */
export const TEXTES = {
  'mister-no-mixup': {
    nom: 'No Mix-up',
    genre: { fr: 'Extension Firefox', en: 'Firefox extension' },
    fr: 'Ouvre les liens de chaque contexte Claude Desktop dans son propre conteneur Firefox : les comptes ne se mélangent plus. Demande un petit programme Windows.',
    en: 'Opens each Claude Desktop context’s links in its own Firefox container, so accounts never mix. Needs a small Windows program.',
    lien: {
      url: 'https://addons.mozilla.org/firefox/addon/no-mix-up/',
      cle: 'modulesFirefox',
      libelle: 'Modules Firefox',
    },
  },
  'mister-gphotos': {
    nom: 'Google Photos Local Uploader',
    genre: { fr: 'Application Windows', en: 'Windows app' },
    fr: 'Envoie vos dossiers de photos vers Google Photos, par lots, et reprend après une coupure.',
    en: 'Uploads your photo folders to Google Photos in batches, and resumes after an interruption.',
  },
  'mister-commitia': {
    nom: 'Mister Commitia',
    genre: { fr: 'Application de bureau', en: 'Desktop app' },
    fr: 'Réécriture contrôlée de l’historique Git et ménage de la CI/CD, avec l’aide d’une IA. En développement.',
    en: 'Controlled Git history rewriting and CI/CD cleanup, with AI assistance. In development.',
  },
  'vscode-sops-diff': {
    nom: 'SOPS Diff',
    genre: { fr: 'Extension VS Code', en: 'VS Code extension' },
    fr: 'Compare un fichier chiffré par SOPS à un autre dans VS Code, sans le déchiffrer.',
    en: 'Compares a SOPS-encrypted file with another in VS Code, without decrypting it.',
  },
  'mister-claude-skills': {
    nom: 'Claude Skills',
    genre: { fr: 'Skills pour Claude', en: 'Claude skills' },
    fr: 'Des skills Claude pour le CV, LinkedIn et le personal branding d’un profil IT senior.',
    en: 'Claude skills for the résumé, LinkedIn and personal branding of a senior IT profile.',
  },
  'create-lg-pwa-app': {
    coulisses: true,
    nom: 'create-lg-pwa-app',
    genre: { fr: 'Générateur', en: 'Generator' },
    fr: 'Crée une application de la famille en une commande : dépôt, intégration continue et site.',
    en: 'Creates an app of the family in one command: repository, continuous integration and site.',
  },
  'mister-parc-mcp': {
    coulisses: true,
    nom: 'mister-parc-mcp',
    genre: { fr: 'Serveur MCP', en: 'MCP server' },
    fr: 'Donne aux assistants IA l’état du parc, en lecture seule.',
    en: 'Gives AI assistants the state of the family’s repositories, read-only.',
  },
  'dev-pwa-config': {
    coulisses: true,
    nom: 'dev-pwa-config',
    genre: { fr: 'Socle commun', en: 'Shared base' },
    fr: 'Ce que les applications partagent : configurations, composants React et workflows réutilisables, en démonstration.',
    en: 'What the apps share: configurations, React components and reusable workflows, on show.',
  },
  'parc-dashboard': {
    coulisses: true,
    nom: 'parc-dashboard',
    genre: { fr: 'Tableau de bord', en: 'Dashboard' },
    fr: 'L’état des dépôts publics : intégration continue, derniers déploiements, versions des librairies.',
    en: 'The state of the public repositories: continuous integration, latest deployments, library versions.',
  },
  'pwa-starter-kit': {
    coulisses: true,
    nom: 'pwa-starter-kit',
    genre: { fr: 'Squelette', en: 'Starter' },
    fr: 'Une application web installable, entière et prête à cloner, bâtie sur le socle commun.',
    en: 'A complete installable web app, ready to clone, built on the shared base.',
  },
};

/**
 * Les textes d'un site des coulisses, dans les deux langues. Un site neuf paraît
 * avec son titre et la description de son dépôt, en français sur les deux
 * pages, et un `::warning::` demande ses textes.
 *
 * @param {{ nom: string, titre: string|null, desc: string|null }} site
 */
export const textesDuSite = ({ nom, titre, desc }) =>
  TEXTES[nom] ?? { nom: titre ?? nom, fr: desc ?? '', en: desc ?? '' };

/** Les dépôts tus, chacun pour sa raison. */
export const TUS = new Map([
  ['mister-no-mixup-router', 'la moitié Windows de No Mix-up, dont la carte parle déjà'],
]);

/**
 * @param {object[]} depots  les dépôts publics non archivés, tels que l'API les rend
 * @param {{ compte: string, soi: string, catalogue: Set<string> }} p
 * @returns {{ projets: object[], sansTextes: string[], ecartes: string[] }}
 */
export function choisirProjets(depots, { compte, soi, catalogue }) {
  const candidats = depots.filter(
    d =>
      !d.fork &&
      !d.has_pages &&
      !d.name.startsWith('.') &&
      d.name !== soi &&
      d.name !== compte &&
      !catalogue.has(d.name) &&
      !TUS.has(d.name)
  );
  const prets = candidats.filter(d => d.description?.trim() && d.license);
  const ordre = Object.keys(TEXTES);
  const rang = d => (ordre.includes(d.name) ? ordre.indexOf(d.name) : ordre.length);
  const projets = prets
    .sort((a, b) => rang(a) - rang(b) || a.name.localeCompare(b.name, 'fr'))
    .map(d => ({
      id: d.name,
      depot: d.html_url,
      ...(TEXTES[d.name] ?? { nom: d.name, fr: d.description, en: d.description }),
    }));
  return {
    projets,
    sansTextes: prets.filter(d => !TEXTES[d.name]).map(d => d.name),
    ecartes: candidats.filter(d => !prets.includes(d)).map(d => d.name),
  };
}
