import { createContext, useContext, useState, useEffect } from 'react'
import { supabase, features } from '../supabase'
import { usePermissionCheck } from '../hooks/usePermissionCheck'

const AuthContext = createContext()

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  const { hasAccess, isSuperAdmin, accessError, loadingAccess, retryAccess } = usePermissionCheck(user)

  useEffect(() => {
    // Red de seguridad: si no llega ningún evento de auth, liberar la UI.
    const timeoutId = setTimeout(() => setLoading(false), 5000)

    // IMPORTANTE: este callback debe ser síncrono y no llamar a Supabase.
    // La librería lo espera mientras se inicializa, y cualquier consulta hecha
    // aquí espera a que termine de inicializarse: se bloquean entre sí.
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      console.log('Auth event:', event)
      const nextUser = session?.user ?? null
      // Mismo usuario (refresco de token, volver a la pestaña): no cambiar el estado
      setUser((prev) =>
        prev && nextUser && prev.id === nextUser.id && event !== 'USER_UPDATED' ? prev : nextUser
      )
      setLoading(false)
      clearTimeout(timeoutId)
    })

    return () => {
      clearTimeout(timeoutId)
      subscription?.unsubscribe()
    }
  }, [])

  const signInWithGoogle = async () => {
    if (!features.googleAuth) {
      throw new Error('Google authentication is disabled')
    }
    try {
      const origin = window.location.origin
      const redirectUrl = origin + '/3d-print/'
      console.log('Redirecting OAuth to:', redirectUrl)
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: redirectUrl },
      })
      if (error) throw error
    } catch (error) {
      console.error('Error signing in with Google:', error)
      throw error
    }
  }

  const signInWithEmail = async (email, password) => {
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) throw error
      return data
    } catch (error) {
      console.error('Error signing in with email:', error)
      throw error
    }
  }

  const signUpWithEmail = async (email, password, fullName = '') => {
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { full_name: fullName } }
      })
      if (error) throw error
      return data
    } catch (error) {
      console.error('Error signing up with email:', error)
      throw error
    }
  }

  const getUserName = () => {
    if (!user) return null
    return user.user_metadata?.full_name || user.email?.split('@')[0]
  }

  // Limpia todo rastro de sesion: tokens de Supabase en localStorage y
  // sessionStorage. Preserva la `config` del calculador.
  const clearAuthStorage = () => {
    try {
      const authKeyPatterns = [/^sb-/i, /^supabase\./i, /auth-token$/i]
      const lsKeysToRemove = []
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i)
        if (key && authKeyPatterns.some((pattern) => pattern.test(key))) {
          lsKeysToRemove.push(key)
        }
      }
      lsKeysToRemove.forEach((key) => localStorage.removeItem(key))
      sessionStorage.clear()
    } catch (err) {
      console.warn('No se pudo limpiar el storage de auth:', err)
    }
  }

  // Logout robusto: SIEMPRE limpia estado local + storage y redirige a /login,
  // sin importar si la sesion esta activa, expirada o ya invalida en Supabase.
  // Si supabase.auth.signOut() falla (sesion perdida, error de red, token
  // invalido), igual completamos el cierre local para no dejar al usuario
  // atrapado en una sesion zombi.
  const logout = async () => {
    try {
      // Con un máximo de espera: el botón debe responder aunque Supabase no lo haga
      const { error } = await Promise.race([
        supabase.auth.signOut(),
        new Promise((_, reject) => setTimeout(() => reject(new Error('signOut sin respuesta')), 3000)),
      ])
      if (error) {
        console.warn('supabase.signOut() reporto error, continuando con limpieza local:', error.message)
      }
    } catch (error) {
      console.warn('supabase.signOut() lanzo excepcion, continuando con limpieza local:', error)
    } finally {
      setUser(null)
      clearAuthStorage()
      const target = '/3d-print/login'
      if (typeof window !== 'undefined' && window.location.pathname !== target) {
        window.location.replace(target)
      }
    }
  }

  return (
    <AuthContext.Provider value={{
      user,
      loading,
      hasAccess,
      isSuperAdmin,
      loadingAccess,
      accessError,
      retryAccess,
      signInWithGoogle,
      signInWithEmail,
      signUpWithEmail,
      logout,
      getUserName,
      features
    }}>
      {children}
    </AuthContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
