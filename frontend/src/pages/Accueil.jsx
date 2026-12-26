import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

const API = `http://${window.location.hostname}:8000/api`
const BASE = `http://${window.location.hostname}:8000`

export default function Accueil({ monEspace }) {
  const [plats, setPlats] = useState([])

  useEffect(() => {
    fetch(`${API}/plats`)
      .then((reponse) => reponse.json())
      .then((donnees) => setPlats(donnees))
      .catch(() => {})
  }, [])

  // Les trois premiers plats qui ont une photo
  const misEnAvant = plats.filter((plat) => plat.image).slice(0, 3)

  return (
    <div>
      <header
        className="text-white text-center d-flex flex-column justify-content-center align-items-center px-3"
        style={{
          minHeight: '70vh',
          background: "linear-gradient(rgba(0,0,0,0.55), rgba(0,0,0,0.55)), url('/hero.jpg') center/cover #2c2c2c",
        }}
      >
        <h1 className="display-3 fw-bold">Bienvenue</h1>
        <p className="lead mb-4">Une cuisine généreuse, servie avec le sourire.</p>
        <div>
          <Link to="/menu" className="btn btn-primary btn-lg me-2">Voir le menu</Link>
          <Link to={monEspace || '/login'} className="btn btn-outline-light btn-lg">
            {monEspace ? 'Mon espace' : 'Espace personnel'}
          </Link>
        </div>
      </header>

      {misEnAvant.length > 0 && (
        <section className="container py-5">
          <h2 className="h3 text-center mb-4">Nos plats du moment</h2>
          <div className="row row-cols-1 row-cols-md-3 g-4">
            {misEnAvant.map((plat) => (
              <div className="col" key={plat.id}>
                <div className="card h-100 overflow-hidden">
                  <img
                    src={`${BASE}${plat.image}`}
                    alt={plat.nom}
                    style={{ height: 200, objectFit: 'cover', width: '100%' }}
                  />
                  <div className="card-body">
                    <h3 className="h5">{plat.nom}</h3>
                    <p className="text-muted small mb-2">{plat.description}</p>
                    <strong>{plat.prix} DH</strong>
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div className="text-center mt-4">
            <Link to="/menu" className="btn btn-outline-primary">Découvrir tout le menu</Link>
          </div>
        </section>
      )}

      <footer className="text-center text-muted py-4 border-top">
        Pour commander à table, scannez le QR code de votre table.
      </footer>
    </div>
  )
}