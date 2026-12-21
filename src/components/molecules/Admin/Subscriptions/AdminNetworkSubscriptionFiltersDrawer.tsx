import {
  Combobox,
  Field,
  Separator,
  Stack,
  useFilter,
  useListCollection,
} from '@chakra-ui/react'
import React, { useEffect, useMemo } from 'react'
import { useTranslation } from 'react-i18next'

import { AdminNetworksForSubscriptionsQuery } from '@/graphql/api/generated'
import {
  SubscriptionsFilterFormData,
  useAdminSubscriptionFiltersActions,
  useAdminSubscriptionFiltersManager,
} from '@/stores/adminFiltersStore'

import { AdminFilterDrawer } from '../Common/AdminFilterDrawer'

type Props = {
  onFiltersChange: (filters: SubscriptionsFilterFormData) => void
  isLoading?: boolean
  isOpen: boolean
  onClose: () => void
  onToggle: () => void
  networks?: AdminNetworksForSubscriptionsQuery['networks']
}

const STATUS_OPTIONS = [
  { value: 'TRIAL', labelKey: 'trial' },
  { value: 'ACTIVE', labelKey: 'active' },
  { value: 'WAITING_PAYMENT', labelKey: 'waitingPayment' },
  { value: 'FORMAL_NOTICED', labelKey: 'formalNoticed' },
  { value: 'SUSPENDED', labelKey: 'suspended' },
  { value: 'STOPPED', labelKey: 'stopped' },
  { value: 'EXPIRED', labelKey: 'expired' },
  { value: 'CANCELED', labelKey: 'canceled' },
]

export const AdminNetworkSubscriptionFiltersDrawer = ({
  onFiltersChange,
  isLoading,
  isOpen,
  onClose,
  onToggle,
  networks,
}: Props) => {
  const { t } = useTranslation()
  const { filters, resetFilters } = useAdminSubscriptionFiltersManager()
  const { setFilter } = useAdminSubscriptionFiltersActions()

  const { contains } = useFilter({ sensitivity: 'base' })
  const { collection: statusCollection } = useListCollection({
    initialItems: STATUS_OPTIONS.map((status) => ({
      value: status.value,
      label: t(`admin:subscriptions.status.${status.labelKey}`),
    })),
    filter: contains,
  })

  const networkOptions = useMemo(
    () =>
      networks?.edges
        ?.map((edge) => edge?.node)
        .filter((node) => node !== undefined)
        .map((network) => ({
          value: network.id,
          label: network.name,
        })) || [],
    [networks?.edges]
  )
  const { collection: networkCollection } = useListCollection({
    initialItems: networkOptions,
    filter: contains,
  })

  useEffect(() => {
    onFiltersChange(filters)
  }, [filters, onFiltersChange])

  return (
    <AdminFilterDrawer
      title={t('global:filters')}
      isOpen={isOpen}
      onClose={onClose}
      onReset={resetFilters}
      isLoading={isLoading}
      onToggle={onToggle}
    >
      <Separator />

      <Stack gap="4">
        <Field.Root>
          <Field.Label>{t('admin:subscriptions.filters.status')}</Field.Label>
          <Combobox.Root
            collection={statusCollection}
            value={filters.status ? [filters.status] : []}
            onValueChange={(details) =>
              setFilter('status', details.value?.[0] ?? '')
            }
            width="320px"
            zIndex={1000}
          >
            <Combobox.Control>
              <Combobox.Input
                placeholder={t('admin:subscriptions.filters.statusPlaceholder')}
              />
              <Combobox.IndicatorGroup>
                <Combobox.ClearTrigger />
                <Combobox.Trigger />
              </Combobox.IndicatorGroup>
            </Combobox.Control>
            <Combobox.Positioner>
              <Combobox.Content>
                <Combobox.Empty>
                  {t('admin:subscriptions.filters.noResult')}
                </Combobox.Empty>
                {statusCollection.items.map((item) => (
                  <Combobox.Item item={item} key={item.value}>
                    {item.label}
                    <Combobox.ItemIndicator />
                  </Combobox.Item>
                ))}
              </Combobox.Content>
            </Combobox.Positioner>
          </Combobox.Root>
        </Field.Root>

        <Field.Root>
          <Field.Label>{t('admin:subscriptions.filters.network')}</Field.Label>
          <Combobox.Root
            collection={networkCollection}
            value={filters.networkId ? [filters.networkId] : []}
            onValueChange={(details) =>
              setFilter('networkId', details.value?.[0] ?? '')
            }
            width="320px"
            zIndex={1000}
          >
            <Combobox.Control>
              <Combobox.Input
                placeholder={t(
                  'admin:subscriptions.filters.networkPlaceholder'
                )}
              />
              <Combobox.IndicatorGroup>
                <Combobox.ClearTrigger />
                <Combobox.Trigger />
              </Combobox.IndicatorGroup>
            </Combobox.Control>
            <Combobox.Positioner>
              <Combobox.Content>
                <Combobox.Empty>
                  {t('admin:subscriptions.filters.noResult')}
                </Combobox.Empty>
                {networkCollection.items.map((item) => (
                  <Combobox.Item item={item} key={item.value}>
                    {item.label}
                    <Combobox.ItemIndicator />
                  </Combobox.Item>
                ))}
              </Combobox.Content>
            </Combobox.Positioner>
          </Combobox.Root>
        </Field.Root>
      </Stack>
    </AdminFilterDrawer>
  )
}
