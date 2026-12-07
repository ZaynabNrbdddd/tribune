/**
 * Configuration de multer pour l'upload des fichiers audio.
 * Les fichiers sont stockés dans uploads/ avec un nom unique.
 * Seuls les fichiers audio sont acceptés, dans la limite de MAX_AUDIO_SIZE_MB.
 */

const multer = require('multer');
const path   = require('path');
const crypto = require('crypto');

const TYPES_AUTORISES = ['audio/webm', 'audio/ogg', 'audio/mp4', 'audio/mpeg', 'audio/wav'];

const stockage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, '../../uploads'));
  },
  filename: (req, file, cb) => {
    // Nom aléatoire pour éviter les collisions et les path traversal
    const nomAleatoire = crypto.randomBytes(16).toString('hex');
    const extension = path.extname(file.originalname) || '.webm';
    cb(null, `${nomAleatoire}${extension}`);
  },
});

const limiteOctets = (parseInt(process.env.MAX_AUDIO_SIZE_MB || '50', 10)) * 1024 * 1024;

const filtreType = (req, file, cb) => {
  if (TYPES_AUTORISES.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error(`Type de fichier non autorisé : ${file.mimetype}`), false);
  }
};

const upload = multer({
  storage: stockage,
  limits:  { fileSize: limiteOctets },
  fileFilter: filtreType,
});

module.exports = { upload };
