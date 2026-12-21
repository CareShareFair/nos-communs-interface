import { Flex, Heading, Icon, Stack, Text } from '@chakra-ui/react'
import { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { LuCircleCheck, LuDownload } from 'react-icons/lu'

import { Button } from '@/components/ui/button'
import { LinkButton } from '@/components/ui/link-button'
import type { BookingContract__DocumentFragment } from '@/graphql/api/generated'
import { useLocation, useNavigate } from '@/routing'

const KEY = 'pooling.booking.externalDocument.dialog.success'

/** Leaves the dialog time to unmount: a navigation started while it is open is cancelled. */
const NAVIGATE_AFTER_CLOSE_MS = 150

type Props = {
  contract: Pick<
    BookingContract__DocumentFragment,
    'isReport' | 'pdfDocument' | 'signedPdfDocument'
  >
  /** The booking page; ignored when the dialog is already on top of it. */
  bookingHref?: string | null
  onClose: () => void
}

/** Nothing left to sign (a report, or signed on paper by both sides): the upload ends here. */
export const UploadSuccessState = ({
  contract,
  bookingHref,
  onClose,
}: Props) => {
  const { t } = useTranslation()
  const titleRef = useRef<HTMLHeadingElement>(null)
  const navigate = useNavigate()
  const { pathname } = useLocation()
  // Archived as signed: the signed copy is the one both sides read.
  const downloadUrl =
    contract.signedPdfDocument?.contentUrl ?? contract.pdfDocument?.contentUrl

  useEffect(() => titleRef.current?.focus(), [])

  // Closing first also refreshes what the page behind shows; on the booking page itself,
  // closing is all it takes to show the booking.
  const viewBooking = () => {
    onClose()
    if (bookingHref && bookingHref !== pathname) {
      setTimeout(() => navigate(bookingHref), NAVIGATE_AFTER_CLOSE_MS)
    }
  }

  return (
    <Stack
      align="center"
      textAlign="center"
      gap={4}
      maxW="lg"
      mx="auto"
      py={10}
    >
      <Icon color="green.solid" boxSize={10}>
        <LuCircleCheck />
      </Icon>
      <Heading ref={titleRef} tabIndex={-1} size="md" outline="none">
        {t(`${KEY}.title`)}
      </Heading>
      <Text color="fg.muted">
        {t(contract.isReport ? `${KEY}.report` : `${KEY}.signed`)}
      </Text>
      <Flex gap={2} wrap="wrap" justify="center">
        {downloadUrl ? (
          <LinkButton
            variant="outline"
            href={downloadUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            <LuDownload />
            {t(`${KEY}.download`)}
          </LinkButton>
        ) : null}
        <Button colorPalette="brand" onClick={viewBooking}>
          {t(`${KEY}.viewBooking`)}
        </Button>
      </Flex>
    </Stack>
  )
}
