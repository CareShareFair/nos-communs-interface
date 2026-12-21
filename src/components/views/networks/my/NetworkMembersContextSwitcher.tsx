import { Box, Button, HStack, Text, VStack } from '@chakra-ui/react'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LuChevronDown } from 'react-icons/lu'

import { CircleLogo } from '@/components/molecules/User/Circle/CircleLogo'
import { NetworkLogo } from '@/components/molecules/User/Network/NetworkLogo'
import {
  PopoverBody,
  PopoverContent,
  PopoverRoot,
  PopoverTrigger,
} from '@/components/ui/popover'
type Scope = 'network' | 'community'

type CircleOption = {
  id: string
  slug: string
  name: string
  logo?: {
    id?: string
    contentUrl?: string | null
  } | null
  parentIds: string[]
}

type NetworkMembersContextSwitcherProps = {
  network: {
    id: string
    slug: string
    name: string
  }
  circles: CircleOption[]
  activeScope: Scope
  activeCircleId?: string | null
  onSelectNetwork: () => Promise<void>
  onSelectCommunity: (circle: CircleOption) => Promise<void>
}

export const NetworkMembersContextSwitcher = ({
  network,
  circles,
  activeScope,
  activeCircleId,
  onSelectNetwork,
  onSelectCommunity,
}: NetworkMembersContextSwitcherProps) => {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const activeCircle = useMemo(
    () => circles.find((circle) => circle.id === activeCircleId),
    [circles, activeCircleId]
  )
  const treeCircles = useMemo(() => {
    if (circles.length === 0) return []
    const byId = new Map(circles.map((circle) => [circle.id, circle]))
    const childrenByParent = new Map<string, CircleOption[]>()
    circles.forEach((circle) => {
      circle.parentIds.forEach((parentId) => {
        if (!byId.has(parentId)) return
        const current = childrenByParent.get(parentId) ?? []
        current.push(circle)
        childrenByParent.set(parentId, current)
      })
    })

    childrenByParent.forEach((items, key) => {
      childrenByParent.set(
        key,
        [...items].sort((a, b) => a.name.localeCompare(b.name))
      )
    })

    const roots = circles
      .filter((circle) =>
        circle.parentIds.every((parentId) => !byId.has(parentId))
      )
      .sort((a, b) => a.name.localeCompare(b.name))

    const visited = new Set<string>()
    const output: Array<{ circle: CircleOption; depth: number }> = []
    const traverse = (circle: CircleOption, depth: number) => {
      if (visited.has(circle.id)) return
      visited.add(circle.id)
      output.push({ circle, depth })
      const children = childrenByParent.get(circle.id) ?? []
      children.forEach((child) => traverse(child, depth + 1))
    }

    roots.forEach((root) => traverse(root, 0))
    circles
      .filter((circle) => !visited.has(circle.id))
      .sort((a, b) => a.name.localeCompare(b.name))
      .forEach((circle) => traverse(circle, 0))

    return output
  }, [circles])

  const currentLabel =
    activeScope === 'network'
      ? network.name
      : (activeCircle?.name ?? t('networks.members.context.communityFallback'))

  const labelTextStyle = {
    display: '-webkit-box',
    WebkitLineClamp: '2',
    WebkitBoxOrient: 'vertical' as const,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'normal' as const,
    lineHeight: '1.25rem',
  }

  return (
    <PopoverRoot
      open={open}
      onOpenChange={(details: { open: boolean }) => setOpen(details.open)}
      positioning={{ placement: 'bottom-start' }}
    >
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          justifyContent="flex-start"
          textAlign="left"
          w={{ base: '100%', md: 'auto' }}
          minW={{ base: '0', md: '360px' }}
          maxW={{ base: '100%', md: '460px' }}
        >
          <HStack gap="2" minW={0} flex="1" align="center">
            <HStack gap="2" minW={0} align="center">
              {activeScope === 'network' ? (
                <NetworkLogo network={network as any} size="xs" />
              ) : (
                <CircleLogo circle={activeCircle as any} size="xs" />
              )}
              <Text
                fontSize="sm"
                maxW="220px"
                style={labelTextStyle}
                color="white"
              >
                {currentLabel}
              </Text>
            </HStack>
          </HStack>
          <LuChevronDown />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        w={{ base: 'calc(100vw - 2rem)', md: '460px' }}
        maxW={{ base: 'calc(100vw - 2rem)', md: '460px' }}
      >
        <PopoverBody p={2}>
          <VStack align="stretch" gap={1}>
            <Button
              variant={activeScope === 'network' ? 'subtle' : 'ghost'}
              justifyContent="flex-start"
              onClick={() => {
                void onSelectNetwork()
                setOpen(false)
              }}
            >
              <HStack w="full" justifyContent="flex-start" align="center">
                <HStack minW={0} align="center">
                  <NetworkLogo network={network as any} size="xs" />
                  <Text
                    fontSize="sm"
                    maxW="220px"
                    style={labelTextStyle}
                    color="white"
                  >
                    {network.name}
                  </Text>
                </HStack>
              </HStack>
            </Button>

            <Box px={3} py={1}>
              <Text fontSize="xs" color="whiteAlpha.700">
                {t('pooling.filters.selectCommunities')}
              </Text>
            </Box>

            {treeCircles.map(({ circle, depth }) => {
              const isActive =
                activeScope === 'community' && activeCircleId === circle.id
              return (
                <Button
                  key={circle.id}
                  variant={isActive ? 'subtle' : 'ghost'}
                  justifyContent="flex-start"
                  textAlign="left"
                  pl={4 + depth * 5}
                  onClick={() => {
                    void onSelectCommunity(circle)
                    setOpen(false)
                  }}
                >
                  <HStack w="full" justifyContent="flex-start" align="center">
                    <HStack minW={0} align="center" gap="2">
                      {depth > 0 ? (
                        <Text
                          fontSize="xs"
                          color="whiteAlpha.700"
                          minW="8px"
                          textAlign="left"
                        >
                          └
                        </Text>
                      ) : null}
                      <CircleLogo circle={circle as any} size="xs" />
                      <Text
                        fontSize="sm"
                        maxW="210px"
                        style={labelTextStyle}
                        color="white"
                      >
                        {circle.name}
                      </Text>
                    </HStack>
                  </HStack>
                </Button>
              )
            })}
          </VStack>
        </PopoverBody>
      </PopoverContent>
    </PopoverRoot>
  )
}
