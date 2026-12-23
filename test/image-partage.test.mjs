/**
 * L'image de partage : une mosaïque qui tient dans son cadre quel que soit le
 * catalogue, et une image STABLE, puisque son empreinte date tout le hub. Sharp
 * n'est pas là en test : un double enregistre ce qu'on lui demande.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FICHIERS_PARTAGE, grille, imagesDePartage } from '../scripts/image-partage.mjs';

const fonds = { fr: Buffer.from('fond fr'), en: Buffer.from('fond en') };
const icones = ids => ids.map(id => ({ id, octets: Buffer.from(`icône ${id}`) }));

/** Un double de sharp : la sortie dit le fond et les calques, dans l'ordre. */
const sharpDouble = entree => {
  const faits = [String(entree)];
  const chaine = {
    resize: (l, h) => (faits.push(`${l}x${h}`), chaine),
    ensureAlpha: () => chaine,
    composite: calques => (faits.push(...calques.map(c => `${c.left ?? ''},${c.top ?? ''}:${c.input}`)), chaine),
    png: () => chaine,
    jpeg: () => chaine,
    toBuffer: async () => {
      if (String(entree).includes('illisible')) throw new Error('format inconnu');
      return Buffer.from(faits.join('|'));
    },
  };
  return chaine;
};

test('la mosaïque tient dans la moitié droite, sans chevauchement, de 1 à 64 icônes', () => {
  assert.deepEqual(grille(0), { cote: 0, places: [] });
  for (let n = 1; n <= 64; n += 1) {
    const { cote, places } = grille(n);
    assert.equal(places.length, n);
    assert.ok(cote >= 40, `${n} icônes : ${cote} px, illisible`);
    for (const { left, top } of places) {
      assert.ok(left >= 640 && left + cote <= 1136, `${n} : hors du cadre en largeur`);
      assert.ok(top >= 60 && top + cote <= 570, `${n} : hors du cadre en hauteur`);
    }
    for (const [i, a] of places.entries()) {
      for (const b of places.slice(i + 1)) {
        assert.ok(Math.abs(a.left - b.left) >= cote || Math.abs(a.top - b.top) >= cote, `${n} : deux icônes se touchent`);
      }
    }
  }
});

test('mêmes icônes, même empreinte ; une icône de plus la change ; une langue, un fond', async () => {
  const faire = ids => imagesDePartage({ sharp: sharpDouble, fonds, icones: icones(ids), enLigne: async () => null });
  const [a, b, c] = await Promise.all([faire(['x', 'y']), faire(['x', 'y']), faire(['x', 'y', 'z'])]);
  assert.equal(a.fr.empreinte, b.fr.empreinte);
  assert.notEqual(a.fr.empreinte, c.fr.empreinte);
  assert.notEqual(a.fr.empreinte, a.en.empreinte);
  assert.match(a.fr.empreinte, /^[0-9a-f]{8}$/);
  assert.match(String(a.en.octets), /^fond en\|/);
  assert.equal(a.fr.source, 'mosaïque de 2 icônes');
  assert.equal(new Set(Object.values(FICHIERS_PARTAGE)).size, 2);
});

test('une icône qui manque, ou sharp absent : l’image en ligne est reprise telle quelle', async () => {
  const enLigne = async langue => Buffer.from(`en ligne ${langue}`);
  const trou = [...icones(['x']), { id: 'y', octets: null }];
  const abimee = [...icones(['x']), { id: 'y', octets: Buffer.from('illisible') }];
  for (const [p, motif] of [
    [{ sharp: sharpDouble, icones: trou }, /icône illisible : y/],
    [{ sharp: sharpDouble, icones: abimee }, /refusée par sharp/],
    [{ sharp: null, icones: icones(['x']) }, /sharp absent/],
  ]) {
    const { fr, en } = await imagesDePartage({ ...p, fonds, enLigne });
    assert.equal(String(fr.octets), 'en ligne fr');
    assert.equal(String(en.octets), 'en ligne en');
    assert.match(fr.source, motif);
  }
  const { fr } = await imagesDePartage({ sharp: null, icones: icones(['x']), fonds, enLigne: async () => null });
  assert.equal(fr.octets, fonds.fr, 'rien en ligne : le fond, plutôt que pas d’image');
});
