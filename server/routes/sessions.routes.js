const express              = require('express');
const SessionsController   = require('../controllers/sessions.controller');
const { authentifier }     = require('../middlewares/auth.middleware');
const { upload }           = require('../middlewares/upload.middleware');

const router = express.Router();

router.use(authentifier);

router.get('/',          SessionsController.lister);
router.get('/:id',       SessionsController.lireUne);
router.get('/:id/audio', SessionsController.audio);
router.post('/',         upload.single('audio'), SessionsController.creer);
router.delete('/:id',    SessionsController.supprimer);

module.exports = router;
