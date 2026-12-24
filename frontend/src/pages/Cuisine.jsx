import { useEffect, useState } from 'react'

const API = `http://${window.location.hostname}:8000/api`

const COLONNES = [
  {
    statut: 'en_attente',
    titre: 'En attente',
    couleur: 'secondary',
    action: { libelle: 'Commencer la préparation', suivant: 'en_preparation' },
  },
  {
    statut: 'en_preparation',
    titre: 'En préparation',
    couleur: 'warning',
    action: { libelle: 'Marquer comme prête', suivant: 'prete' },
  },
  {
    statut: 'prete',
    titre: 'Prêtes (à servir)',
    couleur: 'success',
    action: null,
  },
]

export default function Cuisine() {
  const [commandes, setCommandes] = useState([])
  const [erreur, setErreur] = useState('')

  const charger = () =>
    fetch(`${API}/commandes`)
      .then((reponse) => reponse.json())
      .then((donnees) => {
        setCommandes(donnees)
        setErreur('')
      })
      .catch(() => setErreur('Connexion perdue avec le serveur. Nouvelle tentative...'))

  // Rafraîchissement automatique toutes les 5 secondes
  useEffect(() => {
    charger()
    const minuteur = setInterval(charger, 5000)
    return () => clearInterval(minuteur)
  }, [])

  const changerStatut = async (commande, statut) => {
    await fetch(`${API}/commandes/${commande.id}/statut`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ statut }),
    })
    charger()
  }

  return (
    <div className="container-fluid py-4 px-4">
      <h2 className="h4 mb-3">Cuisine</h2>

      {erreur && <div className="alert alert-warning">{erreur}</div>}

      <div className="row g-4">
        {COLONNES.map((colonne) => {
          // Les plus anciennes commandes en premier
          const liste = commandes
            .filter((commande) => commande.statut === colonne.statut)
            .sort((a, b) => a.id - b.id)

          return (
            <div className="col-lg-4" key={colonne.statut}>
              <h3 className={`h5 p-2 rounded text-center bg-${colonne.couleur} ${colonne.couleur === 'warning' ? 'text-dark' : 'text-white'}`}>
                {colonne.titre} ({liste.length})
              </h3>

              {liste.length === 0 && <p className="text-muted text-center">Aucune commande</p>}

              {liste.map((commande) => (
                <div className="card mb-3" key={commande.id}>
                  <div className="card-header d-flex justify-content-between">
                    <strong>Table {commande.table.numero}</strong>
                    <span className="text-muted">
                      n°{commande.id} · {commande.dateCreation.slice(11, 16)}
                    </span>
                  </div>
                  <ul className="list-group list-group-flush">
                    {commande.lignes.map((ligne) => (
                      <li className="list-group-item" key={ligne.id}>
                        <strong>{ligne.quantite} ×</strong> {ligne.plat.nom}
                      </li>
                    ))}
                  </ul>
                  {colonne.action && (
                    <div className="card-footer">
                      <button
                        className={`btn btn-${colonne.couleur === 'warning' ? 'success' : 'warning'} w-100`}
                        onClick={() => changerStatut(commande, colonne.action.suivant)}
                      >
                        {colonne.action.libelle}
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )
        })}
      </div>
    </div>
  )
}