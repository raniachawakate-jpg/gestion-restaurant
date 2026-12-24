import { useEffect, useState } from 'react'

const API = `http://${window.location.hostname}:8000/api`
const FORMULAIRE_VIDE = { nom: '', description: '', prix: '', categorieId: '' }

export default function Plats() {
  const [plats, setPlats] = useState([])
  const [categories, setCategories] = useState([])
  const [formulaire, setFormulaire] = useState(FORMULAIRE_VIDE)
  const [platEnCours, setPlatEnCours] = useState(null) // id du plat en cours de modification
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
    setErreur('')
  }

  // Ajouter (POST) ou modifier (PUT) selon qu'on est en train de modifier un plat ou non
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
      setErreur(donnees.erreur || "Une erreur est survenue.")
      return
    }

    annuler()
    chargerPlats()
  }

  // Remplit le formulaire avec le plat choisi
  const modifier = (plat) => {
    setPlatEnCours(plat.id)
    setFormulaire({
      nom: plat.nom,
      description: plat.description ?? '',
      prix: plat.prix,
      categorieId: plat.categorie.id,
    })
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