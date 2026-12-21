import { useQuery } from '@apollo/client/react'
import { useMemo } from 'react'

import {
  MaterialLabelsDocument,
  type MaterialLabelsQuery,
  type MaterialLabelsQueryVariables,
} from '@/graphql/api/generated'

import { MaterialLabelsDialog } from './MaterialLabelsDialog'

type MaterialLabelsLazyDialogProps = {
  /** Material IRI (`/materials/{slug}`). */
  materialIri: string
  open: boolean
  onOpenChange: (open: boolean) => void
}

/**
 * Controlled labels dialog that fetches its own data when opened — for hosts
 * that only hold a light material fragment (menus on cards, split buttons).
 */
export const MaterialLabelsLazyDialog = ({
  materialIri,
  open,
  onOpenChange,
}: MaterialLabelsLazyDialogProps) => {
  const { data, loading } = useQuery<
    MaterialLabelsQuery,
    MaterialLabelsQueryVariables
  >(MaterialLabelsDocument, {
    variables: { id: materialIri },
    skip: !open,
  })

  const material = data?.material

  const instances = useMemo(
    () =>
      material?.instances?.edges
        ?.map((edge) => edge?.node)
        .filter((node): node is NonNullable<typeof node> => node != null) ?? [],
    [material?.instances]
  )

  return (
    <MaterialLabelsDialog
      open={open}
      onOpenChange={onOpenChange}
      loading={loading || !material}
      materialSlug={material?.slug ?? ''}
      materialName={material?.name}
      instances={instances}
      showUnits={
        !!material?.instanceManagementEnabled && !material?.stockOnlyMode
      }
    />
  )
}
