/**
 * Module AnalyseAudio
 *
 * Rôles :
 * 1. Afficher le niveau sonore en direct (canvas).
 * 2. Enregistrer l'audio avec MediaRecorder (pour le replay).
 * 3. Détecter les pauses : silences > 300 ms (courtes) ou > 1 s (longues).
 *    Les pauses longues correspondent souvent à des "euh" ou des blancs non maîtrisés
 *    que la reconnaissance vocale supprime de la transcription.
 */

const AnalyseAudio = (() => {

  // État interne du module
  let _contexteAudio = null;
  let _analyseur     = null;
  let _mediaRecorder = null;
  let _chunks        = [];
  let _pauses        = [];          // [{debut, fin, duree, type: 'courte'|'longue'}]
  let _pauseEnCours  = null;        // {debut: timestamp}
  let _intervalPause = null;
  let _intervalVisu  = null;
  let _actif         = false;
  let _streamAudio   = null;

  const SEUIL_SILENCE    = 12;      // amplitude 0-255 en dessous de laquelle on est "silencieux"
  const SEUIL_PAUSE_COURT = 300;    // ms : pause courte (respiration, effet)
  const SEUIL_PAUSE_LONGUE = 1000;  // ms : pause longue (blanc, hésitation)

  async function initialiser() {
    // Demande l'accès au microphone
    _streamAudio = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });

    _contexteAudio = new (window.AudioContext || window.webkitAudioContext)();
    const source = _contexteAudio.createMediaStreamSource(_streamAudio);

    _analyseur = _contexteAudio.createAnalyser();
    _analyseur.fftSize = 256;
    source.connect(_analyseur);

    // Préparer l'enregistrement
    _chunks = [];
    const optionsRecorder = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
      ? { mimeType: 'audio/webm;codecs=opus' }
      : {};
    _mediaRecorder = new MediaRecorder(_streamAudio, optionsRecorder);
    _mediaRecorder.ondataavailable = (e) => {
      if (e.data.size > 0) _chunks.push(e.data);
    };

    _pauses    = [];
    _pauseEnCours = null;
    _actif     = true;

    return _streamAudio;
  }

  function demarrerEnregistrement() {
    if (_mediaRecorder && _mediaRecorder.state === 'inactive') {
      _mediaRecorder.start(500); // recueillir des chunks toutes les 500 ms
    }
  }

  // Renvoie une Promise<Blob> quand l'enregistrement est finalisé
  function arreterEnregistrement() {
    return new Promise((resoudre) => {
      if (!_mediaRecorder || _mediaRecorder.state === 'inactive') {
        resoudre(null);
        return;
      }
      _mediaRecorder.onstop = () => {
        const blob = new Blob(_chunks, { type: _mediaRecorder.mimeType || 'audio/webm' });
        resoudre(blob);
      };
      _mediaRecorder.stop();
    });
  }

  // Lance la visualisation du niveau sonore sur le canvas
  function demarrerVisualisationNiveau() {
    const canvas  = document.getElementById('canvas-niveau');
    if (!canvas) return;
    const ctx     = canvas.getContext('2d');
    const buffer  = new Uint8Array(_analyseur.frequencyBinCount);

    function dessiner() {
      if (!_actif) return;
      _intervalVisu = requestAnimationFrame(dessiner);

      _analyseur.getByteFrequencyData(buffer);

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Fond transparent
      const nbBarres = 40;
      const largeur  = canvas.width / nbBarres;

      for (let i = 0; i < nbBarres; i++) {
        // Prendre une tranche du spectre
        const index    = Math.floor((i / nbBarres) * buffer.length);
        const valeur   = buffer[index] / 255;
        const hauteur  = valeur * canvas.height;
        const teinte   = valeur > 0.6 ? '#9B1D42' : '#C8982A';

        ctx.fillStyle = teinte;
        ctx.fillRect(
          i * largeur + 1,
          canvas.height - hauteur,
          largeur - 2,
          hauteur
        );
      }
    }

    dessiner();
  }

  // Lance la détection des pauses (vérifie le niveau toutes les 100 ms)
  function demarrerDetectionPauses() {
    const buffer = new Uint8Array(_analyseur.frequencyBinCount);

    _intervalPause = setInterval(() => {
      if (!_actif) return;

      _analyseur.getByteFrequencyData(buffer);
      // Calculer la moyenne du volume
      const somme  = buffer.reduce((acc, v) => acc + v, 0);
      const moyenne = somme / buffer.length;

      const maintenant = Date.now();

      if (moyenne < SEUIL_SILENCE) {
        // Début ou continuation d'un silence
        if (!_pauseEnCours) {
          _pauseEnCours = { debut: maintenant };
        }
      } else {
        // Fin d'un silence
        if (_pauseEnCours) {
          const duree = maintenant - _pauseEnCours.debut;
          if (duree >= SEUIL_PAUSE_COURT) {
            _pauses.push({
              debut:  _pauseEnCours.debut,
              fin:    maintenant,
              duree,
              type:   duree >= SEUIL_PAUSE_LONGUE ? 'longue' : 'courte',
            });
          }
          _pauseEnCours = null;
        }
      }
    }, 100);
  }

  function arreterDetectionPauses() {
    clearInterval(_intervalPause);
    // Clore une pause en cours si nécessaire
    if (_pauseEnCours) {
      const duree = Date.now() - _pauseEnCours.debut;
      if (duree >= SEUIL_PAUSE_COURT) {
        _pauses.push({
          debut: _pauseEnCours.debut,
          fin:   Date.now(),
          duree,
          type:  duree >= SEUIL_PAUSE_LONGUE ? 'longue' : 'courte',
        });
      }
      _pauseEnCours = null;
    }
  }

  function arreterTout() {
    _actif = false;
    arreterDetectionPauses();
    cancelAnimationFrame(_intervalVisu);
    if (_contexteAudio) _contexteAudio.close();
    if (_streamAudio) _streamAudio.getTracks().forEach(t => t.stop());
  }

  function getPauses()     { return _pauses; }
  function getNbPausesCourtes() { return _pauses.filter(p => p.type === 'courte').length; }
  function getNbPausesLongues() { return _pauses.filter(p => p.type === 'longue').length; }

  return {
    initialiser,
    demarrerEnregistrement,
    arreterEnregistrement,
    demarrerVisualisationNiveau,
    demarrerDetectionPauses,
    arreterDetectionPauses,
    arreterTout,
    getPauses,
    getNbPausesCourtes,
    getNbPausesLongues,
  };

})();
