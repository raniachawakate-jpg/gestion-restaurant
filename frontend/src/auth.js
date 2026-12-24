// Ajoute automatiquement le jeton de connexion à chaque requête vers l'API
const fetchOriginal = window.fetch

window.fetch = (url, options = {}) => {
  const adresse = String(url)
  const token = localStorage.getItem('token')

  if (token && adresse.startsWith(`http://${window.location.hostname}:8000/api`)) {
    options = {
      ...options,
      headers: { ...(options.headers || {}), Authorization: `Bearer ${token}` },
    }
  }

  return fetchOriginal(url, options).then((reponse) => {
    // Jeton absent ou invalide : retour à la page de connexion
    if (reponse.status === 401 && !adresse.endsWith('/login')) {
      localStorage.removeItem('token')
      localStorage.removeItem('utilisateur')
      window.location.href = '/login'
    }
    return reponse
  })
}