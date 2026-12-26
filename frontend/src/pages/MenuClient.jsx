import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'

const API = `http://${window.location.hostname}:8000/api`
const BASE = `http://${window.location.hostname}:8000`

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
    if (numeroTable) {
      fetch(`${API}/client/tables/${numeroTable}`)
        .then((reponse) => setTableValide(reponse.ok))
        .catch(() => setTableValide(false))
    }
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
    <div style={{ paddingBottom: 100 }}>
      <header className="text-center text-white py-5 mb-4" style={{ background: 'linear-gradient(135deg, #2c2c2c, #c0392b)' }}>
        <h1 className="h2 mb-1">Notre menu</h1>
                <p className="mb-0">
          {numeroTable ? `Table ${numeroTable}` : 'Pour commander, scannez le QR code de votre table'}
        </p>
      </header>

      <div className="container" style={{ maxWidth: 900 }}>
        {erreur && <div className="alert alert-danger">{erreur}</div>}

        {Object.entries(parCategorie).map(([nomCategorie, liste]) => (
          <section key={nomCategorie} className="mb-5">
            <h2 className="h4 border-bottom pb-2 mb-3">{nomCategorie}</h2>
            <div className="row row-cols-1 row-cols-sm-2 g-3">
              {liste.map((plat) => (
                <div className="col" key={plat.id}>
                  <div className="card h-100 overflow-hidden">
                    {plat.image ? (
                      <img
                        src={`${BASE}${plat.image}`}
                        alt={plat.nom}
                        style={{ height: 170, objectFit: 'cover', width: '100%' }}
                      />
                    ) : (
                      <div className="bg-light" style={{ height: 170 }} />
                    )}
                    <div className="card-body d-flex flex-column">
                      <h3 className="h5 mb-1">{plat.nom}</h3>
                      <p className="text-muted small flex-grow-1">{plat.description}</p>
                      <div className="d-flex justify-content-between align-items-center">
                        <strong>{plat.prix} DH</strong>
                                               {numeroTable && (
                          <div className="d-flex align-items-center">
                            <button className="btn btn-outline-secondary btn-sm" onClick={() => modifierQuantite(plat, -1)}>−</button>
                            <span className="mx-3">{panier[plat.id] || 0}</span>
                            <button className="btn btn-primary btn-sm" onClick={() => modifierQuantite(plat, 1)}>+</button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>

      {platsChoisis.length > 0 && (
        <div className="fixed-bottom bg-white border-top p-3">
          <div className="container d-flex justify-content-between align-items-center" style={{ maxWidth: 900 }}>
            <strong>Total : {total} DH</strong>
            <button className="btn btn-success" onClick={envoyer}>Envoyer la commande</button>
          </div>
        </div>
      )}
    </div>
  )
}