import { useEffect, useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'

const API = `http://${window.location.hostname}:8000/api`

export default function QrCodes() {
  const [tables, setTables] = useState([])
  const [erreur, setErreur] = useState('')

  useEffect(() => {
    fetch(`${API}/tables`)
      .then((reponse) => reponse.json())
      .then((donnees) => setTables(donnees))
      .catch(() => setErreur('Impossible de charger les tables.'))
  }, [])

  return (
    <div className="container py-4">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h2 className="h3 mb-0">QR codes des tables</h2>
        <button className="btn btn-primary d-print-none" onClick={() => window.print()}>
          Imprimer
        </button>
      </div>

      {erreur && <div className="alert alert-danger">{erreur}</div>}

      <div className="row g-4">
        {tables.map((table) => (
          <div className="col-6 col-md-3" key={table.id}>
            <div className="card text-center h-100">
              <div className="card-body">
                <h3 className="h5">Table {table.numero}</h3>
                <QRCodeSVG
                 value={`${window.location.origin}/menu?table=${table.numero}`}
                  size={140}
                />
                <p className="text-muted small mt-2 mb-0">Scannez pour voir le menu</p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}