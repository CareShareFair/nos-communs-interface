import React from 'react'

/**
 * Nos Communs: the address fields no longer draw a Google map (`AddressSearch` uses the
 * site's own geocoder and map engine), so there is no shared map to hold any more. Kept so
 * the forms that wrap their address field in it stay unchanged.
 */
export const MapProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => <>{children}</>
