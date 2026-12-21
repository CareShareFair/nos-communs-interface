import {
  Box,
  Button,
  Flex,
  HStack,
  Input,
  NativeSelect,
  Stack,
  Text,
} from '@chakra-ui/react'
import { type FormEvent, useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LuLink } from 'react-icons/lu'

import type { CommunityTypeValue } from '@/components/molecules/Form/Circles/CircleForm/newCircle/types'
import { NetworkLogo } from '@/components/molecules/User/Network/NetworkLogo'
import { parsePastedList } from '@/components/views/accountManagement/registerWizard/pasteListParser'
import type { NetworkLogoFragment } from '@/graphql/api/generated'

import { type BuilderCircle } from './builderCircles'
import { BuilderCommunityLists } from './BuilderCommunityLists'
import { AttachCommunitiesDrawer, OtherCommunityDialog } from './BuilderDialogs'
import { getCommunityTypeOptions } from './communityTypeOptions'
import { KIND_COLORS, kindFromType } from './networkGraphUtils'
import { ParentPicker } from './ParentPicker'
import { useQuickCreateCommunity } from './useQuickCreateCommunity'

type Props = {
  network: NetworkLogoFragment & { slug: string }
  networkIri: string
  circles: BuilderCircle[]
  communitiesCount: number
  /** True only for LocalAuthority networks (unlocks public_service & local_authority types). */
  isLocalAuthority?: boolean
  onCommunitiesUpdated: () => Promise<unknown> | void
  managementDisabled?: boolean
}

/**
 * Builds the network from the graph view: unified community type selector (respecting
 * LocalAuthority-only types), multi-line/comma paste support, parent linking, unified
 * tree list, and shortcuts to attach existing communities.
 */
export const NetworkBuilderPanel = ({
  network,
  networkIri,
  circles,
  communitiesCount,
  isLocalAuthority = false,
  onCommunitiesUpdated,
  managementDisabled = false,
}: Props) => {
  const { t } = useTranslation()
  const inputRef = useRef<HTMLInputElement>(null)
  const typeOptions = useMemo(
    () => getCommunityTypeOptions(isLocalAuthority),
    [isLocalAuthority]
  )
  const [selectedType, setSelectedType] = useState<CommunityTypeValue>(
    isLocalAuthority ? 'public_service' : 'association'
  )
  const [name, setName] = useState('')
  const [parents, setParents] = useState<string[]>([])
  const [wizardOpen, setWizardOpen] = useState(false)
  const [attachOpen, setAttachOpen] = useState(false)
  const { create, loading } = useQuickCreateCommunity(networkIri)

  // Keep selectedType valid if isLocalAuthority resolves after initial mount.
  useEffect(() => {
    if (!typeOptions.some((o) => o.value === selectedType)) {
      setSelectedType(typeOptions[0]?.value ?? 'association')
    }
  }, [typeOptions, selectedType])

  // Drop parents that left the network (detached elsewhere).
  useEffect(() => {
    const ids = new Set(circles.map((circle) => circle.id))
    setParents((current) => {
      const kept = current.filter((id) => ids.has(id))
      return kept.length === current.length ? current : kept
    })
  }, [circles])

  const createFromText = async (rawText: string) => {
    if (loading || managementDisabled) return
    const parsed = parsePastedList(rawText)
    if (parsed.items.length === 0) return

    let anyCreated = false
    for (const item of parsed.items) {
      const createdId = await create({
        name: item,
        type: selectedType,
        parents,
      })
      if (createdId) anyCreated = true
    }
    if (anyCreated) {
      setName('')
    }
    inputRef.current?.focus()
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    await createFromText(name)
  }

  const dotColor = KIND_COLORS[kindFromType(selectedType)]

  return (
    <Flex direction="column" gap={3} h="full" minH={0}>
      <HStack gap={3}>
        <NetworkLogo
          network={network}
          boxSize="42px"
          shape="rounded"
          boxShadow="none"
          flexShrink={0}
        />
        <Stack gap={0.5} minW={0}>
          <Text fontWeight="bold" fontSize="lg" lineHeight="1.1" truncate>
            {network.name}
          </Text>
          <Text fontSize="xs" color="fg.muted">
            {t('networks.show.builder.networkSubtitle', {
              count: communitiesCount,
            })}
          </Text>
        </Stack>
      </HStack>

      <Stack
        as="form"
        onSubmit={handleSubmit}
        gap={2.5}
        bg="bg.panel"
        borderWidth="1px"
        borderColor="border"
        rounded="20px"
        p={3.5}
        opacity={managementDisabled ? 0.55 : 1}
        aria-disabled={managementDisabled || undefined}
      >
        <Text fontWeight="bold" fontSize="md">
          {t('networks.show.builder.add.title')}
        </Text>

        <HStack gap={2} align="center">
          <Box
            boxSize="10px"
            rounded={selectedType === 'association' ? 'full' : '3px'}
            bg={dotColor}
            flexShrink={0}
          />
          <NativeSelect.Root size="sm" flex="1" disabled={managementDisabled}>
            <NativeSelect.Field
              aria-label={t('networks.show.builder.segments.label')}
              value={selectedType}
              onChange={(e) =>
                setSelectedType(e.target.value as CommunityTypeValue)
              }
            >
              {typeOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {t(`communities.new.type.${option.i18nKey}`)}
                </option>
              ))}
            </NativeSelect.Field>
            <NativeSelect.Indicator />
          </NativeSelect.Root>
        </HStack>

        <ParentPicker
          circles={circles}
          value={parents}
          onChange={setParents}
          disabled={managementDisabled}
        />

        <HStack gap={2}>
          <Input
            ref={inputRef}
            value={name}
            onChange={(event) => setName(event.target.value)}
            onPaste={(event) => {
              const text = event.clipboardData.getData('text')
              const parsed = parsePastedList(text)
              if (parsed.splitReason !== null) {
                event.preventDefault()
                void createFromText(text)
              }
            }}
            placeholder={t(
              'register.guidedFlow.build.initialCommunities.placeholder'
            )}
            aria-label={t('networks.show.builder.add.nameLabel')}
            rounded="xl"
            disabled={managementDisabled}
          />
          <Button
            type="submit"
            colorPalette="brand"
            rounded="xl"
            loading={loading}
            disabled={managementDisabled || !name.trim()}
            flexShrink={0}
          >
            {t('networks.show.builder.add.submit')}
          </Button>
        </HStack>
      </Stack>

      <Box
        flex={1}
        minH={{ base: 'auto', md: 0 }}
        maxH={{ base: '320px', md: 'none' }}
        overflowY="auto"
        bg="bg.panel"
        borderWidth="1px"
        borderColor="border"
        rounded="20px"
        px={3.5}
        py={3}
      >
        <BuilderCommunityLists circles={circles} />
      </Box>

      <Button
        variant="ghost"
        size="sm"
        alignSelf="flex-start"
        onClick={() => setAttachOpen(true)}
        disabled={managementDisabled}
      >
        <LuLink />
        {t('networks.show.builder.attachExisting')}
      </Button>

      <OtherCommunityDialog
        open={wizardOpen}
        onOpenChange={setWizardOpen}
        networkIri={networkIri}
        onCreated={onCommunitiesUpdated}
      />
      <AttachCommunitiesDrawer
        open={attachOpen}
        onOpenChange={setAttachOpen}
        networkSlug={network.slug}
        onCommunitiesUpdated={onCommunitiesUpdated}
        managementDisabled={managementDisabled}
      />
    </Flex>
  )
}
