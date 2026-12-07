/**
 * Module Historique
 * Charge et affiche la liste des sessions passées, avec un graphique de progression.
 */

const Historique = (() => {

  let _sessions        = [];
  let _graphique       = null;
  let _metriqueCourante = 'score';

  async function charger() {
    try {
      const { sessions } = await Api.getSessions();
      _sessions = sessions || [];
    } catch (err) {
      console.error('[Historique] Impossible de charger :', err.message);
      _sessions = [];
    }
  }

  function afficher() {
    _afficherGraphique('score');
    _afficherListe();
    _initialiserTabs();
  }

  function _initialiserTabs() {
    document.querySelectorAll('.tab-graph').forEach(tab => {
      tab.addEventListener('click', () => {
        document.querySelectorAll('.tab-graph').forEach(t => t.classList.remove('tab-graph--actif'));
        tab.classList.add('tab-graph--actif');
        _metriqueCourante = tab.dataset.metrique;
        _afficherGraphique(_metriqueCourante);
      });
    });
  }

  function _afficherGraphique(metrique) {
    const canvas = document.getElementById('graphique-progression');
    if (!canvas) return;

    // Prendre les 10 dernières sessions dans l'ordre chronologique
    const sessionsTri = [..._sessions].reverse().slice(-10);
    if (sessionsTri.length === 0) {
      if (_graphique) { _graphique.destroy(); _graphique = null; }
      return;
    }

    const labels = sessionsTri.map(s => {
      const d = new Date(s.created_at);
      return `${d.getDate()}/${d.getMonth() + 1}`;
    });

    let donnees, couleur, labelY;
    if (metrique === 'score') {
      donnees = sessionsTri.map(s => s.score_global || 0);
      couleur = '#C8982A'; labelY = 'Score (/100)';
    } else if (metrique === 'debit') {
      donnees = sessionsTri.map(s => s.debit_moyen || 0);
      couleur = '#7A1535'; labelY = 'Debit (mots/min)';
    } else {
      // tics : on récupère depuis la liste (non stocké dans la vue liste — on approche avec score_tics)
      donnees = sessionsTri.map(s => s.score_tics !== undefined ? 25 - s.score_tics : 0);
      couleur = '#9B1D42'; labelY = 'Score tics (/25)';
    }

    if (_graphique) { _graphique.destroy(); _graphique = null; }

    _graphique = new Chart(canvas, {
      type: 'line',
      data: {
        labels,
        datasets: [{
          label:           labelY,
          data:            donnees,
          borderColor:     couleur,
          backgroundColor: couleur + '15',
          borderWidth:     2,
          pointBackgroundColor: couleur,
          pointRadius:     5,
          tension:         0.3,
          fill:            true,
        }],
      },
      options: {
        responsive:          true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          x: {
            ticks: { color: '#A89880', font: { size: 11 } },
            grid:  { color: 'rgba(200,152,42,0.08)' },
          },
          y: {
            ticks: { color: '#A89880', font: { size: 11 } },
            grid:  { color: 'rgba(200,152,42,0.08)' },
          },
        },
      },
    });
  }

  function _afficherListe() {
    const conteneur = document.getElementById('liste-sessions-historique');
    if (!conteneur) return;

    conteneur.innerHTML = '';

    if (_sessions.length === 0) {
      conteneur.innerHTML = '<p style="color:var(--creme-sombre);padding:1rem 0;">Aucune session enregistree.</p>';
      return;
    }

    for (const s of _sessions) {
      const carte = _creerCarteSessoin(s);
      conteneur.appendChild(carte);
    }
  }

  function _creerCarteSessoin(session) {
    const div = document.createElement('div');
    div.className   = 'session-carte';
    div.role        = 'listitem';
    div.setAttribute('tabindex', '0');
    div.setAttribute('aria-label', `Session du ${_formaterDate(session.created_at)}`);

    const dateStr   = _formaterDate(session.created_at);
    const dureeStr  = _formaterTemps(session.duree_reelle_sec);
    const sujet     = session.sujet_titre || 'Sans sujet';
    const score     = session.score_global !== null ? session.score_global : '--';

    div.innerHTML = `
      <div class="session-carte__info">
        <p class="session-carte__sujet">${_echapper(sujet)}</p>
        <p class="session-carte__meta">${dateStr} &mdash; ${dureeStr}</p>
      </div>
      <div class="session-carte__score">${score}</div>
      <div class="session-carte__actions">
        <button class="btn-icone btn-supprimer" aria-label="Supprimer la session" data-id="${session.id}">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
            <polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>
          </svg>
        </button>
      </div>
    `;

    // Ouvrir le rapport au clic sur la carte (sauf le bouton supprimer)
    div.addEventListener('click', (e) => {
      if (e.target.closest('.btn-supprimer')) return;
      document.dispatchEvent(new CustomEvent('tribune:ouvrir-session', { detail: { sessionId: session.id } }));
    });

    div.querySelector('.btn-supprimer').addEventListener('click', async (e) => {
      e.stopPropagation();
      if (!confirm('Supprimer definitivement cette session ?')) return;
      try {
        await Api.supprimerSession(session.id);
        await charger();
        afficher();
      } catch (err) {
        alert('Impossible de supprimer : ' + err.message);
      }
    });

    return div;
  }

  function _formaterDate(dateStr) {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    return d.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' });
  }

  function _formaterTemps(secondes) {
    const m = Math.floor((secondes || 0) / 60);
    const s = Math.floor((secondes || 0) % 60);
    return `${m} min ${String(s).padStart(2, '0')} s`;
  }

  function _echapper(str) {
    return str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  }

  return { charger, afficher };

})();
