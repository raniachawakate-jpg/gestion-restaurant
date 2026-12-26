import Accueil from './pages/Accueil.jsx'
import Ticket from './pages/Ticket.jsx'
import Dashboard from './pages/Dashboard.jsx'
import MenuClient from './pages/MenuClient.jsx'
import { useState } from 'react'
import { BrowserRouter, Navigate, NavLink, Route, Routes } from 'react-router-dom'
import Commandes from './pages/Commandes.jsx'
import Cuisine from './pages/Cuisine.jsx'
import Login from './pages/Login.jsx'
import Plats from './pages/Plats.jsx'
import QrCodes from './pages/QrCodes.jsx'
import Tables from './pages/Tables.jsx'

const lireUtilisateur = () => {
  try {
    return JSON.parse(localStorage.getItem('utilisateur'))
  } catch {
    return null
  }
}

// Page d'accueil de chaque rôle
const accueil = (utilisateur) => {
  if (!utilisateur) return '/login'
if (utilisateur.roles.includes('ROLE_ADMIN')) return '/dashboard'
  if (utilisateur.roles.includes('ROLE_CUISINE')) return '/cuisine'
  return '/commandes'
}

// Laisse passer seulement les utilisateurs ayant un des rôles demandés
function Protege({ utilisateur, roles, children }) {
  if (!utilisateur) return <Navigate to="/login" replace />
  if (!utilisateur.roles.some((role) => roles.includes(role))) {
    return <Navigate to={accueil(utilisateur)} replace />
  }
  return children
}

export default function App() {
  const [utilisateur, setUtilisateur] = useState(lireUtilisateur)

  const a = (role) => utilisateur?.roles.includes(role)

  const deconnecter = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('utilisateur')
    setUtilisateur(null)
  }

  return (
    <BrowserRouter>
      {utilisateur && (
        <nav className="navbar navbar-expand navbar-dark bg-dark d-print-none">
          <div className="container">
            <span className="navbar-brand">Restaurant</span>
            <div className="navbar-nav me-auto">
             {a('ROLE_ADMIN') && <NavLink className="nav-link" to="/dashboard">Dashboard</NavLink>}
             {(a('ROLE_SERVEUR') || a('ROLE_ADMIN')) && <NavLink className="nav-link" to="/commandes">Commandes</NavLink>}
              {(a('ROLE_CUISINE') || a('ROLE_ADMIN')) && <NavLink className="nav-link" to="/cuisine">Cuisine</NavLink>}
              {a('ROLE_ADMIN') && <NavLink className="nav-link" to="/plats">Plats</NavLink>}
              {a('ROLE_ADMIN') && <NavLink className="nav-link" to="/tables">Tables</NavLink>}
              {a('ROLE_ADMIN') && <NavLink className="nav-link" to="/qrcodes">QR codes</NavLink>}
            </div>
            <span className="navbar-text me-3">{utilisateur.nom}</span>
            <button className="btn btn-sm btn-outline-light" onClick={deconnecter}>Déconnexion</button>
          </div>
        </nav>
      )}

      <Routes>
        <Route path="/login" element={<Login onLogin={setUtilisateur} />} />
       <Route path="/menu" element={<MenuClient />} />
        <Route path="/dashboard" element={<Protege utilisateur={utilisateur} roles={['ROLE_ADMIN']}><Dashboard /></Protege>} />
        <Route path="/ticket/:id" element={<Protege utilisateur={utilisateur} roles={['ROLE_SERVEUR', 'ROLE_ADMIN']}><Ticket /></Protege>} />
        <Route path="/" element={<Accueil monEspace={utilisateur ? accueil(utilisateur) : null} />} />
        <Route path="/commandes" element={<Protege utilisateur={utilisateur} roles={['ROLE_SERVEUR', 'ROLE_ADMIN']}><Commandes /></Protege>} />
        <Route path="/cuisine" element={<Protege utilisateur={utilisateur} roles={['ROLE_CUISINE', 'ROLE_ADMIN']}><Cuisine /></Protege>} />
        <Route path="/plats" element={<Protege utilisateur={utilisateur} roles={['ROLE_ADMIN']}><Plats /></Protege>} />
        <Route path="/tables" element={<Protege utilisateur={utilisateur} roles={['ROLE_ADMIN']}><Tables /></Protege>} />
        <Route path="/qrcodes" element={<Protege utilisateur={utilisateur} roles={['ROLE_ADMIN']}><QrCodes /></Protege>} />
      </Routes>
    </BrowserRouter>
  )
}