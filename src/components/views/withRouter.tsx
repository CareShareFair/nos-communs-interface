import React, { ComponentType } from 'react'

import { useLocation, useNavigate, useParams } from '@/routing'

interface RouterProps {
  params: {
    [key: string]: string | undefined
  }
  location: ReturnType<typeof useLocation>
  navigate: ReturnType<typeof useNavigate>
}

export function withRouter<T>(Component: ComponentType<RouterProps & T>) {
  const WithRouterComponent = (props: T) => {
    const params = useParams()
    const location = useLocation()
    const navigate = useNavigate()

    return (
      <Component
        {...props}
        params={params}
        location={location}
        navigate={navigate}
      />
    )
  }
  WithRouterComponent.displayName = `WithRouter(${Component.displayName || Component.name || 'Component'})`
  return WithRouterComponent
}
