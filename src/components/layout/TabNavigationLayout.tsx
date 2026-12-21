import { Flex, Spacer, Tabs, TabsRootProps } from '@chakra-ui/react'
import React, { createContext, Fragment, ReactNode, use, useState } from 'react'

import { useLocation, useNavigate } from '@/routing'

export type TabItem = {
  key: string
  name: string | React.ReactElement
  tag?: string
  icon?: React.ReactElement
  disabled?: boolean
  path?: string
} & TabsRootProps

export const TabSelectedContext = createContext<{
  selectedTab: string | undefined
  setSelectedTab: (value: string) => void
}>({
  selectedTab: undefined,
  setSelectedTab: () => {},
})

export const useTabSelected = () => use(TabSelectedContext)

export const TabNavigationLayout = ({
  tabs,
  activeTab,
  children,
  renderTabs,
  actions = [],
  leftActions = [],
  variant = 'enclosed',
  onTabChange,
}: {
  tabs: TabItem[]
  children: React.ReactNode
  activeTab?: string
  actions?: { key: string; component: ReactNode }[]
  leftActions?: { key: string; component: ReactNode }[]
  variant?: TabsRootProps['variant']
  renderTabs?: (tabsContent: ReactNode) => ReactNode
  onTabChange?: (tabKey: string) => void
}) => {
  const navigate = useNavigate()
  const location = useLocation()
  const [selectedTab, setSelectedTab] = useState(activeTab)

  // Sync selectedTab with activeTab prop
  React.useEffect(() => {
    if (activeTab !== undefined && activeTab !== selectedTab) {
      setSelectedTab(activeTab)
    }
  }, [activeTab])

  const TabsContent = (
    <Tabs.Root
      variant={variant}
      w="full"
      value={selectedTab}
      onValueChange={(newValue: { value: string }) => {
        const relatedTab = tabs.find((tab) => tab.key === newValue.value)
        if (relatedTab?.disabled) {
          return
        }

        // If tab has a path and it's different from current location, navigate
        if (relatedTab?.path && relatedTab.path !== location.pathname) {
          navigate(relatedTab.path)
        } else {
          // Otherwise, just change the tab (same route, different tab)
          setSelectedTab(newValue.value)
          if (onTabChange) {
            onTabChange(newValue.value)
          }
        }
      }}
    >
      {/* Nos Communs : onglets et actions passent à la ligne sur un petit écran
          au lieu de sortir de la page. */}
      <Tabs.List
        w="full"
        alignItems="center"
        justifyContent="space-between"
        flexWrap="wrap"
        rowGap="3"
      >
        <Flex
          gap={{ base: 1, md: 4 }}
          alignItems="center"
          flexWrap="wrap"
          minW="0"
        >
          {tabs.map((tab) => (
            <Tabs.Trigger
              key={tab.key}
              value={tab.key}
              disabled={tab.disabled}
              // Nos Communs : un onglet ne se coupe plus sur deux lignes.
              whiteSpace="nowrap"
              px={{ base: 2, md: 4 }}
            >
              {tab.icon} {tab.name}
            </Tabs.Trigger>
          ))}
          {leftActions.length > 0 && (
            <Flex gap="4" alignItems="center" ml={0}>
              {leftActions.map(
                (action) =>
                  action && (
                    <Fragment key={action.key}>{action.component}</Fragment>
                  )
              )}
            </Flex>
          )}
        </Flex>
        {actions.length > 0 && (
          <Flex
            gap="4"
            alignItems="center"
            mx={{ base: 0, md: 5 }}
            w={{ base: 'full', md: 'auto' }}
            flexWrap="wrap"
          >
            {actions.map(
              (action) =>
                action && (
                  <Fragment key={action.key}>{action.component}</Fragment>
                )
            )}
          </Flex>
        )}
      </Tabs.List>
    </Tabs.Root>
  )

  return (
    <TabSelectedContext.Provider value={{ selectedTab, setSelectedTab }}>
      <Flex direction="column" w="full">
        {renderTabs ? renderTabs(TabsContent) : TabsContent}
        {children}
      </Flex>
    </TabSelectedContext.Provider>
  )
}
