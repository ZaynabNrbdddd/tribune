/**
 * app.js - Point d'entrée de l'application Tribune.
 *
 * Rôles :
 * - Vérifier la compatibilité du navigateur.
 * - Vérifier si l'utilisateur est connecté.
 * - Gérer la navigation entre les vues (SPA monopage).
 * - Coordonner les modules lors d'une session (préparation, enregistrement, analyse, rapport).
 */

(function () {

  // ---- État global de l'application ----
  const etat = {
    sujetsDisponibles: [],
    sujetChoisi:       null,
    dureeCibleSec:     180,
    tempsPreparationSec: 0,

    // État de la session en cours
    heureDebutSession: null,
    chronoInterval:    null,
    prepInterval:      null,
    audioBlob:         null,
    derniereAnalyse:   null,
    derniersScores:    null,
    derniersConseils:  null,
  };

  // ---- Utilitaires ----

  function formaterTemps(secondes) {
    const m = Math.floor(secondes / 60);
    const s = Math.floor(secondes % 60);
    return `${m}:${String(s).padStart(2, '0')}`;
  }

  // Affiche une vue, cache toutes les autres
  function naviguerVers(nomVue) {
    document.querySelectorAll('.vue').forEach(v => v.classList.add('hidden'));
    const vue = document.getElementById(`vue-${nomVue}`);
    if (vue) vue.classList.remove('hidden');

    // Mettre à jour l'état actif dans la nav
    document.querySelectorAll('.nav__lien').forEach(l => {
      l.classList.toggle('nav__lien--actif', l.dataset.vue === nomVue);
    });

    // Chargements spécifiques par vue
    if (nomVue === 'historique') {
      Historique.charger().then(() => Historique.afficher());
    }
    if (nomVue === 'sujets') {
      chargerSujets();
    }
    if (nomVue === 'accueil') {
      afficherDerniereSession();
    }
  }

  function afficherNav(utilisateur) {
    const nav = document.getElementById('nav-principale');
    nav.classList.remove('hidden');
    document.getElementById('nav-prenom').textContent = utilisateur.prenom;
    document.getElementById('accueil-prenom').textContent = utilisateur.prenom;
  }

  // ---- Vérification du navigateur ----

  function verifierNavigateur() {
    const compatible = !!(window.SpeechRecognition || window.webkitSpeechRecognition);
    if (!compatible) {
      document.getElementById('alerte-navigateur').classList.remove('hidden');
    }
  }

  // ---- Connexion / Déconnexion ----

  document.addEventListener('tribune:connexion', async (e) => {
    afficherNav(e.detail);
    naviguerVers('accueil');
  });

  document.getElementById('btn-deconnexion').addEventListener('click', async () => {
    try { await Api.deconnexion(); } catch {}
    naviguerVers('auth');
    document.getElementById('nav-principale').classList.add('hidden');
  });

  // ---- Navigation principale ----

  document.querySelectorAll('.nav__lien').forEach(btn => {
    btn.addEventListener('click', () => naviguerVers(btn.dataset.vue));
  });
  document.getElementById('nav-accueil-lien').addEventListener('click', (e) => {
    e.preventDefault();
    naviguerVers('accueil');
  });

  // Boutons accueil
  document.getElementById('btn-nouvelle-session').addEventListener('click', () => ouvrirPreparation());
  document.getElementById('btn-aller-sujets').addEventListener('click',    () => naviguerVers('sujets'));
  document.getElementById('btn-aller-historique').addEventListener('click', () => naviguerVers('historique'));

  // Boutons rapport
  document.getElementById('btn-nouvelle-session-rapport').addEventListener('click', () => ouvrirPreparation());
  document.getElementById('btn-voir-historique').addEventListener('click',          () => naviguerVers('historique'));

  // Ouvrir une session depuis l'historique
  document.addEventListener('tribune:ouvrir-session', async (e) => {
    try {
      const { session } = await Api.getSession(e.detail.sessionId);
      if (!session || !session.analyse) return;
      const a = session.analyse;
      Rapport.afficher({
        sessionId:        session.id,
        sujetTitre:       session.sujet_titre,
        analyse: {
          ...a,
          transcription:  session.transcription,
          debitParSegment: a.debit_par_segment || [],
          nbMotsTotal:    a.nb_mots_total,
          nbMotsUniques:  a.nb_mots_uniques,
          debitMoyen:     a.debit_moyen,
          tics:           session.tics || [],
        },
        scores: {
          scoreGlobal:      a.score_global,
          scoreDebit:       a.score_debit,
          scoreTemps:       a.score_temps,
          scoreTics:        a.score_tics,
          scoreVocabulaire: a.score_vocabulaire,
          scoreFluidite:    a.score_fluidite,
        },
        conseils:         a.conseils || [],
        nbPausesCourtes:  a.nb_pauses_courtes,
        nbPausesLongues:  a.nb_pauses_longues,
        dureeReelleSec:   session.duree_reelle_sec,
        dureeCibleSec:    session.duree_cible_sec,
        audioBlob:        null,
        dateCreation:     session.created_at,
      });
      naviguerVers('rapport');
    } catch (err) {
      console.error('[App] Impossible d\'ouvrir la session :', err.message);
    }
  });

  // ---- Accueil : dernière session ----

  async function afficherDerniereSession() {
    const zone = document.getElementById('zone-derniere-session');
    try {
      const { sessions } = await Api.getSessions();
      if (!sessions || sessions.length === 0) { zone.classList.add('hidden'); return; }
      const s = sessions[0];
      zone.classList.remove('hidden');
      const resume = document.getElementById('resume-derniere-session');
      const dateStr = new Date(s.created_at).toLocaleDateString('fr-FR', {
        day: '2-digit', month: 'long', year: 'numeric',
      });
      resume.innerHTML = `
        <div class="session-carte" style="cursor:pointer" tabindex="0">
          <div class="session-carte__info">
            <p class="session-carte__sujet">${s.sujet_titre || 'Sans sujet'}</p>
            <p class="session-carte__meta">${dateStr} &mdash; ${formaterTemps(s.duree_reelle_sec)}</p>
          </div>
          <div class="session-carte__score">${s.score_global !== null ? s.score_global : '--'}</div>
        </div>
      `;
      resume.querySelector('.session-carte').addEventListener('click', () => {
        document.dispatchEvent(new CustomEvent('tribune:ouvrir-session', { detail: { sessionId: s.id } }));
      });
    } catch {
      zone.classList.add('hidden');
    }
  }

  // ---- Banque de sujets ----

  async function chargerSujets(theme = '') {
    try {
      const { sujets } = await Api.getSujets(theme);
      etat.sujetsDisponibles = sujets;
      afficherListeSujets(sujets);
    } catch (err) {
      console.error('[App] Sujets :', err.message);
    }
  }

  function afficherListeSujets(sujets) {
    const liste = document.getElementById('liste-sujets');
    liste.innerHTML = '';
    for (const s of sujets) {
      const item   = document.createElement('div');
      item.className = 'sujet-item';
      item.role      = 'listitem';

      const badge = s.est_public
        ? `<span class="sujet-item__badge">${s.theme}</span>`
        : `<span class="sujet-item__badge sujet-item__badge--personnel">Personnel</span>`;

      const supprimerBtn = !s.est_public
        ? `<button class="btn-icone btn-supprimer-sujet" aria-label="Supprimer ce sujet" data-id="${s.id}">
             <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
               <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
             </svg>
           </button>`
        : '';

      item.innerHTML = `
        <span class="sujet-item__texte" tabindex="0" role="button" aria-label="Choisir ce sujet">${s.titre}</span>
        <div class="sujet-item__actions">
          ${badge}
          <button class="btn-secondaire btn-choisir-sujet" data-id="${s.id}" style="padding:0.3rem 0.75rem;font-size:0.75rem">
            Choisir
          </button>
          ${supprimerBtn}
        </div>
      `;

      item.querySelector('.btn-choisir-sujet').addEventListener('click', () => {
        choisirSujet(s);
      });
      item.querySelector('.sujet-item__texte').addEventListener('click', () => {
        choisirSujet(s);
      });

      if (supprimerBtn) {
        item.querySelector('.btn-supprimer-sujet').addEventListener('click', async () => {
          if (!confirm('Supprimer ce sujet ?')) return;
          try {
            await Api.supprimerSujet(s.id);
            await chargerSujets(document.querySelector('.filtre-theme--actif')?.dataset.theme || '');
          } catch (err) { alert(err.message); }
        });
      }

      liste.appendChild(item);
    }
  }

  // Filtres par thème
  document.querySelectorAll('.filtre-theme').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.filtre-theme').forEach(b => b.classList.remove('filtre-theme--actif'));
      btn.classList.add('filtre-theme--actif');
      chargerSujets(btn.dataset.theme);
    });
  });

  // Tirage aléatoire
  document.getElementById('btn-tirage-aleatoire').addEventListener('click', () => {
    if (!etat.sujetsDisponibles.length) return;
    const index  = Math.floor(Math.random() * etat.sujetsDisponibles.length);
    choisirSujet(etat.sujetsDisponibles[index]);
  });

  // Ajout d'un sujet personnel
  document.getElementById('form-nouveau-sujet').addEventListener('submit', async (e) => {
    e.preventDefault();
    const titre = document.getElementById('ns-titre').value.trim();
    const theme = document.getElementById('ns-theme').value;
    const msg   = document.getElementById('msg-sujet');
    try {
      await Api.ajouterSujet(titre, theme);
      document.getElementById('ns-titre').value = '';
      msg.textContent = 'Sujet ajoute.';
      msg.classList.remove('hidden');
      setTimeout(() => msg.classList.add('hidden'), 2000);
      await chargerSujets(document.querySelector('.filtre-theme--actif')?.dataset.theme || '');
    } catch (err) {
      msg.textContent = err.message;
      msg.classList.remove('hidden');
    }
  });

  // ---- Préparation ----

  function choisirSujet(sujet) {
    etat.sujetChoisi = sujet;
    ouvrirPreparation();
  }

  function ouvrirPreparation() {
    if (etat.sujetChoisi) {
      document.getElementById('texte-sujet-choisi').textContent = etat.sujetChoisi.titre;
      document.getElementById('zone-sujet-choisi').classList.remove('hidden');
    } else {
      document.getElementById('texte-sujet-choisi').textContent = 'Aucun sujet choisi';
    }
    naviguerVers('preparation');
  }

  document.getElementById('btn-changer-sujet').addEventListener('click', () => naviguerVers('sujets'));

  // Sélection de la durée cible
  document.querySelectorAll('.choix-btn[data-duree]').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.choix-btn[data-duree]').forEach(b => b.classList.remove('choix-btn--actif'));
      btn.classList.add('choix-btn--actif');
      document.getElementById('duree-perso').value = '';
      etat.dureeCibleSec = parseInt(btn.dataset.duree, 10);
    });
  });

  document.getElementById('duree-perso').addEventListener('input', (e) => {
    const val = parseInt(e.target.value, 10);
    if (val > 0) {
      document.querySelectorAll('.choix-btn[data-duree]').forEach(b => b.classList.remove('choix-btn--actif'));
      etat.dureeCibleSec = val * 60;
    }
  });

  // Sélection du temps de préparation
  document.querySelectorAll('.choix-btn[data-prep]').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.choix-btn[data-prep]').forEach(b => b.classList.remove('choix-btn--actif'));
      btn.classList.add('choix-btn--actif');
      etat.tempsPreparationSec = parseInt(btn.dataset.prep, 10);
    });
  });

  // ---- Session ----

  document.getElementById('btn-lancer-session').addEventListener('click', async () => {
    naviguerVers('session');
    document.getElementById('session-sujet-texte').textContent =
      etat.sujetChoisi ? etat.sujetChoisi.titre : '';

    // Initialiser le micro avant tout
    try {
      await AnalyseAudio.initialiser();
    } catch (err) {
      alert('Impossible d\'acceder au microphone : ' + err.message);
      naviguerVers('preparation');
      return;
    }

    if (etat.tempsPreparationSec > 0) {
      lancerCompteARebours(etat.tempsPreparationSec, () => demarrerSessionActive());
    } else {
      demarrerSessionActive();
    }
  });

  function lancerCompteARebours(duree, onFin) {
    const panneau = document.getElementById('panneau-preparation');
    const panneauSession = document.getElementById('panneau-session-active');
    panneau.classList.remove('hidden');
    panneauSession.classList.add('hidden');

    let restant = duree;
    document.getElementById('texte-compte-rebours').textContent = formaterTemps(restant);

    etat.prepInterval = setInterval(() => {
      restant--;
      document.getElementById('texte-compte-rebours').textContent = formaterTemps(restant);
      if (restant <= 0) {
        clearInterval(etat.prepInterval);
        panneau.classList.add('hidden');
        onFin();
      }
    }, 1000);
  }

  function demarrerSessionActive() {
    const panneau = document.getElementById('panneau-session-active');
    panneau.classList.remove('hidden');

    etat.heureDebutSession = Date.now();
    etat.audioBlob         = null;

    // Démarrer l'enregistrement audio et la détection de pauses
    AnalyseAudio.demarrerEnregistrement();
    AnalyseAudio.demarrerVisualisationNiveau();
    AnalyseAudio.demarrerDetectionPauses();

    // Démarrer la reconnaissance vocale
    Reconnaissance.demarrer(
      // Callback : segment final reçu
      (transcription, segments) => {
        document.getElementById('transcription-finale').textContent = transcription;
        document.getElementById('transcription-interim').textContent = '';
        const nbMots = transcription.trim().split(/\s+/).filter(m => m.length > 0).length;
        document.getElementById('stat-mots').textContent = nbMots;
        const tempsEcoule = (Date.now() - etat.heureDebutSession) / 60000;
        const debit = tempsEcoule > 0 ? Math.round(nbMots / tempsEcoule) : 0;
        document.getElementById('stat-debit').textContent = debit;
      },
      // Callback : résultat intermédiaire
      (interim) => {
        document.getElementById('transcription-interim').textContent = interim;
      }
    );

    // Chronomètre
    let secondesEcoulees = 0;
    etat.chronoInterval = setInterval(() => {
      secondesEcoulees++;
      document.getElementById('chrono-valeur').textContent = formaterTemps(secondesEcoulees);

      // Barre de progression
      const pct = Math.min(100, (secondesEcoulees / etat.dureeCibleSec) * 100);
      document.getElementById('chrono-barre-remplissage').style.width = pct + '%';
      const barreEl = document.querySelector('.chrono__barre');
      if (barreEl) barreEl.setAttribute('aria-valuenow', Math.round(pct));

      // Alerte 30 secondes avant la fin
      if (etat.dureeCibleSec - secondesEcoulees === 30) {
        document.getElementById('alerte-fin').classList.remove('hidden');
      }
    }, 1000);
  }

  document.getElementById('btn-arreter-session').addEventListener('click', async () => {
    await terminerSession();
  });

  async function terminerSession() {
    clearInterval(etat.chronoInterval);
    clearInterval(etat.prepInterval);

    const dureeReelleSec = Math.round((Date.now() - (etat.heureDebutSession || Date.now())) / 1000);

    // Arrêter la reconnaissance et l'audio
    Reconnaissance.arreter();
    AnalyseAudio.arreterDetectionPauses();
    const audioBlob = await AnalyseAudio.arreterEnregistrement();
    AnalyseAudio.arreterTout();
    etat.audioBlob = audioBlob;

    // Récupérer la transcription et les données
    const transcription = Reconnaissance.getTranscription();
    const segments      = Reconnaissance.getSegments();
    const nbPausesLongues  = AnalyseAudio.getNbPausesLongues();
    const nbPausesCourtes  = AnalyseAudio.getNbPausesCourtes();

    // Analyser le texte
    const analyse = AnalyseTexte.analyser({
      transcription,
      dureeReelleSec,
      segments,
      heureDebut: etat.heureDebutSession,
    });

    // Calculer le score
    const scores = Rapport.calculerScore({
      analyse,
      nbPausesLongues,
      dureeReelleSec,
      dureeCibleSec: etat.dureeCibleSec,
    });

    // Générer les conseils
    const conseils = Rapport.genererConseils({
      analyse, scores, nbPausesLongues, dureeReelleSec,
      dureeCibleSec: etat.dureeCibleSec,
    });

    // Mémoriser pour sauvegarde éventuelle
    etat.derniereAnalyse  = { ...analyse, transcription };
    etat.derniersScores   = scores;
    etat.derniersConseils = conseils;

    // Sauvegarder en base
    try {
      const donnees = {
        sujetId:       etat.sujetChoisi?.id || null,
        dureeCibleSec: etat.dureeCibleSec,
        dureeReelleSec,
        transcription,
        analyse: {
          scoreGlobal:      scores.scoreGlobal,
          scoreDebit:       scores.scoreDebit,
          scoreTemps:       scores.scoreTemps,
          scoreTics:        scores.scoreTics,
          scoreVocabulaire: scores.scoreVocabulaire,
          scoreFluidite:    scores.scoreFluidite,
          debitMoyen:       analyse.debitMoyen,
          debitMin:         analyse.debitMin,
          debitMax:         analyse.debitMax,
          debitParSegment:  analyse.debitParSegment,
          nbMotsTotal:      analyse.nbMotsTotal,
          nbMotsUniques:    analyse.nbMotsUniques,
          nbPausesCourtes,
          nbPausesLongues,
          conseils,
        },
        tics: analyse.tics,
      };
      const { sessionId } = await Api.sauvegarderSession(donnees, audioBlob);
      etat.sessionId = sessionId;
    } catch (err) {
      console.warn('[App] Sauvegarde échouée (session affichée quand même) :', err.message);
    }

    // Afficher le rapport
    Rapport.afficher({
      sessionId:        etat.sessionId || null,
      sujetTitre:       etat.sujetChoisi?.titre,
      analyse:          { ...analyse, transcription },
      scores,
      conseils,
      nbPausesCourtes,
      nbPausesLongues,
      dureeReelleSec,
      dureeCibleSec:    etat.dureeCibleSec,
      audioBlob:        etat.audioBlob,
      dateCreation:     new Date().toISOString(),
    });

    naviguerVers('rapport');

    // Réinitialiser pour la prochaine session
    document.getElementById('chrono-valeur').textContent = '0:00';
    document.getElementById('chrono-barre-remplissage').style.width = '0%';
    document.getElementById('alerte-fin').classList.add('hidden');
    document.getElementById('transcription-finale').textContent = '';
    document.getElementById('transcription-interim').textContent = '';
    document.getElementById('stat-mots').textContent  = '0';
    document.getElementById('stat-debit').textContent = '0';
    document.getElementById('panneau-session-active').classList.add('hidden');
    document.getElementById('panneau-preparation').classList.add('hidden');
  }

  // ---- Initialisation ----

  async function initialiser() {
    verifierNavigateur();
    Auth.initialiserFormulaires();

    const utilisateur = await Auth.verifierConnexion();
    if (utilisateur) {
      afficherNav(utilisateur);
      naviguerVers('accueil');
    } else {
      naviguerVers('auth');
    }
  }

  document.addEventListener('DOMContentLoaded', initialiser);

})();
