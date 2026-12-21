import { Badge, Flex } from '@chakra-ui/react'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { LuFileText, LuFileUp, LuNetwork, LuPencilLine } from 'react-icons/lu'

import { PremiumBadge } from '@/components/ui/premium-badge'
import { RadioCardItem, RadioCardRoot } from '@/components/ui/radio-card'
import { BookingContractTemplateSource } from '@/graphql/api/generated'

type Props = {
  value: BookingContractTemplateSource
  onChange: (source: BookingContractTemplateSource) => void
  hasEligibleNetwork: boolean
  hasFeature: boolean
}

/**
 * Section 2 — "Le modèle de mon réseau" / "Le modèle standard Communo" / "Un modèle personnalisé"
 * / "Un fichier externe".
 */
export const TemplateSourceCards = ({
  value,
  onChange,
  hasEligibleNetwork,
  hasFeature,
}: Props) => {
  const { t } = useTranslation()

  return (
    <RadioCardRoot
      size="md"
      value={value}
      onValueChange={(event) =>
        onChange(event.value as BookingContractTemplateSource)
      }
      width="100%"
    >
      {/* Cards wrap two by two beside the section intro, side by side on very wide screens. */}
      <Flex gap={3} direction={{ base: 'column', md: 'row' }} wrap="wrap">
        {hasEligibleNetwork && (
          <RadioCardItem
            value={BookingContractTemplateSource.Network}
            flex="1 1 240px"
            icon={<LuNetwork size={28} style={{ marginBottom: '8px' }} />}
            addon={
              <Badge colorPalette="green" variant="subtle" borderRadius="full">
                {t(
                  'communities.settings.bookingDocuments.template.source.network.recommended'
                )}
              </Badge>
            }
            label={t(
              'communities.settings.bookingDocuments.template.source.network.title'
            )}
            description={t(
              'communities.settings.bookingDocuments.template.source.network.description'
            )}
          />
        )}
        <RadioCardItem
          value={BookingContractTemplateSource.PlatformStandard}
          flex="1 1 240px"
          icon={<LuFileText size={28} style={{ marginBottom: '8px' }} />}
          label={t(
            'communities.settings.bookingDocuments.template.source.standard.title'
          )}
          description={t(
            'communities.settings.bookingDocuments.template.source.standard.description'
          )}
        />
        <RadioCardItem
          value={BookingContractTemplateSource.Custom}
          flex="1 1 240px"
          disabled={!hasFeature}
          icon={<LuPencilLine size={28} style={{ marginBottom: '8px' }} />}
          addon={!hasFeature ? <PremiumBadge /> : undefined}
          label={t(
            'communities.settings.bookingDocuments.template.source.custom.title'
          )}
          description={
            hasFeature
              ? t(
                  'communities.settings.bookingDocuments.template.source.custom.description'
                )
              : t(
                  'communities.settings.bookingDocuments.template.source.custom.locked'
                )
          }
        />
        <RadioCardItem
          value={BookingContractTemplateSource.External}
          flex="1 1 240px"
          disabled={!hasFeature}
          icon={<LuFileUp size={28} style={{ marginBottom: '8px' }} />}
          addon={!hasFeature ? <PremiumBadge /> : undefined}
          label={t(
            'communities.settings.bookingDocuments.template.source.external.title'
          )}
          description={
            hasFeature
              ? t(
                  'communities.settings.bookingDocuments.template.source.external.description'
                )
              : t(
                  'communities.settings.bookingDocuments.template.source.external.locked'
                )
          }
        />
      </Flex>
    </RadioCardRoot>
  )
}
