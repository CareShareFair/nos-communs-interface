import { MaterialCard__MaterialFragment } from '@/graphql/api/generated'

export interface Props {
  materials: MaterialCard__MaterialFragment[]
  columns?:
    | number
    | { base?: number; sm?: number; md?: number; lg?: number; xl?: number }
}
