import { Material, User } from '@/graphql/api/generated'

export type TMaterialTable = Pick<
  Material,
  'id' | 'slug' | 'name' | 'brand' | 'model'
> & {
  images?: {
    edges?: {
      node?: {
        contentUrl?: string
      }
    }[]
  }
  owner?: Pick<
    User,
    'city' | 'slug' | 'firstname' | 'lastname' | 'fullname'
  > & {
    avatar?: { contentUrl?: string }
  }
  bestPriceForUser?: {
    priceInCents?: number | null
    priceInEuros?: number | null
    periodType?: string | null
    enabled?: boolean
    isCircleSpecific?: boolean
    circle?: { id: string; slug: string; name: string } | null
  } | null
}
