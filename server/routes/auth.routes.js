const express        = require('express');
const rateLimit      = require('express-rate-limit');
const AuthController = require('../controllers/auth.controller');
const { authentifier } = require('../middlewares/auth.middleware');

const router = express.Router();

// Limite les tentatives de connexion : 10 essais par IP par 15 minutes
const limiteConnexion = rateLimit({
  windowMs:        15 * 60 * 1000,
  max:             10,
  standardHeaders: true,
  legacyHeaders:   false,
  message:         { erreur: 'Trop de tentatives de connexion. Réessayez dans 15 minutes.' },
});

router.post('/inscription', AuthController.inscription);
router.post('/connexion',   limiteConnexion, AuthController.connexion);
router.post('/deconnexion', AuthController.deconnexion);
router.get('/moi',          authentifier, AuthController.moi);

module.exports = router;
