import { useQuery } from '@apollo/client/react'
import {
  Badge,
  Box,
  Flex,
  HStack,
  Input,
  Stack,
  Text,
  VStack,
} from '@chakra-ui/react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { FiUsers } from 'react-icons/fi'
import { LuBuilding, LuSearch, LuUser } from 'react-icons/lu'
import { useDebounce } from 'react-use'

import { useAuth } from '@/auth/useAuth'
import { CircleLogo } from '@/components/molecules/User/Circle/CircleLogo'
import { NetworkLogo } from '@/components/molecules/User/Network/NetworkLogo'
import { Avatar } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import {
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogRoot,
} from '@/components/ui/dialog'
import { EmptyState } from '@/components/ui/empty-state'
import { InputGroup } from '@/components/ui/input-group'
import { RadioCardItem, RadioCardRoot } from '@/components/ui/radio-card'
import {
  BorrowerPicker_CircleMembersDocument,
  BorrowerPicker_NetworkCommunitiesDocument,
} from '@/graphql/api/generated'

import {
  CommunitySkeleton,
  CompactRadioItem,
  ListSkeleton,
} from './BorrowerPickerParts'
import type { BorrowerSelection } from './types'

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  materialId: string
  circleSlug: string
  availabilityScope: 'MEMBER_ONLY' | 'COMMUNITY_ONLY' | 'BOTH'
  onSelect: (b: BorrowerSelection) => void
}

type Mode = 'person' | 'community'

const initialModeFor = (availabilityScope: Props['availabilityScope']): Mode =>
  availabilityScope === 'COMMUNITY_ONLY' ? 'community' : 'person'

export const BorrowerPickerDialog = ({
  open,
  onOpenChange,
  materialId,
  circleSlug,
  availabilityScope,
  onSelect,
}: Props) => {
  const { t } = useTranslation()
  const auth = useAuth()
  const currentUserSlug = auth?.user?.slug
  const showTypeCards = availabilityScope === 'BOTH'
  const [mode, setMode] = useState<Mode>(() =>
    initialModeFor(availabilityScope)
  )
  const [pending, setPending] = useState<BorrowerSelection | null>(null)
  const [searchInput, setSearchInput] = useState('')
  const [searchTerms, setSearchTerms] = useState('')

  // Debounce the search so we query the API at most once per pause in typing.
  useDebounce(() => setSearchTerms(searchInput.trim()), 350, [searchInput])

  // Reset to the entry mode and clear the pending choice whenever the dialog reopens.
  useEffect(() => {
    if (open) {
      setMode(initialModeFor(availabilityScope))
      setPending(null)
      setSearchInput('')
      setSearchTerms('')
    }
  }, [open, availabilityScope])

  const {
    data: membersData,
    loading: membersLoading,
    fetchMore,
  } = useQuery(BorrowerPicker_CircleMembersDocument, {
    variables: {
      slug: circleSlug,
      first: 20,
      searchTerms: searchTerms || undefined,
    },
    skip: !open || mode !== 'person',
    notifyOnNetworkStatusChange: true,
  })

  const { data: networkData, loading: networksLoading } = useQuery(
    BorrowerPicker_NetworkCommunitiesDocument,
    {
      variables: {
        materialId,
        disabled: false,
        searchTerms: searchTerms || undefined,
      },
      skip: !open || mode !== 'community',
    }
  )

  const handleModeChange = (next: Mode) => {
    setMode(next)
    setPending(null)
    setSearchInput('')
    setSearchTerms('')
  }

  const handleConfirm = () => {
    if (!pending) return
    onSelect(pending)
    onOpenChange(false)
  }

  const members =
    membersData?.circleMemberships?.edges
      ?.map((e) => e?.node?.user)
      .filter(Boolean) ?? []

  // The current user is represented by the single "self" row, never duplicated below.
  const selfMember = members.find((m) => m!.slug === currentUserSlug)
  const otherMembers = members.filter((m) => m!.slug !== currentUserSlug)

  // Show the "self" row when not searching, or when the current user matches the search.
  const showSelfRow = !searchTerms || !!selfMember
  const noResults = !membersLoading && otherMembers.length === 0 && !showSelfRow

  const membersPageInfo = membersData?.circleMemberships?.pageInfo
  const handleLoadMore = () => {
    if (!membersPageInfo?.hasNextPage) return
    fetchMore({
      variables: { after: membersPageInfo.endCursor },
      updateQuery: (prev, { fetchMoreResult }) => {
        if (!fetchMoreResult?.circleMemberships) return prev
        return {
          ...fetchMoreResult,
          circleMemberships: {
            ...fetchMoreResult.circleMemberships,
            edges: [
              ...(prev.circleMemberships?.edges ?? []),
              ...(fetchMoreResult.circleMemberships.edges ?? []),
            ],
          },
        }
      },
    })
  }

  // Hide networks whose circles were all filtered out by the search.
  const networks = (
    networkData?.materialOwnershipNetworks?.edges
      ?.map((e) => e?.node)
      .filter(Boolean) ?? []
  ).filter((n) => (n!.circles?.edges?.length ?? 0) > 0)

  const communityNoResults = !networksLoading && networks.length === 0

  // Stable string keys to drive the controlled RadioCardRoot value.
  const personValue =
    pending?.type === 'self'
      ? 'self'
      : pending?.type === 'user'
        ? pending.userIri
        : ''

  const communityValue = pending?.type === 'circle' ? pending.circleIri : ''

  return (
    <DialogRoot
      lazyMount
      open={open}
      onOpenChange={(e: { open: boolean }) => onOpenChange(e.open)}
      placement="center"
    >
      <DialogContent>
        <DialogHeader>
          <VStack align="start" gap={1}>
            <Box
              display="inline-flex"
              alignItems="center"
              justifyContent="center"
              w={9}
              h={9}
              borderRadius="lg"
              bg="brand.100"
              color="brand.fg"
              _dark={{ bg: 'brand.900', color: 'brand.fg' }}
              mb={1}
            >
              <FiUsers size={20} />
            </Box>
            <Text fontWeight="bold" fontSize="lg">
              {t('pooling.show.booking.borrowerPicker.dialog.title')}
            </Text>
            <Text fontSize="sm" color="fg.muted">
              {showTypeCards
                ? t('pooling.show.booking.borrowerPicker.dialog.typeStep.title')
                : mode === 'person'
                  ? t(
                      'pooling.show.booking.borrowerPicker.dialog.personStep.title'
                    )
                  : t(
                      'pooling.show.booking.borrowerPicker.dialog.communityStep.title'
                    )}
            </Text>
          </VStack>
        </DialogHeader>
        <DialogBody>
          <Stack gap={5}>
            {showTypeCards && (
              <RadioCardRoot
                value={mode}
                onValueChange={(e) => handleModeChange(e.value as Mode)}
              >
                <Flex gap={3}>
                  <RadioCardItem
                    flex="1"
                    value="person"
                    icon={<LuUser size={22} />}
                    label={t(
                      'pooling.show.booking.borrowerPicker.dialog.typeStep.person'
                    )}
                  />
                  <RadioCardItem
                    flex="1"
                    value="community"
                    icon={<LuBuilding size={22} />}
                    label={t(
                      'pooling.show.booking.borrowerPicker.dialog.typeStep.community'
                    )}
                  />
                </Flex>
              </RadioCardRoot>
            )}

            <InputGroup startElement={<LuSearch size={16} />} width="100%">
              <Input
                size="sm"
                aria-label={t(
                  mode === 'person'
                    ? 'pooling.show.booking.borrowerPicker.searchPlaceholder'
                    : 'pooling.show.booking.borrowerPicker.searchCommunityPlaceholder'
                )}
                placeholder={t(
                  mode === 'person'
                    ? 'pooling.show.booking.borrowerPicker.searchPlaceholder'
                    : 'pooling.show.booking.borrowerPicker.searchCommunityPlaceholder'
                )}
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
              />
            </InputGroup>

            {mode === 'person' && (
              <Stack gap={3}>
                {membersLoading && members.length === 0 ? (
                  <ListSkeleton rows={5} />
                ) : noResults ? (
                  <EmptyState
                    title={t('pooling.show.booking.borrowerPicker.noResults')}
                    size="sm"
                  />
                ) : (
                  <RadioCardRoot
                    value={personValue}
                    onValueChange={(e) => {
                      if (e.value === 'self') {
                        setPending({ type: 'self' })
                        return
                      }
                      const m = members.find((user) => user!.id === e.value)
                      if (m) {
                        setPending({
                          type: 'user',
                          userIri: m.id,
                          label: m.fullname ?? m.firstname ?? '',
                          avatarUrl: m.avatar?.contentUrl,
                        })
                      }
                    }}
                  >
                    <Stack gap={2} maxH="50vh" overflowY="auto">
                      {showSelfRow && (
                        <CompactRadioItem
                          value="self"
                          media={
                            <Avatar
                              src={selfMember?.avatar?.contentUrl ?? undefined}
                              name={
                                selfMember?.fullname ??
                                selfMember?.firstname ??
                                ''
                              }
                              icon={<LuUser />}
                              size="xs"
                            />
                          }
                          label={
                            <HStack gap={2}>
                              <span>
                                {selfMember?.fullname ??
                                  selfMember?.firstname ??
                                  t('pooling.show.booking.borrowerPicker.self')}
                              </span>
                              <Badge colorPalette="brand" size="xs">
                                {t('pooling.show.booking.borrowerPicker.you')}
                              </Badge>
                            </HStack>
                          }
                        />
                      )}
                      {otherMembers.map((m) => (
                        <CompactRadioItem
                          key={m!.id}
                          value={m!.id}
                          media={
                            <Avatar
                              src={m!.avatar?.contentUrl ?? undefined}
                              name={m!.fullname ?? m!.firstname ?? ''}
                              size="xs"
                            />
                          }
                          label={m!.fullname ?? m!.firstname}
                        />
                      ))}
                      {membersPageInfo?.hasNextPage && (
                        <Button
                          variant="ghost"
                          size="sm"
                          loading={membersLoading}
                          onClick={handleLoadMore}
                        >
                          {t('pooling.show.booking.borrowerPicker.loadMore')}
                        </Button>
                      )}
                    </Stack>
                  </RadioCardRoot>
                )}
              </Stack>
            )}

            {mode === 'community' &&
              (networksLoading && networks.length === 0 ? (
                <CommunitySkeleton />
              ) : communityNoResults ? (
                <EmptyState
                  title={t('pooling.show.booking.borrowerPicker.noResults')}
                  size="sm"
                />
              ) : (
                <RadioCardRoot
                  value={communityValue}
                  onValueChange={(e) => {
                    for (const network of networks) {
                      const circle = network!.circles?.edges
                        ?.map((c) => c?.node)
                        .find((node) => node?.id === e.value)
                      if (circle) {
                        setPending({
                          type: 'circle',
                          circleIri: circle.id,
                          label: circle.name,
                          logoUrl: circle.logo?.contentUrl,
                        })
                        return
                      }
                    }
                  }}
                >
                  <Stack gap={4} maxH="50vh" overflowY="auto">
                    {networks.map((network) => (
                      <Box key={network!.id}>
                        <HStack mb={2}>
                          <NetworkLogo network={network as any} size="xs" />
                          <Text
                            fontWeight="semibold"
                            fontSize="xs"
                            color="fg.muted"
                          >
                            {network!.name}
                          </Text>
                        </HStack>
                        <Stack gap={1.5}>
                          {network!.circles?.edges?.map((c) => {
                            const circle = c?.node
                            if (!circle) return null
                            return (
                              <CompactRadioItem
                                key={circle.id}
                                value={circle.id}
                                media={
                                  <CircleLogo
                                    circle={circle as any}
                                    size="xs"
                                  />
                                }
                                label={circle.name}
                              />
                            )
                          })}
                        </Stack>
                      </Box>
                    ))}
                  </Stack>
                </RadioCardRoot>
              ))}
          </Stack>
        </DialogBody>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            {t('global:cancel')}
          </Button>
          <Button
            colorPalette="brand"
            disabled={!pending}
            onClick={handleConfirm}
          >
            {t('global:confirm')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </DialogRoot>
  )
}
