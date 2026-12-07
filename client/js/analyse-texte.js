/**
 * Module AnalyseTexte
 *
 * Analyse la transcription brute pour en extraire :
 * - le débit (mots/min) moyen et son évolution au fil du temps
 * - les tics de langage et leur fréquence
 * - la richesse du vocabulaire (mots uniques / mots totaux)
 *
 * Les "euh" sont rarement transcrits par l'API SpeechRecognition.
 * On les approche via les pauses longues détectées par AnalyseAudio.
 */

const AnalyseTexte = (() => {

  // Mots vides exclus du calcul de richesse vocabulaire
  const MOTS_VIDES = new Set([
    'le','la','les','un','une','des','de','du','et','en','à','au','aux',
    'je','tu','il','elle','nous','vous','ils','elles','me','te','se',
    'mon','ton','son','ma','ta','sa','notre','votre','leur','mes','tes','ses','nos','vos','leurs',
    'que','qui','quoi','dont','où','ce','cet','cette','ces',
    'est','sont','était','ont','a','ai','as','avait','être',
    'sur','sous','dans','par','pour','avec','sans','entre','vers',
    'mais','ou','donc','or','ni','car',
    'plus','très','bien','tout','tous','toute','toutes',
    'pas','ne','plus','jamais','rien','personne',
  ]);

  // Liste des tics (dupliquée ici pour le front — la liste serveur est dans tics.config.js)
  const TICS = [
    'du coup','en fait','genre','bah','tu vois','vous voyez',
    'donc donc','franchement','clairement','typiquement','basiquement',
    'carrément','au final','en gros','ouais','ben','hein',
    'voilà voilà','je veux dire','quelque part',
    'à un moment donné','par rapport à','au niveau de',
    "c'est-à-dire que",'effectivement',
  ];

  function _normaliser(texte) {
    return texte.toLowerCase()
      .normalize('NFD').replace(/[̀-ͯ]/g, '')  // supprimer les accents
      .replace(/['']/g, "'");
  }

  function _compterMots(texte) {
    return texte.trim().split(/\s+/).filter(m => m.length > 0).length;
  }

  // Renvoie le tableau des mots non vides d'un texte
  function _extraireMots(texte) {
    return _normaliser(texte)
      .split(/[\s,.!?;:'"()\-]+/)
      .filter(m => m.length > 2 && !MOTS_VIDES.has(m));
  }

  // Détecte les tics dans la transcription
  function _detecterTics(transcription) {
    const texteNorm = _normaliser(transcription);
    const resultats = [];

    for (const tic of TICS) {
      const ticNorm = _normaliser(tic);
      let count = 0;
      let pos = 0;
      while ((pos = texteNorm.indexOf(ticNorm, pos)) !== -1) {
        count++;
        pos += ticNorm.length;
      }
      if (count > 0) {
        resultats.push({ expression: tic, nbOccurrences: count });
      }
    }

    // Trier par fréquence décroissante
    resultats.sort((a, b) => b.nbOccurrences - a.nbOccurrences);
    return resultats;
  }

  // Calcule le débit par tranche de 15 secondes à partir des segments horodatés
  // segments : [{texte, timestamp, nbMots}], heureDebut : timestamp du début de session
  function _calculerDebitParSegment(segments, heureDebut) {
    if (!segments || segments.length === 0) return [];

    const INTERVALLE_MS = 15000;
    const intervalles   = [];
    let motsDansIntervalle = 0;
    let finIntervalle   = heureDebut + INTERVALLE_MS;
    let numero          = 1;

    for (const seg of segments) {
      // Avancer les intervalles jusqu'à l'instant du segment
      while (seg.timestamp > finIntervalle) {
        const debitIntervalle = Math.round(motsDansIntervalle * (60000 / INTERVALLE_MS));
        intervalles.push({
          label: _formaterTemps((numero - 1) * INTERVALLE_MS / 1000),
          debit: debitIntervalle,
        });
        motsDansIntervalle = 0;
        finIntervalle += INTERVALLE_MS;
        numero++;
      }
      motsDansIntervalle += seg.nbMots;
    }
    // Dernière tranche (potentiellement incomplète)
    if (motsDansIntervalle > 0) {
      const tempsRestant = Math.max(1, (segments[segments.length - 1].timestamp - (finIntervalle - INTERVALLE_MS)) / 1000);
      const debit = Math.round(motsDansIntervalle / tempsRestant * 60);
      intervalles.push({
        label: _formaterTemps((numero - 1) * INTERVALLE_MS / 1000),
        debit,
      });
    }

    return intervalles;
  }

  function _formaterTemps(secondes) {
    const m = Math.floor(secondes / 60);
    const s = Math.floor(secondes % 60);
    return `${m}:${String(s).padStart(2, '0')}`;
  }

  // Fonction principale d'analyse
  function analyser({ transcription, dureeReelleSec, segments, heureDebut }) {
    if (!transcription || transcription.trim().length === 0) {
      return _resultatVide();
    }

    const nbMotsTotal   = _compterMots(transcription);
    const motsFiltres   = _extraireMots(transcription);
    const nbMotsUniques = new Set(motsFiltres).size;
    const debitMoyen    = dureeReelleSec > 0
      ? Math.round(nbMotsTotal / (dureeReelleSec / 60))
      : 0;

    const debitParSegment = _calculerDebitParSegment(segments || [], heureDebut || Date.now());
    const debits = debitParSegment.map(d => d.debit).filter(d => d > 0);
    const debitMin = debits.length ? Math.min(...debits) : debitMoyen;
    const debitMax = debits.length ? Math.max(...debits) : debitMoyen;

    const tics = _detecterTics(transcription);

    return {
      nbMotsTotal,
      nbMotsUniques,
      debitMoyen,
      debitMin,
      debitMax,
      debitParSegment,
      tics,
    };
  }

  function _resultatVide() {
    return {
      nbMotsTotal:     0,
      nbMotsUniques:   0,
      debitMoyen:      0,
      debitMin:        0,
      debitMax:        0,
      debitParSegment: [],
      tics:            [],
    };
  }

  return { analyser };

})();
