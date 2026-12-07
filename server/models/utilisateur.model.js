/**
 * Modèle Utilisateur.
 * Toutes les requêtes sont préparées (paramètres avec ?) pour prévenir les injections SQL.
 */

const pool = require('../config/db');

const Utilisateur = {
  async creer({ prenom, email, mdpHash }) {
    const [result] = await pool.execute(
      'INSERT INTO utilisateurs (prenom, email, mdp_hash) VALUES (?, ?, ?)',
      [prenom, email, mdpHash]
    );
    return result.insertId;
  },

  async trouverParEmail(email) {
    const [rows] = await pool.execute(
      'SELECT id, prenom, email, mdp_hash FROM utilisateurs WHERE email = ?',
      [email]
    );
    return rows[0] || null;
  },

  async trouverParId(id) {
    const [rows] = await pool.execute(
      'SELECT id, prenom, email FROM utilisateurs WHERE id = ?',
      [id]
    );
    return rows[0] || null;
  },
};

module.exports = Utilisateur;
