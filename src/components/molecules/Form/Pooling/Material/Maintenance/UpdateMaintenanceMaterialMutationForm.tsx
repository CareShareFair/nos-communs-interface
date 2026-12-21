import { useMutation } from '@apollo/client/react'
import {
  Button,
  HStack,
  Input,
  NativeSelect,
  Stack,
  Textarea,
} from '@chakra-ui/react'
import { useEffect } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { toast } from 'react-toastify'

import { useColorModeValue } from '@/components/ui/color-mode'
import { Field } from '@/components/ui/field'
import {
  MaterialMaintenanceLogBookDocument,
  UpdateMaintenanceMaterialInstanceDocument,
} from '@/graphql/api/generated'
import { formatDateForInput } from '@/utils/date'

type FormValues = {
  maintenance: {
    condition: string
    notes: string
    lastTechnicalCheck: string
    nextScheduledCheck: string
    lastCleaningAt: string
    /** Days, as typed ('' turns cleaning tracking off). */
    cleaningFrequencyDays: string
  }
  preciseLocation: string
  status: string
  /** Euros, as typed. */
  purchasePrice: string
  acquiredAt: string
}

export type MaintenanceFormDefaultValues = {
  maintenance?: {
    id?: string
    condition?: string
    notes?: string
    lastTechnicalCheck?: string
    nextScheduledCheck?: string
    lastCleaningAt?: string
    cleaningFrequencyDays?: number
  }
  preciseLocation?: string
  status?: string
  purchasePriceInCents?: number
  acquiredAt?: string
}

const centsToEuros = (cents?: number) =>
  cents != null ? String(cents / 100) : ''

const eurosToCents = (euros: string): number | null => {
  const value = Number.parseFloat(euros.replace(',', '.'))
  return Number.isFinite(value) && value >= 0 ? Math.round(value * 100) : null
}

const frequencyToInput = (days?: number) =>
  days != null && days > 0 ? String(days) : ''

const inputToFrequency = (value: string): number | null => {
  const days = Number.parseInt(value, 10)
  return Number.isFinite(days) && days > 0 ? days : null
}

type Props = {
  defaultValues?: MaintenanceFormDefaultValues
  instanceId: string
  onSuccess?: () => void
}

export const UpdateMaintenanceMaterialMutationForm = ({
  defaultValues,
  instanceId,
  onSuccess,
}: Props) => {
  const {
    register,
    control,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<FormValues>({
    defaultValues: {
      preciseLocation: defaultValues?.preciseLocation || '',
      status: defaultValues?.status || 'available',
      purchasePrice: centsToEuros(defaultValues?.purchasePriceInCents),
      acquiredAt: defaultValues?.acquiredAt?.split('T')[0] ?? '',
      maintenance: {
        condition: defaultValues?.maintenance?.condition || '',
        notes: defaultValues?.maintenance?.notes || '',
        lastTechnicalCheck:
          defaultValues?.maintenance?.lastTechnicalCheck || '',
        nextScheduledCheck:
          defaultValues?.maintenance?.nextScheduledCheck || '',
        lastCleaningAt:
          defaultValues?.maintenance?.lastCleaningAt?.split('T')[0] ?? '',
        cleaningFrequencyDays: frequencyToInput(
          defaultValues?.maintenance?.cleaningFrequencyDays
        ),
      },
    },
  })

  useEffect(() => {
    setValue('preciseLocation', defaultValues?.preciseLocation || '')
    setValue('status', defaultValues?.status || 'available')
    setValue('purchasePrice', centsToEuros(defaultValues?.purchasePriceInCents))
    setValue('acquiredAt', defaultValues?.acquiredAt?.split('T')[0] ?? '')
    setValue(
      'maintenance.condition',
      defaultValues?.maintenance?.condition || ''
    )
    setValue('maintenance.notes', defaultValues?.maintenance?.notes || '')
    setValue(
      'maintenance.lastTechnicalCheck',
      formatDateForInput(defaultValues?.maintenance?.lastTechnicalCheck)
    )
    setValue(
      'maintenance.nextScheduledCheck',
      formatDateForInput(defaultValues?.maintenance?.nextScheduledCheck)
    )
    setValue(
      'maintenance.lastCleaningAt',
      defaultValues?.maintenance?.lastCleaningAt?.split('T')[0] ?? ''
    )
    setValue(
      'maintenance.cleaningFrequencyDays',
      frequencyToInput(defaultValues?.maintenance?.cleaningFrequencyDays)
    )
  }, [defaultValues, setValue])

  const { t } = useTranslation()
  const buttonColorScheme = useColorModeValue('yellow', 'yellow')

  const [updateInstance, { loading }] = useMutation(
    UpdateMaintenanceMaterialInstanceDocument,
    { refetchQueries: [MaterialMaintenanceLogBookDocument] }
  )

  const onSubmit = async ({
    maintenance: {
      lastTechnicalCheck,
      nextScheduledCheck,
      lastCleaningAt,
      cleaningFrequencyDays,
      ...otherMaintenanceValues
    },
    preciseLocation,
    status,
    purchasePrice,
    acquiredAt,
  }: FormValues) => {
    const maintenanceId = defaultValues?.maintenance?.id

    try {
      await updateInstance({
        variables: {
          input: {
            id: instanceId,
            preciseLocation,
            status: status || undefined,
            purchasePriceInCents: eurosToCents(purchasePrice),
            acquiredAt: acquiredAt || null,
            maintenance: {
              ...(maintenanceId && { id: maintenanceId }),
              lastTechnicalCheck:
                lastTechnicalCheck === '' ? undefined : lastTechnicalCheck,
              nextScheduledCheck:
                nextScheduledCheck === '' ? undefined : nextScheduledCheck,
              lastCleaningAt: lastCleaningAt || null,
              cleaningFrequencyDays: inputToFrequency(cleaningFrequencyDays),
              ...otherMaintenanceValues,
            },
          },
        },
      })

      toast.success(t('toasts:pooling.logBook.form.update.success'))
      onSuccess?.()
    } catch {
      toast.error(t('toasts:pooling.logBook.form.update.error'))
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <Stack gap={4}>
        <Field
          label={t('pooling.logBook.form.status.label')}
          errorText={errors.status?.message}
        >
          <NativeSelect.Root size="sm">
            <NativeSelect.Field {...register('status')}>
              <option value="available">
                {t('enum.material.instance.status.available')}
              </option>
              <option value="maintenance">
                {t('enum.material.instance.status.maintenance')}
              </option>
              <option value="inactive">
                {t('enum.material.instance.status.inactive')}
              </option>
            </NativeSelect.Field>
            <NativeSelect.Indicator />
          </NativeSelect.Root>
        </Field>

        <Field
          label={t('pooling.logBook.form.condition.label')}
          errorText={errors.maintenance?.condition?.message}
        >
          <Input
            placeholder={t('pooling.logBook.form.condition.placeholder')}
            {...register('maintenance.condition')}
          />
        </Field>

        <Field
          label={t('pooling.logBook.form.preciseLocation.label')}
          errorText={errors.preciseLocation?.message}
        >
          <Input
            placeholder={t('pooling.logBook.form.preciseLocation.placeholder')}
            {...register('preciseLocation')}
          />
        </Field>

        <Field
          label={t('pooling.logBook.form.lastCheck.label')}
          errorText={errors.maintenance?.lastTechnicalCheck?.message}
        >
          <Controller
            name="maintenance.lastTechnicalCheck"
            control={control}
            render={({ field }) => (
              <Input
                {...field}
                type="date"
                placeholder={t('pooling.logBook.form.lastCheck.placeholder')}
              />
            )}
          />
        </Field>

        <Field
          label={t('pooling.logBook.form.nextCheck.label')}
          errorText={errors.maintenance?.nextScheduledCheck?.message}
        >
          <Controller
            name="maintenance.nextScheduledCheck"
            control={control}
            render={({ field }) => (
              <Input
                {...field}
                type="date"
                placeholder={t('pooling.logBook.form.nextCheck.placeholder')}
              />
            )}
          />
        </Field>

        <HStack gap={4} align="flex-start">
          <Field label={t('pooling.logBook.form.lastCleaningAt.label')}>
            <Input type="date" {...register('maintenance.lastCleaningAt')} />
          </Field>
          <Field
            label={t('pooling.logBook.form.cleaningFrequency.label')}
            helperText={t('pooling.logBook.form.cleaningFrequency.helper')}
          >
            <Input
              type="number"
              min={1}
              step={1}
              inputMode="numeric"
              {...register('maintenance.cleaningFrequencyDays')}
            />
          </Field>
        </HStack>

        <Field label={t('pooling.logBook.form.purchasePrice.label')}>
          <Input
            type="number"
            inputMode="decimal"
            min={0}
            step="0.01"
            {...register('purchasePrice')}
          />
        </Field>

        <Field label={t('pooling.logBook.form.acquiredAt.label')}>
          <Input type="date" {...register('acquiredAt')} />
        </Field>

        <Field
          label={t('pooling.logBook.form.notes.label')}
          errorText={errors.maintenance?.notes?.message}
        >
          <Controller
            name="maintenance.notes"
            control={control}
            render={({ field }) => (
              <Textarea
                {...field}
                placeholder={t('pooling.logBook.form.notes.placeholder')}
                rows={5}
              />
            )}
          />
        </Field>

        <Button
          type="submit"
          colorScheme={buttonColorScheme}
          disabled={loading}
          mt={2}
        >
          {t('global:save')}
        </Button>
      </Stack>
    </form>
  )
}
