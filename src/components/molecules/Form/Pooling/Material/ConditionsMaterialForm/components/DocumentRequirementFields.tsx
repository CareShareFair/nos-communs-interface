import {
  Badge,
  Box,
  Flex,
  HStack,
  Separator,
  Switch,
  Text,
  VStack,
} from '@chakra-ui/react'
import React, { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { IoShieldCheckmark } from 'react-icons/io5'
import { LuFileText, LuSignature } from 'react-icons/lu'

import { RadioCardItem, RadioCardRoot } from '@/components/ui/radio-card'
import { Tooltip } from '@/components/ui/tooltip'
import { BookingDocumentKind } from '@/graphql/api/generated'

export interface DocumentRequirementFieldsProps {
  documentType: BookingDocumentKind | null
  onDocumentTypeChange: (value: BookingDocumentKind | null) => void
  isDocumentTypeDisabled: boolean
  insuranceRequired: boolean
  onInsuranceRequiredChange: (value: boolean) => void
  isUserContext?: boolean
  isIndependentCommunity?: boolean
}

export const DocumentRequirementFields = ({
  documentType,
  onDocumentTypeChange,
  isDocumentTypeDisabled,
  insuranceRequired,
  onInsuranceRequiredChange,
  isUserContext,
  isIndependentCommunity,
}: DocumentRequirementFieldsProps) => {
  const { t } = useTranslation()

  const isDocumentEnabled = documentType !== null

  useEffect(() => {
    if (
      (isUserContext || isIndependentCommunity) &&
      documentType === BookingDocumentKind.Contract
    ) {
      onDocumentTypeChange(BookingDocumentKind.Report)
    }
  }, [
    isUserContext,
    isIndependentCommunity,
    documentType,
    onDocumentTypeChange,
  ])

  const handleToggleChange = (enabled: boolean) => {
    if (enabled) {
      if (isUserContext || isIndependentCommunity) {
        onDocumentTypeChange(BookingDocumentKind.Report)
      } else {
        onDocumentTypeChange(BookingDocumentKind.Contract)
      }
    } else {
      onDocumentTypeChange(null)
    }
  }

  return (
    <VStack gap={5} align="stretch">
      {/* Document Toggle Section */}
      <HStack justify="space-between" align="flex-start" gap={4}>
        <HStack align="flex-start" gap={3} flex={1}>
          <Box
            color="brand.fg"
            mt={0.5}
            display="inline-flex"
            alignItems="center"
            justifyContent="center"
          >
            <LuFileText size="1.5em" />
          </Box>
          <Box flex={1}>
            <Text fontWeight="medium" fontSize="sm">
              {t('pooling.form.conditions.bookingDocument.toggle.label')}
            </Text>
            <Text fontSize="xs" color="fg.muted" mt={1}>
              {!isDocumentEnabled
                ? t(
                    'pooling.form.conditions.bookingDocument.toggle.descriptionOff'
                  )
                : isUserContext
                  ? t(
                      'pooling.form.conditions.bookingDocument.toggle.descriptionUser'
                    )
                  : isIndependentCommunity
                    ? t(
                        'pooling.form.conditions.bookingDocument.toggle.descriptionIndependentCommunity'
                      )
                    : t(
                        'pooling.form.conditions.bookingDocument.toggle.description'
                      )}
            </Text>
          </Box>
        </HStack>
        <Switch.Root
          checked={isDocumentEnabled}
          onCheckedChange={(e) => handleToggleChange(e.checked)}
          disabled={isDocumentTypeDisabled}
          colorPalette="brand"
          size="sm"
        >
          <Switch.HiddenInput />
          <Switch.Control>
            <Switch.Thumb />
          </Switch.Control>
        </Switch.Root>
      </HStack>

      {isDocumentEnabled && !isUserContext && (
        <Box
          animation="fade-in 0.2s ease-out"
          {...(isDocumentTypeDisabled || isIndependentCommunity
            ? { opacity: 0.92, pointerEvents: 'none' as const }
            : {})}
          pt={2}
        >
          <RadioCardRoot
            size="md"
            value={documentType}
            onValueChange={(e) =>
              onDocumentTypeChange(e.value as BookingDocumentKind)
            }
            width="100%"
          >
            <Flex gap={3} direction={{ base: 'column', md: 'row' }}>
              <Tooltip
                content={t(
                  'pooling.form.conditions.bookingDocument.premiumTooltip'
                )}
                disabled={!isIndependentCommunity}
                showArrow
              >
                <Box width={{ base: '100%', md: '50%' }}>
                  <RadioCardItem
                    value={BookingDocumentKind.Contract}
                    width="100%"
                    icon={
                      <LuSignature size={32} style={{ marginBottom: '10px' }} />
                    }
                    label={
                      <HStack>
                        <Text>
                          {t(
                            'pooling.form.conditions.bookingDocument.radioCards.contract.title'
                          )}
                        </Text>
                        {isIndependentCommunity && (
                          <Badge
                            colorPalette="brand"
                            variant="subtle"
                            size="sm"
                          >
                            {t(
                              'pooling.form.conditions.bookingDocument.premiumBadge'
                            )}
                          </Badge>
                        )}
                      </HStack>
                    }
                    description={t(
                      'pooling.form.conditions.bookingDocument.radioCards.contract.description'
                    )}
                  />
                </Box>
              </Tooltip>
              <RadioCardItem
                value={BookingDocumentKind.Report}
                width={{ base: '100%', md: '50%' }}
                icon={<LuFileText size={32} style={{ marginBottom: '10px' }} />}
                label={t(
                  'pooling.form.conditions.bookingDocument.radioCards.report.title'
                )}
                description={t(
                  'pooling.form.conditions.bookingDocument.radioCards.report.description'
                )}
              />
            </Flex>
          </RadioCardRoot>
        </Box>
      )}

      <Separator />

      {/* RC requise */}
      <HStack justify="space-between" align="flex-start" gap={4}>
        <HStack align="flex-start" gap={3} flex={1}>
          <Box
            color="brand.fg"
            mt={0.5}
            display="inline-flex"
            alignItems="center"
            justifyContent="center"
          >
            <IoShieldCheckmark size="1.5em" />
          </Box>
          <Box flex={1}>
            <Text fontWeight="medium" fontSize="sm">
              {t('pooling.form.conditions.insuranceCertificateRequired.label')}
            </Text>
            <Text fontSize="xs" color="fg.muted" mt={1}>
              {t(
                'pooling.form.conditions.insuranceCertificateRequired.description'
              )}
            </Text>
          </Box>
        </HStack>
        <Switch.Root
          checked={insuranceRequired}
          onCheckedChange={(e) => onInsuranceRequiredChange(e.checked)}
          colorPalette="brand"
          size="sm"
        >
          <Switch.HiddenInput />
          <Switch.Control>
            <Switch.Thumb />
          </Switch.Control>
        </Switch.Root>
      </HStack>
    </VStack>
  )
}
