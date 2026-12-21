import {
  Box,
  BreadcrumbLink,
  Card,
  Container,
  Flex,
  HStack,
  Skeleton,
  Text,
} from '@chakra-ui/react'
import type { ReactNode } from 'react'
import { FiHome } from 'react-icons/fi'

import { H2 } from '@/components/atoms/Heading'
import { Meta } from '@/components/atoms/Meta/Meta'
import {
  TabItem,
  TabNavigationLayout,
} from '@/components/layout/TabNavigationLayout'
import {
  BreadcrumbCurrentLink,
  BreadcrumbRoot,
} from '@/components/ui/breadcrumb'
import { useColorModeValue } from '@/components/ui/color-mode'
import { Link } from '@/routing'

type MembersManagementShellProps = {
  metaTitle: string
  title: string
  description: string
  tabs: TabItem[]
  activeTab: string
  onTabChange: (tabKey: string) => void
  actions?: Array<{ key: string; component: ReactNode }>
  leftActions?: Array<{ key: string; component: ReactNode }>
  loading?: boolean
  primaryAction?: ReactNode
  /** Content rendered between the heading and the tabs card (e.g. stats). */
  headerContent?: ReactNode
  /** Omit when the page already renders its own breadcrumb (e.g. hub pages). */
  breadcrumbs?: Array<{
    key: string
    label: ReactNode
    to?: string
  }>
  children: ReactNode
}

export const MembersManagementShell = ({
  metaTitle,
  title,
  description,
  tabs,
  activeTab,
  onTabChange,
  actions = [],
  leftActions = [],
  loading = false,
  primaryAction,
  headerContent,
  breadcrumbs,
  children,
}: MembersManagementShellProps) => {
  const cardBgColor = useColorModeValue('gray.50', 'gray.800')

  return (
    <>
      <Meta title={metaTitle} />

      <Container>
        {breadcrumbs && (
          <BreadcrumbRoot py={2} color="brand.600">
            <BreadcrumbLink asChild>
              <Link to="/">
                <FiHome />
              </Link>
            </BreadcrumbLink>
            {breadcrumbs.map((breadcrumb, index) => {
              const isLast = index === breadcrumbs.length - 1
              if (isLast) {
                return (
                  <BreadcrumbCurrentLink key={breadcrumb.key}>
                    {breadcrumb.label}
                  </BreadcrumbCurrentLink>
                )
              }
              return (
                <BreadcrumbLink key={breadcrumb.key} asChild>
                  <Link to={breadcrumb.to ?? '#'}>{breadcrumb.label}</Link>
                </BreadcrumbLink>
              )
            })}
          </BreadcrumbRoot>
        )}
        <Flex flexDir="column" gap="5">
          <Flex
            justifyContent="space-between"
            align="end"
            flexWrap="wrap"
            gap="3"
          >
            <H2>{title}</H2>
            {primaryAction}
          </Flex>
          {headerContent}
          {/* Nos Communs : sur téléphone, la carte reste dans l'écran et ce sont
              les tableaux larges qui défilent de côté, dans la carte. */}
          <Card.Root mb="20" rounded="2xl" bgColor={cardBgColor} minW="0">
            <Card.Body gap={{ base: 6, md: 10 }} p={{ base: 4, md: 6 }}>
              <Text color="fg.muted">{description}</Text>
              <TabNavigationLayout
                tabs={tabs}
                activeTab={activeTab}
                onTabChange={onTabChange}
                actions={actions}
                leftActions={leftActions}
              >
                {loading ? (
                  <Flex direction="column" gap={4}>
                    {Array.from({ length: 5 }).map((_, index) => (
                      <HStack key={index} gap={4}>
                        <Skeleton
                          height="48px"
                          width="48px"
                          borderRadius="full"
                        />
                        <Flex flex="1" direction="column" gap={2}>
                          <Skeleton height="12px" width="45%" />
                          <Skeleton height="10px" width="70%" />
                        </Flex>
                      </HStack>
                    ))}
                  </Flex>
                ) : (
                  <Box w="full" maxW="full" overflowX="auto">
                    {children}
                  </Box>
                )}
              </TabNavigationLayout>
            </Card.Body>
          </Card.Root>
        </Flex>
      </Container>
    </>
  )
}
