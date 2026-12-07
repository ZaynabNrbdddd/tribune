/**
 * Script de création du compte de démonstration.
 * Lance ce script UNE FOIS après le démarrage de Docker et npm install :
 *   node server/scripts/creer-demo.js
 *
 * Identifiants du compte démo : demo@tribune.fr / Demo1234!
 */

require('dotenv').config();
const bcrypt = require('bcrypt');
const mysql  = require('mysql2/promise');

async function creerDemo() {
  const connexion = await mysql.createConnection({
    host:                    process.env.DB_HOST     || 'localhost',
    port:                    process.env.DB_PORT     || 3306,
    user:                    process.env.DB_USER     || 'tribune_user',
    password:                process.env.DB_PASSWORD || 'tribune_pass',
    database:                process.env.DB_NAME     || 'tribune',
    allowPublicKeyRetrieval: true, // requis avec caching_sha2_password (MySQL 8) en local sans TLS
  });

  try {
    // Vérifier si le compte démo existe déjà
    const [rows] = await connexion.execute(
      'SELECT id FROM utilisateurs WHERE email = ?',
      ['demo@tribune.fr']
    );

    if (rows.length > 0) {
      console.log('Le compte démo existe déjà (demo@tribune.fr).');
      return;
    }

    // Créer le hash du mot de passe
    const hash = await bcrypt.hash('Demo1234!', 10);

    // Insérer l'utilisateur démo
    const [result] = await connexion.execute(
      'INSERT INTO utilisateurs (prenom, email, mdp_hash) VALUES (?, ?, ?)',
      ['Demo', 'demo@tribune.fr', hash]
    );
    const userId = result.insertId;

    // Récupérer deux sujets publics pour les sessions fictives
    const [sujets] = await connexion.execute(
      'SELECT id FROM sujets WHERE est_public = 1 LIMIT 2'
    );

    if (sujets.length >= 2) {
      // Session fictive 1 : score moyen
      const [s1] = await connexion.execute(
        `INSERT INTO sessions
           (utilisateur_id, sujet_id, duree_cible_sec, duree_reelle_sec, transcription, created_at)
         VALUES (?, ?, 180, 172,
           'La liberté est un concept fondamental qui interroge notre rapport au monde.
En philosophie, Sartre affirmait que nous sommes condamnés à être libres.
Cette idée peut sembler paradoxale. Comment peut-on être condamné à quelque chose
qui est généralement perçu comme positif ? En fait, cela signifie que nous ne
pouvons pas échapper au choix. Chaque inaction est elle-même une forme de choix.
La liberté implique donc la responsabilité. Je pense vraiment que la liberté
véritable ne peut exister sans la conscience de ses propres limites.',
           DATE_SUB(NOW(), INTERVAL 3 DAY))`,
        [userId, sujets[0].id]
      );
      await connexion.execute(
        `INSERT INTO analyses
           (session_id, score_global, score_debit, score_temps, score_tics,
            score_vocabulaire, score_fluidite, debit_moyen, debit_min, debit_max,
            debit_par_segment, nb_mots_total, nb_mots_uniques, nb_pauses_courtes,
            nb_pauses_longues, conseils)
         VALUES (?, 62, 18, 15, 12, 11, 6, 118, 85, 145,
           '[{"label":"0:00","debit":95},{"label":"0:15","debit":128},{"label":"0:30","debit":118},{"label":"0:45","debit":125},{"label":"1:00","debit":108}]',
           135, 72, 4, 5,
           '["Votre débit moyen de 118 mots/min est légèrement en dessous de la zone idéale (120-160). Essayez de parler avec un peu plus d''énergie.",
             "5 pauses longues détectées : certaines peuvent être des blancs non maîtrisés. Entraînez-vous à combler les silences par une reformulation plutôt qu''un arrêt complet.",
             "Bon vocabulaire (72 mots uniques sur 135). Continuez à enrichir votre registre de langue pour gagner des points en richesse lexicale."]')`,
        [s1.insertId]
      );
      await connexion.execute(
        `INSERT INTO tics_detectes (session_id, expression, nb_occurrences) VALUES
           (?, 'vraiment', 2), (?, 'en fait', 1)`,
        [s1.insertId, s1.insertId]
      );

      // Session fictive 2 : meilleur score
      const [s2] = await connexion.execute(
        `INSERT INTO sessions
           (utilisateur_id, sujet_id, duree_cible_sec, duree_reelle_sec, transcription, created_at)
         VALUES (?, ?, 180, 183,
           'Le silence peut être perçu comme une abdication, un renoncement à la parole.
Pourtant, dans certaines circonstances, choisir de se taire demande plus de courage
que de parler. Face à l''injustice, le silence délibéré peut être une forme de
résistance passive, un refus de cautionner ce que les mots sembleraient légitimer.
Les philosophes stoïciens valorisaient la maîtrise de la parole comme signe de sagesse.
Parler sans réfléchir, c''est souvent perdre du terrain. Le silence, lui, préserve
la puissance de ce qui sera dit. Il crée l''attente, l''espace de la réflexion.
Un orateur qui sait se taire au bon moment impressionne bien plus que celui
qui remplit chaque silence par crainte du vide.',
           DATE_SUB(NOW(), INTERVAL 1 DAY))`,
        [userId, sujets[1].id]
      );
      await connexion.execute(
        `INSERT INTO analyses
           (session_id, score_global, score_debit, score_temps, score_tics,
            score_vocabulaire, score_fluidite, debit_moyen, debit_min, debit_max,
            debit_par_segment, nb_mots_total, nb_mots_uniques, nb_pauses_courtes,
            nb_pauses_longues, conseils)
         VALUES (?, 78, 25, 20, 20, 11, 2, 148, 118, 172,
           '[{"label":"0:00","debit":125},{"label":"0:15","debit":155},{"label":"0:30","debit":148},{"label":"0:45","debit":162},{"label":"1:00","debit":140},{"label":"1:15","debit":148}]',
           157, 92, 6, 2,
           '["Excellent débit de 148 mots/min, bien dans la zone idéale. Maintenez ce rythme.",
             "2 pauses longues seulement : votre fluidité est bonne. Travaillez à transformer ces pauses en effets oratoires intentionnels.",
             "Votre richesse de vocabulaire est correcte (92 mots uniques). Pour progresser, variez davantage vos connecteurs logiques et vos figures de style."]')`,
        [s2.insertId]
      );
    }

    console.log('Compte démo créé avec succès.');
    console.log('  Email    : demo@tribune.fr');
    console.log('  Mot de passe : Demo1234!');
  } finally {
    await connexion.end();
  }
}

creerDemo().catch(err => {
  console.error('Erreur lors de la création du compte démo :', err.message);
  process.exit(1);
});
