import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

const API = `http://${window.location.hostname}:8000/api`

export default function Login({ onLogin }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [erreur, setErreur] = useState('')
  const navigate = useNavigate()

  const connecter = async (evenement) => {
    evenement.preventDefault()
    setErreur('')

    try {
      const reponse = await fetch(`${API}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      })
      const donnees = await reponse.json()

      if (!reponse.ok) {
        setErreur(donnees.erreur || 'Connexion impossible.')
        return
      }

      localStorage.setItem('token', donnees.token)
      localStorage.setItem('utilisateur', JSON.stringify(donnees.utilisateur))
      onLogin(donnees.utilisateur)

      const roles = donnees.utilisateur.roles
      if (roles.includes('ROLE_ADMIN')) navigate('/plats')
      else if (roles.includes('ROLE_CUISINE')) navigate('/cuisine')
      else navigate('/commandes')
    } catch {
      setErreur('Impossible de joindre le serveur. Symfony est-il lancé ?')
    }
  }

  return (
    <div className="container py-5" style={{ maxWidth: 420 }}>
      <h1 className="h3 mb-4 text-center">Connexion</h1>

      {erreur && <div className="alert alert-danger">{erreur}</div>}

      <form onSubmit={connecter} className="card card-body">
        <div className="mb-3">
          <label className="form-label">Email</label>
          <input className="form-control" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </div>
        <div className="mb-3">
          <label className="form-label">Mot de passe</label>
          <input className="form-control" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </div>
        <button type="submit" className="btn btn-primary w-100">Se connecter</button>
      </form>
    </div>
  )
}