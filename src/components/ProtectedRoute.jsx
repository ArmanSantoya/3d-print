import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export function ProtectedRoute({ element, requiresDashboardAccess = false }) {
  const { user, loading, hasAccess, loadingAccess, accessError, retryAccess, logout } = useAuth()

  if (loading || (requiresDashboardAccess && loadingAccess)) {
    return (
      <div style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        minHeight: '100vh',
        fontSize: '18px',
        color: '#666'
      }}>
        Cargando...
      </div>
    )
  }

  // Not logged in - redirect to login
  if (!user) {
    return <Navigate to="/login" replace />
  }

  if (requiresDashboardAccess && accessError) {
    return (
      <div role="alert" style={{ textAlign: 'center', padding: '4rem 1rem', color: '#666' }}>
        <p>No se pudieron verificar tus permisos.</p>
        <button type="button" className="btn btn-primary" onClick={retryAccess}>Reintentar</button>{' '}
        <button type="button" className="btn btn-secondary" onClick={logout}>Cerrar sesión</button>
      </div>
    )
  }

  // Dashboard access required but user doesn't have it
  if (requiresDashboardAccess && !hasAccess) {
    return <Navigate to="/calculator" replace />
  }

  return element
}
