import { Card, Flex, Heading, HStack, Stack, Text } from '@chakra-ui/react'
import React, { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { LuSearch } from 'react-icons/lu'

import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { savedSearchPath } from '@/components/views/pooling/Search/v2/saved/savedSearchCriteria'
import { SearchAlertFragment } from '@/graphql/api/generated'
import { Link } from '@/routing'

import { SavedSearchCriteriaChips } from './SavedSearchCriteriaChips'

type SearchAlertCardProps = {
  alert: SearchAlertFragment
  /** Action at the top right (delete, or a link where the card is a confirmation). */
  button?: ReactNode
  /** When given, the alert switch is shown and calls back with the wanted state. */
  onToggleAlert?: (id: string, enabled: boolean) => void
  toggling?: boolean
}

/** `2026-06-14T…` → a short localised day. */
const formatDay = (iso: string, language: string): string =>
  new Date(iso).toLocaleDateString(language, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })

/**
 * A saved search: its name, its criteria as chips, when it was saved or last matched, the
 * alert switch (`alertEnabled`) and "reopen the search" (the page URL built from the criteria).
 */
export const SearchAlertCard = ({
  alert,
  button,
  onToggleAlert,
  toggling = false,
}: SearchAlertCardProps) => {
  const { t, i18n } = useTranslation()
  const language = i18n?.language ?? 'fr'
  const date = alert.lastNotifiedAt
    ? t('pooling.my_alerts.item.lastNotified', {
        date: formatDay(alert.lastNotifiedAt, language),
      })
    : alert.createdAt
      ? t('pooling.my_alerts.item.savedAt', {
          date: formatDay(alert.createdAt, language),
        })
      : null

  return (
    <Card.Root
      bg="bg.panel"
      borderWidth="2px"
      borderColor="border.muted"
      p={{ base: 4, md: 5 }}
      rounded="2xl"
      h="full"
    >
      <Card.Body p={0} gap={3}>
        <Flex align="flex-start" gap={3}>
          <Stack gap={1} flex="1" minW={0}>
            <Heading
              as="h3"
              fontFamily="heading"
              textStyle="lg"
              lineClamp={2}
              color="fg"
            >
              {alert.name}
            </Heading>
            {date && (
              <Text textStyle="xs" color="fg.muted">
                {date}
              </Text>
            )}
          </Stack>
          {button}
        </Flex>
        <SavedSearchCriteriaChips alert={alert} />
        <HStack justify="space-between" wrap="wrap" gap={3} mt="auto" pt={1}>
          {onToggleAlert && (
            <Switch
              checked={alert.alertEnabled}
              disabled={toggling}
              colorPalette="brand"
              onCheckedChange={({ checked }) =>
                onToggleAlert(alert.id, checked)
              }
              aria-describedby={undefined}
              title={t(
                alert.alertEnabled
                  ? 'pooling.my_alerts.item.alert.on'
                  : 'pooling.my_alerts.item.alert.off'
              )}
            >
              <Text as="span" fontWeight="bold" textStyle="sm">
                {t('pooling.my_alerts.item.alert.label')}
              </Text>
            </Switch>
          )}
          <Button
            asChild
            size="sm"
            rounded="full"
            variant="outline"
            borderWidth="2px"
            borderColor="fg"
            color="fg"
            fontWeight="bold"
          >
            <Link to={savedSearchPath(alert)}>
              <LuSearch aria-hidden />
              {t('pooling.my_alerts.item.reopen')}
            </Link>
          </Button>
        </HStack>
      </Card.Body>
    </Card.Root>
  )
}
