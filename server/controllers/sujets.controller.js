/**
 * Contrôleur des sujets d'éloquence.
 */

const Sujet = require('../models/sujet.model');

const SujetsController = {
  async lister(req, res) {
    const { theme } = req.query;
    try {
      const sujets = await Sujet.listerPourUtilisateur(req.utilisateur.id, theme || null);
      return res.json({ sujets });
    } catch (err) {
      console.error('[Sujets] Erreur liste :', err.message);
      return res.status(500).json({ erreur: 'Impossible de charger les sujets.' });
    }
  },

  async creer(req, res) {
    const { titre, theme } = req.body;

    if (!titre || titre.trim().length < 5) {
      return res.status(400).json({ erreur: 'Le titre du sujet est trop court (5 caractères minimum).' });
    }
    const themesValides = ['philosophie', 'société', 'art', 'existence', 'éthique'];
    if (theme && !themesValides.includes(theme)) {
      return res.status(400).json({ erreur: 'Thème invalide.' });
    }

    try {
      const id = await Sujet.creer({
        titre:         titre.trim(),
        theme:         theme || 'philosophie',
        utilisateurId: req.utilisateur.id,
      });
      return res.status(201).json({ sujet: { id, titre: titre.trim(), theme: theme || 'philosophie', est_public: 0 } });
    } catch (err) {
      console.error('[Sujets] Erreur création :', err.message);
      return res.status(500).json({ erreur: 'Impossible de créer le sujet.' });
    }
  },

  async supprimer(req, res) {
    const id = parseInt(req.params.id, 10);
    if (!id) return res.status(400).json({ erreur: 'Identifiant invalide.' });

    try {
      const supprime = await Sujet.supprimerPersonnel(id, req.utilisateur.id);
      if (!supprime) {
        return res.status(404).json({ erreur: 'Sujet introuvable ou non autorisé.' });
      }
      return res.json({ message: 'Sujet supprimé.' });
    } catch (err) {
      console.error('[Sujets] Erreur suppression :', err.message);
      return res.status(500).json({ erreur: 'Impossible de supprimer le sujet.' });
    }
  },
};

module.exports = SujetsController;
