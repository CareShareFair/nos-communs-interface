import { Dialog, Drawer, Portal, Stack } from '@chakra-ui/react'
import type { ElementType, ReactNode } from 'react'

import { CloseButton } from '@/components/ui/close-button'
import { DialogContent, DialogRoot } from '@/components/ui/dialog'

type Props = {
  open: boolean
  onClose: () => void
  /** A sheet from the bottom of the screen, instead of a centred dialog. */
  isMobile: boolean
  title: ReactNode
  description: ReactNode
  children: ReactNode
  footer: ReactNode
  closeLabel: string
}

/**
 * The frame of the combination: a centred dialog on desktop, a sheet from the bottom on mobile.
 * Both are Chakra dialogs: focus trapped and given back to the opener, Escape closes, the title
 * and description name the dialog.
 */
export const StockSheet = ({
  open,
  onClose,
  isMobile,
  title,
  description,
  children,
  footer,
  closeLabel,
}: Props) => {
  const onOpenChange = ({ open: next }: { open: boolean }) => {
    if (!next) {
      onClose()
    }
  }
  const close = (
    <CloseButton
      size="md"
      minW="11"
      minH="11"
      rounded="full"
      borderWidth="2px"
      borderColor="fg"
      color="fg"
      aria-label={closeLabel}
    />
  )
  const header = (Title: ElementType, Description: ElementType) => (
    <Stack gap={1} pe={12}>
      <Title fontFamily="heading" textStyle={{ base: 'xl', md: '2xl' }}>
        {title}
      </Title>
      <Description textStyle="sm" color="fg.muted">
        {description}
      </Description>
    </Stack>
  )

  if (isMobile) {
    return (
      <Drawer.Root open={open} onOpenChange={onOpenChange} placement="bottom">
        <Portal>
          <Drawer.Backdrop />
          <Drawer.Positioner>
            <Drawer.Content
              bg="bg.panel"
              roundedTop="3xl"
              maxH="calc(100dvh - 4.5rem)"
            >
              <Drawer.Header px={5} pt={5} pb={2}>
                {header(Drawer.Title, Drawer.Description)}
              </Drawer.Header>
              <Drawer.CloseTrigger asChild top={4} insetEnd={4}>
                {close}
              </Drawer.CloseTrigger>
              <Drawer.Body px={5} py={3}>
                {children}
              </Drawer.Body>
              <Drawer.Footer
                px={5}
                pt={2}
                pb="calc(var(--chakra-spacing-5) + env(safe-area-inset-bottom))"
              >
                {footer}
              </Drawer.Footer>
            </Drawer.Content>
          </Drawer.Positioner>
        </Portal>
      </Drawer.Root>
    )
  }

  return (
    <DialogRoot
      open={open}
      onOpenChange={onOpenChange}
      placement="center"
      size="lg"
      scrollBehavior="inside"
    >
      <DialogContent bg="bg.panel" rounded="3xl">
        <Dialog.Header px={7} pt={7} pb={2}>
          {header(Dialog.Title, Dialog.Description)}
        </Dialog.Header>
        <Dialog.CloseTrigger asChild top={6} insetEnd={6}>
          {close}
        </Dialog.CloseTrigger>
        <Dialog.Body px={7} py={3}>
          {children}
        </Dialog.Body>
        <Dialog.Footer px={7} pt={2} pb={7}>
          {footer}
        </Dialog.Footer>
      </DialogContent>
    </DialogRoot>
  )
}
