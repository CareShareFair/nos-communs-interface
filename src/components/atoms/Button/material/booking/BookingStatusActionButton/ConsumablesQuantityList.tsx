import { HStack, Input, Text, VStack } from '@chakra-ui/react'

export type ConsumableLine = {
  id: string
  quantity: number
  materialOption?: {
    __typename?: string
    title?: string | null
    linkedMaterial?: { name?: string | null } | null
  } | null
}

type Props = {
  lines: ConsumableLine[]
  quantities: Record<string, number>
  onQuantityChange: (id: string, value: number) => void
}

function displayTitle(opt?: ConsumableLine['materialOption']): string {
  if (!opt) return '—'
  if (opt.__typename === 'MaterialOptionAccessory')
    return opt.linkedMaterial?.name?.trim() || '—'
  return opt.title?.trim() || '—'
}

export function ConsumablesQuantityList({
  lines,
  quantities,
  onQuantityChange,
}: Props) {
  return (
    <VStack gap={3} align="stretch">
      {lines.map((l) => (
        <HStack key={l.id} justify="space-between">
          <Text fontSize="sm">{displayTitle(l.materialOption)}</Text>
          <Input
            type="number"
            min={0}
            max={l.quantity}
            value={quantities[l.id] ?? l.quantity}
            onChange={(e) =>
              onQuantityChange(
                l.id,
                Math.min(l.quantity, Math.max(0, Number(e.target.value)))
              )
            }
            w="80px"
            size="sm"
          />
        </HStack>
      ))}
    </VStack>
  )
}
