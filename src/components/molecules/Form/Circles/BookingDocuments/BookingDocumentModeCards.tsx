import { Field, Flex } from '@chakra-ui/react'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { LuFileText, LuSignature } from 'react-icons/lu'

import { RadioCardItem, RadioCardRoot } from '@/components/ui/radio-card'
import { BookingDocumentMode } from '@/graphql/api/generated'

/** The UI folds the four API modes down to the two "required" ones. */
export const toMandatoryMode = (
  mode?: BookingDocumentMode | null
): BookingDocumentMode =>
  mode === BookingDocumentMode.ReportDefault ||
  mode === BookingDocumentMode.ReportRequired
    ? BookingDocumentMode.ReportRequired
    : BookingDocumentMode.ContractRequired

type Props = {
  value: BookingDocumentMode
  onChange: (mode: BookingDocumentMode) => void
}

/** Section 1 — "Convention à signer" or "Rapport (procès-verbal)". */
export const BookingDocumentModeCards = ({ value, onChange }: Props) => {
  const { t } = useTranslation()

  return (
    <Field.Root>
      <RadioCardRoot
        size="md"
        value={value}
        onValueChange={(event) => onChange(event.value as BookingDocumentMode)}
        width="100%"
      >
        <Flex gap={3} direction={{ base: 'column', md: 'row' }}>
          <RadioCardItem
            value={BookingDocumentMode.ContractRequired}
            width={{ base: '100%', md: '50%' }}
            icon={<LuSignature size={32} style={{ marginBottom: '10px' }} />}
            label={t(
              'networks.edit.bookingDocuments.mode.contractRequired.title'
            )}
            description={t(
              'networks.edit.bookingDocuments.mode.contractRequired.description'
            )}
          />
          <RadioCardItem
            value={BookingDocumentMode.ReportRequired}
            width={{ base: '100%', md: '50%' }}
            icon={<LuFileText size={32} style={{ marginBottom: '10px' }} />}
            label={t(
              'networks.edit.bookingDocuments.mode.reportRequired.title'
            )}
            description={t(
              'networks.edit.bookingDocuments.mode.reportRequired.description'
            )}
          />
        </Flex>
      </RadioCardRoot>
    </Field.Root>
  )
}
