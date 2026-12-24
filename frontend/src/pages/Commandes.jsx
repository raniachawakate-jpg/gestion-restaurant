import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

const API = `http://${window.location.hostname}:8000/api`
 const SERVEUR_ID = JSON.parse(localStorage.getItem('utilisateur'))?.id

const LIBELLES = {
  en_attente: 'En attente',
  en_preparation: 'En préparation',
  prete: 'Prête',
  servie: 'Servie',
}
const COULEURS = {
  en_attente: 'bg-secondary',
  en_preparation: 'bg-warning text-dark',
  prete: 'bg-success',
  servie: 'bg-dark',
}

export default function Commandes() {
  const [commandes, setCommandes] = useState([])
  const [tables, setTables] = useState([])
  const [plats, setPlats] = useState([])
  const [tableId, setTableId] = useState('')
  const [lignes, setLignes] = useState([{ platId: '', quantite: 1 }])
  const [erreur, setErreur] = useState('')

  const chargerCommandes = () =>
    fetch(`${API}/commandes`)
      .then((reponse) => reponse.json())
      .then((donnees) => setCommandes(donnees))

  const chargerTables = () =>
    fetch(`${API}/tables`)
      .then((reponse) => reponse.json())
      .then((donnees) => setTables(donnees))

  useEffect(() => {
    chargerCommandes()
    chargerTables()
    fetch(`${API}/plats`)
      .then((reponse) => reponse.json())
      .then((donnees) => setPlats(donnees))
      .catch(() => setErreur('Impossible de charger les données. Le serveur Symfony est-il lancé ?'))
  }, [])

  const changerLigne = (index, champ, valeur) => {
    setLignes(lignes.map((ligne, i) => (i === index ? { ...ligne, [champ]: valeur } : ligne)))
  }

  const ajouterLigne = () => setLignes([...lignes, { platId: '', quantite: 1 }])

  const retirerLigne = (index) => setLignes(lignes.filter((_, i) => i !== index))

  // Total affiché en direct (le vrai calcul est refait côté Symfony)
  const total = lignes.reduce((somme, ligne) => {
    const plat = plats.find((p) => p.id === Number(ligne.platId))
    return plat ? somme + plat.prix * Number(ligne.quantite || 0) : somme
  }, 0)

  const envoyer = async (evenement) => {
    evenement.preventDefault()
    setErreur('')

    const lignesValides = lignes.filter((ligne) => ligne.platId)
    const reponse = await fetch(`${API}/commandes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        tableId: Number(tableId),
        serveurId: SERVEUR_ID,
        lignes: lignesValides.map((ligne) => ({
          platId: Number(ligne.platId),
          quantite: Number(ligne.quantite),
        })),
      }),
    })

    if (!reponse.ok) {
      const donnees = await reponse.json()
      setErreur(donnees.erreur || 'Une erreur est survenue.')
      return
    }

    setTableId('')
    setLignes([{ platId: '', quantite: 1 }])
    chargerCommandes()
    chargerTables()
  }

  const marquerServie = async (commande) => {
    await fetch(`${API}/commandes/${commande.id}/statut`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ statut: 'servie' }),
    })
    chargerCommandes()
    chargerTables()
  }

  return (
    <div className="container py-4">
      <h2 className="h4 mb-3">Prendre une commande</h2>

      {erreur && <div className="alert alert-danger">{erreur}</div>}

      <form onSubmit={envoyer} className="card card-body mb-4">
        <div className="row g-3 mb-3">
          <div className="col-md-4">
            <select className="form-select" value={tableId} onChange={(e) => setTableId(e.target.value)} required>
              <option value="">Choisir une table</option>
              {tables.map((table) => (
                <option key={table.id} value={table.id}>
                  Table {table.numero} ({table.statut === 'disponible' ? 'disponible' : 'occupée'})
                </option>
              ))}
            </select>
          </div>
        </div>

        {lignes.map((ligne, index) => (
          <div className="row g-3 mb-2" key={index}>
            <div className="col-md-6">
              <select className="form-select" value={ligne.platId} onChange={(e) => changerLigne(index, 'platId', e.target.value)}>
                <option value="">Choisir un plat</option>
                {plats.map((plat) => (
                  <option key={plat.id} value={plat.id}>{plat.nom} — {plat.prix} DH</option>
                ))}
              </select>
            </div>
            <div className="col-md-2">
              <input className="form-control" type="number" min="1" value={ligne.quantite} onChange={(e) => changerLigne(index, 'quantite', e.target.value)} />
            </div>
            <div className="col-md-2">
              {lignes.length > 1 && (
                <button type="button" className="btn btn-outline-danger" onClick={() => retirerLigne(index)}>Retirer</button>
              )}
            </div>
          </div>
        ))}

        <div className="mt-2">
          <button type="button" className="btn btn-outline-secondary" onClick={ajouterLigne}>+ Ajouter un plat</button>
        </div>

        <div className="d-flex align-items-center mt-3">
          <button type="submit" className="btn btn-primary me-3">Envoyer la commande</button>
          <strong>Total : {total} DH</strong>
        </div>
      </form>

      <h2 className="h4 mb-3">Les commandes</h2>

      {commandes.length === 0 && <p className="text-muted">Aucune commande pour le moment.</p>}

      <div className="row g-3">
        {commandes.map((commande) => (
          <div className="col-md-6" key={commande.id}>
            <div className="card h-100">
              <div className="card-header d-flex justify-content-between align-items-center">
                <strong>Commande n°{commande.id} — Table {commande.table.numero}</strong>
                <span className={`badge ${COULEURS[commande.statut]}`}>{LIBELLES[commande.statut]}</span>
              </div>
              <ul className="list-group list-group-flush">
                {commande.lignes.map((ligne) => (
                  <li className="list-group-item d-flex justify-content-between" key={ligne.id}>
                    <span>{ligne.quantite} × {ligne.plat.nom}</span>
                    <span>{ligne.quantite * ligne.prixUnitaire} DH</span>
                  </li>
                ))}
              </ul>
              <div className="card-footer d-flex justify-content-between align-items-center">
  <span>Total : <strong>{commande.montantTotal} DH</strong></span>
  <div>
    <Link className="btn btn-sm btn-outline-secondary me-2" to={`/ticket/${commande.id}`}>Ticket</Link>
    {commande.statut === 'prete' && (
      <button className="btn btn-sm btn-success" onClick={() => marquerServie(commande)}>Marquer comme servie</button>
    )}
  </div>
</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}