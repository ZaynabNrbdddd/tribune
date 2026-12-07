/**
 * Modèle Sujet.
 * Un sujet est public (est_public = 1, utilisateur_id = NULL)
 * ou personnel (est_public = 0, utilisateur_id = id du créateur).
 */

const pool = require('../config/db');

const Sujet = {
  // Récupère tous les sujets visibles par un utilisateur :
  // sujets publics + ses sujets personnels
  async listerPourUtilisateur(utilisateurId, theme = null) {
    let sql = `
      SELECT id, titre, theme, est_public, utilisateur_id
      FROM sujets
      WHERE (est_public = 1 OR utilisateur_id = ?)
    `;
    const params = [utilisateurId];

    if (theme) {
      sql += ' AND theme = ?';
      params.push(theme);
    }

    sql += ' ORDER BY est_public DESC, created_at DESC';

    const [rows] = await pool.execute(sql, params);
    return rows;
  },

  async trouverParId(id) {
    const [rows] = await pool.execute(
      'SELECT id, titre, theme, est_public, utilisateur_id FROM sujets WHERE id = ?',
      [id]
    );
    return rows[0] || null;
  },

  async creer({ titre, theme, utilisateurId }) {
    const [result] = await pool.execute(
      'INSERT INTO sujets (titre, theme, est_public, utilisateur_id) VALUES (?, ?, 0, ?)',
      [titre, theme, utilisateurId]
    );
    return result.insertId;
  },

  // Vérifie que le sujet appartient à l'utilisateur avant suppression
  async supprimerPersonnel(id, utilisateurId) {
    const [result] = await pool.execute(
      'DELETE FROM sujets WHERE id = ? AND utilisateur_id = ? AND est_public = 0',
      [id, utilisateurId]
    );
    return result.affectedRows > 0;
  },
};

module.exports = Sujet;
