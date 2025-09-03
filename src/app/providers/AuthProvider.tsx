import { useEffect } from 'react'
import { useAuthStore } from '@/shared/store/auth'
import { authApi } from '@/shared/api/auth'

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const { setUser, setToken, setIsAuthenticated, setLoading } = useAuthStore()

  useEffect(() => {
    const initAuth = async () => {
      try {
        const token = localStorage.getItem('token')
        if (token) {
          setToken(token)
          const user = await authApi.getProfile()
          setUser(user)
          setIsAuthenticated(true)
        }
      } catch (error) {
        localStorage.removeItem('token')
        setToken(null)
        setUser(null)
        setIsAuthenticated(false)
      } finally {
        setLoading(false)
      }
    }

    initAuth()
  }, [setUser, setToken, setIsAuthenticated, setLoading])

  return <>{children}</>
}
