/**
 * Middleware d'authentification par JWT.
 * Vérifie la présence et la validité du token stocké dans le cookie httpOnly "token".
 * Si le token est valide, injecte { id, prenom, email } dans req.utilisateur.
 */

const jwt = require('jsonwebtoken');

function authentifier(req, res, next) {
  const token = req.cookies && req.cookies.token;

  if (!token) {
    return res.status(401).json({ erreur: 'Authentification requise.' });
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    // On n'attache que les champs nécessaires, pas le hash du mot de passe
    req.utilisateur = {
      id:     payload.id,
      prenom: payload.prenom,
      email:  payload.email,
    };
    next();
  } catch {
    return res.status(401).json({ erreur: 'Session expirée ou invalide. Reconnectez-vous.' });
  }
}

module.exports = { authentifier };
