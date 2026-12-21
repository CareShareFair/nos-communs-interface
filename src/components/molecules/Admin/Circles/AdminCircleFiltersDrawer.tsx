import {
  Field,
  Input,
  NativeSelect,
  Separator,
  SimpleGrid,
} from '@chakra-ui/react'
import React, { useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { LuSearch } from 'react-icons/lu'

import { InputGroup } from '@/components/ui/input-group'
import { AdminCommunitiesQueryVariables } from '@/graphql/api/generated'
import { useAdminFilters } from '@/hooks/Admin/useAdminFilters'

import { AdminFilterDrawer } from '../Common/AdminFilterDrawer'

type CirclesFilterFormData = {
  name?: string
  slug?: string
  description?: string
  city?: string
  explicitLocationLabel?: string
  invitations_email?: string
  indexable?: string
}

interface Props {
  onFiltersChange: (filters: AdminCommunitiesQueryVariables) => void
  isLoading?: boolean
  isOpen: boolean
  onClose: () => void
}

export const AdminCircleFiltersDrawer = ({
  onFiltersChange,
  isLoading = false,
  isOpen,
  onClose,
}: Props) => {
  const { t } = useTranslation()

  const transformFilters = useCallback(
    (data: CirclesFilterFormData): AdminCommunitiesQueryVariables => ({
      name: data.name === '' ? undefined : data.name,
      slug: data.slug === '' ? undefined : data.slug,
      description: data.description === '' ? undefined : data.description,
      city: data.city === '' ? undefined : data.city,
      explicitLocationLabel:
        data.explicitLocationLabel === ''
          ? undefined
          : data.explicitLocationLabel,
      invitations_email:
        data.invitations_email === '' ? undefined : data.invitations_email,
      indexable: data.indexable === '' ? undefined : data.indexable === '1',
    }),
    []
  )

  const {
    form: { register },
    handleReset,
  } = useAdminFilters({
    defaultValues: {
      name: '',
      slug: '',
      description: '',
      city: '',
      explicitLocationLabel: '',
      invitations_email: '',
      indexable: '',
    },
    onFiltersChange,
    transformFilters,
    debounceMs: 500,
  })

  return (
    <AdminFilterDrawer
      title={t('admin:communities.filters.title')}
      isOpen={isOpen}
      onClose={onClose}
      onReset={handleReset}
      isLoading={isLoading}
    >
      <SimpleGrid columns={1} gap="4">
        <Field.Root>
          <Field.Label>{t('admin:communities.filters.name.title')}</Field.Label>
          <InputGroup startElement={<LuSearch size={16} />}>
            <Input
              placeholder={t('admin:communities.filters.name.placeholder')}
              {...register('name')}
            />
          </InputGroup>
        </Field.Root>

        <Field.Root>
          <Field.Label>{t('admin:communities.filters.slug.title')}</Field.Label>
          <Input
            placeholder={t('admin:communities.filters.slug.placeholder')}
            {...register('slug')}
          />
        </Field.Root>

        <Field.Root>
          <Field.Label>
            {t('admin:communities.filters.description.title')}
          </Field.Label>
          <Input
            placeholder={t('admin:communities.filters.description.placeholder')}
            {...register('description')}
          />
        </Field.Root>

        <Field.Root>
          <Field.Label>{t('admin:communities.filters.city.title')}</Field.Label>
          <Input
            placeholder={t('admin:communities.filters.city.placeholder')}
            {...register('city')}
          />
        </Field.Root>

        <Field.Root>
          <Field.Label>
            {t('admin:communities.filters.explicitLocationLabel.title')}
          </Field.Label>
          <Input
            placeholder={t(
              'admin:communities.filters.explicitLocationLabel.placeholder'
            )}
            {...register('explicitLocationLabel')}
          />
        </Field.Root>

        <Field.Root>
          <Field.Label>
            {t('admin:communities.filters.visibility.title')}
          </Field.Label>
          <NativeSelect.Root {...register('indexable')}>
            <NativeSelect.Field
              placeholder={t(
                'admin:communities.filters.visibility.placeholder'
              )}
            >
              <option value="1">
                {t('admin:communities.filters.visibility.public')}
              </option>
              <option value="0">
                {t('admin:communities.filters.visibility.private')}
              </option>
            </NativeSelect.Field>
            <NativeSelect.Indicator />
          </NativeSelect.Root>
        </Field.Root>
      </SimpleGrid>
    </AdminFilterDrawer>
  )
}
