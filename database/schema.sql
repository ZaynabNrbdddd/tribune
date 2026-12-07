-- Tribune - SchÃ©ma de la base de donnÃ©es
-- CrÃ©ation des tables dans l'ordre des dÃ©pendances

CREATE DATABASE IF NOT EXISTS tribune
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE tribune;

-- Table des utilisateurs
CREATE TABLE IF NOT EXISTS utilisateurs (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  prenom        VARCHAR(80)  NOT NULL,
  email         VARCHAR(255) NOT NULL UNIQUE,
  mdp_hash      VARCHAR(255) NOT NULL,
  created_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Table des sujets (publics et personnels)
-- utilisateur_id NULL = sujet public de la banque
CREATE TABLE IF NOT EXISTS sujets (
  id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  titre           TEXT         NOT NULL,
  theme           VARCHAR(50)  NOT NULL DEFAULT 'philosophie',
  est_public      TINYINT(1)   NOT NULL DEFAULT 0,
  utilisateur_id  INT UNSIGNED NULL,
  created_at      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (utilisateur_id) REFERENCES utilisateurs(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Table des sessions d'entraÃ®nement
CREATE TABLE IF NOT EXISTS sessions (
  id                INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  utilisateur_id    INT UNSIGNED NOT NULL,
  sujet_id          INT UNSIGNED NULL,          -- NULL si aucun sujet choisi
  duree_cible_sec   INT UNSIGNED NOT NULL,
  duree_reelle_sec  INT UNSIGNED NOT NULL,
  transcription     LONGTEXT     NOT NULL,
  chemin_audio      VARCHAR(500) NULL,           -- chemin relatif dans uploads/
  created_at        DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (utilisateur_id) REFERENCES utilisateurs(id) ON DELETE CASCADE,
  FOREIGN KEY (sujet_id)       REFERENCES sujets(id)       ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Table des rÃ©sultats d'analyse (1-1 avec sessions)
CREATE TABLE IF NOT EXISTS analyses (
  id                   INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  session_id           INT UNSIGNED NOT NULL UNIQUE,
  score_global         TINYINT UNSIGNED NOT NULL DEFAULT 0,
  score_debit          TINYINT UNSIGNED NOT NULL DEFAULT 0,
  score_temps          TINYINT UNSIGNED NOT NULL DEFAULT 0,
  score_tics           TINYINT UNSIGNED NOT NULL DEFAULT 0,
  score_vocabulaire    TINYINT UNSIGNED NOT NULL DEFAULT 0,
  score_fluidite       TINYINT UNSIGNED NOT NULL DEFAULT 0,
  debit_moyen          FLOAT UNSIGNED   NOT NULL DEFAULT 0,  -- mots/min
  debit_min            FLOAT UNSIGNED   NOT NULL DEFAULT 0,
  debit_max            FLOAT UNSIGNED   NOT NULL DEFAULT 0,
  debit_par_segment    JSON             NULL,                -- [{label, debit}]
  nb_mots_total        INT UNSIGNED     NOT NULL DEFAULT 0,
  nb_mots_uniques      INT UNSIGNED     NOT NULL DEFAULT 0,
  nb_pauses_courtes    INT UNSIGNED     NOT NULL DEFAULT 0,
  nb_pauses_longues    INT UNSIGNED     NOT NULL DEFAULT 0,
  conseils             JSON             NOT NULL,            -- tableau de 3 chaÃ®nes
  FOREIGN KEY (session_id) REFERENCES sessions(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Table des tics de langage dÃ©tectÃ©s par session
CREATE TABLE IF NOT EXISTS tics_detectes (
  id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  session_id      INT UNSIGNED  NOT NULL,
  expression      VARCHAR(100)  NOT NULL,
  nb_occurrences  INT UNSIGNED  NOT NULL DEFAULT 1,
  FOREIGN KEY (session_id) REFERENCES sessions(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
