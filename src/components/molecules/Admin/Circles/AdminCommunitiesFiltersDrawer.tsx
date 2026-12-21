import {
  Combobox,
  Field,
  Input,
  SimpleGrid,
  Textarea,
  useFilter,
  useListCollection,
} from '@chakra-ui/react'
import React, { useCallback, useEffect, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { LuSearch } from 'react-icons/lu'

import { AdminSegmentGroupFilterField } from '@/components/molecules/Admin/Common/AdminSegmentGroupFilterField'
import { InputGroup } from '@/components/ui/input-group'
import { AdminCommunitiesQueryVariables } from '@/graphql/api/generated'
import {
  CommunitiesFilterFormData,
  useAdminCommunityFiltersActions,
  useAdminCommunityFiltersManager,
} from '@/stores/adminFiltersStore'

import { AdminFilterDrawer } from '../Common/AdminFilterDrawer'

/** Which collection the admin communities page is currently listing. */
export type AdminCommunitiesListMode = 'communities' | 'template_networks'

type Props = {
  onCommunitiesFiltersChange: (filters: AdminCommunitiesQueryVariables) => void
  isLoading?: boolean
  isOpen: boolean
  onClose: () => void
  onToggle: () => void
}

export const AdminCommunitiesFiltersDrawer = ({
  onCommunitiesFiltersChange,
  isLoading,
  isOpen,
  onClose,
  onToggle,
}: Props) => {
  const { t } = useTranslation()

  const { filters: communityFilters, resetFilters: resetCommunityFilters } =
    useAdminCommunityFiltersManager()
  const { setFilter: setCommunityFilter, updateFilters } =
    useAdminCommunityFiltersActions()

  const currentTypeValue = useMemo(() => {
    if (communityFilters.isDemo === 'yes') return 'demo'
    if (communityFilters.isDemo === 'no') return 'normal'
    return 'all'
  }, [communityFilters.isDemo])

  const typeSegmentOptions = useMemo(
    () => [
      { value: 'all', label: t('admin:communities.filters.type.all') },
      { value: 'normal', label: t('admin:communities.filters.type.normal') },
      { value: 'demo', label: t('admin:communities.filters.type.demo') },
    ],
    [t]
  )

  const transformCommunityFilters = useCallback(
    (data: CommunitiesFilterFormData): AdminCommunitiesQueryVariables => {
      let demo: boolean | undefined
      if (data.isDemo === 'yes') demo = true
      if (data.isDemo === 'no') demo = false

      return {
        name: data.name === '' ? undefined : data.name,
        slug: data.slug === '' ? undefined : data.slug,
        description: data.description === '' ? undefined : data.description,
        city: data.city === '' ? undefined : data.city,
        indexable:
          data.indexable === '' ? undefined : data.indexable === 'public',
        demo,
      }
    },
    []
  )

  useEffect(() => {
    onCommunitiesFiltersChange(transformCommunityFilters(communityFilters))
  }, [communityFilters, transformCommunityFilters, onCommunitiesFiltersChange])

  const { contains } = useFilter({ sensitivity: 'base' })
  const { collection: filtersIndexableCollection } = useListCollection({
    initialItems: [
      {
        value: 'public',
        label: t('admin:communities.filters.indexable.public'),
      },
      {
        value: 'private',
        label: t('admin:communities.filters.indexable.private'),
      },
    ],
    filter: contains,
  })

  return (
    <AdminFilterDrawer
      title={t('global:filters')}
      isOpen={isOpen}
      onClose={onClose}
      onReset={resetCommunityFilters}
      isLoading={isLoading}
      onToggle={onToggle}
    >
      <SimpleGrid columns={1} gap="4">
        <Field.Root>
          <Field.Label>{t('admin:communities.filters.name.title')}</Field.Label>
          <InputGroup startElement={<LuSearch size={16} />}>
            <Input
              placeholder={t('admin:communities.filters.name.placeholder')}
              value={communityFilters.name || ''}
              onChange={(e) => setCommunityFilter('name', e.target.value)}
              variant="outline"
            />
          </InputGroup>
        </Field.Root>

        <Field.Root>
          <Field.Label>{t('admin:communities.filters.slug.title')}</Field.Label>
          <Input
            placeholder={t('admin:communities.filters.slug.placeholder')}
            value={communityFilters.slug || ''}
            onChange={(e) => setCommunityFilter('slug', e.target.value)}
            variant="outline"
          />
        </Field.Root>

        <Field.Root>
          <Field.Label>
            {t('admin:communities.filters.description.title')}
          </Field.Label>
          <Textarea
            placeholder={t('admin:communities.filters.description.placeholder')}
            value={communityFilters.description || ''}
            onChange={(e) => setCommunityFilter('description', e.target.value)}
            variant="outline"
          />
        </Field.Root>

        <Field.Root>
          <Field.Label>{t('admin:communities.filters.city.title')}</Field.Label>
          <Input
            placeholder={t('admin:communities.filters.city.placeholder')}
            value={communityFilters.city || ''}
            onChange={(e) => setCommunityFilter('city', e.target.value)}
            variant="outline"
          />
        </Field.Root>

        <Combobox.Root
          collection={filtersIndexableCollection}
          onValueChange={(e) => {
            setCommunityFilter(
              'indexable',
              e.items.map((item) => item.value).join(',')
            )
          }}
          zIndex={1000}
          openOnClick
        >
          <Combobox.Label>
            {t('admin:communities.filters.indexable.title')}
          </Combobox.Label>
          <Combobox.Control>
            <Combobox.Input />
            <Combobox.IndicatorGroup>
              <Combobox.ClearTrigger />
              <Combobox.Trigger />
            </Combobox.IndicatorGroup>
          </Combobox.Control>
          <Combobox.Positioner>
            <Combobox.Content>
              <Combobox.Empty>{t('global:noItemsFound')}</Combobox.Empty>
              {filtersIndexableCollection.items.map((item) => (
                <Combobox.Item item={item} key={item.value}>
                  {item.label}
                  <Combobox.ItemIndicator />
                </Combobox.Item>
              ))}
            </Combobox.Content>
          </Combobox.Positioner>
        </Combobox.Root>

        <AdminSegmentGroupFilterField
          label={t('admin:communities.filters.type.label')}
          value={currentTypeValue}
          options={typeSegmentOptions}
          onValueChange={(v) => {
            if (v === 'all') {
              updateFilters({ isDemo: '' })
            } else if (v === 'normal') {
              updateFilters({ isDemo: 'no' })
            } else if (v === 'demo') {
              updateFilters({ isDemo: 'yes' })
            }
          }}
        />
      </SimpleGrid>
    </AdminFilterDrawer>
  )
}
