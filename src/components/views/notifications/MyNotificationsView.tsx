import { Card, Container, Heading } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { FiHome } from 'react-icons/fi'

import { Meta } from '@/components/atoms/Meta/Meta'
import { NotificationsList } from '@/components/molecules/Notifications/NotificationsList'
import {
  inUserSpace,
  WithUserProps,
} from '@/components/templates/AccountManagement/inUserSpace'
import {
  BreadcrumbCurrentLink,
  BreadcrumbLink,
  BreadcrumbRoot,
} from '@/components/ui/breadcrumb'
import { useColorModeValue } from '@/components/ui/color-mode'
import { Link } from '@/routing'

const MyNotifications = () => {
  const { t } = useTranslation('notifications')
  const cardBgColor = useColorModeValue('white', 'gray.800')

  return (
    <>
      <Meta title={t('page.meta')} />
      <Container maxW="4xl" minH="100%">
        <BreadcrumbRoot py={2} color="brand.600">
          <BreadcrumbLink asChild>
            <Link to="/">
              <FiHome />
            </Link>
          </BreadcrumbLink>
          <BreadcrumbCurrentLink>{t('page.title')}</BreadcrumbCurrentLink>
        </BreadcrumbRoot>
        <Heading size="3xl" py="6">
          {t('page.title')}
        </Heading>
        <Card.Root
          mb="20"
          rounded="2xl"
          bgColor={cardBgColor}
          overflow="hidden"
          minH={{ base: 'auto', md: '70vh' }}
        >
          <Card.Body p={0}>
            <NotificationsList variant="page" />
          </Card.Body>
        </Card.Root>
      </Container>
    </>
  )
}

export const MyNotificationsView = inUserSpace((_props: WithUserProps) => (
  <MyNotifications />
))
