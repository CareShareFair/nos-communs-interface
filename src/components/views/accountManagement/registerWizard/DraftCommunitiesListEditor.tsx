'use client'

import {
  Badge,
  Box,
  Button,
  Flex,
  HStack,
  Icon,
  IconButton,
  Input,
  NativeSelect,
  Stack,
  Text,
} from '@chakra-ui/react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  LuGripVertical,
  LuPlus,
  LuTrash2,
  LuUsers,
  LuX,
} from 'react-icons/lu'
import { toast } from 'react-toastify'

import { getCommunityTypeOptions } from '@/components/views/networks/builder/communityTypeOptions'
import {
  KIND_COLORS,
  kindFromType,
} from '@/components/views/networks/builder/networkGraphUtils'

import type {
  DraftCustomCommunity,
  DraftCustomCommunityType,
} from './onboardingDraft'
import { parsePastedList } from './pasteListParser'

interface DraftCommunitiesListEditorProps {
  communities: DraftCustomCommunity[]
  onChange: (next: DraftCustomCommunity[]) => void
  defaultType: DraftCustomCommunityType
  isLocalAuthority: boolean
}

/**
 * Unified editable tree list of initial communities for both Collectivity and non-collectivity
 * network creation:
 * - Multi-line and comma paste splitting (with Undo toast for commas)
 * - Editable type selector (respecting LocalAuthority-only types)
 * - Drag-and-drop nesting + drop-to-root zone + cycle prevention
 * - Inline "+" button to add a child community directly underneath any item
 * - Trash button to remove an item cleanly
 */
export const DraftCommunitiesListEditor = ({
  communities,
  onChange,
  defaultType,
  isLocalAuthority,
}: DraftCommunitiesListEditorProps) => {
  const { t } = useTranslation()
  const [inputName, setInputName] = useState('')
  const [addingChildOfKey, setAddingChildOfKey] = useState<string | null>(null)
  const [childName, setChildName] = useState('')
  const [draggingKey, setDraggingKey] = useState<string | null>(null)
  const [dropTargetKey, setDropTargetKey] = useState<string | null>(null)

  const typeOptions = getCommunityTypeOptions(isLocalAuthority)

  const addFromText = (rawText: string, parentKey: string | null = null) => {
    const parsed = parsePastedList(rawText)
    if (parsed.items.length === 0) return

    const existingKeys = new Set(communities.map((c) => c.key))
    const added: DraftCustomCommunity[] = []
    for (const item of parsed.items) {
      const key = `community:${item.toLowerCase()}`
      if (!existingKeys.has(key)) {
        existingKeys.add(key)
        added.push({
          key,
          name: item,
          type: defaultType,
          ...(parentKey ? { parentKey } : {}),
        })
      }
    }

    if (added.length > 0) {
      const prev = communities
      onChange([...prev, ...added])

      if (parsed.splitReason === 'comma') {
        const toastId = toast.info(
          <HStack justify="space-between" gap="3" align="center">
            <Text fontSize="sm">
              {t('register.guidedFlow.build.commaSplitNotice', {
                count: added.length,
              })}
            </Text>
            <Button
              size="xs"
              variant="outline"
              flexShrink={0}
              onClick={() => {
                const singleKey = `community:${parsed.raw.toLowerCase()}`
                const restored = prev.some((c) => c.key === singleKey)
                  ? prev
                  : [
                      ...prev,
                      {
                        key: singleKey,
                        name: parsed.raw,
                        type: defaultType,
                        ...(parentKey ? { parentKey } : {}),
                      },
                    ]
                onChange(restored)
                toast.dismiss(toastId)
              }}
            >
              {t('register.guidedFlow.build.commaSplitUndo')}
            </Button>
          </HStack>,
          { autoClose: 8000 }
        )
      }
    }

    if (parentKey) {
      setChildName('')
      setAddingChildOfKey(null)
    } else {
      setInputName('')
    }
  }

  const removeCommunity = (key: string) => {
    onChange(
      communities
        .filter((c) => c.key !== key)
        .map((c) => (c.parentKey === key ? { ...c, parentKey: null } : c))
    )
  }

  const updateType = (key: string, type: DraftCustomCommunityType) => {
    onChange(communities.map((c) => (c.key === key ? { ...c, type } : c)))
  }

  const updateParent = (key: string, parentKey: string | null) => {
    onChange(communities.map((c) => (c.key === key ? { ...c, parentKey } : c)))
  }

  const wouldCreateCycle = (
    nodeKey: string,
    candidateParentKey: string
  ): boolean => {
    const byKey = new Map(communities.map((c) => [c.key, c]))
    let cursor: string | null | undefined = candidateParentKey
    const visited = new Set<string>()
    while (cursor && !visited.has(cursor)) {
      if (cursor === nodeKey) return true
      visited.add(cursor)
      cursor = byKey.get(cursor)?.parentKey
    }
    return false
  }

  // Order communities as a flattened depth-first tree for indented rendering.
  const allKeys = new Set(communities.map((c) => c.key))
  const childrenMap = new Map<string, DraftCustomCommunity[]>()
  const roots: DraftCustomCommunity[] = []
  for (const item of communities) {
    if (item.parentKey && allKeys.has(item.parentKey)) {
      const list = childrenMap.get(item.parentKey) ?? []
      list.push(item)
      childrenMap.set(item.parentKey, list)
    } else {
      roots.push(item)
    }
  }
  const orderedRows: Array<{ community: DraftCustomCommunity; depth: number }> =
    []
  const visited = new Set<string>()
  const visit = (item: DraftCustomCommunity, depth: number) => {
    if (visited.has(item.key)) return
    visited.add(item.key)
    orderedRows.push({ community: item, depth })
    for (const kid of childrenMap.get(item.key) ?? []) {
      visit(kid, depth + 1)
    }
  }
  roots.forEach((root) => visit(root, 0))
  communities.forEach((item) => visit(item, 0))

  return (
    <Stack
      gap="3"
      p="4"
      rounded="2xl"
      borderWidth="1px"
      borderColor="border"
      bg="bg.subtle"
    >
      <HStack gap="2">
        <Icon as={LuUsers} color="green.500" boxSize="4" />
        <Text fontWeight="bold" textStyle="sm">
          {t('register.guidedFlow.build.initialCommunities.title')}
        </Text>
        {communities.length > 0 && (
          <Badge colorPalette="green" variant="subtle" rounded="full">
            {communities.length}
          </Badge>
        )}
      </HStack>
      <Text textStyle="xs" color="fg.muted">
        {t('register.guidedFlow.build.initialCommunities.helper')}
      </Text>

      {communities.length > 0 && (
        <Stack gap="1.5">
          {communities.length > 1 && (
            <Text textStyle="2xs" color="fg.muted">
              {t('register.guidedFlow.build.initialCommunities.dragHint')}
            </Text>
          )}

          {draggingKey &&
            Boolean(
              communities.find((c) => c.key === draggingKey)?.parentKey
            ) && (
              <Box
                px="3"
                py="2"
                rounded="xl"
                borderWidth="1.5px"
                borderStyle="dashed"
                borderColor={
                  dropTargetKey === '__root__' ? 'pink.500' : 'border'
                }
                bg={dropTargetKey === '__root__' ? 'pink.subtle' : 'bg.panel'}
                textAlign="center"
                fontSize="xs"
                color="fg.muted"
                onDragOver={(e) => {
                  e.preventDefault()
                  setDropTargetKey('__root__')
                }}
                onDragLeave={() => {
                  if (dropTargetKey === '__root__') setDropTargetKey(null)
                }}
                onDrop={(e) => {
                  e.preventDefault()
                  if (draggingKey) updateParent(draggingKey, null)
                  setDraggingKey(null)
                  setDropTargetKey(null)
                }}
              >
                {t('register.guidedFlow.build.initialCommunities.dropToRoot')}
              </Box>
            )}

          {orderedRows.map(({ community, depth }) => {
            const dotColor = KIND_COLORS[kindFromType(community.type)]
            const isDragging = draggingKey === community.key
            const canDropHere =
              Boolean(draggingKey) &&
              draggingKey !== community.key &&
              !wouldCreateCycle(draggingKey!, community.key)
            const isDropTarget = canDropHere && dropTargetKey === community.key

            return (
              <Stack key={community.key} gap="1.5">
                <Flex
                  draggable
                  onDragStart={(e) => {
                    e.dataTransfer.effectAllowed = 'move'
                    e.dataTransfer.setData('text/plain', community.key)
                    setDraggingKey(community.key)
                  }}
                  onDragEnd={() => {
                    setDraggingKey(null)
                    setDropTargetKey(null)
                  }}
                  onDragOver={(e) => {
                    if (!canDropHere) return
                    e.preventDefault()
                    e.dataTransfer.dropEffect = 'move'
                    if (dropTargetKey !== community.key) {
                      setDropTargetKey(community.key)
                    }
                  }}
                  onDragLeave={() => {
                    if (dropTargetKey === community.key) setDropTargetKey(null)
                  }}
                  onDrop={(e) => {
                    e.preventDefault()
                    if (draggingKey && canDropHere) {
                      updateParent(draggingKey, community.key)
                    }
                    setDraggingKey(null)
                    setDropTargetKey(null)
                  }}
                  direction="row"
                  align="center"
                  gap="2"
                  ml={`${Math.min(depth, 4) * 20}px`}
                  px="2.5"
                  py="1.5"
                  rounded="xl"
                  bg="bg.panel"
                  borderWidth={isDropTarget ? '2px' : '1px'}
                  borderColor={isDropTarget ? 'pink.500' : 'border'}
                  opacity={isDragging ? 0.45 : 1}
                  cursor="grab"
                  _active={{ cursor: 'grabbing' }}
                  transition="border-color 0.12s, opacity 0.12s"
                >
                  <Icon
                    as={LuGripVertical}
                    boxSize="3.5"
                    color="fg.muted"
                    flexShrink={0}
                  />
                  <Box
                    boxSize="10px"
                    rounded={community.type === 'association' ? 'full' : '3px'}
                    bg={dotColor}
                    flexShrink={0}
                  />
                  <Text
                    fontSize="sm"
                    fontWeight="medium"
                    flex="1"
                    minW="0"
                    truncate
                    title={community.name}
                  >
                    {community.name}
                  </Text>

                  <NativeSelect.Root
                    size="xs"
                    w="135px"
                    flexShrink={0}
                    onMouseDown={(e) => e.stopPropagation()}
                  >
                    <NativeSelect.Field
                      aria-label={t(
                        'register.guidedFlow.build.initialCommunities.typeLabel'
                      )}
                      value={community.type}
                      onChange={(e) =>
                        updateType(
                          community.key,
                          e.target.value as DraftCustomCommunityType
                        )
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

                  <IconButton
                    type="button"
                    size="xs"
                    variant="ghost"
                    aria-label={t(
                      'register.guidedFlow.build.initialCommunities.addChild',
                      { name: community.name }
                    )}
                    title={t(
                      'register.guidedFlow.build.initialCommunities.addChild',
                      { name: community.name }
                    )}
                    onClick={() => {
                      setAddingChildOfKey((prev) =>
                        prev === community.key ? null : community.key
                      )
                      setChildName('')
                    }}
                  >
                    <LuPlus />
                  </IconButton>

                  <IconButton
                    type="button"
                    size="xs"
                    variant="ghost"
                    colorPalette="red"
                    aria-label={t(
                      'register.guidedFlow.build.initialCommunities.removeCommunity',
                      { name: community.name }
                    )}
                    onClick={() => removeCommunity(community.key)}
                  >
                    <LuTrash2 />
                  </IconButton>
                </Flex>

                {addingChildOfKey === community.key && (
                  <HStack gap="1.5" ml={`${Math.min(depth + 1, 4) * 20}px`}>
                    <Input
                      size="xs"
                      bg="bg.panel"
                      autoFocus
                      value={childName}
                      onChange={(e) => setChildName(e.target.value)}
                      onPaste={(e) => {
                        const text = e.clipboardData.getData('text')
                        const parsed = parsePastedList(text)
                        if (parsed.splitReason !== null) {
                          e.preventDefault()
                          addFromText(text, community.key)
                        }
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault()
                          addFromText(childName, community.key)
                        } else if (e.key === 'Escape') {
                          setAddingChildOfKey(null)
                          setChildName('')
                        }
                      }}
                      placeholder={t(
                        'register.guidedFlow.build.initialCommunities.childPlaceholder',
                        { name: community.name }
                      )}
                    />
                    <Button
                      type="button"
                      size="xs"
                      variant="outline"
                      disabled={!childName.trim()}
                      onClick={() => addFromText(childName, community.key)}
                    >
                      <LuPlus />
                      {t('global:add')}
                    </Button>
                    <IconButton
                      type="button"
                      size="xs"
                      variant="ghost"
                      aria-label={t('global:cancel')}
                      onClick={() => {
                        setAddingChildOfKey(null)
                        setChildName('')
                      }}
                    >
                      <LuX />
                    </IconButton>
                  </HStack>
                )}
              </Stack>
            )
          })}
        </Stack>
      )}

      <HStack gap="2">
        <Input
          size="sm"
          bg="bg.panel"
          value={inputName}
          onChange={(e) => setInputName(e.target.value)}
          onPaste={(e) => {
            const text = e.clipboardData.getData('text')
            const parsed = parsePastedList(text)
            if (parsed.splitReason !== null) {
              e.preventDefault()
              addFromText(text)
            }
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              addFromText(inputName)
            }
          }}
          placeholder={t(
            'register.guidedFlow.build.initialCommunities.placeholder'
          )}
        />
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => addFromText(inputName)}
          disabled={!inputName.trim()}
          flexShrink={0}
        >
          <LuPlus />
          {t('global:add')}
        </Button>
      </HStack>
    </Stack>
  )
}

