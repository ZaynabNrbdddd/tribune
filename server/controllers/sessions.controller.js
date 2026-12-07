/**
 * Contrôleur des sessions d'entraînement.
 * Reçoit les données de la session depuis le front, les stocke en base,
 * et gère l'accès aux fichiers audio (réservé au propriétaire).
 */

const path    = require('path');
const fs      = require('fs');
const Session = require('../models/session.model');

const SessionsController = {
  async creer(req, res) {
    // Les données JSON sont envoyées dans le champ "donnees" d'un FormData
    let donnees;
    try {
      donnees = JSON.parse(req.body.donnees || '{}');
    } catch {
      return res.status(400).json({ erreur: 'Données JSON invalides.' });
    }

    const { sujetId, dureeCibleSec, dureeReelleSec, transcription, analyse, tics } = donnees;

    // Validations côté serveur
    if (!dureeCibleSec || !dureeReelleSec) {
      return res.status(400).json({ erreur: 'Durée manquante.' });
    }
    if (typeof transcription !== 'string') {
      return res.status(400).json({ erreur: 'Transcription invalide.' });
    }

    // Chemin relatif du fichier audio uploadé par multer
    const cheminAudio = req.file ? req.file.filename : null;

    try {
      const sessionId = await Session.creer({
        utilisateurId: req.utilisateur.id,
        sujetId:       sujetId   || null,
        dureeCibleSec: parseInt(dureeCibleSec, 10),
        dureeReelleSec: parseInt(dureeReelleSec, 10),
        transcription,
        cheminAudio,
      });

      if (analyse) {
        await Session.creerAnalyse(sessionId, analyse);
      }
      if (tics && tics.length > 0) {
        await Session.creerTics(sessionId, tics);
      }

      return res.status(201).json({ sessionId });
    } catch (err) {
      // Si la DB échoue, supprimer l'audio déjà uploadé
      if (cheminAudio) {
        fs.unlink(path.join(__dirname, '../../uploads', cheminAudio), () => {});
      }
      console.error('[Sessions] Erreur création :', err.message);
      return res.status(500).json({ erreur: 'Impossible de sauvegarder la session.' });
    }
  },

  async lister(req, res) {
    try {
      const sessions = await Session.listerParUtilisateur(req.utilisateur.id);
      return res.json({ sessions });
    } catch (err) {
      console.error('[Sessions] Erreur liste :', err.message);
      return res.status(500).json({ erreur: 'Impossible de charger les sessions.' });
    }
  },

  async lireUne(req, res) {
    const id = parseInt(req.params.id, 10);
    if (!id) return res.status(400).json({ erreur: 'Identifiant invalide.' });

    try {
      const session = await Session.trouverParId(id, req.utilisateur.id);
      if (!session) return res.status(404).json({ erreur: 'Session introuvable.' });
      return res.json({ session });
    } catch (err) {
      console.error('[Sessions] Erreur lecture :', err.message);
      return res.status(500).json({ erreur: 'Impossible de charger la session.' });
    }
  },

  async supprimer(req, res) {
    const id = parseInt(req.params.id, 10);
    if (!id) return res.status(400).json({ erreur: 'Identifiant invalide.' });

    try {
      const cheminAudio = await Session.supprimer(id, req.utilisateur.id);
      if (cheminAudio === null) {
        return res.status(404).json({ erreur: 'Session introuvable ou non autorisée.' });
      }
      // Supprimer le fichier audio si présent
      if (cheminAudio) {
        const chemin = path.join(__dirname, '../../uploads', cheminAudio);
        fs.unlink(chemin, (err) => {
          if (err) console.warn('[Sessions] Fichier audio absent lors de la suppression :', chemin);
        });
      }
      return res.json({ message: 'Session supprimée.' });
    } catch (err) {
      console.error('[Sessions] Erreur suppression :', err.message);
      return res.status(500).json({ erreur: 'Impossible de supprimer la session.' });
    }
  },

  // Sert le fichier audio uniquement au propriétaire de la session
  async audio(req, res) {
    const id = parseInt(req.params.id, 10);
    if (!id) return res.status(400).json({ erreur: 'Identifiant invalide.' });

    try {
      const session = await Session.trouverParId(id, req.utilisateur.id);
      if (!session)             return res.status(404).json({ erreur: 'Session introuvable.' });
      if (!session.chemin_audio) return res.status(404).json({ erreur: 'Pas de fichier audio pour cette session.' });

      const chemin = path.join(__dirname, '../../uploads', session.chemin_audio);
      if (!fs.existsSync(chemin)) {
        return res.status(404).json({ erreur: 'Fichier audio introuvable sur le serveur.' });
      }
      return res.sendFile(chemin);
    } catch (err) {
      console.error('[Sessions] Erreur audio :', err.message);
      return res.status(500).json({ erreur: 'Impossible de charger l\'audio.' });
    }
  },
};

module.exports = SessionsController;
