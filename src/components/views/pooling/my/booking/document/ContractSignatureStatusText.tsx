import { Text } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'

type ContractSignatureStatusTextProps = {
  status: string | null | undefined
  /** Owner-side signatories in seat order; several when the community designated several. */
  ownerNames?: string[] | null
  borrowerName?: string | null
}

/** Joins names the way the UI language does ("Marie, Karim et Leny"). */
export function listNames(names: string[], locale: string): string {
  if (typeof Intl !== 'undefined' && 'ListFormat' in Intl) {
    return new Intl.ListFormat(locale, {
      style: 'long',
      type: 'conjunction',
    }).format(names)
  }

  return names.join(', ')
}

function pendingNames(
  status: string,
  ownerNames: string[],
  borrowerName: string | null | undefined
): string[] {
  if (
    status === 'Pending' ||
    status === 'BorrowerSigned' ||
    status === 'PartiallySigned'
  )
    return ownerNames
  if (status === 'OwnerSigned') return borrowerName ? [borrowerName] : []

  return []
}

export function ContractSignatureStatusText({
  status,
  ownerNames,
  borrowerName,
}: ContractSignatureStatusTextProps) {
  const { t, i18n } = useTranslation()

  if (!status || status === 'NotRequired') {
    return null
  }

  const baseKey = `pooling.booking.show.contract.signatureStatus.${status}`
  const names = pendingNames(status, ownerNames ?? [], borrowerName)

  let label: string
  if (names.length > 0) {
    const namedKey = `${baseKey}_named`
    const namedLabel = t(namedKey, {
      name: listNames(names, i18n.language),
      count: names.length,
    })
    label = namedLabel !== namedKey ? namedLabel : t(baseKey)
  } else {
    label = t(baseKey)
  }

  if (label === baseKey) {
    return null
  }

  return (
    <Text fontSize="xs" color="fg.muted" mb={1}>
      {label}
    </Text>
  )
}
