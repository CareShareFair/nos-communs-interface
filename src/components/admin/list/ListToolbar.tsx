import { Button, HStack, Input } from '@chakra-ui/react'
import { type ReactNode, type Ref, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LuListTree, LuPlus, LuSearch } from 'react-icons/lu'

import { AssistantToolbarButton } from '@/components/admin/assistant/AssistantToolbarButton'
import { KeyboardShortcutBadge } from '@/components/atoms/Badge'
import { InputGroup } from '@/components/ui/input-group'
import { Switch } from '@/components/ui/switch'

import { filterableFields, type ListEntityConfig } from './core/entityConfig'
import type { ListSpec } from './core/listSpec'
import { FilterPopover } from './filters/FilterPopover'
import { WhereBuilderDialog } from './filters/WhereBuilderDialog'
import { GroupByControl } from './GroupByControl'

const SEARCH_DEBOUNCE_MS = 300

/** The search box: typed freely, applied after a pause, trimmed as the contract wants. */
function ListSearch({
  search,
  label,
  placeholder,
  onSearch,
  inputRef,
}: {
  search: string
  label: string
  placeholder: string
  onSearch: (search: string) => void
  inputRef?: Ref<HTMLInputElement>
}) {
  const { t } = useTranslation()
  const [value, setValue] = useState(search)

  // The URL changed under the box (Back, a pasted link): it wins.
  useEffect(() => {
    setValue((current) => (current.trim() === search ? current : search))
  }, [search])

  useEffect(() => {
    if (value.trim() === search) return
    const timer = setTimeout(() => onSearch(value.trim()), SEARCH_DEBOUNCE_MS)
    return () => clearTimeout(timer)
  }, [value, search, onSearch])

  return (
    <InputGroup
      startElement={<LuSearch aria-hidden />}
      endElement={
        <KeyboardShortcutBadge
          icon="/"
          tooltipContent={t('admin:list.toolbar.shortcut', { keys: '/' })}
        />
      }
      flex="1"
      minW="56"
      maxW="md"
    >
      <Input
        ref={inputRef}
        aria-keyshortcuts="/"
        type="search"
        size="sm"
        aria-label={label}
        placeholder={placeholder}
        value={value}
        maxLength={200}
        onChange={(event) => setValue(event.target.value)}
      />
    </InputGroup>
  )
}

export function ListToolbar<Row>({
  config,
  spec,
  onSpecChange,
  addFilterRef,
  searchRef,
  children,
}: {
  config: ListEntityConfig<Row>
  spec: ListSpec
  onSpecChange: (spec: ListSpec) => void
  addFilterRef?: Ref<HTMLButtonElement>
  /** The search box, focused by `/`. */
  searchRef?: Ref<HTMLInputElement>
  /** Actions on the whole list, at the end of the bar (the export), after « Assistant ». */
  children?: ReactNode
}) {
  const { t } = useTranslation()
  const [builderOpen, setBuilderOpen] = useState(false)

  return (
    <HStack gap="3" wrap="wrap">
      {config.search && (
        <ListSearch
          search={spec.search}
          label={t('admin:list.toolbar.search')}
          placeholder={t(
            config.searchPlaceholderKey ??
              'admin:list.toolbar.searchPlaceholder'
          )}
          onSearch={(search) => onSpecChange({ ...spec, search })}
          inputRef={searchRef}
        />
      )}
      <FilterPopover
        spec={spec}
        onSpecChange={onSpecChange}
        fields={filterableFields(config)}
      >
        <Button
          ref={addFilterRef}
          size="sm"
          variant="outline"
          aria-keyshortcuts="F Control+Shift+F"
        >
          <LuPlus aria-hidden />
          {t('admin:list.toolbar.addFilter')}
        </Button>
      </FilterPopover>
      <KeyboardShortcutBadge
        icon="F"
        tooltipContent={t('admin:list.toolbar.shortcut', {
          keys: t('admin:list.toolbar.addFilterKeys'),
        })}
      />
      <Button
        size="sm"
        variant={spec.where ? 'subtle' : 'ghost'}
        colorPalette={spec.where ? 'blue' : 'gray'}
        onClick={() => setBuilderOpen(true)}
      >
        <LuListTree aria-hidden />
        {t('admin:list.where.open')}
      </Button>
      <WhereBuilderDialog
        open={builderOpen}
        config={config}
        spec={spec}
        onSpecChange={onSpecChange}
        onClose={() => setBuilderOpen(false)}
      />
      {config.demo.supported && config.demo.labelKey && (
        <Switch
          size="sm"
          checked={spec.includeDemo}
          onCheckedChange={(details) =>
            onSpecChange({ ...spec, includeDemo: details.checked })
          }
        >
          {t(config.demo.labelKey)}
        </Switch>
      )}
      <GroupByControl config={config} spec={spec} onSpecChange={onSpecChange} />
      <HStack gap="2" ms="auto">
        <AssistantToolbarButton />
        {children}
      </HStack>
    </HStack>
  )
}
