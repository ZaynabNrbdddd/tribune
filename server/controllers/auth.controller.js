/**
 * Contrôleur d'authentification.
 * Gère l'inscription, la connexion et la déconnexion.
 */

const bcrypt      = require('bcrypt');
const jwt         = require('jsonwebtoken');
const Utilisateur = require('../models/utilisateur.model');

// Options du cookie JWT : httpOnly empêche JavaScript d'y accéder (protection XSS)
function optionsCookie() {
  return {
    httpOnly: true,
    secure:   process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge:   7 * 24 * 60 * 60 * 1000, // 7 jours en ms
  };
}

const AuthController = {
  async inscription(req, res) {
    const { prenom, email, mdp } = req.body;

    // Validation basique côté serveur
    if (!prenom || !email || !mdp) {
      return res.status(400).json({ erreur: 'Tous les champs sont obligatoires.' });
    }
    if (mdp.length < 8) {
      return res.status(400).json({ erreur: 'Le mot de passe doit comporter au moins 8 caractères.' });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ erreur: 'Adresse électronique invalide.' });
    }

    try {
      const existant = await Utilisateur.trouverParEmail(email);
      if (existant) {
        return res.status(409).json({ erreur: 'Cette adresse est déjà utilisée.' });
      }

      const mdpHash = await bcrypt.hash(mdp, 10);
      const id = await Utilisateur.creer({ prenom: prenom.trim(), email: email.toLowerCase(), mdpHash });

      const token = jwt.sign({ id, prenom, email }, process.env.JWT_SECRET, {
        expiresIn: process.env.JWT_EXPIRES_IN || '7d',
      });

      res.cookie('token', token, optionsCookie());
      return res.status(201).json({ utilisateur: { id, prenom, email } });
    } catch (err) {
      console.error('[Auth] Erreur inscription :', err.message);
      return res.status(500).json({ erreur: 'Erreur serveur. Réessayez.' });
    }
  },

  async connexion(req, res) {
    const { email, mdp } = req.body;

    if (!email || !mdp) {
      return res.status(400).json({ erreur: 'Email et mot de passe requis.' });
    }

    try {
      const utilisateur = await Utilisateur.trouverParEmail(email.toLowerCase());
      if (!utilisateur) {
        // Message volontairement vague pour ne pas révéler si l'email existe
        return res.status(401).json({ erreur: 'Identifiants incorrects.' });
      }

      const mdpValide = await bcrypt.compare(mdp, utilisateur.mdp_hash);
      if (!mdpValide) {
        return res.status(401).json({ erreur: 'Identifiants incorrects.' });
      }

      const { id, prenom } = utilisateur;
      const token = jwt.sign({ id, prenom, email: utilisateur.email }, process.env.JWT_SECRET, {
        expiresIn: process.env.JWT_EXPIRES_IN || '7d',
      });

      res.cookie('token', token, optionsCookie());
      return res.json({ utilisateur: { id, prenom, email: utilisateur.email } });
    } catch (err) {
      console.error('[Auth] Erreur connexion :', err.message);
      return res.status(500).json({ erreur: 'Erreur serveur. Réessayez.' });
    }
  },

  deconnexion(req, res) {
    // Supprimer le cookie en le remettant expiré
    res.clearCookie('token', { httpOnly: true, sameSite: 'strict' });
    return res.json({ message: 'Déconnecté.' });
  },

  moi(req, res) {
    // req.utilisateur est rempli par le middleware auth
    return res.json({ utilisateur: req.utilisateur });
  },
};

module.exports = AuthController;
