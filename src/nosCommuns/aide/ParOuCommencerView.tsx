'use client'

/**
 * Nos Communs (étude parcours, lot D) : page « Par où commencer ? » (/aide), publique.
 *
 * Pensée pour une personne peu à l'aise avec les écrans (Christine et Christian, 70 ans, sur
 * téléphone) : une question à la fois, de grands boutons, puis une marche à suivre numérotée
 * avec un bouton vers la bonne page, et les questions fréquentes qui vont avec. Pas de bulles
 * qui s'ouvrent seules : tout reste affiché. Les réponses sont dans l'adresse (`?objectif=…`) :
 * le bouton « retour » du navigateur revient à la question d'avant, et la page se partage.
 */
import {
  Box,
  Button,
  Circle,
  Heading,
  HStack,
  Icon,
  Stack,
  Text,
} from '@chakra-ui/react'
import { parseAsStringLiteral, useQueryStates } from 'nuqs'
import { useTranslation } from 'react-i18next'
import {
  LuArrowLeft,
  LuChevronRight,
  LuGift,
  LuHandHelping,
  LuMail,
  LuRotateCcw,
  LuSearch,
  LuUsers,
} from 'react-icons/lu'

import { useAuth } from '@/auth/useAuth'
import {
  AccordionItem,
  AccordionItemContent,
  AccordionItemTrigger,
  AccordionRoot,
} from '@/components/ui/accordion'
import { env } from '@/config/env'
import { Link } from '@/routing'

import {
  type Etape,
  etatParcours,
  FAQ,
  type Objectif,
  OBJECTIFS,
  OUI_NON,
  type Question,
  type Reponses,
  sansDerniereReponse,
} from './parcoursAide'

/** Adresse de contact publique du site (même réglage que « Écrire à l'administrateur »). */
const EMAIL_CONTACT = env.CONTACT_EMAIL || 'contact@commun.win'

const ICONES: Record<Objectif, typeof LuSearch> = {
  emprunter: LuSearch,
  preter: LuHandHelping,
  donner: LuGift,
  rejoindre: LuUsers,
}

const parseurs = {
  objectif: parseAsStringLiteral(OBJECTIFS),
  compte: parseAsStringLiteral(OUI_NON),
  invitation: parseAsStringLiteral(OUI_NON),
}

/** Apparition douce de chaque nouvelle question ; rien si le téléphone demande moins d'animations. */
const apparition = {
  animationName: 'fade-in, slide-from-bottom',
  animationDuration: 'moderate',
  _motionReduce: { animation: 'none' },
} as const

export function ParOuCommencerView() {
  const { t } = useTranslation()
  const auth = useAuth()
  const connecte = Boolean(auth.user)
  const [reponses, setReponses] = useQueryStates(parseurs, { history: 'push' })
  const etat = etatParcours(reponses, connecte)
  const aRepondu = Boolean(reponses.objectif)

  const repondre = (question: Question, valeur: string) =>
    void setReponses({ [question]: valeur } as Partial<Reponses>)

  return (
    <Stack
      gap="8"
      maxW="2xl"
      mx="auto"
      px={{ base: 4, md: 6 }}
      py={{ base: 6, md: 10 }}
    >
      <Stack gap="2">
        <Heading as="h1" size={{ base: '2xl', md: '3xl' }}>
          {t('nosCommuns.aide.titre')}
        </Heading>
        <Text fontSize="lg" color="fg.muted">
          {t('nosCommuns.aide.intro')}
        </Text>
      </Stack>

      <Box
        key={`${etat.type}-${etat.type === 'question' ? etat.question : ''}`}
        {...apparition}
      >
        {etat.type === 'question' && (
          <QuestionCarte question={etat.question} onRepondre={repondre} />
        )}
        {etat.type === 'sansInvitation' && <SansInvitation />}
        {etat.type === 'marche' && <MarcheASuivre etapes={etat.etapes} />}
      </Box>

      {aRepondu && (
        <HStack gap="3" flexWrap="wrap">
          <Button
            variant="outline"
            size="lg"
            onClick={() => void setReponses(sansDerniereReponse(reponses))}
          >
            <LuArrowLeft /> {t('nosCommuns.aide.precedent')}
          </Button>
          <Button
            variant="ghost"
            size="lg"
            onClick={() =>
              void setReponses({
                objectif: null,
                compte: null,
                invitation: null,
              })
            }
          >
            <LuRotateCcw /> {t('nosCommuns.aide.recommencer')}
          </Button>
        </HStack>
      )}

      <QuestionsFrequentes
        objectif={etat.type === 'marche' ? etat.objectif : null}
      />
    </Stack>
  )
}

function QuestionCarte({
  question,
  onRepondre,
}: {
  question: Question
  onRepondre: (question: Question, valeur: string) => void
}) {
  const { t } = useTranslation()
  const options: readonly string[] =
    question === 'objectif' ? OBJECTIFS : OUI_NON
  const titreId = `aide-question-${question}`

  return (
    <Stack gap="4" role="group" aria-labelledby={titreId}>
      <Heading as="h2" id={titreId} size="xl">
        {t(`nosCommuns.aide.questions.${question}.titre`)}
      </Heading>
      <Stack gap="3">
        {options.map((option) => (
          <Button
            key={option}
            onClick={() => onRepondre(question, option)}
            variant="outline"
            h="auto"
            minH="16"
            py="3"
            px="4"
            justifyContent="flex-start"
            textAlign="start"
            whiteSpace="normal"
            borderWidth="2px"
            borderRadius="xl"
            _hover={{ borderColor: 'brand.500', bg: 'bg.muted' }}
          >
            <HStack gap="4" w="full" align="center">
              {question === 'objectif' && (
                <Circle
                  size="10"
                  bg="brand.subtle"
                  color="brand.fg"
                  flexShrink={0}
                >
                  <Icon as={ICONES[option as Objectif]} boxSize="5" />
                </Circle>
              )}
              <Stack gap="0" flex="1">
                <Text fontSize="lg" fontWeight="semibold">
                  {t(
                    `nosCommuns.aide.questions.${question}.options.${option}.titre`
                  )}
                </Text>
                <Text fontSize="md" color="fg.muted" fontWeight="normal">
                  {t(
                    `nosCommuns.aide.questions.${question}.options.${option}.texte`
                  )}
                </Text>
              </Stack>
              <Icon as={LuChevronRight} boxSize="5" color="fg.muted" />
            </HStack>
          </Button>
        ))}
      </Stack>
    </Stack>
  )
}

function SansInvitation() {
  const { t } = useTranslation()
  return (
    <Stack
      gap="4"
      p="5"
      borderWidth="2px"
      borderRadius="xl"
      borderColor="orange.300"
    >
      <Heading as="h2" size="xl">
        {t('nosCommuns.aide.sansInvitation.titre')}
      </Heading>
      <Text fontSize="lg">
        {t('nosCommuns.aide.sansInvitation.texte', { email: EMAIL_CONTACT })}
      </Text>
      <BoutonEcrire />
    </Stack>
  )
}

function MarcheASuivre({ etapes }: { etapes: Etape[] }) {
  const { t } = useTranslation()
  return (
    <Stack gap="5">
      <Heading as="h2" size="xl">
        {t('nosCommuns.aide.marche')}
      </Heading>
      <Stack as="ol" gap="5" listStyleType="none" m="0" p="0">
        {etapes.map((etape, index) => (
          <HStack as="li" key={etape.cle} align="flex-start" gap="4">
            <Circle
              size="10"
              bg="brand.solid"
              color="brand.contrast"
              fontWeight="bold"
              fontSize="lg"
              flexShrink={0}
              aria-hidden
            >
              {index + 1}
            </Circle>
            <Stack gap="2" flex="1" pt="1">
              <Text fontSize="lg" fontWeight="semibold">
                {t(`nosCommuns.aide.etapes.${etape.cle}.titre`)}
              </Text>
              <Text fontSize="md">
                {t(`nosCommuns.aide.etapes.${etape.cle}.texte`)}
              </Text>
              {etape.lien && (
                <Button
                  asChild
                  size="lg"
                  colorPalette="brand"
                  alignSelf="flex-start"
                >
                  <Link to={etape.lien}>
                    {t(`nosCommuns.aide.etapes.${etape.cle}.bouton`)}
                  </Link>
                </Button>
              )}
            </Stack>
          </HStack>
        ))}
      </Stack>
    </Stack>
  )
}

function QuestionsFrequentes({ objectif }: { objectif: Objectif | null }) {
  const { t } = useTranslation()
  // Après une réponse : les questions de cet objectif d'abord, puis celles de tout le monde.
  // Sinon, toutes, par groupe.
  const groupes: Array<Objectif | 'general'> = objectif
    ? [objectif, 'general']
    : ['general', ...OBJECTIFS]

  return (
    <Stack gap="5" as="section" aria-labelledby="aide-faq">
      <Heading as="h2" id="aide-faq" size="xl">
        {t(
          objectif
            ? 'nosCommuns.aide.questionsFrequentes'
            : 'nosCommuns.aide.toutesLesQuestions'
        )}
      </Heading>
      {groupes.map((groupe) => (
        <Stack key={groupe} gap="2">
          <Heading as="h3" size="md" color="fg.muted">
            {t(`nosCommuns.aide.groupes.${groupe}`)}
          </Heading>
          <AccordionRoot collapsible multiple variant="enclosed">
            {FAQ[groupe].map((cle) => (
              <AccordionItem key={cle} value={cle}>
                <AccordionItemTrigger
                  py="3"
                  fontSize="md"
                  fontWeight="semibold"
                >
                  {t(`nosCommuns.aide.faq.${cle}.q`)}
                </AccordionItemTrigger>
                <AccordionItemContent fontSize="md" pb="4">
                  {t(`nosCommuns.aide.faq.${cle}.r`)}
                </AccordionItemContent>
              </AccordionItem>
            ))}
          </AccordionRoot>
        </Stack>
      ))}
      <Stack gap="3">
        <Text fontSize="md">
          {t('nosCommuns.aide.autreQuestion', { email: EMAIL_CONTACT })}
        </Text>
        <BoutonEcrire />
      </Stack>
    </Stack>
  )
}

function BoutonEcrire() {
  const { t } = useTranslation()
  return (
    <Button asChild size="lg" variant="outline" alignSelf="flex-start">
      <a href={`mailto:${EMAIL_CONTACT}`}>
        <LuMail /> {t('nosCommuns.aide.ecrire')}
      </a>
    </Button>
  )
}
