import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'

const API = `http://${window.location.hostname}:8000/api`

export default function Ticket() {
  const { id } = useParams()
  const [commande, setCommande] = useState(null)
  const [erreur, setErreur] = useState('')

  useEffect(() => {
    fetch(`${API}/commandes/${id}`)
      .then((reponse) => {
        if (!reponse.ok) throw new Error('Introuvable')
        return reponse.json()
      })
      .then((donnees) => setCommande(donnees))
      .catch(() => setErreur('Commande introuvable.'))
  }, [id])

  if (erreur) return <div className="container py-4"><div className="alert alert-danger">{erreur}</div></div>
  if (!commande) return <div className="container py-4">Chargement...</div>

  return (
    <div className="container py-4" style={{ maxWidth: 420 }}>
      <div className="d-flex justify-content-between mb-3 d-print-none">
        <Link className="btn btn-outline-secondary" to="/commandes">Retour</Link>
        <button className="btn btn-primary" onClick={() => window.print()}>
          Imprimer / Enregistrer en PDF
        </button>
      </div>

      <div className="border p-4 bg-white" style={{ fontFamily: 'monospace' }}>
        <h1 className="h4 text-center mb-0">RESTAURANT</h1>
        <p className="text-center text-muted mb-3">Ticket de caisse</p>

        <div className="small mb-3">
          <div>Commande n°{commande.id}</div>
          <div>Date : {commande.dateCreation}</div>
          <div>Table : {commande.table.numero}</div>
          <div>Serveur : {commande.serveur.nom || 'Commande client (QR code)'}</div>
        </div>

        <hr />

        <table className="table table-sm table-borderless mb-0">
          <tbody>
            {commande.lignes.map((ligne) => (
              <tr key={ligne.id}>
                <td>
                  {ligne.quantite} × {ligne.plat.nom}
                  <div className="text-muted small">{ligne.prixUnitaire} DH l'unité</div>
                </td>
                <td className="text-end">{ligne.quantite * ligne.prixUnitaire} DH</td>
              </tr>
            ))}
          </tbody>
        </table>

        <hr />

        <div className="d-flex justify-content-between h5">
          <span>TOTAL</span>
          <strong>{commande.montantTotal} DH</strong>
        </div>

        <p className="text-center small mt-4 mb-0">Merci de votre visite !</p>
      </div>
    </div>
  )
}