import {
  Heading,
  HStack,
  Link as ChakraLink,
  Stack,
  Text,
} from '@chakra-ui/react'
import type { TFunction } from 'i18next'
import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import { LuCircleCheck } from 'react-icons/lu'

import { Link } from '@/routing'

import { FieldList } from './FieldList'
import {
  type Proposal,
  type ProposalNotice,
  proposalResultHref,
} from './proposals'
import { ReasonList } from './ReasonList'

const T = 'admin:assistant.proposal'

export const noticeText = (notice: ProposalNotice, t: TFunction): string =>
  notice.kind === 'server' ? notice.text : t(`${T}.notice.${notice.kind}`)

/**
 * A proposal of a former kind (`create_material`, `create_booking`), from an older thread: the
 * server no longer applies it, so it is shown read-only, with its final status.
 */
export function AssistantProposalCard({ proposal }: { proposal: Proposal }) {
  const { t } = useTranslation()
  const headingId = useId()
  const isDraft = proposal.status === 'draft'
  const success = proposal.status === 'applied'
  const notice = proposal.notice ? noticeText(proposal.notice, t) : null

  return (
    <Stack
      role="group"
      aria-labelledby={headingId}
      gap="2.5"
      borderWidth="1px"
      borderColor={success ? 'green.muted' : 'border'}
      borderRadius="md"
      p="3"
      fontSize="sm"
    >
      <Text fontSize="xs" color="fg.muted">
        {t(`${T}.kind.${proposal.kind}`)}
      </Text>
      <Heading as="h3" size="sm" id={headingId} overflowWrap="anywhere">
        {proposal.title || t(`${T}.untitled`)}
      </Heading>
      {proposal.summary && (
        <Text whiteSpace="pre-wrap" overflowWrap="anywhere">
          {proposal.summary}
        </Text>
      )}
      <FieldList fields={proposal.fields} />
      {isDraft && (
        <>
          <ReasonList
            items={proposal.warnings}
            tone="warning"
            label={t(`${T}.warnings`)}
          />
          <ReasonList
            items={proposal.blocking}
            tone="error"
            label={t(`${T}.blocking`)}
          />
          <Text fontSize="xs" color="fg.muted">
            {t(`${T}.legacyHint`)}
          </Text>
        </>
      )}
      {!isDraft && (
        <HStack
          gap="1.5"
          fontWeight="semibold"
          color={success ? 'fg.success' : 'fg.error'}
        >
          {success && <LuCircleCheck aria-hidden />}
          <Text>{t(`${T}.status.${proposal.status}`)}</Text>
        </HStack>
      )}
      {success && proposal.result && (
        <ChakraLink asChild variant="underline" colorPalette="blue">
          <Link to={proposalResultHref(proposal.result)}>
            {proposal.result.label ?? t(`${T}.open.${proposal.result.entity}`)}
          </Link>
        </ChakraLink>
      )}
      {notice && (
        <Text color={success ? 'fg.muted' : 'fg.error'} overflowWrap="anywhere">
          {notice}
        </Text>
      )}
    </Stack>
  )
}
