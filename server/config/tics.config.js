/**
 * Liste des tics de langage à détecter dans la transcription.
 * Modifiable librement selon les besoins de l'orateur.
 *
 * Chaque entrée peut être :
 *   - une chaîne simple (recherche de sous-chaîne, insensible à la casse)
 *   - une regex si précédée du préfixe "regex:"
 */

const TICS = [
  'du coup',
  'en fait',
  'genre',
  'bah',
  'tu vois',
  'vous voyez',
  'donc donc',       // "donc" répété en succession
  'franchement',
  'clairement',
  'typiquement',
  'basiquement',
  'carrément',
  'au final',
  'en gros',
  'ouais',
  'ben',
  'hein',
  'voilà voilà',     // voilà répété
  'je veux dire',
  'quelque part',
  'à un moment donné',
  'par rapport à',
  'au niveau de',
  'c\'est-à-dire que',
  'effectivement',   // tic d'orateur quand employé sans raison
];

module.exports = TICS;
