import { useEffect, useState } from 'react'

const API = `http://${window.location.hostname}:8000/api`
const FORMULAIRE_VIDE = { numero: '', capacite: '', statut: 'disponible' }

export default function Tables() {
  const [tables, setTables] = useState([])
  const [formulaire, setFormulaire] = useState(FORMULAIRE_VIDE)
  const [tableEnCours, setTableEnCours] = useState(null) // id de la table en cours de modification
  const [erreur, setErreur] = useState('')

  const chargerTables = () =>
    fetch(`${API}/tables`)
      .then((reponse) => reponse.json())
      .then((donnees) => setTables(donnees))
      .catch(() => setErreur('Impossible de charger les tables. Le serveur Symfony est-il lancé ?'))

  useEffect(() => {
    chargerTables()
  }, [])

  const changer = (evenement) => {
    setFormulaire({ ...formulaire, [evenement.target.name]: evenement.target.value })
  }

  const annuler = () => {
    setFormulaire(FORMULAIRE_VIDE)
    setTableEnCours(null)
    setErreur('')
  }

  // Ajouter (POST) ou modifier (PUT)
  const enregistrer = async (evenement) => {
    evenement.preventDefault()
    setErreur('')

    const url = tableEnCours ? `${API}/tables/${tableEnCours}` : `${API}/tables`
    const reponse = await fetch(url, {
      method: tableEnCours ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        numero: Number(formulaire.numero),
        capacite: Number(formulaire.capacite),
        statut: formulaire.statut,
      }),
    })

    if (!reponse.ok) {
      const donnees = await reponse.json()
      setErreur(donnees.erreur || 'Une erreur est survenue.')
      return
    }

    annuler()
    chargerTables()
  }

  const modifier = (table) => {
    setTableEnCours(table.id)
    setFormulaire({ numero: table.numero, capacite: table.capacite, statut: table.statut })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const supprimer = async (table) => {
    if (!window.confirm(`Supprimer la table n°${table.numero} ?`)) return
    const reponse = await fetch(`${API}/tables/${table.id}`, { method: 'DELETE' })
    if (!reponse.ok) {
      const donnees = await reponse.json()
      setErreur(donnees.erreur || 'Impossible de supprimer cette table.')
      return
    }
    chargerTables()
  }

  return (
    <div className="container py-4">
      <h2 className="h4 mb-3">Les tables</h2>

      {erreur && <div className="alert alert-danger">{erreur}</div>}

      <form onSubmit={enregistrer} className="card card-body mb-4">
        <h3 className="h5">{tableEnCours ? 'Modifier la table' : 'Ajouter une table'}</h3>
        <div className="row g-3">
          <div className="col-md-3">
            <input className="form-control" name="numero" type="number" min="1" placeholder="Numéro" value={formulaire.numero} onChange={changer} required />
          </div>
          <div className="col-md-3">
            <input className="form-control" name="capacite" type="number" min="1" placeholder="Capacité (personnes)" value={formulaire.capacite} onChange={changer} required />
          </div>
          <div className="col-md-3">
            <select className="form-select" name="statut" value={formulaire.statut} onChange={changer}>
              <option value="disponible">Disponible</option>
              <option value="occupee">Occupée</option>
            </select>
          </div>
        </div>
        <div className="mt-3">
          <button type="submit" className="btn btn-primary me-2">
            {tableEnCours ? 'Enregistrer les modifications' : 'Ajouter'}
          </button>
          {tableEnCours && (
            <button type="button" className="btn btn-secondary" onClick={annuler}>Annuler</button>
          )}
        </div>
      </form>

      <table className="table table-striped align-middle">
        <thead>
          <tr>
            <th>Numéro</th>
            <th>Capacité</th>
            <th>Statut</th>
            <th className="text-end">Actions</th>
          </tr>
        </thead>
        <tbody>
          {tables.map((table) => (
            <tr key={table.id}>
              <td>Table {table.numero}</td>
              <td>{table.capacite} personnes</td>
              <td>
                <span className={`badge ${table.statut === 'disponible' ? 'bg-success' : 'bg-danger'}`}>
                  {table.statut === 'disponible' ? 'Disponible' : 'Occupée'}
                </span>
              </td>
              <td className="text-end">
                <button className="btn btn-sm btn-outline-primary me-2" onClick={() => modifier(table)}>Modifier</button>
                <button className="btn btn-sm btn-outline-danger" onClick={() => supprimer(table)}>Supprimer</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}