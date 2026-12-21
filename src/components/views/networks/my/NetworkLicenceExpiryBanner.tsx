import { useQuery } from '@apollo/client/react'
import { Box } from '@chakra-ui/react'

import { LicenceExpiryNotice } from '@/components/molecules/Subscription/LicenceExpiryNotice'
import { NetworkLicenceExpiryBannerDocument } from '@/graphql/api/generated'
import { NetworksRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath } from '@/routing'

type Props = {
  slug: string
}

/**
 * The licence expiry notice, on every page of the network space (the licence page included),
 * for the people who can act on it. The licence is only readable by the network's managers:
 * for anyone else the API answers `subscription: null` and nothing shows.
 */
export const NetworkLicenceExpiryBanner = ({ slug }: Props) => {
  const networkIri = generatePath(NetworksRoutes.IRI, { slug })
  const { data } = useQuery(NetworkLicenceExpiryBannerDocument, {
    variables: { id: networkIri },
    // The licence changes outside the app (a payment on the portal, the hourly job): never
    // trust a cache restored from the last visit.
    fetchPolicy: 'cache-and-network',
  })

  const subscription = data?.network?.subscription
  if (!subscription) return null

  return (
    <Box mt="4">
      <LicenceExpiryNotice
        networkIri={networkIri}
        subscription={subscription}
      />
    </Box>
  )
}
