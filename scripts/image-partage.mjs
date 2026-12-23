/**
 * L'IMAGE DE PARTAGE DE LA RACINE, 1200 × 630, REFAITE À CHAQUE CONSTRUCTION.
 *
 * Dessinée une fois le 25/09/2026 et versionnée, elle annonçait encore « 19
 * applications web » trois mois plus tard, quand le catalogue en comptait
 * vingt-cinq. Le fond (`static/partage/fond-<langue>.jpg`) porte le texte, sans
 * aucun nombre ; la mosaïque est faite des icônes que servent les applications
 * web du catalogue. Une application de plus y paraît d'elle-même.
 *
 * MÊMES ICÔNES, MÊME IMAGE, au bit près. L'empreinte de l'image entre dans son
 * adresse (les réseaux gardent une image en cache par adresse), et cette adresse
 * entre dans l'empreinte de chaque page du hub : une image instable redaterait
 * tout le hub et le signalerait à IndexNow chaque nuit.
 *
 * D'où le repli : une icône illisible ce soir ne doit pas donner une mosaïque à
 * trou, puis l'inverse demain. L'image EN LIGNE est reprise telle quelle. Même
 * chose sans sharp (construction locale). Le fond seul ne sert qu'en dernier
 * recours, quand rien n'est encore en ligne.
 */
import { createHash } from 'node:crypto';

/** Le fichier de l'image, par langue. */
export const FICHIERS_PARTAGE = { fr: 'og-image.jpg', en: 'og-image-en.jpg' };

/** Le cadre de la mosaïque : la moitié droite du fond, laissée libre. */
const CADRE = { x: 640, y: 67, cote: 496, ecart: 14 };

/**
 * La place de `n` icônes dans le cadre : une grille carrée, centrée en hauteur,
 * dont les cases rapetissent quand le catalogue grandit.
 *
 * @param {number} n
 * @returns {{ cote: number, places: { left: number, top: number }[] }}
 */
export function grille(n) {
  if (!n) return { cote: 0, places: [] };
  const { x, y, cote: total, ecart } = CADRE;
  const colonnes = Math.ceil(Math.sqrt(n));
  const lignes = Math.ceil(n / colonnes);
  const cote = Math.floor((total - ecart * (colonnes - 1)) / colonnes);
  const haut = y + Math.round((total - (lignes * cote + (lignes - 1) * ecart)) / 2);
  return {
    cote,
    places: Array.from({ length: n }, (_, i) => ({
      left: x + (i % colonnes) * (cote + ecart),
      top: haut + Math.floor(i / colonnes) * (cote + ecart),
    })),
  };
}

/** Une icône à la taille de sa case, coins arrondis. */
async function vignette(sharp, octets, cote) {
  const masque = Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${cote}" height="${cote}"><rect width="${cote}" height="${cote}" rx="${Math.round(cote * 0.2)}"/></svg>`
  );
  return sharp(octets)
    .resize(cote, cote, { fit: 'cover' })
    .ensureAlpha()
    .composite([{ input: masque, blend: 'dest-in' }])
    .png()
    .toBuffer();
}

/**
 * Les images de partage, une par langue.
 *
 * @param {object} p
 * @param {Function|null} p.sharp
 * @param {{ fr: Buffer, en: Buffer }} p.fonds
 * @param {{ id: string, octets: Buffer|null }[]} p.icones  celles des apps web,
 *   dans l'ordre d'affichage ; `null` : illisible à cette construction
 * @param {(langue: 'fr'|'en') => Promise<Buffer|null>} p.enLigne  l'image publiée
 * @returns {Promise<Record<'fr'|'en', { octets: Buffer, empreinte: string, source: string }>>}
 */
export async function imagesDePartage({ sharp, fonds, icones, enLigne }) {
  let motif = sharp ? null : 'sharp absent';
  const manquantes = icones.filter(i => !i.octets).map(i => i.id);
  if (!motif && manquantes.length) motif = `icône illisible : ${manquantes.join(', ')}`;
  const { cote, places } = grille(icones.length);
  let calques = null;
  if (!motif) {
    try {
      calques = await Promise.all(
        icones.map(async ({ octets }, i) => ({ input: await vignette(sharp, octets, cote), ...places[i] }))
      );
    } catch (e) {
      motif = `icône refusée par sharp (${e.message ?? e})`;
    }
  }
  const rendre = async langue => {
    if (calques) {
      const octets = await sharp(fonds[langue])
        .composite(calques)
        .jpeg({ quality: 88, chromaSubsampling: '4:4:4', mozjpeg: true })
        .toBuffer();
      return { octets, source: `mosaïque de ${icones.length} icônes` };
    }
    const publiee = await enLigne(langue);
    return publiee
      ? { octets: publiee, source: `image en ligne reprise (${motif})` }
      : { octets: fonds[langue], source: `fond sans mosaïque (${motif}, rien en ligne)` };
  };
  const [fr, en] = await Promise.all([rendre('fr'), rendre('en')]);
  const signer = i => ({
    ...i,
    empreinte: createHash('sha256').update(i.octets).digest('hex').slice(0, 8),
  });
  return { fr: signer(fr), en: signer(en) };
}
