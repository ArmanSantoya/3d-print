import { useState, useEffect, useCallback } from 'react'
import { usersApi } from '../utils/database'

const TIMEOUT_MS = 8000

const NO_RESULT = { userId: null, hasAccess: false, isSuperAdmin: false, failed: false }

const fetchPermissions = async (user) => {
  await usersApi.getOrCreateProfile(user)
  const hasAccess = await usersApi.checkDashboardAccess(user.email)
  const isSuperAdmin = await usersApi.checkIfSuperAdmin(user.id)
  return { hasAccess, isSuperAdmin }
}

/**
 * Permisos del usuario actual. Se consultan en un efecto, fuera del callback de
 * auth de Supabase, y solo cuando cambia el id del usuario.
 *
 * `loadingAccess` es true mientras no haya respuesta para ESE usuario, así una
 * ruta protegida nunca decide con permisos sin resolver.
 */
export const usePermissionCheck = (user) => {
  const [result, setResult] = useState(NO_RESULT)
  const [attempt, setAttempt] = useState(0)
  const userId = user?.id ?? null

  useEffect(() => {
    if (!userId) {
      setResult(NO_RESULT)
      return
    }

    let cancelled = false
    let timeoutId
    const timeout = new Promise((_, reject) => {
      timeoutId = setTimeout(() => reject(new Error('Tiempo de espera agotado')), TIMEOUT_MS)
    })

    Promise.race([fetchPermissions(user), timeout])
      .then((permissions) => {
        if (!cancelled) setResult({ userId, failed: false, ...permissions })
      })
      .catch((error) => {
        console.error('Error checking user access:', error)
        if (!cancelled) setResult({ ...NO_RESULT, userId, failed: true })
      })
      .finally(() => clearTimeout(timeoutId))

    return () => {
      cancelled = true
      clearTimeout(timeoutId)
    }
  }, [userId, attempt])

  const retry = useCallback(() => {
    setResult(NO_RESULT)
    setAttempt((n) => n + 1)
  }, [])

  const resolved = userId !== null && result.userId === userId

  return {
    hasAccess: resolved && result.hasAccess,
    isSuperAdmin: resolved && result.isSuperAdmin,
    accessError: resolved && result.failed,
    loadingAccess: userId !== null && !resolved,
    retryAccess: retry,
  }
}
