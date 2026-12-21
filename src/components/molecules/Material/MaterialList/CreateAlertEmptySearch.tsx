import { useMutation } from '@apollo/client/react'
import { Box, Card, Flex, Heading, Icon, Stack, Text } from '@chakra-ui/react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { FaBell, FaCheckCircle, FaPlus, FaRulerCombined } from 'react-icons/fa'
import { toast } from 'react-toastify'

import { useAuth } from '@/auth/useAuth'
import { SearchAlertCard } from '@/components/molecules/Cards/SearchAlertCard/SearchAlertCard'
import { Button } from '@/components/ui/button'
import { useColorModeValue } from '@/components/ui/color-mode'
import { EmptyState } from '@/components/ui/empty-state'
import { LinkButton } from '@/components/ui/link-button'
import {
  CreateAlertEmptySearchDocument,
  MyAlertsDocument,
  SearchAlertFragment,
} from '@/graphql/api/generated'
import { useTracking } from '@/hooks/useTracking'
import { PoolingRoutes, UserRoutes } from '@/routes/_hooks/routes.enum'
import { Link, useLocation, useNavigate } from '@/routing'

export const CreateAlertEmptySearch = ({
  searchTerms,
  alert: existingAlert,
  canShowEmptyCreateMessage = true,
}: {
  searchTerms: string
  alert?: SearchAlertFragment
  canShowEmptyCreateMessage?: boolean
}) => {
  const { t } = useTranslation()
  const auth = useAuth()
  const [create] = useMutation(CreateAlertEmptySearchDocument)
  const [alert, setAlert] = useState<SearchAlertFragment | undefined>(
    existingAlert
  )
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const { captureEvent } = useTracking()

  const onSubmit = (name: string) => {
    captureEvent('alert_creation_started', {
      alert_name: name,
      search_terms: searchTerms,
      creation_context: 'empty_search',
    })

    create({
      variables: {
        name,
      },
      // The search itself is `no-cache`: refetching it would only cost a request. The alert
      // shows from the mutation result; only "My alerts" lives in the cache.
      refetchQueries: [
        {
          query: MyAlertsDocument,
          variables: {
            first: 9,
          },
        },
      ],
      onCompleted: ({ createMaterialSearchAlert }) => {
        captureEvent('alert_created', {
          alert_id: createMaterialSearchAlert?.materialSearchAlert?.id,
          alert_name: name,
          search_terms: searchTerms,
          creation_context: 'empty_search',
        })

        toast.success(t('toasts:pooling.search.notFound.alert.created.success'))
        setAlert(createMaterialSearchAlert?.materialSearchAlert)
      },
      onError: (error) => {
        captureEvent('alert_creation_error', {
          alert_name: name,
          search_terms: searchTerms,
          error_message: error.message,
          creation_context: 'empty_search',
        })
      },
    })
  }

  return (
    <Card.Root
      bg={useColorModeValue('white', 'gray.900')}
      // Nos Communs : marges raisonnables sur téléphone (p={50} = 200 px élargissait la page).
      p={{ base: 2, md: 8 }}
      w={{ base: 'full', md: '50%' }}
      maxW="full"
      m={{ base: '16px auto', md: '50px auto' }}
    >
      <Card.Body>
        {(searchTerms &&
          ((!alert && (
            <>
              <Heading mt="4" fontWeight="extrabold">
                {t('pooling.index.search.notFound.title')}
              </Heading>
              <Heading mt="4" fontSize={'lg'} fontWeight="extrabold">
                {t('pooling.index.search.notFound.alert.create.title')}
              </Heading>
              <Text fontSize={'md'} my={5}>
                {t('pooling.index.search.notFound.alert.create.description', {
                  context: auth?.user?.gender || undefined,
                })}
              </Text>
              <Button
                colorPalette="brand"
                w={{ base: 'full', md: 'auto' }}
                minW={{ md: 240 }}
                whiteSpace="normal"
                onClick={() => {
                  if (auth?.user) {
                    onSubmit(searchTerms)
                  } else {
                    toast(t('global:please.login'))
                    navigate(UserRoutes.Login, {
                      state: {
                        from: pathname,
                      },
                    })
                  }
                }}
              >
                <FaBell />
                {t('pooling.index.search.notFound.alert.create.button')}
              </Button>
            </>
          )) || (
            <Stack align={'center'} gap={5}>
              <Text color={'green.400'}>
                <FaCheckCircle size={100} />
              </Text>
              <Heading mt="4" fontWeight="extrabold">
                {t('pooling.index.search.notFound.alert.created.title')}
              </Heading>
              <Text>
                {t('pooling.index.search.notFound.alert.created.description', {
                  context: auth?.user?.gender || undefined,
                })}
              </Text>

              <Box className="light">
                {alert && (
                  <SearchAlertCard
                    alert={alert}
                    button={
                      <LinkButton colorPalette="brand" minW={240} asChild>
                        <Link to={PoolingRoutes.MyAlerts}>
                          <FaBell />
                          {t('pooling.searchAlerts.item.gotToList.button')}
                        </Link>
                      </LinkButton>
                    }
                  />
                )}
              </Box>
            </Stack>
          ))) || (
          <Flex gap={5} alignItems={'center'}>
            {canShowEmptyCreateMessage && (
              <EmptyState
                title={t('pooling.index.search.emptyState.title')}
                description={t('pooling.index.search.emptyState.description')}
              >
                <Button asChild zIndex={2}>
                  <Link to={PoolingRoutes.New}>
                    <FaPlus />
                    {t('pooling.index.search.emptyState.button')}
                  </Link>
                </Button>
              </EmptyState>
            )}
            <Box w={100} h={100}>
              <Icon as={FaRulerCombined} boxSize="100%" color="brand.fg" />
            </Box>
          </Flex>
        )}
      </Card.Body>
    </Card.Root>
  )
}
