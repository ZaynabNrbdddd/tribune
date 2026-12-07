/**
 * Module Auth - Gestion de l'authentification côté front.
 * Gère les formulaires de connexion et d'inscription, et l'état de l'utilisateur.
 */

const Auth = (() => {

  let _utilisateur = null;

  // Vérifie si l'utilisateur est connecté en appelant l'API
  async function verifierConnexion() {
    try {
      const { utilisateur } = await Api.moi();
      _utilisateur = utilisateur;
      return utilisateur;
    } catch {
      _utilisateur = null;
      return null;
    }
  }

  function getUtilisateur() {
    return _utilisateur;
  }

  // Initialise les formulaires de connexion/inscription
  function initialiserFormulaires() {
    const formConnexion    = document.getElementById('form-connexion');
    const formInscription  = document.getElementById('form-inscription');
    const erreurConnexion  = document.getElementById('erreur-connexion');
    const erreurInscription = document.getElementById('erreur-inscription');

    // Bascule entre les onglets connexion / inscription
    document.querySelectorAll('.onglet').forEach(onglet => {
      onglet.addEventListener('click', () => {
        document.querySelectorAll('.onglet').forEach(o => {
          o.classList.remove('onglet--actif');
          o.setAttribute('aria-selected', 'false');
        });
        onglet.classList.add('onglet--actif');
        onglet.setAttribute('aria-selected', 'true');

        const cible = onglet.getAttribute('aria-controls');
        document.getElementById('form-connexion').classList.add('hidden');
        document.getElementById('form-inscription').classList.add('hidden');
        document.getElementById(cible).classList.remove('hidden');

        // Effacer les messages d'erreur
        erreurConnexion.classList.add('hidden');
        erreurInscription.classList.add('hidden');
      });
    });

    // Soumission du formulaire de connexion
    formConnexion.addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = document.getElementById('cx-email').value.trim();
      const mdp   = document.getElementById('cx-mdp').value;

      erreurConnexion.classList.add('hidden');
      const btn = formConnexion.querySelector('button[type="submit"]');
      btn.disabled = true;
      btn.textContent = 'Connexion...';

      try {
        const { utilisateur } = await Api.connexion(email, mdp);
        _utilisateur = utilisateur;
        // Déclencher la navigation vers l'accueil
        document.dispatchEvent(new CustomEvent('tribune:connexion', { detail: utilisateur }));
      } catch (err) {
        erreurConnexion.textContent = err.message;
        erreurConnexion.classList.remove('hidden');
      } finally {
        btn.disabled = false;
        btn.textContent = 'Entrer en scene';
      }
    });

    // Soumission du formulaire d'inscription
    formInscription.addEventListener('submit', async (e) => {
      e.preventDefault();
      const prenom = document.getElementById('in-prenom').value.trim();
      const email  = document.getElementById('in-email').value.trim();
      const mdp    = document.getElementById('in-mdp').value;

      erreurInscription.classList.add('hidden');
      const btn = formInscription.querySelector('button[type="submit"]');
      btn.disabled = true;
      btn.textContent = 'Création...';

      try {
        const { utilisateur } = await Api.inscription(prenom, email, mdp);
        _utilisateur = utilisateur;
        document.dispatchEvent(new CustomEvent('tribune:connexion', { detail: utilisateur }));
      } catch (err) {
        erreurInscription.textContent = err.message;
        erreurInscription.classList.remove('hidden');
      } finally {
        btn.disabled = false;
        btn.textContent = 'Créer mon compte';
      }
    });
  }

  return { verifierConnexion, getUtilisateur, initialiserFormulaires };

})();
