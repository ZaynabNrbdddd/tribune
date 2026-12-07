/**
 * Initialise la base de données au démarrage si les tables n'existent pas encore.
 * Appelé automatiquement par app.js avant le démarrage du serveur.
 * Compatible Railway (MYSQL_URL) et local (variables séparées).
 */

const fs   = require('fs');
const path = require('path');
const pool = require('../config/db');

async function initialiserDB() {
  try {
    // Vérifier si la table utilisateurs existe déjà
    const [rows] = await pool.execute(
      "SELECT COUNT(*) AS nb FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name = 'utilisateurs'"
    );

    if (rows[0].nb > 0) {
      console.log('[DB] Tables déjà présentes, initialisation ignorée.');
      return;
    }

    console.log('[DB] Première exécution : création des tables...');

    // Lire et exécuter le schéma
    const schema = fs.readFileSync(
      path.join(__dirname, '../../database/schema.sql'),
      'utf8'
    );

    // Découper en instructions individuelles (séparées par ;)
    const instructions = schema
      .split(';')
      .map(s => s.trim())
      .filter(s => s.length > 0 && !s.startsWith('--') && !s.toUpperCase().startsWith('CREATE DATABASE') && !s.toUpperCase().startsWith('USE '));

    for (const sql of instructions) {
      await pool.execute(sql);
    }

    console.log('[DB] Tables créées.');

    // Insérer les sujets publics
    const seed = fs.readFileSync(
      path.join(__dirname, '../../database/seed.sql'),
      'utf8'
    );

    const seedInstructions = seed
      .split(';')
      .map(s => s.trim())
      .filter(s => s.length > 0 && !s.startsWith('--') && !s.toUpperCase().startsWith('USE '));

    for (const sql of seedInstructions) {
      await pool.execute(sql);
    }

    console.log('[DB] Sujets publics insérés.');
  } catch (err) {
    console.error('[DB] Erreur initialisation :', err.message);
    throw err;
  }
}

module.exports = initialiserDB;
