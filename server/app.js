/**
 * Point d'entrée du serveur Express.
 * Lance l'API REST et sert les fichiers statiques du client.
 */

require('dotenv').config();
const initialiserDB = require('./scripts/init-db');

const express      = require('express');
const path         = require('path');
const cookieParser = require('cookie-parser');

const authRoutes     = require('./routes/auth.routes');
const sujetsRoutes   = require('./routes/sujets.routes');
const sessionsRoutes = require('./routes/sessions.routes');

const app  = express();
const PORT = process.env.PORT || 3000;

// Parsing du corps des requêtes
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: false }));

// Cookie parser (nécessaire pour lire le JWT depuis le cookie httpOnly)
app.use(cookieParser());

// Routes de l'API
app.use('/api/auth',     authRoutes);
app.use('/api/sujets',   sujetsRoutes);
app.use('/api/sessions', sessionsRoutes);

// Servir le dossier client/ en fichiers statiques
// setHeaders force charset=utf-8 pour les JS (Express ne l'ajoute pas par défaut)
app.use(express.static(path.join(__dirname, '../client'), {
  setHeaders(res, filePath) {
    if (filePath.endsWith('.js')) {
      res.setHeader('Content-Type', 'text/javascript; charset=utf-8');
    } else if (filePath.endsWith('.css')) {
      res.setHeader('Content-Type', 'text/css; charset=utf-8');
    }
  },
}));

// Toute route non-API renvoie vers index.html (SPA)
app.get('*', (req, res) => {
  if (!req.path.startsWith('/api')) {
    res.sendFile(path.join(__dirname, '../client/index.html'));
  } else {
    res.status(404).json({ erreur: 'Route introuvable.' });
  }
});

// Initialiser la DB avant d'écouter les connexions
initialiserDB().then(() => {
  app.listen(PORT, () => {
    console.log(`Tribune démarré sur http://localhost:${PORT}`);
  });
}).catch(err => {
  console.error('Impossible de démarrer : DB inaccessible.', err.message);
  process.exit(1);
});
