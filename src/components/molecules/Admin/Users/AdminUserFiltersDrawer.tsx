import 'react-datepicker/dist/react-datepicker.min.css'

import { useQuery } from '@apollo/client/react'
import type { SegmentGroupValueChangeDetails } from '@chakra-ui/react'
import {
  Field,
  HStack,
  Input,
  SegmentGroup,
  Separator,
  SimpleGrid,
  Stack,
  Text,
  useFilter,
  useListCollection,
} from '@chakra-ui/react'
import React, { forwardRef, useCallback, useEffect, useMemo } from 'react'
import DatePicker from 'react-datepicker'
import { useTranslation } from 'react-i18next'

import {
  AdminUsersViewQueryVariables,
  CirclesForFilterDocument,
} from '@/graphql/api/generated'
import {
  useAdminUserFiltersActions,
  useAdminUserFiltersManager,
  UsersFilterFormData,
} from '@/stores/adminFiltersStore'

import { AdminFilterDrawer } from '../Common/AdminFilterDrawer'

// Chakra Input wrapper for react-datepicker
const ChakraDateInput = forwardRef<HTMLInputElement, any>((props, ref) => (
  <Input {...props} ref={ref} />
))

type Props = {
  onFiltersChange: (filters: AdminUsersViewQueryVariables) => void
  isLoading?: boolean
  isOpen: boolean
  onClose: () => void
  onToggle: () => void
}

export const AdminUserFiltersDrawer = ({
  onFiltersChange,
  isLoading: _isLoading,
  isOpen,
  onClose,
  onToggle,
}: Props) => {
  const { t } = useTranslation()

  // Zustand filter store
  const { filters, resetFilters } = useAdminUserFiltersManager()
  const { setFilter } = useAdminUserFiltersActions()

  const formatDateForAPI = (date: Date | null): string | undefined => {
    if (!date) return undefined
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    return `${year}/${month}/${day}` // Format YYYY/MM/DD
  }

  const buildCreatedAtFilter = useCallback(
    (dateRange?: { startDate?: Date | null; endDate?: Date | null }) => {
      if (!dateRange) return undefined
      const { startDate, endDate } = dateRange
      if (!startDate && !endDate) return undefined

      const filter: any = {}
      if (startDate) filter.after = formatDateForAPI(startDate)
      if (endDate) filter.before = formatDateForAPI(endDate)

      // L'API attend un tableau d'objets UserFilter_CreatedAt
      return [filter]
    },
    []
  )

  const transformFilters = useCallback(
    (data: UsersFilterFormData): AdminUsersViewQueryVariables => {
      const createdAtFilter = buildCreatedAtFilter(data.dateRange)
      return {
        firstname: data.firstname === '' ? undefined : data.firstname,
        lastname: data.lastname === '' ? undefined : data.lastname,
        postalCode: data.postalCode === '' ? undefined : data.postalCode,
        email: data.email === '' ? undefined : data.email,
        isFakeUser: data.fakeUser === '1',
        createdAt: createdAtFilter,
        // Note: circleMembership filters are not available in the current UsersQuery schema
        // They would need to be added to the GraphQL schema and regenerated
      }
    },
    [buildCreatedAtFilter]
  )

  // Apply filters when store changes
  useEffect(() => {
    const transformedFilters = transformFilters(filters)
    onFiltersChange(transformedFilters)
  }, [filters, transformFilters, onFiltersChange])

  // Date range handlers
  const handleStartDateChange = (date: Date | null) => {
    setFilter('dateRange', { ...filters.dateRange, startDate: date })
  }

  const handleEndDateChange = (date: Date | null) => {
    setFilter('dateRange', { ...filters.dateRange, endDate: date })
  }

  const handleReset = () => {
    resetFilters()
  }

  // Load communities
  const { data: circlesData } = useQuery(CirclesForFilterDocument)

  const circles = useMemo(() => {
    if (!circlesData?.circles?.edges) return []
    return circlesData.circles.edges
      .map((edge: any) => edge.node)
      .filter((circle: any) => circle)
  }, [circlesData])

  // Community combobox options
  const { contains } = useFilter({ sensitivity: 'base' })

  // Shape data for useListCollection
  const circleItems = useMemo(() => {
    return circles.map((circle: any) => ({
      label: circle.name,
      value: circle.slug,
      id: circle.id,
      name: circle.name,
      slug: circle.slug,
      subscription: circle.networks?.edges?.[0]?.node?.subscription,
    }))
  }, [circles])

  useListCollection({
    initialItems: circleItems,
    filter: contains,
    itemToString: (item: any) => item.name,
    itemToValue: (item: any) => item.slug,
  })

  return (
    <AdminFilterDrawer
      title={t('global:filters')}
      isOpen={isOpen}
      onClose={onClose}
      onReset={handleReset}
      isLoading={_isLoading}
      onToggle={onToggle}
    >
      <Separator />

      <SimpleGrid columns={1} gap="4">
        <Field.Root>
          <Field.Label>
            {t('admin:accountManagement.users.table.firstname')}
          </Field.Label>
          <Input
            value={filters.firstname || ''}
            onChange={(e) => setFilter('firstname', e.target.value)}
            placeholder="Prénom..."
            variant="outline"
          />
        </Field.Root>

        <Field.Root>
          <Field.Label>
            {t('admin:accountManagement.users.table.lastname')}
          </Field.Label>
          <Input
            value={filters.lastname || ''}
            onChange={(e) => setFilter('lastname', e.target.value)}
            placeholder="Nom..."
            variant="outline"
          />
        </Field.Root>

        <Field.Root>
          <Field.Label>
            {t('admin:accountManagement.users.table.email')}
          </Field.Label>
          <Input
            value={filters.email || ''}
            onChange={(e) => setFilter('email', e.target.value)}
            placeholder="Email..."
            variant="outline"
          />
        </Field.Root>

        <Field.Root>
          <Field.Label>
            {t('admin:accountManagement.users.table.postalCode')}
          </Field.Label>
          <Input
            value={filters.postalCode || ''}
            onChange={(e) => setFilter('postalCode', e.target.value)}
            placeholder="Code postal..."
            variant="outline"
          />
        </Field.Root>

        <Field.Root>
          <Field.Label>
            {t('admin:accountManagement.users.table.type.label')}
          </Field.Label>
          <SegmentGroup.Root
            value={filters.fakeUser === '1' ? 'fake' : 'real'}
            onValueChange={(details: SegmentGroupValueChangeDetails) => {
              setFilter('fakeUser', details.value === 'fake' ? '1' : '0')
            }}
            size="sm"
          >
            <SegmentGroup.Indicator />
            <SegmentGroup.Item value="real">
              <SegmentGroup.ItemText>
                {t('admin:accountManagement.users.table.type.real')}
              </SegmentGroup.ItemText>
              <SegmentGroup.ItemHiddenInput />
            </SegmentGroup.Item>
            <SegmentGroup.Item value="fake">
              <SegmentGroup.ItemText>
                {t('admin:accountManagement.users.table.type.fake')}
              </SegmentGroup.ItemText>
              <SegmentGroup.ItemHiddenInput />
            </SegmentGroup.Item>
          </SegmentGroup.Root>
        </Field.Root>
      </SimpleGrid>

      <Separator />

      {/* Filtre de dates */}
      <Stack gap="3">
        <Text fontSize="sm" fontWeight="medium">
          {t('admin:accountManagement.users.filters.createdAt.title')}
        </Text>
        <HStack gap="4" align="end">
          <Field.Root flex="1">
            <Field.Label>
              {t(
                'admin:accountManagement.users.filters.createdAt.startDate.title'
              )}
            </Field.Label>
            <div
              className="custom-datepicker"
              style={{ position: 'relative', zIndex: 1000 }}
            >
              <DatePicker
                selected={filters.dateRange?.startDate || null}
                onChange={handleStartDateChange}
                customInput={<ChakraDateInput />}
                placeholderText={t(
                  'admin:accountManagement.users.filters.createdAt.startDate.placeholder'
                )}
                dateFormat="dd/MM/yyyy"
                isClearable
                maxDate={filters.dateRange?.endDate || undefined}
                popperProps={{
                  strategy: 'fixed',
                }}
                popperClassName="date-picker-popper"
              />
            </div>
          </Field.Root>

          <Field.Root flex="1">
            <Field.Label>
              {t(
                'admin:accountManagement.users.filters.createdAt.endDate.title'
              )}
            </Field.Label>
            <div
              className="custom-datepicker"
              style={{ position: 'relative', zIndex: 1000 }}
            >
              <DatePicker
                selected={filters.dateRange?.endDate || null}
                onChange={handleEndDateChange}
                customInput={<ChakraDateInput />}
                placeholderText={t(
                  'admin:accountManagement.users.filters.createdAt.endDate.placeholder'
                )}
                dateFormat="dd/MM/yyyy"
                isClearable
                minDate={filters.dateRange?.startDate || undefined}
                popperProps={{
                  strategy: 'fixed',
                }}
                popperClassName="date-picker-popper"
              />
            </div>
          </Field.Root>
        </HStack>
      </Stack>
    </AdminFilterDrawer>
  )
}
