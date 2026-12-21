import { Accordion } from '@chakra-ui/react'
import { ReactNode } from 'react'

export interface SelectItem {
  label: string
  value: string
  icon?: ReactNode
}

export interface Feature {
  title: string
  value: string
  icon: ReactNode
  description: ReactNode
  image?: ReactNode
}

export interface SelectChangeEvent {
  value: string | string[]
}

export interface SwitchChangeEvent {
  checked: boolean
}

export interface MenuSelectEvent {
  value: string
}

export interface ColorPickerContext {
  value: string
  onChange: (value: string) => void
}

export interface FileChangeEvent {
  files: File[]
}

export type AccordionItemProps = Accordion.ItemProps
export type AccordionItemTriggerProps = Accordion.ItemTriggerProps
export type AccordionItemContentProps = Accordion.ItemContentProps
export type AccordionItemBodyProps = Accordion.ItemBodyProps
export type AccordionItemIndicatorProps = Accordion.ItemIndicatorProps

export interface MenuItemProps {
  children: ReactNode
  value: string
}

export interface MenuTriggerProps {
  children: ReactNode
  asChild?: boolean
}

export interface DialogCloseTriggerProps {
  children: ReactNode
  asChild?: boolean
}

export interface SelectValueTextProps {
  placeholder?: string
  children?: ReactNode
}

export interface SelectItemProps {
  children: ReactNode
  item: string
  key?: string
}
