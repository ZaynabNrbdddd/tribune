/**
 * Modèle Session.
 * Gère la persistance des sessions d'entraînement et de leurs analyses.
 * Chaque session appartient à un utilisateur : on filtre toujours par utilisateur_id.
 */

const pool = require('../config/db');

const Session = {
  async creer({ utilisateurId, sujetId, dureeCibleSec, dureeReelleSec, transcription, cheminAudio }) {
    const [result] = await pool.execute(
      `INSERT INTO sessions
         (utilisateur_id, sujet_id, duree_cible_sec, duree_reelle_sec, transcription, chemin_audio)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [utilisateurId, sujetId || null, dureeCibleSec, dureeReelleSec, transcription, cheminAudio || null]
    );
    return result.insertId;
  },

  async creerAnalyse(sessionId, analyse) {
    const {
      scoreGlobal, scoreDebit, scoreTemps, scoreTics,
      scoreVocabulaire, scoreFluidite,
      debitMoyen, debitMin, debitMax, debitParSegment,
      nbMotsTotal, nbMotsUniques,
      nbPausesCourtes, nbPausesLongues,
      conseils,
    } = analyse;

    await pool.execute(
      `INSERT INTO analyses
         (session_id, score_global, score_debit, score_temps, score_tics,
          score_vocabulaire, score_fluidite, debit_moyen, debit_min, debit_max,
          debit_par_segment, nb_mots_total, nb_mots_uniques,
          nb_pauses_courtes, nb_pauses_longues, conseils)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        sessionId, scoreGlobal, scoreDebit, scoreTemps, scoreTics,
        scoreVocabulaire, scoreFluidite, debitMoyen, debitMin, debitMax,
        JSON.stringify(debitParSegment), nbMotsTotal, nbMotsUniques,
        nbPausesCourtes, nbPausesLongues,
        JSON.stringify(conseils),
      ]
    );
  },

  async creerTics(sessionId, tics) {
    // tics = [{expression, nbOccurrences}, ...]
    if (!tics || tics.length === 0) return;
    for (const tic of tics) {
      await pool.execute(
        'INSERT INTO tics_detectes (session_id, expression, nb_occurrences) VALUES (?, ?, ?)',
        [sessionId, tic.expression, tic.nbOccurrences]
      );
    }
  },

  // Lister les sessions de l'utilisateur (résumé, sans transcription complète)
  async listerParUtilisateur(utilisateurId) {
    const [rows] = await pool.execute(
      `SELECT
         s.id, s.sujet_id, s.duree_cible_sec, s.duree_reelle_sec, s.created_at,
         suj.titre AS sujet_titre,
         a.score_global, a.debit_moyen, a.nb_mots_total
       FROM sessions s
       LEFT JOIN sujets suj ON suj.id = s.sujet_id
       LEFT JOIN analyses a  ON a.session_id = s.id
       WHERE s.utilisateur_id = ?
       ORDER BY s.created_at DESC`,
      [utilisateurId]
    );
    return rows;
  },

  // Récupérer une session complète avec analyse et tics
  async trouverParId(id, utilisateurId) {
    const [sessions] = await pool.execute(
      `SELECT
         s.id, s.sujet_id, s.duree_cible_sec, s.duree_reelle_sec,
         s.transcription, s.chemin_audio, s.created_at,
         suj.titre AS sujet_titre
       FROM sessions s
       LEFT JOIN sujets suj ON suj.id = s.sujet_id
       WHERE s.id = ? AND s.utilisateur_id = ?`,
      [id, utilisateurId]
    );
    if (sessions.length === 0) return null;

    const session = sessions[0];

    const [analyses] = await pool.execute(
      'SELECT * FROM analyses WHERE session_id = ?',
      [id]
    );
    if (analyses.length > 0) {
      const a = analyses[0];
      // Désérialiser les colonnes JSON
      a.debit_par_segment = typeof a.debit_par_segment === 'string'
        ? JSON.parse(a.debit_par_segment) : (a.debit_par_segment || []);
      a.conseils = typeof a.conseils === 'string'
        ? JSON.parse(a.conseils) : (a.conseils || []);
      session.analyse = a;
    }

    const [tics] = await pool.execute(
      'SELECT expression, nb_occurrences FROM tics_detectes WHERE session_id = ?',
      [id]
    );
    session.tics = tics;

    return session;
  },

  // Supprimer une session (et son fichier audio — le controller s'en charge)
  async supprimer(id, utilisateurId) {
    // Récupérer le chemin audio avant suppression
    const [rows] = await pool.execute(
      'SELECT chemin_audio FROM sessions WHERE id = ? AND utilisateur_id = ?',
      [id, utilisateurId]
    );
    if (rows.length === 0) return null;

    await pool.execute(
      'DELETE FROM sessions WHERE id = ? AND utilisateur_id = ?',
      [id, utilisateurId]
    );
    return rows[0].chemin_audio;
  },
};

module.exports = Session;
