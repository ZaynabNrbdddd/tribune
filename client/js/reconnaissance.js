/**
 * Module Reconnaissance
 *
 * Encapsule l'API Web SpeechRecognition (Chrome/Edge uniquement).
 * - Mode continu avec résultats intermédiaires pour affichage en direct.
 * - Relance automatique si la reconnaissance s'arrête toute seule pendant une session.
 * - Accumule la transcription finale et les segments horodatés (pour le calcul du débit).
 */

const Reconnaissance = (() => {

  let _recognition        = null;
  let _actif              = false;
  let _transcriptionFinale = '';
  let _segments           = [];    // [{texte, timestamp, nbMots}]
  let _cbSegment          = null;  // callback(transcriptionFinale, segments)
  let _cbInterim          = null;  // callback(texteInterim)
  let _delaiRelance       = null;

  // Vérifie si le navigateur supporte SpeechRecognition
  function estSupporte() {
    return !!(window.SpeechRecognition || window.webkitSpeechRecognition);
  }

  function _compterMots(texte) {
    return texte.trim().split(/\s+/).filter(m => m.length > 0).length;
  }

  function _creerReconnaissance() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    const r  = new SR();
    r.lang           = 'fr-FR';
    r.continuous     = true;    // ne s'arrête pas après chaque phrase
    r.interimResults = true;    // résultats provisoires en cours de dictée
    r.maxAlternatives = 1;

    r.onresult = (e) => {
      let interim = '';

      for (let i = e.resultIndex; i < e.results.length; i++) {
        const segment = e.results[i];
        if (segment.isFinal) {
          // Résultat définitif : on l'ajoute à la transcription
          const texte = segment[0].transcript.trim();
          if (texte.length > 0) {
            _transcriptionFinale += texte + ' ';
            _segments.push({
              texte,
              timestamp: Date.now(),
              nbMots: _compterMots(texte),
            });
          }
          if (_cbSegment) _cbSegment(_transcriptionFinale.trim(), _segments);
        } else {
          // Résultat provisoire : juste pour l'affichage temps réel
          interim += segment[0].transcript;
        }
      }
      if (_cbInterim) _cbInterim(interim);
    };

    r.onerror = (e) => {
      // Ignorer les erreurs "no-speech" (silence) et "aborted" (arrêt intentionnel)
      if (e.error === 'aborted' || e.error === 'no-speech') return;
      console.warn('[Reconnaissance] Erreur :', e.error);
    };

    // Si la reconnaissance s'arrête toute seule (timeout navigateur), on relance
    r.onend = () => {
      if (_actif) {
        // Délai court pour éviter une boucle trop rapide
        _delaiRelance = setTimeout(() => {
          if (_actif) {
            try { r.start(); } catch {}
          }
        }, 200);
      }
    };

    return r;
  }

  function demarrer(onSegment, onInterim) {
    if (!estSupporte()) throw new Error('SpeechRecognition non supporté.');

    _transcriptionFinale = '';
    _segments            = [];
    _cbSegment           = onSegment;
    _cbInterim           = onInterim;
    _actif               = true;

    _recognition = _creerReconnaissance();
    _recognition.start();
  }

  function arreter() {
    _actif = false;
    clearTimeout(_delaiRelance);
    if (_recognition) {
      _recognition.onend = null; // désactiver la relance auto
      try { _recognition.stop(); } catch {}
    }
  }

  function getTranscription() { return _transcriptionFinale.trim(); }
  function getSegments()      { return _segments; }

  return { estSupporte, demarrer, arreter, getTranscription, getSegments };

})();
