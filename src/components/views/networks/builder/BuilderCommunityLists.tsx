import { Box, HStack, Stack, Text } from '@chakra-ui/react'
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'

import { CommunitiesRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath, Link } from '@/routing'

import { type BuilderCircle, useCommunityKindLabel } from './builderCircles'
import { KIND_COLORS, kindFromType } from './networkGraphUtils'

/**
 * Unified hierarchical community list for the network builder panel,
 * matching the clean row visual language of onboarding (color dot + name + type subtitle,
 * indented under parent, no hardcoded empty local-authority sections).
 */
export const BuilderCommunityLists = ({
  circles,
}: {
  circles: BuilderCircle[]
}) => {
  const { t } = useTranslation()
  const kindLabel = useCommunityKindLabel()

  const orderedRows = useMemo(() => {
    const byId = new Map(circles.map((c) => [c.id, c]))
    const childrenByParent = new Map<string, BuilderCircle[]>()
    const roots: BuilderCircle[] = []

    const sorted = [...circles].sort((a, b) =>
      a.name.localeCompare(b.name, undefined, { sensitivity: 'base' })
    )

    for (const circle of sorted) {
      const firstParent = circle.parentIds.find((pid) => byId.has(pid))
      if (firstParent) {
        const list = childrenByParent.get(firstParent) ?? []
        list.push(circle)
        childrenByParent.set(firstParent, list)
      } else {
        roots.push(circle)
      }
    }

    const rows: Array<{ circle: BuilderCircle; depth: number }> = []
    const visited = new Set<string>()
    const visit = (circle: BuilderCircle, depth: number) => {
      if (visited.has(circle.id)) return
      visited.add(circle.id)
      rows.push({ circle, depth })
      for (const kid of childrenByParent.get(circle.id) ?? []) {
        visit(kid, depth + 1)
      }
    }
    roots.forEach((root) => visit(root, 0))
    sorted.forEach((circle) => visit(circle, 0))
    return rows
  }, [circles])

  if (orderedRows.length === 0) {
    return (
      <Text fontSize="xs" color="fg.muted">
        {t('networks.show.builder.lists.noTowns')}
      </Text>
    )
  }

  return (
    <Stack gap={1.5}>
      {orderedRows.map(({ circle, depth }) => {
        const kind = kindFromType(circle.type)
        const dotColor = KIND_COLORS[kind]
        const label = kindLabel(circle)
        return (
          <Link
            key={circle.id}
            to={generatePath(CommunitiesRoutes.Show, { slug: circle.slug })}
            title={circle.name}
          >
            <HStack
              gap={2}
              ml={`${Math.min(depth, 4) * 16}px`}
              px={2.5}
              py={1.5}
              rounded="xl"
              bg="bg.subtle"
              borderWidth="1px"
              borderColor="border"
              _hover={{ borderColor: 'border.emphasized', bg: 'bg.panel' }}
              justify="space-between"
            >
              <HStack gap={2} minW={0} flex={1}>
                <Box
                  boxSize="9px"
                  rounded={kind === 'association' ? 'full' : '3px'}
                  bg={dotColor}
                  flexShrink={0}
                />
                <Text fontSize="sm" fontWeight="medium" truncate>
                  {circle.name}
                </Text>
              </HStack>
              {label && (
                <Text fontSize="2xs" color="fg.muted" flexShrink={0}>
                  {label}
                </Text>
              )}
            </HStack>
          </Link>
        )
      })}
    </Stack>
  )
}
