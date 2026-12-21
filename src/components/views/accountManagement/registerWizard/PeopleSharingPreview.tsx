'use client'

import { Box, Flex, Text } from '@chakra-ui/react'
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'

import { prefersReducedMotion } from '@/utils/prefersReducedMotion'

interface PersonNode {
  id: string
  name: string
  initials: string
  x: number
  y: number
  color: string
  bg: string
}

interface SharingLink {
  id: string
  from: string
  to: string
  itemKey: string
  color: string
  dur: string
  begin: string
}

const PEOPLE: PersonNode[] = [
  { id: 'camille', name: 'Camille', initials: 'CA', x: 280, y: 78, color: '#1A66FF', bg: '#DBEAFE' },
  { id: 'leo', name: 'Léo', initials: 'LÉ', x: 458, y: 186, color: '#D81E7D', bg: '#FCE7F3' },
  { id: 'sarah', name: 'Sarah', initials: 'SA', x: 392, y: 356, color: '#38A169', bg: '#DCFCE7' },
  { id: 'thomas', name: 'Thomas', initials: 'TH', x: 168, y: 356, color: '#D97706', bg: '#FEF3C7' },
  { id: 'ines', name: 'Inès', initials: 'IN', x: 102, y: 186, color: '#7C3AED', bg: '#EDE9FE' },
]

const LINKS: SharingLink[] = [
  { id: 'l1', from: 'camille', to: 'leo', itemKey: 'drill', color: '#1A66FF', dur: '2.8s', begin: '0s' },
  { id: 'l2', from: 'leo', to: 'sarah', itemKey: 'tent', color: '#D81E7D', dur: '3.1s', begin: '0.5s' },
  { id: 'l3', from: 'sarah', to: 'thomas', itemKey: 'projector', color: '#38A169', dur: '2.7s', begin: '1.1s' },
  { id: 'l4', from: 'thomas', to: 'ines', itemKey: 'trailer', color: '#D97706', dur: '3.0s', begin: '1.6s' },
  { id: 'l5', from: 'ines', to: 'camille', itemKey: 'camera', color: '#7C3AED', dur: '2.9s', begin: '0.8s' },
  { id: 'l6', from: 'camille', to: 'sarah', itemKey: 'bike', color: '#1A66FF', dur: '3.6s', begin: '1.9s' },
  { id: 'l7', from: 'ines', to: 'leo', itemKey: 'raclette', color: '#D81E7D', dur: '3.8s', begin: '0.3s' },
]

const peopleById = new Map(PEOPLE.map((p) => [p.id, p]))

const buildCurve = (a: PersonNode, b: PersonNode) => {
  const cx = 280
  const cy = 220
  const midX = (a.x + b.x) / 2
  const midY = (a.y + b.y) / 2
  // Gently bend toward the center so links feel organic and balanced.
  const ctrlX = midX + (cx - midX) * 0.24
  const ctrlY = midY + (cy - midY) * 0.24
  return {
    d: `M${a.x},${a.y} Q${ctrlX},${ctrlY} ${b.x},${b.y}`,
    labelX: (a.x + 2 * ctrlX + b.x) / 4,
    labelY: (a.y + 2 * ctrlY + b.y) / 4,
  }
}

/**
 * Illustrated preview for "A group of people" / "An individual" on Step 1 of onboarding:
 * shows member avatars lending everyday equipment to each other with animated energy pulses.
 */
export const PeopleSharingPreview = ({
  variant = 'group',
}: {
  variant?: 'group' | 'individual'
}) => {
  const { t } = useTranslation()
  const reducedMotion = useMemo(() => prefersReducedMotion(), [])

  return (
    <Flex
      direction="column"
      align="center"
      justify="center"
      position="relative"
      w="full"
      h="full"
      minH="460px"
      overflow="hidden"
      borderRadius="2xl"
      borderWidth="1px"
      borderColor="border"
      bg="bg.panel"
      bgImage="radial-gradient({colors.border.emphasized} 1px, transparent 1px)"
      bgSize="18px 18px"
      shadow="sm"
      p="6"
      gap="3"
    >
      <Box w="full" maxW="540px" flex="1" display="flex" alignItems="center">
        <svg
          viewBox="0 0 560 440"
          width="100%"
          height="100%"
          role="img"
          aria-label={t(`register.guidedFlow.preview.people.${variant}Title`)}
        >
          {/* Subtle central aura */}
          <circle
            cx="280"
            cy="220"
            r="145"
            fill="none"
            stroke="currentColor"
            strokeOpacity="0.06"
            strokeWidth="1.5"
            strokeDasharray="5 6"
          />

          {/* Sharing links + animated energy pulses */}
          {LINKS.map((link) => {
            const a = peopleById.get(link.from)
            const b = peopleById.get(link.to)
            if (!a || !b) return null
            const { d, labelX, labelY } = buildCurve(a, b)
            const isOuter = !link.id.startsWith('l6') && !link.id.startsWith('l7')
            return (
              <g key={link.id}>
                <path
                  d={d}
                  fill="none"
                  stroke={link.color}
                  strokeOpacity={isOuter ? 0.55 : 0.28}
                  strokeWidth={isOuter ? 2.5 : 1.75}
                  strokeLinecap="round"
                />
                {!reducedMotion && (
                  <circle
                    r={isOuter ? 4 : 3}
                    fill={link.color}
                    style={{ filter: `drop-shadow(0 0 5px ${link.color})` }}
                  >
                    <animateMotion
                      dur={link.dur}
                      begin={link.begin}
                      repeatCount="indefinite"
                      path={d}
                    />
                  </circle>
                )}
                {isOuter && (
                  <g transform={`translate(${labelX} ${labelY})`}>
                    <rect
                      x="-46"
                      y="-11"
                      width="92"
                      height="22"
                      rx="11"
                      fill="var(--chakra-colors-bg-panel)"
                      stroke={link.color}
                      strokeOpacity="0.45"
                      strokeWidth="1.25"
                    />
                    <text
                      textAnchor="middle"
                      dominantBaseline="central"
                      fontSize="10.5"
                      fontWeight="600"
                      fill="var(--chakra-colors-fg)"
                    >
                      {t(`register.guidedFlow.preview.people.items.${link.itemKey}`)}
                    </text>
                  </g>
                )}
              </g>
            )
          })}

          {/* Person avatar nodes */}
          {PEOPLE.map((person) => (
            <g key={person.id} transform={`translate(${person.x} ${person.y})`}>
              <circle
                r="30"
                fill="var(--chakra-colors-bg-panel)"
                stroke={person.color}
                strokeWidth="2.5"
              />
              <circle r="24" fill={person.bg} />
              {/* Friendly minimal person silhouette + initials badge */}
              <circle cx="0" cy="-6" r="7" fill={person.color} opacity="0.88" />
              <path
                d="M-12,13 C-12,4 -6,1 0,1 C6,1 12,4 12,13"
                fill={person.color}
                opacity="0.88"
              />
              {/* Name pill below avatar */}
              <rect
                x="-34"
                y="34"
                width="68"
                height="20"
                rx="10"
                fill="var(--chakra-colors-bg-panel)"
                stroke="var(--chakra-colors-border)"
                strokeWidth="1"
              />
              <text
                y="44"
                textAnchor="middle"
                dominantBaseline="central"
                fontSize="11"
                fontWeight="700"
                fill="var(--chakra-colors-fg)"
              >
                {person.name}
              </text>
            </g>
          ))}
        </svg>
      </Box>

      <Text fontSize="xs" color="fg.muted" textAlign="center" fontWeight="medium">
        {t(`register.guidedFlow.preview.people.${variant}Title`)}
      </Text>
    </Flex>
  )
}

