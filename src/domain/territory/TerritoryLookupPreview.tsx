import {
  Badge,
  Box,
  Button,
  HStack,
  Spinner,
  Stack,
  Text,
} from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { LuLandmark } from 'react-icons/lu'

import { Alert } from '@/components/ui/alert'

import { formatPopulation } from './population'
import type { TerritoryLookupState } from './territoryLookupState'
import { organizationTypeKey } from './territoryStatus'

type TerritoryLookupPreviewProps = {
  lookup: TerritoryLookupState
  /** Offered when the directory does not know the SIRET: switch to a declared population. */
  onDeclareInstead?: () => void
}

/**
 * What the directory says about the SIRET being typed. Rendered inside a polite live region by
 * {@link SiretField}, so screen readers hear the result without losing their place.
 */
export const TerritoryLookupPreview = ({
  lookup,
  onDeclareInstead,
}: TerritoryLookupPreviewProps) => {
  const { t, i18n } = useTranslation()

  switch (lookup.status) {
    case 'loading':
      return (
        <HStack gap="2" color="fg.muted" fontSize="sm">
          <Spinner size="xs" />
          <Text>{t('territory.lookup.loading')}</Text>
        </HStack>
      )
    case 'found': {
      const { territory } = lookup
      const typeKey = organizationTypeKey(territory.type)
      return (
        <HStack
          align="flex-start"
          gap="3"
          p="3"
          rounded="lg"
          borderWidth="1px"
          borderColor="green.muted"
          bg="green.subtle"
        >
          <Box
            p="2"
            rounded="md"
            bg="green.solid"
            color="green.contrast"
            flexShrink={0}
          >
            <LuLandmark aria-hidden />
          </Box>
          <Stack gap="0.5" minW={0}>
            <HStack gap="2" wrap="wrap">
              <Text fontWeight="semibold">{territory.name}</Text>
              {typeKey && (
                <Badge colorPalette="green" variant="outline" size="sm">
                  {t(`territory.organizationType.${typeKey}`)}
                </Badge>
              )}
            </HStack>
            <Text fontSize="sm" color="fg.muted">
              {territory.population != null
                ? t('territory.population.fromInsee', {
                    count: territory.population,
                    population: formatPopulation(
                      territory.population,
                      i18n.language
                    ),
                  })
                : t('territory.population.notProvided')}
            </Text>
          </Stack>
        </HStack>
      )
    }
    case 'unknown':
      return (
        <Alert status="warning" title={t('territory.lookup.unknown.title')}>
          <Stack gap="2" align="flex-start">
            <Text>{t('territory.lookup.unknown.description')}</Text>
            {onDeclareInstead && (
              <Button
                size="xs"
                variant="outline"
                colorPalette="orange"
                onClick={onDeclareInstead}
              >
                {t('territory.lookup.unknown.declare')}
              </Button>
            )}
          </Stack>
        </Alert>
      )
    case 'unavailable':
      return (
        <Alert status="info" title={t('territory.lookup.unavailable.title')}>
          {t('territory.lookup.unavailable.description')}
        </Alert>
      )
    default:
      return null
  }
}
