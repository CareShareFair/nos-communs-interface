import { Box } from '@chakra-ui/react'
import type { ReactNode } from 'react'

import {
  DialogBody,
  DialogCloseTrigger,
  DialogContent,
  DialogHeader,
  DialogRoot,
  DialogTitle,
} from '@/components/ui/dialog'

type ContractSigningDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  signingUrl: string
  languagePrimer: ReactNode
  languageReady: boolean
  bgCard: string
  iframeBg: string
  title: string
  iframeTitle: string
}

export function ContractSigningDialog({
  open,
  onOpenChange,
  signingUrl,
  languagePrimer,
  languageReady,
  bgCard,
  iframeBg,
  title,
  iframeTitle,
}: ContractSigningDialogProps) {
  return (
    <DialogRoot
      open={open}
      onOpenChange={(e: { open: boolean }) => onOpenChange(e.open)}
      size="full"
    >
      <DialogContent
        bg={bgCard}
        maxW="100vw"
        w="100vw"
        h="100vh"
        maxH="100vh"
        m={0}
        borderRadius={0}
      >
        <DialogCloseTrigger />
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        <DialogBody p={0} flex="1" display="flex">
          {languagePrimer}
          {languageReady ? (
            <iframe
              src={signingUrl}
              title={iframeTitle}
              style={{
                width: '100%',
                height: '100%',
                border: 'none',
                backgroundColor: iframeBg,
              }}
            />
          ) : (
            <Box flex="1" bg={iframeBg} />
          )}
        </DialogBody>
      </DialogContent>
    </DialogRoot>
  )
}
