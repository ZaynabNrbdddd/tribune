const express           = require('express');
const SujetsController  = require('../controllers/sujets.controller');
const { authentifier }  = require('../middlewares/auth.middleware');

const router = express.Router();

// Toutes les routes sujets nécessitent d'être authentifié
router.use(authentifier);

router.get('/',         SujetsController.lister);
router.post('/',        SujetsController.creer);
router.delete('/:id',   SujetsController.supprimer);

module.exports = router;
