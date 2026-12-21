import { Flex } from '@chakra-ui/react'
import { type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { LuPlus } from 'react-icons/lu'

import { useAuth } from '@/auth/useAuth'
import { RainbowButton } from '@/components/atoms/Button'
import { CtaVertical } from '@/components/molecules/CTA/CtaVertical'
import { NetworksRoutes } from '@/routes/_hooks/routes.enum'
import { Link } from '@/routing'

export const MyNetworksEmptyState = () => {
  const { t } = useTranslation()
  const auth = useAuth()

  const buttons: { key: string; component: ReactNode }[] = [
    {
      key: 'createNetwork',
      component: (
        <RainbowButton asChild size="lg" px={8} py={6} fontSize="lg">
          <Link to={NetworksRoutes.New}>
            <Flex gap={3} alignItems="center" justifyContent="center">
              <LuPlus size={22} />
              {t('networks.my_networks.index.actions.createMyFirstNetwork')}
            </Flex>
          </Link>
        </RainbowButton>
      ),
    },
  ]

  return (
    <CtaVertical
      tagline={t('networks.my_networks.index.empty.tagLine')}
      title={t('networks.my_networks.index.empty.title', {
        context: auth.user?.gender,
      })}
      description={t('networks.my_networks.index.empty.description')}
      emphasisColor="brand.fg"
      buttons={buttons}
    />
  )
}
