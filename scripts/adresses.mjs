/**
 * LES ADRESSES DES PAGES DU HUB, DANS CHAQUE LANGUE. Le français reste à la
 * racine, adresse publiée depuis toujours ; l'anglais vit sous `/en/`. Une page
 * et sa traduction se nomment l'une l'autre (`hreflang`), se lient dans leur
 * en-tête, et vont ensemble au plan de site : tout part d'ici.
 *
 * `404.html` et `offline.html` n'ont qu'une version, française : GitHub Pages
 * ne sert qu'une page 404 par origine, et le worker une page hors ligne.
 */
export const LANGUES = ['fr', 'en'];

export const ADRESSES = {
  accueil: { fr: '/', en: '/en/' },
  guides: { fr: '/guides.html', en: '/en/guides.html' },
  aPropos: { fr: '/a-propos.html', en: '/en/about.html' },
};

/** Les adresses de la page d'une application de bureau (`mister-quota`). */
export const adressesBureau = id => ({ fr: `/${id}.html`, en: `/en/${id}.html` });

/** Le fichier écrit pour une adresse : `/` → `index.html`, `/en/` → `en/index.html`. */
export const fichierDe = chemin => (chemin.endsWith('/') ? `${chemin}index.html` : chemin).slice(1);
