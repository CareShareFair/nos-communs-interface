import { useMutation, useQuery } from '@apollo/client/react'
import { Button, HStack, Input, Table, Text, VStack } from '@chakra-ui/react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'react-toastify'

import {
  AdjustMaterialOptionStockDocument,
  MaterialBookingOptionsListDocument,
} from '@/graphql/api/generated'

type Props = {
  materialId: string
}

type LogbookConsumableOptionNode = {
  id: string
  title: string
  consumable?: boolean
  stockQuantity?: number | null
  hasStockManagement?: boolean | null
  __typename?: string
}

export const MaterialLogBookAddonsPanel = ({ materialId }: Props) => {
  const { t } = useTranslation()
  const { data, loading, refetch } = useQuery(
    MaterialBookingOptionsListDocument,
    {
      variables: { id: materialId },
    }
  )
  const [adjustStock, { loading: adjusting }] = useMutation(
    AdjustMaterialOptionStockDocument,
    { onCompleted: () => void refetch() }
  )
  const [deltaById, setDeltaById] = useState<Record<string, string>>({})

  const matOptEdges = data?.material?.materialOptions?.edges as
    | Array<{ node?: LogbookConsumableOptionNode | null } | null>
    | undefined
  const rows =
    matOptEdges
      ?.map(
        (e: { node?: LogbookConsumableOptionNode | null } | null) => e?.node
      )
      .filter(
        (n): n is LogbookConsumableOptionNode =>
          n != null &&
          n.hasStockManagement !== false &&
          n.stockQuantity != null &&
          ((n.__typename === 'MaterialOptionConsumable' &&
            n.consumable === true) ||
            n.__typename === 'MaterialOptionBasic')
      ) ?? []

  if (loading) {
    return <Text>{t('pooling.form.addons.loading')}</Text>
  }

  if (rows.length === 0) {
    return <Text color="fg.muted">{t('pooling.logBook.addons.empty')}</Text>
  }

  return (
    <VStack align="stretch" gap={4}>
      <Table.Root size="sm" variant="line">
        <Table.Header>
          <Table.Row>
            <Table.ColumnHeader>
              {t('pooling.logBook.addons.option')}
            </Table.ColumnHeader>
            <Table.ColumnHeader>
              {t('pooling.logBook.addons.stock')}
            </Table.ColumnHeader>
            <Table.ColumnHeader>
              {t('pooling.logBook.addons.adjust')}
            </Table.ColumnHeader>
          </Table.Row>
        </Table.Header>
        <Table.Body>
          {rows.map((r: LogbookConsumableOptionNode) => (
            <Table.Row key={r.id}>
              <Table.Cell>{r.title}</Table.Cell>
              <Table.Cell>{r.stockQuantity}</Table.Cell>
              <Table.Cell>
                <HStack>
                  <Input
                    width="100px"
                    size="sm"
                    type="number"
                    placeholder="+/-"
                    value={deltaById[r.id] ?? ''}
                    onChange={(e) =>
                      setDeltaById((p) => ({ ...p, [r.id]: e.target.value }))
                    }
                  />
                  <Button
                    size="sm"
                    loading={adjusting}
                    onClick={async () => {
                      const raw = deltaById[r.id]?.trim() ?? ''
                      const d = Number.parseInt(raw, 10)
                      if (Number.isNaN(d) || d === 0) {
                        toast.error(t('pooling.logBook.addons.invalidDelta'))
                        return
                      }
                      try {
                        await adjustStock({
                          variables: {
                            input: {
                              materialOption: r.id,
                              delta: d,
                              note: t('pooling.logBook.addons.manualNote'),
                            },
                          },
                        })
                        toast.success(t('pooling.logBook.addons.adjusted'))
                        setDeltaById((p) => ({ ...p, [r.id]: '' }))
                      } catch {
                        toast.error(t('pooling.logBook.addons.adjustError'))
                      }
                    }}
                  >
                    {t('global:save')}
                  </Button>
                </HStack>
              </Table.Cell>
            </Table.Row>
          ))}
        </Table.Body>
      </Table.Root>
    </VStack>
  )
}
