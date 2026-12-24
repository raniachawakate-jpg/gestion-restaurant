import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'

const API = `http://${window.location.hostname}:8000/api`

export default function MenuClient() {
  const [parametres] = useSearchParams()
  const numeroTable = parametres.get('table')

  const [plats, setPlats] = useState([])
  const [tableValide, setTableValide] = useState(null) // null = en cours de vérification
  const [panier, setPanier] = useState({}) // { idDuPlat: quantité }
  const [erreur, setErreur] = useState('')
  const [commandeEnvoyee, setCommandeEnvoyee] = useState(null)

  useEffect(() => {
    fetch(`${API}/plats`)
      .then((reponse) => reponse.json())
      .then((donnees) => setPlats(donnees))
      .catch(() => setErreur('Impossible de charger le menu.'))

    fetch(`${API}/client/tables/${numeroTable}`)
      .then((reponse) => setTableValide(reponse.ok))
      .catch(() => setTableValide(false))
  }, [numeroTable])

  const modifierQuantite = (plat, difference) => {
    const quantite = Math.max(0, Math.min(20, (panier[plat.id] || 0) + difference))
    setPanier({ ...panier, [plat.id]: quantite })
  }

  const platsChoisis = plats.filter((plat) => panier[plat.id] > 0)
  const total = platsChoisis.reduce((somme, plat) => somme + plat.prix * panier[plat.id], 0)

  const envoyer = async () => {
    setErreur('')
    const reponse = await fetch(`${API}/client/commandes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        tableNumero: Number(numeroTable),
        lignes: platsChoisis.map((plat) => ({ platId: plat.id, quantite: panier[plat.id] })),
      }),
    })
    const donnees = await reponse.json()

    if (!reponse.ok) {
      setErreur(donnees.erreur || 'Une erreur est survenue.')
      return
    }

    setCommandeEnvoyee(donnees)
    setPanier({})
  }

  // Les plats regroupés par catégorie
  const parCategorie = plats.reduce((groupes, plat) => {
    const nom = plat.categorie.nom
    groupes[nom] = groupes[nom] || []
    groupes[nom].push(plat)
    return groupes
  }, {})

  if (tableValide === false) {
    return (
      <div className="container py-5 text-center">
        <h1 className="h4">Table introuvable</h1>
        <p className="text-muted">Scannez de nouveau le QR code de votre table.</p>
      </div>
    )
  }

  if (commandeEnvoyee) {
    return (
      <div className="container py-5 text-center" style={{ maxWidth: 480 }}>
        <h1 className="h3 text-success">Commande envoyée !</h1>
        <p>
          Votre commande n°{commandeEnvoyee.id} ({commandeEnvoyee.montantTotal} DH) est en cours de préparation.
        </p>
        <button className="btn btn-primary" onClick={() => setCommandeEnvoyee(null)}>
          Commander autre chose
        </button>
      </div>
    )
  }

  return (
    <div className="container py-4" style={{ maxWidth: 600, paddingBottom: 120 }}>
      <h1 className="h3 text-center">Notre menu</h1>
      <p className="text-center text-muted">Table {numeroTable}</p>

      {erreur && <div className="alert alert-danger">{erreur}</div>}

      {Object.entries(parCategorie).map(([nomCategorie, liste]) => (
        <div key={nomCategorie} className="mb-4">
          <h2 className="h5 border-bottom pb-2">{nomCategorie}</h2>
          {liste.map((plat) => (
            <div className="d-flex justify-content-between align-items-center py-2" key={plat.id}>
              <div>
                <strong>{plat.nom}</strong>
                <div className="text-muted small">{plat.description}</div>
                <div>{plat.prix} DH</div>
              </div>
              <div className="d-flex align-items-center">
                <button className="btn btn-outline-secondary btn-sm" onClick={() => modifierQuantite(plat, -1)}>−</button>
                <span className="mx-3">{panier[plat.id] || 0}</span>
                <button className="btn btn-outline-primary btn-sm" onClick={() => modifierQuantite(plat, 1)}>+</button>
              </div>
            </div>
          ))}
        </div>
      ))}

      {platsChoisis.length > 0 && (
        <div className="fixed-bottom bg-white border-top p-3">
          <div className="container d-flex justify-content-between align-items-center" style={{ maxWidth: 600 }}>
            <strong>Total : {total} DH</strong>
            <button className="btn btn-success" onClick={envoyer}>Envoyer la commande</button>
          </div>
        </div>
      )}
    </div>
  )
}