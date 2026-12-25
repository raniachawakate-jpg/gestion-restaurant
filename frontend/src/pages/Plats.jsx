import { useEffect, useState } from 'react'

const API = `http://${window.location.hostname}:8000/api`
const BASE = `http://${window.location.hostname}:8000`
const FORMULAIRE_VIDE = { nom: '', description: '', prix: '', categorieId: '' }

export default function Plats() {
  const [plats, setPlats] = useState([])
  const [categories, setCategories] = useState([])
  const [formulaire, setFormulaire] = useState(FORMULAIRE_VIDE)
  const [platEnCours, setPlatEnCours] = useState(null) // id du plat en cours de modification
  const [fichier, setFichier] = useState(null) // photo choisie
  const [cleInput, setCleInput] = useState(0) // sert à vider le champ de fichier
  const [erreur, setErreur] = useState('')

  const chargerPlats = () =>
    fetch(`${API}/plats`)
      .then((reponse) => reponse.json())
      .then((donnees) => setPlats(donnees))
      .catch(() => setErreur('Impossible de charger les plats. Le serveur Symfony est-il lancé ?'))

  useEffect(() => {
    chargerPlats()
    fetch(`${API}/categories`)
      .then((reponse) => reponse.json())
      .then((donnees) => setCategories(donnees))
  }, [])

  const changer = (evenement) => {
    setFormulaire({ ...formulaire, [evenement.target.name]: evenement.target.value })
  }

  const annuler = () => {
    setFormulaire(FORMULAIRE_VIDE)
    setPlatEnCours(null)
    setFichier(null)
    setCleInput((cle) => cle + 1)
    setErreur('')
  }

  // Ajouter (POST) ou modifier (PUT), puis envoyer la photo si une photo a été choisie
  const enregistrer = async (evenement) => {
    evenement.preventDefault()
    setErreur('')

    const url = platEnCours ? `${API}/plats/${platEnCours}` : `${API}/plats`
    const reponse = await fetch(url, {
      method: platEnCours ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        nom: formulaire.nom,
        description: formulaire.description,
        prix: Number(formulaire.prix),
        categorieId: Number(formulaire.categorieId),
      }),
    })

    if (!reponse.ok) {
      const donnees = await reponse.json()
      setErreur(donnees.erreur || 'Une erreur est survenue.')
      return
    }

    const plat = await reponse.json()

    if (fichier) {
      const donneesImage = new FormData()
      donneesImage.append('image', fichier)
      const reponseImage = await fetch(`${API}/plats/${plat.id}/image`, {
        method: 'POST',
        body: donneesImage,
      })
      if (!reponseImage.ok) {
        const donnees = await reponseImage.json()
        setErreur(donnees.erreur || 'Le plat est enregistré, mais la photo a été refusée.')
        chargerPlats()
        return
      }
    }

    annuler()
    chargerPlats()
  }

  const modifier = (plat) => {
    setPlatEnCours(plat.id)
    setFormulaire({
      nom: plat.nom,
      description: plat.description ?? '',
      prix: plat.prix,
      categorieId: plat.categorie.id,
    })
    setFichier(null)
    setCleInput((cle) => cle + 1)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const supprimer = async (plat) => {
    if (!window.confirm(`Supprimer le plat « ${plat.nom} » ?`)) return
    const reponse = await fetch(`${API}/plats/${plat.id}`, { method: 'DELETE' })
    if (!reponse.ok) {
      setErreur('Impossible de supprimer ce plat.')
      return
    }
    chargerPlats()
  }

  return (
    <div className="container py-4">
      <h2 className="h4 mb-3">Les plats</h2>

      {erreur && <div className="alert alert-danger">{erreur}</div>}

      <form onSubmit={enregistrer} className="card card-body mb-4">
        <h3 className="h5">{platEnCours ? 'Modifier le plat' : 'Ajouter un plat'}</h3>
        <div className="row g-3">
          <div className="col-md-4">
            <input className="form-control" name="nom" placeholder="Nom" value={formulaire.nom} onChange={changer} required />
          </div>
          <div className="col-md-4">
            <input className="form-control" name="description" placeholder="Description" value={formulaire.description} onChange={changer} />
          </div>
          <div className="col-md-2">
            <input className="form-control" name="prix" type="number" min="0" step="0.01" placeholder="Prix" value={formulaire.prix} onChange={changer} required />
          </div>
          <div className="col-md-2">
            <select className="form-select" name="categorieId" value={formulaire.categorieId} onChange={changer} required>
              <option value="">Catégorie</option>
              {categories.map((categorie) => (
                <option key={categorie.id} value={categorie.id}>{categorie.nom}</option>
              ))}
            </select>
          </div>
          <div className="col-md-6">
            <label className="form-label small text-muted mb-1">
              Photo du plat {platEnCours && '(laissez vide pour garder la photo actuelle)'}
            </label>
            <input
              key={cleInput}
              className="form-control"
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={(e) => setFichier(e.target.files[0] || null)}
            />
          </div>
        </div>
        <div className="mt-3">
          <button type="submit" className="btn btn-primary me-2">
            {platEnCours ? 'Enregistrer les modifications' : 'Ajouter'}
          </button>
          {platEnCours && (
            <button type="button" className="btn btn-secondary" onClick={annuler}>Annuler</button>
          )}
        </div>
      </form>

      <table className="table table-striped align-middle">
        <thead>
          <tr>
            <th>Photo</th>
            <th>Nom</th>
            <th>Catégorie</th>
            <th>Description</th>
            <th className="text-end">Prix</th>
            <th className="text-end">Actions</th>
          </tr>
        </thead>
        <tbody>
          {plats.map((plat) => (
            <tr key={plat.id}>
              <td>
                {plat.image ? (
                  <img
                    src={`${BASE}${plat.image}`}
                    alt={plat.nom}
                    style={{ width: 64, height: 64, objectFit: 'cover', borderRadius: 8 }}
                  />
                ) : (
                  <div className="bg-light border rounded" style={{ width: 64, height: 64 }} />
                )}
              </td>
              <td>{plat.nom}</td>
              <td>{plat.categorie.nom}</td>
              <td>{plat.description}</td>
              <td className="text-end">{plat.prix} DH</td>
              <td className="text-end">
                <button className="btn btn-sm btn-outline-primary me-2" onClick={() => modifier(plat)}>Modifier</button>
                <button className="btn btn-sm btn-outline-danger" onClick={() => supprimer(plat)}>Supprimer</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}