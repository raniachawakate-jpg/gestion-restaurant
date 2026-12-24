import { useEffect, useState } from 'react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

const API = `http://${window.location.hostname}:8000/api`

function Carte({ titre, valeur, couleur }) {
  return (
    <div className="col-6 col-lg-3">
      <div className={`card text-white bg-${couleur} h-100`}>
        <div className="card-body">
          <div className="small">{titre}</div>
          <div className="display-6">{valeur}</div>
        </div>
      </div>
    </div>
  )
}

export default function Dashboard() {
  const [stats, setStats] = useState(null)
  const [erreur, setErreur] = useState('')

  const charger = () =>
    fetch(`${API}/stats`)
      .then((reponse) => {
        if (!reponse.ok) throw new Error('Erreur')
        return reponse.json()
      })
      .then((donnees) => {
        setStats(donnees)
        setErreur('')
      })
      .catch(() => setErreur('Impossible de charger les statistiques.'))

  // Actualisation automatique toutes les 10 secondes
  useEffect(() => {
    charger()
    const minuteur = setInterval(charger, 10000)
    return () => clearInterval(minuteur)
  }, [])

  if (erreur) return <div className="container py-4"><div className="alert alert-danger">{erreur}</div></div>
  if (!stats) return <div className="container py-4">Chargement...</div>

  const maxVendu = Math.max(1, ...stats.topPlats.map((plat) => plat.quantite))

  return (
    <div className="container py-4">
      <h2 className="h4 mb-3">Tableau de bord</h2>

      <div className="row g-3 mb-4">
        <Carte titre="Chiffre d'affaires du jour" valeur={`${stats.caDuJour} DH`} couleur="success" />
        <Carte titre="Commandes du jour" valeur={stats.commandesDuJour} couleur="primary" />
        <Carte titre="Commandes en cours" valeur={stats.commandesEnCours} couleur="warning" />
        <Carte titre="Tables occupées" valeur={`${stats.tablesOccupees} / ${stats.tablesTotal}`} couleur="danger" />
      </div>

      <div className="row g-4">
        <div className="col-lg-7">
          <div className="card">
            <div className="card-body">
              <h3 className="h5">Chiffre d'affaires des 7 derniers jours</h3>
              <div style={{ width: '100%', height: 280 }}>
                <ResponsiveContainer>
                  <BarChart data={stats.ventes}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="jour" />
                    <YAxis />
                    <Tooltip formatter={(valeur) => [`${valeur} DH`, "Chiffre d'affaires"]} />
                    <Bar dataKey="montant" fill="#0d6efd" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>

        <div className="col-lg-5">
          <div className="card h-100">
            <div className="card-body">
              <h3 className="h5">Plats les plus vendus</h3>
              {stats.topPlats.length === 0 && <p className="text-muted">Aucune vente pour le moment.</p>}
              {stats.topPlats.map((plat) => (
                <div className="mb-3" key={plat.nom}>
                  <div className="d-flex justify-content-between">
                    <span>{plat.nom}</span>
                    <strong>{plat.quantite}</strong>
                  </div>
                  <div className="progress">
                    <div className="progress-bar" style={{ width: `${(plat.quantite / maxVendu) * 100}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}