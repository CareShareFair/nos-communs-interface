import { NetworkCommunitiesManager } from '@/components/molecules/Form/Networks/NetworkCommunitiesManager'
import { useParams } from '@/routing'

type CommunitiesFormBlockProps = {
  onCommunitiesUpdated?: () => Promise<unknown> | void
  onSelectionChange?: (count: number) => void
}

export const CommunitiesFormBlock = ({
  onCommunitiesUpdated,
  onSelectionChange,
}: CommunitiesFormBlockProps) => {
  const { slug } = useParams<{ slug: string }>()
  if (!slug) return null

  return (
    <NetworkCommunitiesManager
      networkSlug={slug}
      layout="form"
      onCommunitiesUpdated={onCommunitiesUpdated}
      onSelectionChange={onSelectionChange}
    />
  )
}
