/**
 * Module Rapport
 *
 * Calcule le score global (100 pts répartis sur 5 critères) et génère
 * les 3 conseils personnalisés. Affiche le rapport complet dans la vue.
 *
 * Barème expliqué (présentable au jury) :
 *   Débit          25 pts  (zone idéale 120-160 mots/min)
 *   Respect temps  20 pts  (écart relatif avec la durée cible)
 *   Tics           25 pts  (nombre d'occurrences totales)
 *   Vocabulaire    15 pts  (ratio mots uniques / mots totaux)
 *   Fluidité       15 pts  (nombre de pauses longues > 1 seconde)
 */

const Rapport = (() => {

  // ---- Calcul du score ------------------------------------------------

  function _scoreDebit(debitMoyen) {
    if (debitMoyen >= 120 && debitMoyen <= 160) return 25;
    if ((debitMoyen >= 100 && debitMoyen < 120) || (debitMoyen > 160 && debitMoyen <= 180)) return 18;
    if ((debitMoyen >= 80  && debitMoyen < 100) || (debitMoyen > 180 && debitMoyen <= 200)) return 10;
    return 4;
  }

  function _scoreTemps(dureeReelleSec, dureeCibleSec) {
    if (dureeCibleSec <= 0) return 20;
    const ecart = Math.abs(dureeReelleSec - dureeCibleSec) / dureeCibleSec * 100;
    if (ecart < 10)  return 20;
    if (ecart < 20)  return 15;
    if (ecart < 30)  return 8;
    return 2;
  }

  function _scoreTics(nbTics) {
    if (nbTics === 0) return 25;
    if (nbTics <= 2)  return 20;
    if (nbTics <= 5)  return 12;
    return 4;
  }

  function _scoreVocabulaire(nbMotsUniques, nbMotsTotal) {
    if (nbMotsTotal === 0) return 0;
    const ratio = (nbMotsUniques / nbMotsTotal) * 100;
    if (ratio > 65) return 15;
    if (ratio > 50) return 11;
    if (ratio > 35) return 6;
    return 2;
  }

  function _scoreFluidite(nbPausesLongues) {
    if (nbPausesLongues <= 1) return 15;
    if (nbPausesLongues <= 3) return 11;
    if (nbPausesLongues <= 6) return 6;
    return 2;
  }

  function calculerScore({ analyse, nbPausesLongues, dureeReelleSec, dureeCibleSec }) {
    const nbTics = analyse.tics ? analyse.tics.reduce((s, t) => s + t.nbOccurrences, 0) : 0;

    const scoreDebit      = _scoreDebit(analyse.debitMoyen);
    const scoreTemps      = _scoreTemps(dureeReelleSec, dureeCibleSec);
    const scoreTics       = _scoreTics(nbTics);
    const scoreVocab      = _scoreVocabulaire(analyse.nbMotsUniques, analyse.nbMotsTotal);
    const scoreFluidite   = _scoreFluidite(nbPausesLongues);
    const scoreGlobal     = scoreDebit + scoreTemps + scoreTics + scoreVocab + scoreFluidite;

    return {
      scoreGlobal, scoreDebit, scoreTemps, scoreTics,
      scoreVocabulaire: scoreVocab, scoreFluidite,
    };
  }

  // ---- Génération des conseils ----------------------------------------

  function genererConseils({ analyse, scores, nbPausesLongues, dureeReelleSec, dureeCibleSec }) {
    const conseils = [];
    const nbTics   = analyse.tics ? analyse.tics.reduce((s, t) => s + t.nbOccurrences, 0) : 0;
    const ticFreq  = analyse.nbMotsTotal > 0 ? analyse.tics : [];

    // Conseil 1 : critère le plus faible
    const criteres = [
      { nom: 'debit',      score: scores.scoreDebit,     max: 25 },
      { nom: 'temps',      score: scores.scoreTemps,     max: 20 },
      { nom: 'tics',       score: scores.scoreTics,      max: 25 },
      { nom: 'vocabulaire',score: scores.scoreVocabulaire,max: 15 },
      { nom: 'fluidite',   score: scores.scoreFluidite,  max: 15 },
    ];
    criteres.sort((a, b) => (a.score / a.max) - (b.score / b.max));

    for (const c of criteres) {
      if (conseils.length >= 3) break;
      let conseil = null;

      if (c.nom === 'debit') {
        if (analyse.debitMoyen < 120) {
          conseil = `Votre debit moyen est de ${analyse.debitMoyen} mots/min, en dessous de la zone ideale (120-160). Essayez de parler avec plus d'energie et d'engagement.`;
        } else if (analyse.debitMoyen > 160) {
          conseil = `Votre debit moyen est de ${analyse.debitMoyen} mots/min, au-dessus de la zone ideale (120-160). Ralentissez et articulez davantage pour que chaque mot porte.`;
        } else {
          conseil = `Votre debit est excellent (${analyse.debitMoyen} mots/min). Continuez a maintenir ce rythme naturel et varie.`;
        }
      } else if (c.nom === 'temps') {
        const ecart = Math.abs(dureeReelleSec - dureeCibleSec);
        const sens  = dureeReelleSec < dureeCibleSec ? 'trop courte' : 'trop longue';
        conseil = `Votre prise de parole etait ${sens} d'environ ${ecart} secondes par rapport a la cible. Travaillez la gestion du temps en vous chronometrant regulierement.`;
      } else if (c.nom === 'tics') {
        if (nbTics > 0 && ticFreq.length > 0) {
          const principal = ticFreq[0];
          conseil = `Tic de langage detecte : "${principal.expression}" est apparu ${principal.nbOccurrences} fois. Remplacez-le par une pause silencieuse intentionnelle.`;
        } else {
          conseil = `Aucun tic de langage detecte. Remarquable ! Maintenez cette vigilance a l'oral.`;
        }
      } else if (c.nom === 'vocabulaire') {
        const ratio = analyse.nbMotsTotal > 0
          ? Math.round(analyse.nbMotsUniques / analyse.nbMotsTotal * 100) : 0;
        conseil = `Richesse lexicale : ${ratio}% de mots uniques. Variez davantage vos connecteurs logiques et vos synonymes pour enrichir votre discours.`;
      } else if (c.nom === 'fluidite') {
        conseil = `${nbPausesLongues} pause${nbPausesLongues > 1 ? 's' : ''} longue${nbPausesLongues > 1 ? 's' : ''} detecee${nbPausesLongues > 1 ? 's' : ''} (> 1 seconde). Transformez ces blancs en pauses oratoires controlees : inspirez, reformulez, puis reprenez.`;
      }

      if (conseil) conseils.push(conseil);
    }

    // Toujours 3 conseils
    while (conseils.length < 3) {
      conseils.push('Continuez a vous entrainer regulierement pour ancrer de bonnes habitudes oratoires.');
    }

    return conseils.slice(0, 3);
  }

  // ---- Affichage du rapport -------------------------------------------

  let _graphiqueDebit = null;

  function afficher({ sessionId, sujetTitre, analyse, scores, conseils,
                       nbPausesCourtes, nbPausesLongues, dureeReelleSec, dureeCibleSec,
                       audioBlob, dateCreation }) {
    // Meta
    const dateStr = dateCreation
      ? new Date(dateCreation).toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' })
      : new Date().toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' });
    const metaEl = document.getElementById('rapport-meta');
    if (metaEl) {
      metaEl.textContent = `${dateStr} — ${_formaterTemps(dureeReelleSec)} / cible ${_formaterTemps(dureeCibleSec)}`;
    }

    // Score
    document.getElementById('score-valeur').textContent = scores.scoreGlobal;
    _remplirCritere('sb-debit',    'sv-debit',    scores.scoreDebit,       25);
    _remplirCritere('sb-temps',    'sv-temps',    scores.scoreTemps,       20);
    _remplirCritere('sb-tics',     'sv-tics',     scores.scoreTics,        25);
    _remplirCritere('sb-vocab',    'sv-vocab',    scores.scoreVocabulaire, 15);
    _remplirCritere('sb-fluidite', 'sv-fluidite', scores.scoreFluidite,    15);

    // Conseils
    const listeConseils = document.getElementById('liste-conseils');
    listeConseils.innerHTML = '';
    conseils.forEach(c => {
      const li  = document.createElement('li');
      li.className = 'conseil-item';
      const p   = document.createElement('p');
      p.textContent = c;
      li.appendChild(p);
      listeConseils.appendChild(li);
    });

    // Graphique débit
    _afficherGraphiqueDebit(analyse.debitParSegment || []);

    // Audio
    const lecteur = document.getElementById('lecteur-audio');
    if (audioBlob) {
      lecteur.src = URL.createObjectURL(audioBlob);
      lecteur.parentElement.classList.remove('hidden');
    } else if (sessionId) {
      lecteur.src = Api.urlAudio(sessionId);
    }

    // Transcription annotée
    _afficherTranscriptionAnnotee(analyse.transcription || '', analyse.tics || []);

    // Chiffres clés
    document.getElementById('ck-mots').textContent          = analyse.nbMotsTotal;
    document.getElementById('ck-uniques').textContent        = analyse.nbMotsUniques;
    document.getElementById('ck-pauses-longues').textContent = nbPausesLongues;
    document.getElementById('ck-tics').textContent           = (analyse.tics || []).reduce((s, t) => s + t.nbOccurrences, 0);
  }

  function _remplirCritere(idBarre, idVal, score, max) {
    const pct = Math.round((score / max) * 100);
    const barre = document.getElementById(idBarre);
    if (barre) barre.style.width = pct + '%';
    const val = document.getElementById(idVal);
    if (val)   val.textContent = `${score}/${max}`;
  }

  function _afficherGraphiqueDebit(debitParSegment) {
    const canvas = document.getElementById('graphique-debit');
    if (!canvas || !debitParSegment.length) return;

    if (_graphiqueDebit) {
      _graphiqueDebit.destroy();
      _graphiqueDebit = null;
    }

    _graphiqueDebit = new Chart(canvas, {
      type: 'line',
      data: {
        labels:   debitParSegment.map(d => d.label),
        datasets: [{
          label:           'Debit (mots/min)',
          data:            debitParSegment.map(d => d.debit),
          borderColor:     '#C8982A',
          backgroundColor: 'rgba(200,152,42,0.08)',
          borderWidth:     2,
          pointBackgroundColor: '#C8982A',
          pointRadius:     4,
          tension:         0.3,
          fill:            true,
        }],
      },
      options: {
        responsive:          true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          annotation: {
            annotations: {
              zoneIdeale: {
                type: 'box',
                yMin: 120, yMax: 160,
                backgroundColor: 'rgba(122,21,53,0.1)',
                borderColor: 'rgba(122,21,53,0.3)',
                borderWidth: 1,
                label: {
                  display: true,
                  content: 'Zone ideale',
                  color: '#A89880',
                  font: { size: 10 },
                },
              },
            },
          },
        },
        scales: {
          x: {
            ticks:  { color: '#A89880', font: { size: 11 } },
            grid:   { color: 'rgba(200,152,42,0.08)' },
          },
          y: {
            ticks:  { color: '#A89880', font: { size: 11 } },
            grid:   { color: 'rgba(200,152,42,0.08)' },
            suggestedMin: 50,
            suggestedMax: 220,
          },
        },
      },
    });
  }

  function _afficherTranscriptionAnnotee(transcription, tics) {
    const zone = document.getElementById('transcription-annotee');
    if (!zone) return;

    // Surligner les tics dans le texte (insensible à la casse)
    let texteHtml = transcription
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

    for (const tic of tics) {
      const motEschappe = tic.expression.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex       = new RegExp(`(${motEschappe})`, 'gi');
      texteHtml         = texteHtml.replace(regex, '<mark class="tic-surligne">$1</mark>');
    }

    zone.innerHTML = texteHtml;
  }

  function _formaterTemps(secondes) {
    const m = Math.floor(secondes / 60);
    const s = Math.floor(secondes % 60);
    return `${m}:${String(s).padStart(2, '0')}`;
  }

  return { calculerScore, genererConseils, afficher };

})();
