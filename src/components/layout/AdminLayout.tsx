import '@/style/admin.scss'

import { Flex, Stack } from '@chakra-ui/react'
import React, { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { Theme, ToastContainer } from 'react-toastify'

import { AssistantPanelHost } from '@/components/admin/assistant/AssistantPanelHost'
import { AdminCommandPalette } from '@/components/admin/palette/AdminCommandPalette'
import { ShortcutsHelp } from '@/components/admin/palette/ShortcutsHelp'
import { SkipLink } from '@/components/atoms/SkipLink/SkipLink'
import { useColorMode } from '@/components/ui/color-mode'
import { SearchProvider } from '@/contexts/Circles/SearchContext'
import { PeriodFilterProvider } from '@/contexts/PeriodFilterContext'
import { useBootstrapApiReachabilityProbe } from '@/hooks/useBootstrapApiReachabilityProbe'
import { Outlet } from '@/routing'

import { AdminNavbar, AdminSidebar } from '../molecules/Admin/Sidebar'
import { AdminSidebarProvider } from '../molecules/Admin/Sidebar/AdminSidebarContext'

export const AdminLayout = () => {
  const { colorMode } = useColorMode()
  const { t } = useTranslation()
  const favicon = '/favicon.svg'

  useBootstrapApiReachabilityProbe()

  // Mark admin UI on body for global styles
  useEffect(() => {
    document.body.classList.add('admin-interface')
    return () => {
      document.body.classList.remove('admin-interface')
    }
  }, [])

  return (
    <>
      <meta charSet="utf-8" />
      <title>{t('admin:title')}</title>
      <link rel="icon" type="image/svg+xml" href={favicon} />

      <link
        rel="apple-touch-icon"
        sizes="180x180"
        href="/favicon/apple-touch-icon.png"
      />
      <link
        rel="icon"
        type="image/png"
        sizes="32x32"
        href="/favicon/favicon-32x32.png"
      />
      <link
        rel="icon"
        type="image/png"
        sizes="16x16"
        href="/favicon/favicon-16x16.png"
      />
      <link rel="manifest" href="/favicon/site.webmanifest" />
      <link
        rel="mask-icon"
        href="/favicon/safari-pinned-tab.svg"
        color="#5bbad5"
      />
      <meta name="msapplication-TileColor" content="#da532c" />
      <meta name="theme-color" content="#ffde59" />

      <SearchProvider>
        <PeriodFilterProvider>
          <AdminSidebarProvider>
            <SkipLink />
            <AdminNavbar hideFrom="md" />
            <Flex flex="1" minH="100vh" bg="gray.50" _dark={{ bg: 'gray.900' }}>
              <AdminSidebar
                position="sticky"
                top="0"
                height="100vh"
                hideBelow="md"
              />
              {/* `minW="0"`: a flex item never shrinks below its content's width by default, so a
                  wide table pushed the whole page sideways instead of scrolling in its own area. */}
              <Stack gap="0" flex="1" minW="0" alignItems="stretch">
                <Flex
                  as="main"
                  id="main"
                  // Skip-link focus target; programmatic focus only (see Layout).
                  tabIndex={-1}
                  outline="none"
                  direction="column"
                  flex="1"
                  bg="gray.50"
                  _dark={{ bg: 'gray.900' }}
                >
                  <Outlet />
                </Flex>
              </Stack>
            </Flex>
            {/* The assistant: a launcher bubble and a floating window over the content. */}
            <AssistantPanelHost />
            <ToastContainer
              theme={colorMode as Theme}
              draggablePercent={60}
              role="alert"
              newestOnTop
              position="bottom-right"
            />
            {/* Ctrl/Cmd+K, double-Shift then a letter, and `?` for the shortcuts help. */}
            <AdminCommandPalette />
            <ShortcutsHelp />
          </AdminSidebarProvider>
        </PeriodFilterProvider>
      </SearchProvider>
    </>
  )
}
