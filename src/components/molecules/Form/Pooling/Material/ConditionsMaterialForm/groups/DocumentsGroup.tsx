import React from 'react'
import { Controller, useFormContext, useWatch } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { LuFileText } from 'react-icons/lu'

import { GroupAccordionItem } from '@/components/molecules/accordions'
import { EditMaterialFormFormValues } from '@/components/molecules/Form/Pooling/Material/types'

import { DocumentRequirementFields } from '../components/DocumentRequirementFields'
import { BookingDocumentPolicy } from '../hooks/useBookingDocumentPolicy'

export interface DocumentsGroupProps {
  policy: BookingDocumentPolicy
  /** Personal materials cannot require a contract. */
  isUserContext?: boolean
  /** A community outside any network cannot require a contract either. */
  isIndependentCommunity?: boolean
  summary: string
}

/** Booking document (contract vs report) and insurance requirement. */
export const DocumentsGroup = ({
  policy,
  isUserContext,
  isIndependentCommunity,
  summary,
}: DocumentsGroupProps) => {
  const { t } = useTranslation()
  const { control, setValue } = useFormContext<EditMaterialFormFormValues>()
  const requireValidInsurance = useWatch({
    control,
    name: 'requireValidInsurance',
  })

  return (
    <GroupAccordionItem
      value="document"
      icon={<LuFileText size={20} />}
      colorScheme="green"
      title={t('pooling.form.conditions.groups.document.title')}
      summary={summary}
      mb={0}
    >
      <Controller
        name="bookingDocumentKindOverride"
        control={control}
        render={({ field: { value: override, onChange } }) => (
          <DocumentRequirementFields
            documentType={
              policy.mayOverride
                ? (override ?? null)
                : (policy.forcedKind ?? policy.policyDerivedKind)
            }
            onDocumentTypeChange={(value) => {
              if (!policy.mayOverride) return
              onChange(value)
            }}
            isDocumentTypeDisabled={!policy.mayOverride}
            insuranceRequired={requireValidInsurance}
            onInsuranceRequiredChange={(value) =>
              // Nos Communs (lot B) : compte comme une modification (garde de sortie, brouillon).
              setValue('requireValidInsurance', value, { shouldDirty: true })
            }
            isUserContext={isUserContext}
            isIndependentCommunity={isIndependentCommunity}
          />
        )}
      />
    </GroupAccordionItem>
  )
}
