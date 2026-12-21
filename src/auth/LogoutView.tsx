import React, { useEffect } from 'react'

import { client } from '@/apollo/main/client'
import { useNavigate } from '@/routing'

import { useAuth } from './useAuth'

export const LogoutView = () => {
  const navigate = useNavigate()
  const auth = useAuth()
  useEffect(() => {
    const performLogout = async () => {
      localStorage.removeItem('contextIri')
      localStorage.removeItem('contextName')
      localStorage.removeItem('switchingTo')

      try {
        await auth.signout(async () => {
          try {
            await client.clearStore()
          } catch (error) {
            console.warn('Error resetting Apollo store:', error)
          }
          navigate('/', { replace: true })
        })
      } catch (error) {
        console.warn('Logout:', error)
        navigate('/', { replace: true })
      }
    }

    void performLogout()
  }, [auth, navigate])

  return <div />
}
