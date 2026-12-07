/**
 * Connexion à la base de données MySQL via un pool de connexions.
 * Le pool réutilise les connexions ouvertes plutôt que d'en créer une nouvelle
 * à chaque requête, ce qui améliore les performances.
 *
 * Supporte deux modes :
 * - Variable MYSQL_URL (fournie par Railway) : connexion via URL complète
 * - Variables séparées DB_HOST/PORT/NAME/USER/PASSWORD : mode local / Docker
 */

const mysql = require('mysql2/promise');

const pool = process.env.MYSQL_URL
  ? mysql.createPool({
      uri:                     process.env.MYSQL_URL,
      waitForConnections:      true,
      connectionLimit:         10,
      queueLimit:              0,
      charset:                 'utf8mb4',
      allowPublicKeyRetrieval: true,
      enableKeepAlive:         true,
      keepAliveInitialDelay:   10000,
    })
  : mysql.createPool({
      host:                    process.env.DB_HOST     || 'localhost',
      port:                    parseInt(process.env.DB_PORT || '3306', 10),
      user:                    process.env.DB_USER     || 'tribune_user',
      password:                process.env.DB_PASSWORD || 'tribune_pass',
      database:                process.env.DB_NAME     || 'tribune',
      waitForConnections:      true,
      connectionLimit:         10,
      queueLimit:              0,
      charset:                 'utf8mb4',
      allowPublicKeyRetrieval: true, // requis avec caching_sha2_password (MySQL 8) en local sans TLS
      enableKeepAlive:         true,
      keepAliveInitialDelay:   10000,
    });

module.exports = pool;
