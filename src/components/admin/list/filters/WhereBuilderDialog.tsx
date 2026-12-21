import {
  Box,
  Button,
  Dialog,
  Field,
  HStack,
  IconButton,
  NativeSelect,
  Portal,
  Stack,
  Text,
} from '@chakra-ui/react'
import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LuPencil, LuPlus, LuX } from 'react-icons/lu'

import { clauseLabel } from '../clauseLabel'
import {
  fieldOf,
  filterableFields,
  type ListEntityConfig,
  type ListFieldConfig,
} from '../core/entityConfig'
import {
  LIST_WHERE_OPS,
  type ListFilter,
  type ListSpec,
  type ListWhere,
  type ListWhereOp,
} from '../core/listSpec'
import {
  isWhereGroup,
  whereClauses,
  whereNodes,
  whereOp,
} from '../core/whereTree'
import { useClauseValueLabels } from '../useListValues'
import { ChoiceFilterForm } from './ChoiceFilterForm'
import { DateFilterForm } from './DateFilterForm'
import { NumberFilterForm } from './NumberFilterForm'
import { TextFilterForm } from './TextFilterForm'
import {
  addGroup,
  addNode,
  clauseAt,
  draftToWhere,
  emptyDraft,
  type GroupPath,
  isFull,
  type NodePath,
  removeNode,
  replaceClause,
  setGroupOp,
} from './whereDraft'

const T = 'admin:list.where'

/** The clause being typed: a new one in a group, or one already there. */
type Editing =
  | { readonly kind: 'new'; readonly group: GroupPath }
  | { readonly kind: 'edit'; readonly path: NodePath }

/** The form of a field's type, as « + Filtre » shows it (without the counts). */
function ClauseForm<Row>({
  field,
  initial,
  onApply,
}: {
  field: ListFieldConfig<Row>
  initial?: ListFilter
  onApply: (filter: ListFilter) => void
}) {
  const props = { field, initial, onApply }
  if (field.type === 'choice' || field.type === 'status')
    return <ChoiceFilterForm {...props} />
  if (field.type === 'text') return <TextFilterForm {...props} />
  if (field.type === 'date') return <DateFilterForm {...props} />
  if (field.type === 'number') return <NumberFilterForm {...props} />
  return null
}

function OpPicker({
  op,
  label,
  onChange,
}: {
  op: ListWhereOp
  label: string
  onChange: (op: ListWhereOp) => void
}) {
  const { t } = useTranslation()
  return (
    <NativeSelect.Root size="xs" width="auto">
      <NativeSelect.Field
        aria-label={label}
        value={op}
        onChange={(event) => onChange(event.target.value as ListWhereOp)}
      >
        {LIST_WHERE_OPS.map((option) => (
          <option key={option} value={option}>
            {t(`${T}.ops.${option}`)}
          </option>
        ))}
      </NativeSelect.Field>
      <NativeSelect.Indicator />
    </NativeSelect.Root>
  )
}

/**
 * « Filtres avancés »: conditions joined by ET or OU, and groups of conditions (two levels, as
 * the contract allows). The tree is a draft until « Appliquer »: it then becomes the spec's
 * `where` (`w=` in the URL), next to the flat filters, which stay joined by ET with it.
 */
export function WhereBuilderDialog<Row>({
  open,
  config,
  spec,
  onSpecChange,
  onClose,
}: {
  open: boolean
  config: ListEntityConfig<Row>
  spec: ListSpec
  onSpecChange: (spec: ListSpec) => void
  onClose: () => void
}) {
  const { t } = useTranslation()
  const fields = useMemo(() => filterableFields(config), [config])
  const [draft, setDraft] = useState<ListWhere>(
    () => spec.where ?? emptyDraft()
  )
  const [editing, setEditing] = useState<Editing | null>(null)
  const [fieldId, setFieldId] = useState<string>('')

  useEffect(() => {
    if (!open) return
    setDraft(spec.where ?? emptyDraft())
    setEditing(null)
  }, [open, spec.where])

  const labelSpec = useMemo(
    () => ({ ...spec, filters: whereClauses(draft) }),
    [spec, draft]
  )
  const valueLabelOf = useClauseValueLabels(config, labelSpec)
  const labelOf = (clause: ListFilter) =>
    clauseLabel(fieldOf(config, clause.field), clause, t, valueLabelOf)

  const full = isFull(draft)
  const editedClause =
    editing?.kind === 'edit' ? clauseAt(draft, editing.path) : null
  const editedField = fields.find((field) => field.id === fieldId)

  const startNew = (group: GroupPath) => {
    setEditing({ kind: 'new', group })
    setFieldId(fields[0]?.id ?? '')
  }
  const startEdit = (path: NodePath) => {
    const clause = clauseAt(draft, path)
    if (!clause) return
    setEditing({ kind: 'edit', path })
    setFieldId(clause.field)
  }
  const applyClause = (clause: ListFilter) => {
    if (!editing) return
    setDraft((current) =>
      editing.kind === 'new'
        ? addNode(current, editing.group, clause)
        : replaceClause(current, editing.path, clause)
    )
    setEditing(null)
  }
  const apply = (where: ListWhere | null) => {
    onSpecChange({ ...spec, where })
    onClose()
  }

  const clauseRow = (clause: ListFilter, path: NodePath) => {
    const label = labelOf(clause)
    return (
      <HStack
        as="li"
        key={path.join('.')}
        gap="1"
        borderWidth="1px"
        borderRadius="md"
        ps="3"
        pe="1"
        py="1"
        bg="bg.panel"
      >
        <Text flex="1" fontSize="sm">
          {label}
        </Text>
        <IconButton
          size="2xs"
          variant="ghost"
          aria-label={t(`${T}.editClause`, { label })}
          onClick={() => startEdit(path)}
        >
          <LuPencil aria-hidden />
        </IconButton>
        <IconButton
          size="2xs"
          variant="ghost"
          aria-label={t(`${T}.removeClause`, { label })}
          onClick={() => setDraft((current) => removeNode(current, path))}
        >
          <LuX aria-hidden />
        </IconButton>
      </HStack>
    )
  }

  const addClauseButton = (group: GroupPath) => (
    <Button
      size="xs"
      variant="ghost"
      alignSelf="flex-start"
      disabled={full}
      onClick={() => startNew(group)}
    >
      <LuPlus aria-hidden />
      {t(`${T}.addClause`)}
    </Button>
  )

  const editor = editing && (
    <Stack
      gap="3"
      borderWidth="1px"
      borderColor="blue.muted"
      borderRadius="md"
      p="3"
      aria-label={t(`${T}.editor`)}
      role="group"
    >
      <Field.Root>
        <Field.Label>{t(`${T}.field`)}</Field.Label>
        <NativeSelect.Root size="sm">
          <NativeSelect.Field
            value={fieldId}
            onChange={(event) => setFieldId(event.target.value)}
          >
            {fields.map((field) => (
              <option key={field.id} value={field.id}>
                {t(field.labelKey)}
              </option>
            ))}
          </NativeSelect.Field>
          <NativeSelect.Indicator />
        </NativeSelect.Root>
      </Field.Root>
      {editedField && (
        <ClauseForm
          key={`${editedField.id}-${editing.kind === 'edit' ? editing.path.join('.') : 'new'}`}
          field={editedField}
          initial={
            editedClause?.field === editedField.id ? editedClause : undefined
          }
          onApply={applyClause}
        />
      )}
      <Button
        size="xs"
        variant="ghost"
        alignSelf="flex-start"
        onClick={() => setEditing(null)}
      >
        {t(`${T}.cancelClause`)}
      </Button>
    </Stack>
  )

  const rootOp = whereOp(draft)

  return (
    <Dialog.Root
      open={open}
      size="lg"
      placement="center"
      scrollBehavior="inside"
      onOpenChange={(details) => !details.open && onClose()}
    >
      <Portal>
        <Dialog.Backdrop />
        <Dialog.Positioner>
          <Dialog.Content>
            <Dialog.Header>
              <Dialog.Title>{t(`${T}.title`)}</Dialog.Title>
            </Dialog.Header>
            <Dialog.Body>
              <Stack gap="4">
                <Text fontSize="sm" color="fg.muted">
                  {t(`${T}.intro`)}
                </Text>
                <HStack gap="2">
                  <Text fontSize="sm">{t(`${T}.showRows`)}</Text>
                  <OpPicker
                    op={rootOp}
                    label={t(`${T}.rootOp`)}
                    onChange={(op) =>
                      setDraft((current) => setGroupOp(current, [], op))
                    }
                  />
                </HStack>
                <Stack as="ul" gap="2" listStyleType="none">
                  {whereNodes(draft).map((node, index) =>
                    isWhereGroup(node) ? (
                      <Box
                        as="li"
                        key={`g${index}`}
                        borderWidth="1px"
                        borderStyle="dashed"
                        borderRadius="md"
                        p="3"
                      >
                        <Stack gap="2">
                          <HStack gap="2" justify="space-between">
                            <HStack gap="2">
                              <Text fontSize="sm">{t(`${T}.groupOf`)}</Text>
                              <OpPicker
                                op={whereOp(node)}
                                label={t(`${T}.groupOp`, { index: index + 1 })}
                                onChange={(op) =>
                                  setDraft((current) =>
                                    setGroupOp(current, [index], op)
                                  )
                                }
                              />
                            </HStack>
                            <IconButton
                              size="2xs"
                              variant="ghost"
                              aria-label={t(`${T}.removeGroup`, {
                                index: index + 1,
                              })}
                              onClick={() =>
                                setDraft((current) =>
                                  removeNode(current, [index])
                                )
                              }
                            >
                              <LuX aria-hidden />
                            </IconButton>
                          </HStack>
                          <Stack as="ul" gap="2" listStyleType="none">
                            {whereNodes(node).map((child, childIndex) =>
                              isWhereGroup(child)
                                ? null
                                : clauseRow(child, [index, childIndex])
                            )}
                          </Stack>
                          {whereNodes(node).length === 0 && (
                            <Text fontSize="xs" color="fg.muted">
                              {t(`${T}.emptyGroup`)}
                            </Text>
                          )}
                          {addClauseButton([index])}
                        </Stack>
                      </Box>
                    ) : (
                      clauseRow(node, [index])
                    )
                  )}
                </Stack>
                {whereNodes(draft).length === 0 && (
                  <Text fontSize="sm" color="fg.muted">
                    {t(`${T}.empty`)}
                  </Text>
                )}
                <HStack gap="2">
                  {addClauseButton([])}
                  <Button
                    size="xs"
                    variant="ghost"
                    disabled={full}
                    onClick={() => setDraft((current) => addGroup(current))}
                  >
                    <LuPlus aria-hidden />
                    {t(`${T}.addGroup`)}
                  </Button>
                </HStack>
                {full && (
                  <Text fontSize="xs" color="fg.warning">
                    {t(`${T}.full`)}
                  </Text>
                )}
                {editor}
              </Stack>
            </Dialog.Body>
            <Dialog.Footer>
              {spec.where && (
                <Button
                  variant="ghost"
                  colorPalette="red"
                  me="auto"
                  onClick={() => apply(null)}
                >
                  {t(`${T}.clear`)}
                </Button>
              )}
              <Button variant="outline" onClick={onClose}>
                {t('global:cancel')}
              </Button>
              <Button
                colorPalette="blue"
                disabled={editing !== null}
                onClick={() => apply(draftToWhere(draft))}
              >
                {t(`${T}.apply`)}
              </Button>
            </Dialog.Footer>
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  )
}
