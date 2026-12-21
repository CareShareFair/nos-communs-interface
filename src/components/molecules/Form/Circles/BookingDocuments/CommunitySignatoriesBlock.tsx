import {
  Badge,
  Box,
  CheckboxCard,
  HStack,
  Input,
  Stack,
  Text,
} from '@chakra-ui/react'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { LuFileText, LuInfo, LuSignature } from 'react-icons/lu'

import { Avatar } from '@/components/ui/avatar'
import { Skeleton } from '@/components/ui/skeleton'
import { CirclePermissionType } from '@/graphql/api/generated'

import type { SignatoryFormValue } from './useBookingDocumentSettingsForm'
import type { SignatoryCandidate } from './useCircleSignatoryCandidates'

type Props = {
  circleName: string
  candidates: SignatoryCandidate[]
  loading: boolean
  value: SignatoryFormValue[]
  onChange: (value: SignatoryFormValue[]) => void
}

export const MAX_SIGNATORIES = 5

/**
 * Who signs for the community, with their printed function. It also decides the document:
 * someone ticked, every booking gets a contract they all sign online; nobody, an unsigned report.
 */
export const CommunitySignatoriesBlock = ({
  circleName,
  candidates,
  loading,
  value,
  onChange,
}: Props) => {
  const { t } = useTranslation()
  const selected = (membershipId: string) =>
    value.find((v) => v.membership === membershipId)

  const toggle = (candidate: SignatoryCandidate) => {
    if (selected(candidate.membershipId)) {
      onChange(value.filter((v) => v.membership !== candidate.membershipId))
    } else if (value.length < MAX_SIGNATORIES) {
      onChange([
        ...value,
        {
          membership: candidate.membershipId,
          functionLabel: candidate.communityRole ?? '',
        },
      ])
    }
  }
  const setFunction = (membershipId: string, functionLabel: string) =>
    onChange(
      value.map((v) =>
        v.membership === membershipId ? { ...v, functionLabel } : v
      )
    )

  const summaryNames = value
    .map((v) => {
      const candidate = candidates.find((c) => c.membershipId === v.membership)
      if (!candidate) return null
      const fn = v.functionLabel.trim() || candidate.communityRole
      return fn ? `${candidate.name}, ${fn.toLowerCase()}` : candidate.name
    })
    .filter((s): s is string => Boolean(s))

  return (
    <Stack gap={4} w="full">
      <HStack justify="space-between" flexWrap="wrap" gap={2}>
        <Text fontWeight="bold" fontSize="sm">
          {t('communities.settings.bookingDocuments.signatories.whoSigns')}
        </Text>
        <Badge colorPalette="brand" variant="solid" borderRadius="full">
          {t(
            'communities.settings.bookingDocuments.signatories.selectedCount',
            { count: value.length }
          )}
        </Badge>
      </HStack>

      {loading ? (
        <Stack gap={2}>
          <Skeleton height="14" />
          <Skeleton height="14" />
        </Stack>
      ) : (
        <Stack
          gap={2}
          role="group"
          aria-label={t(
            'communities.settings.bookingDocuments.signatories.whoSigns'
          )}
        >
          {candidates.map((candidate) => {
            const current = selected(candidate.membershipId)

            return (
              <Stack key={candidate.membershipId} gap={2}>
                {/* Composed from the primitives: the shared wrapper prints its label in a <p>,
                    which cannot hold the avatar and the role badges. */}
                <CheckboxCard.Root
                  checked={Boolean(current)}
                  disabled={!current && value.length >= MAX_SIGNATORIES}
                  onCheckedChange={() => toggle(candidate)}
                  colorPalette="brand"
                  borderRadius="2xl"
                  _checked={{
                    bg: 'brand.50',
                    borderColor: 'brand.400',
                    _dark: { bg: 'brand.400/10', borderColor: 'brand.500' },
                  }}
                >
                  <CheckboxCard.HiddenInput />
                  <CheckboxCard.Control alignItems="center" gap={3}>
                    <CheckboxCard.Indicator />
                    <Avatar
                      size="sm"
                      name={candidate.name}
                      src={candidate.avatarUrl ?? undefined}
                    />
                    <Box flex="1" minW={0}>
                      <HStack gap={2} flexWrap="wrap">
                        <CheckboxCard.Label fontWeight="bold">
                          {candidate.name}
                        </CheckboxCard.Label>
                        <Badge
                          size="sm"
                          variant="subtle"
                          colorPalette={
                            candidate.permission === CirclePermissionType.Owner
                              ? 'brand'
                              : 'gray'
                          }
                        >
                          {t(
                            `communities.settings.bookingDocuments.signatories.role.${candidate.permission}`
                          )}
                        </Badge>
                      </HStack>
                      <Text
                        as="span"
                        display="block"
                        fontSize="sm"
                        color="fg.muted"
                      >
                        {candidate.email}
                      </Text>
                    </Box>
                  </CheckboxCard.Control>
                </CheckboxCard.Root>
                {current && (
                  <HStack gap={3} pl={12} flexWrap="wrap">
                    <Text
                      fontSize="sm"
                      color="fg.muted"
                      whiteSpace="nowrap"
                      asChild
                    >
                      <label htmlFor={`fn-${candidate.membershipId}`}>
                        {t(
                          'communities.settings.bookingDocuments.signatories.function.label'
                        )}
                      </label>
                    </Text>
                    <Input
                      id={`fn-${candidate.membershipId}`}
                      size="sm"
                      maxW="360px"
                      value={current.functionLabel}
                      placeholder={t(
                        'communities.settings.bookingDocuments.signatories.function.placeholder'
                      )}
                      onChange={(event) =>
                        setFunction(candidate.membershipId, event.target.value)
                      }
                    />
                  </HStack>
                )}
              </Stack>
            )
          })}
        </Stack>
      )}

      {value.length > 1 && (
        <HStack
          gap={2}
          align="flex-start"
          px={3}
          py={2}
          borderRadius="lg"
          bg="brand.subtle"
          color="brand.fg"
          role="note"
        >
          <LuInfo aria-hidden />
          <Text fontSize="sm">
            {t('communities.settings.bookingDocuments.signatories.allMustSign')}
          </Text>
        </HStack>
      )}
      <HStack
        gap={3}
        align="flex-start"
        p={3}
        borderWidth="1px"
        borderRadius="lg"
        bg="bg.subtle"
      >
        {value.length > 0 ? (
          <LuSignature aria-hidden />
        ) : (
          <LuFileText aria-hidden />
        )}
        <Stack gap={1}>
          <Text fontSize="sm" fontWeight="bold">
            {t(
              value.length > 0
                ? 'communities.settings.bookingDocuments.signatories.documentKind.contract'
                : 'communities.settings.bookingDocuments.signatories.documentKind.report'
            )}
          </Text>
          {summaryNames.length > 0 && (
            <Text fontSize="sm">
              {t('communities.settings.bookingDocuments.signatories.summary', {
                circle: circleName,
                names: summaryNames.join(' · '),
              })}
            </Text>
          )}
        </Stack>
      </HStack>
    </Stack>
  )
}
