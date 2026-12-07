# Tribune - Coach d'éloquence

Projet de BTS SIO SLAM - Application web d'entraînement à la prise de parole en public.

---

## Objectif

Tribune permet de s'entraîner seul à l'éloquence : choisir un sujet, parler devant un micro, obtenir une analyse détaillée de sa prise de parole et suivre sa progression dans le temps.

---

## Fonctionnalités principales

- Inscription et connexion sécurisées (JWT, bcrypt)
- Banque de 30 sujets publics + ajout de sujets personnels
- Session d'entraînement avec chronomètre et temps de préparation
- Transcription en direct (Web Speech API, fr-FR, continu)
- Visualisation du niveau sonore en temps réel (Web Audio API)
- Enregistrement audio pour se réécouter (MediaRecorder)
- Détection des tics de langage dans la transcription
- Détection des pauses longues via l'analyse du signal audio
- Score global sur 100 avec 5 critères détaillés
- 3 conseils personnalisés générés à partir des résultats
- Graphique d'évolution du débit au cours de la session
- Historique des sessions avec graphique de progression
- Accès aux fichiers audio réservé à leur propriétaire

---

## Technologies

| Couche      | Technologie                    |
|-------------|-------------------------------|
| Front-end   | HTML5, CSS3, JavaScript ES6   |
| Graphiques  | Chart.js 4 (CDN)              |
| Vocal       | Web Speech API (Chrome/Edge)  |
| Audio       | Web Audio API, MediaRecorder  |
| Back-end    | Node.js 18+, Express 4        |
| Base        | MySQL 8 (Docker)              |
| Auth        | JWT (cookie httpOnly), bcrypt |
| Upload      | multer                        |

---

## Structure du projet

```
tribune/
├── client/               # Front-end (servi par Express)
│   ├── index.html
│   ├── css/style.css
│   └── js/
│       ├── app.js        # Point d'entrée, routing, coordination
│       ├── api.js        # Appels fetch vers l'API
│       ├── auth.js       # Connexion / inscription
│       ├── reconnaissance.js    # Web Speech API
│       ├── analyse-audio.js     # Niveau sonore, pauses, enregistrement
│       ├── analyse-texte.js     # Débit, tics, richesse vocabulaire
│       ├── rapport.js           # Score, conseils, affichage rapport
│       └── historique.js        # Liste sessions, graphique progression
├── server/
│   ├── app.js            # Point d'entrée Express
│   ├── config/
│   │   ├── db.js         # Pool MySQL
│   │   └── tics.config.js # Liste des tics détectés
│   ├── controllers/      # Logique métier
│   ├── middlewares/      # Auth JWT, upload multer
│   ├── models/           # Accès base de données
│   ├── routes/           # Définition des endpoints
│   └── scripts/
│       └── creer-demo.js # Crée le compte de démonstration
├── database/
│   ├── schema.sql        # Création des tables
│   └── seed.sql          # 30 sujets publics
├── uploads/              # Fichiers audio (gitignored)
├── docker-compose.yml
├── .env.example
└── package.json
```

---

## MCD (Modèle Conceptuel de Données)

```
UTILISATEUR (id, prenom, email, mdp_hash, created_at)
  |
  |--< SESSION (id, utilisateur_id, sujet_id, duree_cible_sec,
  |             duree_reelle_sec, transcription, chemin_audio, created_at)
  |      |
  |      |--1 ANALYSE (id, session_id, scores (5 champs), débits, mots, pauses, conseils)
  |      |
  |      |--< TIC_DETECTE (id, session_id, expression, nb_occurrences)
  |
  |--< SUJET (id, titre, theme, est_public, utilisateur_id)
```

---

## Routes de l'API

### Authentification

| Méthode | Route              | Description                         | Auth |
|---------|--------------------|-------------------------------------|------|
| POST    | /api/auth/inscription | Créer un compte                   | Non  |
| POST    | /api/auth/connexion   | Se connecter (JWT dans cookie)    | Non  |
| POST    | /api/auth/deconnexion | Supprimer le cookie JWT           | Non  |
| GET     | /api/auth/moi         | Données de l'utilisateur connecté | Oui  |

### Sujets

| Méthode | Route            | Description                   | Auth |
|---------|------------------|-------------------------------|------|
| GET     | /api/sujets      | Lister (filtrable par ?theme) | Oui  |
| POST    | /api/sujets      | Créer un sujet personnel      | Oui  |
| DELETE  | /api/sujets/:id  | Supprimer un sujet personnel  | Oui  |

### Sessions

| Méthode | Route                  | Description                              | Auth |
|---------|------------------------|------------------------------------------|------|
| GET     | /api/sessions          | Lister mes sessions                      | Oui  |
| POST    | /api/sessions          | Sauvegarder (FormData: audio + JSON)     | Oui  |
| GET     | /api/sessions/:id      | Lire une session complète                | Oui  |
| GET     | /api/sessions/:id/audio| Télécharger le fichier audio             | Oui  |
| DELETE  | /api/sessions/:id      | Supprimer une session et son audio       | Oui  |

---

## Mesures de sécurité

- **Injections SQL** : toutes les requêtes utilisent des paramètres préparés (`?`) avec mysql2.
- **XSS** : le JWT est dans un cookie `httpOnly` (inaccessible à JavaScript), `SameSite: strict`.
- **Mots de passe** : hachés avec bcrypt (10 tours), jamais stockés en clair.
- **Autorisation** : chaque route protégée vérifie que `utilisateur_id` correspond au token JWT. Un utilisateur ne peut pas lire ni supprimer les données d'un autre.
- **Upload** : multer vérifie le type MIME et limite la taille (MAX_AUDIO_SIZE_MB dans .env).
- **Brute force** : express-rate-limit sur la route de connexion (10 tentatives / 15 min / IP).
- **Validation serveur** : chaque controller valide les données reçues avant toute opération.

---

## Explication du score (100 points)

Le score est calculé côté client dans `rapport.js`, puis stocké en base.

| Critère              | Poids | Méthode de calcul                                             |
|----------------------|-------|---------------------------------------------------------------|
| Débit                | 25 pts| Zone idéale 120-160 mots/min ; pénalité croissante hors zone  |
| Respect du temps     | 20 pts| Écart relatif entre durée réelle et durée cible               |
| Tics de langage      | 25 pts| Nombre total d'occurrences de tics dans la transcription      |
| Richesse vocabulaire | 15 pts| Ratio mots uniques / mots totaux (hors mots vides)            |
| Fluidité             | 15 pts| Nombre de pauses longues (> 1 seconde) détectées par l'audio  |

Les 3 conseils sont générés en prenant les 3 critères les moins bien notés et en produisant un message personnalisé avec les valeurs réelles.

---

## Limites connues

**Suppression des "euh" par la reconnaissance vocale**

La Web Speech API filtre les hésitations ("euh", "hmm") avant de les transmettre. La transcription n'en contient donc pas. Pour compenser, `analyse-audio.js` surveille le signal sonore en continu : toute période de plus d'1 seconde où le volume reste sous le seuil est enregistrée comme une "pause longue", qui entre dans le calcul de fluidité. Ce n'est pas parfait (un silence intentionnel pénalise), mais c'est une approximation réaliste.

**Chrome et Edge uniquement**

La Web Speech API n'est pas implémentée dans Firefox ni Safari. L'application affiche un message clair si le navigateur est incompatible.

---

## Procédure d'installation

### Prérequis

- Docker Desktop installé et démarré
- Node.js 18+
- npm 9+

### Étapes

**1. Cloner ou décompresser le projet**

```bash
cd tribune
```

**2. Créer le fichier .env**

```bash
cp .env.example .env
# Modifier les valeurs si nécessaire (les valeurs par défaut fonctionnent en local)
```

**3. Démarrer MySQL avec Docker**

```bash
docker compose up -d
# Attendre ~15 secondes que MySQL soit prêt
```

**4. Installer les dépendances Node.js**

```bash
npm install
```

**5. Créer le compte de démonstration**

```bash
node server/scripts/creer-demo.js
# Identifiants : demo@tribune.fr / Demo1234!
```

**6. Lancer le serveur de développement**

```bash
npm run dev
```

**7. Ouvrir l'application**

Ouvrir **Google Chrome** ou **Microsoft Edge** et aller sur :
`http://localhost:3000`

---

## Pistes d'amélioration

- Analyse prosodique par IA (intonation, rythme, énergie vocale)
- Comparaison avec un discours de référence
- Mode entraînement guidé avec retour en temps réel
- Application mobile (Progressive Web App)
- Partage de sessions entre utilisateurs (coach / apprenant)
- Transcription améliorée via l'API Whisper d'OpenAI
