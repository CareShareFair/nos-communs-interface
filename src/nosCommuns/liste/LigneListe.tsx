import { Box, Flex, HStack, Image, Stack, Text } from '@chakra-ui/react'
import type { ReactNode, SyntheticEvent } from 'react'
import { LuChevronRight } from 'react-icons/lu'

import { Avatar } from '@/components/ui/avatar'
import { Checkbox } from '@/components/ui/checkbox'
import { Link } from '@/routing'

// La ligne entière ouvre l'élément ; ses commandes (case, boutons et leurs fenêtres) non.
const stop = (event: SyntheticEvent) => event.stopPropagation()
const STOP = {
  onClick: stop,
  onMouseDown: stop,
  onTouchStart: stop,
  onKeyDown: stop,
}

export type LigneListeProps = {
  /** Où mène la ligne ; sans lien, la ligne n'est pas cliquable. */
  href?: string
  /** Photo carrée (objet) ou logo rond avec initiales (communauté, personne). */
  image?: {
    src?: string | null
    /** Initiales quand il n'y a pas de logo (forme ronde). */
    nom?: string
    rond?: boolean
  }
  titre: ReactNode
  /** Petites informations sous le titre, séparées par « · ». */
  details?: ReactNode[]
  /** Une indication mise en avant (« 2 demandes en attente », « Prêté jusqu'au 20 déc. »). */
  indication?: { texte: ReactNode; couleur?: string }
  /** Un bloc libre sous le titre (critères d'une recherche, par exemple). */
  complement?: ReactNode
  /** Pastilles à droite (statut, type, prix). */
  pastilles?: ReactNode
  /** Boutons à droite ; ils n'ouvrent pas la ligne. */
  actions?: ReactNode
  /** Case de sélection, seulement en mode « Sélectionner ». */
  selection?: {
    cochee: boolean
    onChange: () => void
    libelle: string
  }
  /** Élément en retrait (brouillon, en pause, désactivé). */
  attenue?: boolean
}

/**
 * Nos Communs (17 décembre 2026) : une ligne de liste, la même partout (Mon matériel, Mes
 * recherches, Mes communautés, Mes réseaux…), à l'image des lignes de « Mes
 * réservations ». Elle passe à la ligne sans jamais déborder de l'écran.
 */
export const LigneListe = ({
  href,
  image,
  titre,
  details = [],
  indication,
  complement,
  pastilles,
  actions,
  selection,
  attenue = false,
}: LigneListeProps) => {
  const infos = details.filter(
    (detail) =>
      detail !== null &&
      detail !== undefined &&
      detail !== false &&
      detail !== ''
  )

  return (
    <Box
      position="relative"
      borderWidth="1px"
      borderColor={selection?.cochee ? 'brand.400' : 'border.muted'}
      borderRadius="xl"
      bg={selection?.cochee ? 'brand.subtle' : 'bg.panel'}
      opacity={attenue ? 0.75 : 1}
      _hover={href ? { borderColor: 'border.emphasized' } : undefined}
      transition="border-color 0.15s"
    >
      <Flex
        wrap="wrap"
        columnGap={4}
        rowGap={2}
        align="center"
        px={{ base: 3, md: 4 }}
        py={3}
      >
        {selection ? (
          <Box
            {...STOP}
            position="relative"
            zIndex={1}
            flexShrink={0}
            p={1}
            m={-1}
          >
            <Checkbox
              aria-label={selection.libelle}
              checked={selection.cochee}
              onCheckedChange={selection.onChange}
            />
          </Box>
        ) : null}

        <HStack gap={3} minW={0} flex="3 1 14rem">
          {image ? (
            image.rond ? (
              <Avatar
                name={image.nom}
                src={image.src ?? undefined}
                boxSize={12}
                flexShrink={0}
                bg="brand.solid"
                color="brand.contrast"
                fontWeight="extrabold"
                aria-hidden
              />
            ) : (
              <Box
                flexShrink={0}
                w={12}
                h={12}
                borderRadius="lg"
                overflow="hidden"
                bg="bg.muted"
              >
                {image.src ? (
                  <Image
                    src={image.src}
                    alt=""
                    w="full"
                    h="full"
                    objectFit="cover"
                    loading="lazy"
                  />
                ) : null}
              </Box>
            )
          ) : null}
          <Stack gap={0.5} minW={0}>
            {href ? (
              <Link to={href} style={{ position: 'static' }}>
                <Text
                  fontWeight="semibold"
                  lineClamp={1}
                  _after={{ content: '""', position: 'absolute', inset: 0 }}
                >
                  {titre}
                </Text>
              </Link>
            ) : (
              <Text fontWeight="semibold" lineClamp={1}>
                {titre}
              </Text>
            )}
            {infos.length > 0 ? (
              <Text fontSize="xs" color="fg.muted" lineClamp={2}>
                {infos.map((info, index) => (
                  <span key={index}>
                    {index > 0 ? ' · ' : null}
                    {info}
                  </span>
                ))}
              </Text>
            ) : null}
            {indication ? (
              <Text
                fontSize="xs"
                fontWeight="semibold"
                color={indication.couleur ?? 'fg.muted'}
                lineClamp={1}
              >
                {indication.texte}
              </Text>
            ) : null}
            {complement ? (
              <Box {...STOP} position="relative" zIndex={1} minW={0} pt={1}>
                {complement}
              </Box>
            ) : null}
          </Stack>
        </HStack>

        {pastilles ? (
          <HStack gap={1.5} wrap="wrap" flexShrink={0} maxW="full">
            {pastilles}
          </HStack>
        ) : null}

        {actions || href ? (
          <Flex
            {...(actions ? STOP : {})}
            position="relative"
            zIndex={actions ? 1 : undefined}
            align="center"
            justify="flex-end"
            wrap="wrap"
            gap={2}
            flex="1 1 auto"
            minW={0}
            maxW="full"
          >
            {actions}
            {href ? (
              <Box
                color="fg.subtle"
                display={{ base: 'none', md: 'block' }}
                aria-hidden
              >
                <LuChevronRight />
              </Box>
            ) : null}
          </Flex>
        ) : null}
      </Flex>
    </Box>
  )
}

/** Une liste de lignes, sans puces. */
export const ListeLignes = ({ children }: { children: ReactNode }) => (
  <Stack as="ul" listStyleType="none" gap={2} width="100%" minW={0}>
    {children}
  </Stack>
)
