import { Box, HStack, List, Stack, Text } from '@chakra-ui/react'
import type { MouseEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { LuCircleAlert } from 'react-icons/lu'

import { Link } from '@/routing'

import {
  BATCH_KEY,
  type BatchBookingRequest,
  batchFailureReason,
  batchLineLabel,
  type BatchReportRow,
  manualBookingLink,
} from './batchBooking'

type Props = {
  request: BatchBookingRequest
  /** The rows of the report; only the failed ones are listed. */
  rows: BatchReportRow[]
  /** "Book manually" is followed: the report is left, then the link's page opens. */
  onNavigate?: (event: MouseEvent<HTMLAnchorElement>, to: string) => void
}

const LINK_STYLE = {
  fontWeight: 600,
  textDecoration: 'underline',
  textUnderlineOffset: 3,
}

/**
 * The lines of "Book the N at once" that failed (COM-281), as one compact alert: each with its
 * reason and "Book manually", the material page on its period step with the dates and the
 * line's quantity. The lines sent are not here: they go to the pile of cards in the toast once
 * the report is left, and the sheet's description says they still stand. The batch is not
 * atomic: what was sent stays sent.
 */
export const BatchBookingFailures = ({ request, rows, onNavigate }: Props) => {
  const { t } = useTranslation()
  const failed = rows.filter((row) => row.status === 'failed')

  return (
    <Stack gap={3}>
      <Box
        role="alert"
        px={4}
        py={3}
        rounded="xl"
        borderWidth="2px"
        borderColor="red.emphasized"
        bg="red.subtle"
        color="fg"
      >
        <HStack align="flex-start" gap={3}>
          <Box as="span" color="red.fg" pt={0.5} flexShrink={0}>
            <LuCircleAlert aria-hidden />
          </Box>
          <List.Root
            as="ul"
            listStyleType="none"
            gap={2}
            flex="1"
            minW={0}
            aria-label={t(`${BATCH_KEY}.report.failedLines`)}
          >
            {failed.map((row) => {
              const to = manualBookingLink(row.line, request)
              return (
                <List.Item key={row.line.materialId} textStyle="sm">
                  <Text as="span" fontWeight="bold">
                    {batchLineLabel(row.line)}
                  </Text>
                  {' — '}
                  {batchFailureReason(row, t)}{' '}
                  <Link
                    to={to}
                    style={LINK_STYLE}
                    onClick={(event) => onNavigate?.(event, to)}
                  >
                    {t(`${BATCH_KEY}.report.bookManually`)}
                    <Box as="span" srOnly>
                      {` : ${row.line.name}`}
                    </Box>
                  </Link>
                </List.Item>
              )
            })}
          </List.Root>
        </HStack>
      </Box>
    </Stack>
  )
}
