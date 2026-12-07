/**
 * Module Api - Communication avec le serveur.
 * Toutes les requêtes HTTP passent par ce module.
 * Les cookies httpOnly (JWT) sont envoyés automatiquement par le navigateur.
 */

const Api = (() => {

  // Fonction interne : effectue une requête fetch et retourne le JSON
  async function requete(methode, url, corps) {
    const options = {
      method:      methode,
      credentials: 'same-origin', // envoie les cookies httpOnly automatiquement
      headers:     {},
    };
    if (corps instanceof FormData) {
      options.body = corps;
      // Ne pas définir Content-Type : le navigateur le fait avec le boundary
    } else if (corps) {
      options.headers['Content-Type'] = 'application/json';
      options.body = JSON.stringify(corps);
    }

    const reponse = await fetch(url, options);
    const json = await reponse.json().catch(() => ({}));

    if (!reponse.ok) {
      throw new Error(json.erreur || `Erreur HTTP ${reponse.status}`);
    }
    return json;
  }

  return {
    // ---- Authentification ----
    inscription:  (prenom, email, mdp)  => requete('POST', '/api/auth/inscription', { prenom, email, mdp }),
    connexion:    (email, mdp)           => requete('POST', '/api/auth/connexion',   { email, mdp }),
    deconnexion:  ()                     => requete('POST', '/api/auth/deconnexion'),
    moi:          ()                     => requete('GET',  '/api/auth/moi'),

    // ---- Sujets ----
    getSujets:    (theme)        => requete('GET', theme ? `/api/sujets?theme=${encodeURIComponent(theme)}` : '/api/sujets'),
    ajouterSujet: (titre, theme) => requete('POST',   '/api/sujets',       { titre, theme }),
    supprimerSujet: (id)         => requete('DELETE', `/api/sujets/${id}`),

    // ---- Sessions ----
    // donnees : objet JSON, audio : Blob ou null
    sauvegarderSession: (donnees, audioBlog) => {
      const form = new FormData();
      form.append('donnees', JSON.stringify(donnees));
      if (audioBlog) form.append('audio', audioBlog, 'session.webm');
      return requete('POST', '/api/sessions', form);
    },
    getSessions:    ()   => requete('GET',    '/api/sessions'),
    getSession:     (id) => requete('GET',    `/api/sessions/${id}`),
    supprimerSession: (id) => requete('DELETE', `/api/sessions/${id}`),
    // URL de l'audio (servie par Express, vérification propriétaire côté serveur)
    urlAudio: (id) => `/api/sessions/${id}/audio`,
  };

})();
