import { Box, Button, Heading, HStack, Stack, Text } from '@chakra-ui/react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import type { Theme } from 'react-toastify'
import { toast, ToastContainer } from 'react-toastify'

import { ColorModeButton, useColorMode } from '@/components/ui/color-mode'

const meta = {
  title: 'Design system/ReactToastify',
  parameters: {
    layout: 'fullscreen',
  },
} satisfies Meta

export default meta

type Story = StoryObj

const toastOptions = { autoClose: 80000 }

function ToastPlaygroundSyncedTheme() {
  const { colorMode } = useColorMode()
  const theme = colorMode as Theme

  return (
    <>
      <ToastContainer
        theme={theme}
        position="bottom-right"
        newestOnTop
        draggablePercent={60}
        role="alert"
      />
      <Box p={8} maxW="lg">
        <Stack gap={6} alignItems="flex-start">
          <Stack gap={1}>
            <Heading size="md">React-Toastify + Chakra tokens</Heading>
            <Text color="fg.muted" textStyle="sm">
              Theme follows color mode (same as Layout / AdminLayout). Use the
              toolbar &quot;dark / light&quot; or the button below.
            </Text>
          </Stack>
          <HStack gap={3}>
            <Text fontWeight="medium">Color mode</Text>
            <ColorModeButton />
          </HStack>
          <Stack direction="row" flexWrap="wrap" gap={2}>
            <Button
              size="sm"
              onClick={() => toast('Default body', toastOptions)}
            >
              Default
            </Button>
            <Button
              size="sm"
              colorPalette="green"
              onClick={() => toast.success('Success', toastOptions)}
            >
              Success
            </Button>
            <Button
              size="sm"
              colorPalette="red"
              onClick={() => toast.error('Error', toastOptions)}
            >
              Error
            </Button>
            <Button
              size="sm"
              colorPalette="blue"
              onClick={() => toast.info('Info', toastOptions)}
            >
              Info
            </Button>
            <Button
              size="sm"
              colorPalette="orange"
              onClick={() => toast.warning('Warning', toastOptions)}
            >
              Warning
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                const id = toast.loading('Loading…')
                window.setTimeout(() => {
                  toast.update(id, {
                    type: 'success',
                    render: 'Done',
                    autoClose: 3000,
                    isLoading: false,
                  })
                }, 2000)
              }}
            >
              Loading → success
            </Button>
          </Stack>
        </Stack>
      </Box>
    </>
  )
}

/** Same `theme` coupling as production (`Layout` / `AdminLayout`). */
export const SyncedWithColorMode: Story = {
  render: () => <ToastPlaygroundSyncedTheme />,
}

function ToastPlaygroundColoredTheme() {
  return (
    <>
      <ToastContainer
        theme="colored"
        position="bottom-right"
        newestOnTop
        draggablePercent={60}
        role="alert"
      />
      <Box p={8} maxW="lg">
        <Stack gap={4} alignItems="flex-start">
          <Stack gap={1}>
            <Heading size="md">Colored theme (optional)</Heading>
            <Text color="fg.muted" textStyle="sm">
              Uses semantic backgrounds (
              <Text as="span" fontWeight="semibold">
                green.400
              </Text>{' '}
              for success, etc.). Not wired in the app shell today; useful to
              validate SCSS overrides.
            </Text>
          </Stack>
          <Stack direction="row" flexWrap="wrap" gap={2}>
            <Button
              size="sm"
              colorPalette="green"
              onClick={() => toast.success('Success (colored)', toastOptions)}
            >
              Success
            </Button>
            <Button
              size="sm"
              colorPalette="red"
              onClick={() => toast.error('Error (colored)', toastOptions)}
            >
              Error
            </Button>
            <Button
              size="sm"
              colorPalette="blue"
              onClick={() => toast.info('Info (colored)', toastOptions)}
            >
              Info
            </Button>
            <Button
              size="sm"
              colorPalette="orange"
              onClick={() => toast.warning('Warning (colored)', toastOptions)}
            >
              Warning
            </Button>
          </Stack>
        </Stack>
      </Box>
    </>
  )
}

export const ColoredTheme: Story = {
  render: () => <ToastPlaygroundColoredTheme />,
}
