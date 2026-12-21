import { useLazyQuery, useMutation, useQuery } from '@apollo/client/react'
import {
  Box,
  Button,
  Container,
  Flex,
  HStack,
  Input,
  Stack,
  Text,
  Textarea,
} from '@chakra-ui/react'
import { getShortLanguage } from '@utils/language'
import Compressor from 'compressorjs'
import React, {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { useTranslation } from 'react-i18next'
import { LuFilter, LuPlus } from 'react-icons/lu'
import { toast } from 'react-toastify'

import { useAuth } from '@/auth/useAuth'
import { FilterCountBadge } from '@/components/atoms/Badge'
import { ImageDropzoneForm } from '@/components/atoms/Form/ImageDropzoneForm'
import { FullScreenLoader } from '@/components/atoms/Loader/FullScreenLoader'
import { Meta } from '@/components/atoms/Meta/Meta'
import { BulkActionBar } from '@/components/molecules/ActionBar/BulkActionBar'
import { AdminCategoryFiltersDrawer } from '@/components/molecules/Admin/Categories/AdminCategoryFiltersDrawer'
import { AdminPageHeader } from '@/components/molecules/Admin/Header'
import { useAdminSidebar } from '@/components/molecules/Admin/Sidebar/AdminSidebarContext'
import { ConfirmDialog } from '@/components/molecules/Dialog/ConfirmDialog'
import { AdminCategoriesTable } from '@/components/molecules/Table/Category/AdminCategoriesTable'
import type { AdminCategoriesTableRow } from '@/components/molecules/Table/Category/useAdminCategoriesTableColumns'
import { useColorModeValue } from '@/components/ui/color-mode'
import {
  DialogBody,
  DialogCloseTrigger,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogRoot,
  DialogTitle,
} from '@/components/ui/dialog'
import { Pagination } from '@/components/ui/pagination'
import { Skeleton } from '@/components/ui/skeleton'
import type { AdminCategories_CategoryFragment } from '@/graphql/api/generated'
import type {
  AdminGetMaterialCategoryPathQuery,
  AdminSearchMaterialCategoriesQuery,
} from '@/graphql/api/generated'
import {
  AdminCategoryChildrenDocument,
  AdminCreateMaterialCategoryDocument,
  AdminCreateMaterialCategoryImageDocument,
  AdminDeleteMaterialCategoryDocument,
  AdminDeleteMaterialCategoryImageDocument,
  AdminGetMaterialCategoryPathDocument,
  AdminSearchMaterialCategoriesDocument,
  AdminUpdateMaterialCategoryDocument,
} from '@/graphql/api/generated'
import { useAdminPageSize } from '@/hooks/Admin/useAdminPageSize'
import { ADMIN_ROOT_CATEGORIES_QUERY } from '@/nosCommuns/adminRootCategories'
import {
  CATEGORY_DESCRIPTION_QUERY,
  UPDATE_CATEGORY_DESCRIPTION_MUTATION,
} from '@/nosCommuns/categoryDescriptions'
import {
  useAdminCategoryFiltersActions,
  useAdminCategoryFiltersState,
} from '@/stores/adminFiltersStore'
import type { PageInfo } from '@/types'

const SEARCH_DEBOUNCE_MS = 300
const COLUMN_SKELETON_COUNT = 4
const ROW_SKELETON_COUNT = 6

type ColumnData = {
  categories: AdminCategories_CategoryFragment[]
  pageInfo?: {
    startCursor?: string | null
    endCursor?: string | null
    hasNextPage: boolean
    hasPreviousPage: boolean
  } | null
  totalCount: number
}

function buildPathFromCategory(
  cat: NonNullable<AdminGetMaterialCategoryPathQuery['materialCategory']>
): string[] {
  const path: string[] = []
  let current: typeof cat | null = cat
  while (current) {
    path.unshift(current.id)
    current = current.parent ?? null
  }
  return path
}

export const AdminCategoriesView = React.memo(() => {
  const { t, i18n } = useTranslation()
  const { user: authUser, loading: authLoading } = useAuth()
  const { pageSize, setPageSize } = useAdminPageSize()
  const { collapse } = useAdminSidebar()

  const [selectedPath, setSelectedPath] = useState<string[]>([])
  const [rootsCursors, setRootsCursors] = useState<{
    after?: string
    before?: string
  }>({})
  const [childrenCache, setChildrenCache] = useState<
    Record<string, ColumnData>
  >({})
  const [childrenCursors, setChildrenCursors] = useState<
    Record<number, { after?: string; before?: string }>
  >({})
  const [newCategoryNameByColumn, setNewCategoryNameByColumn] = useState<
    Record<number, string>
  >({})
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(
    null
  )
  const [editingColumnIndex, setEditingColumnIndex] = useState<number>(0)
  const [editingNameFr, setEditingNameFr] = useState('')
  const [editingNameEn, setEditingNameEn] = useState('')
  // Nos Communs : description de la catégorie (info-bulle « ? » du formulaire)
  const [editingDescription, setEditingDescription] = useState('')
  // Catégorie dont la description a bien été chargée : tant que ce n'est pas
  // celle qu'on modifie, le champ est grisé et la description n'est pas envoyée
  // (évite d'effacer un texte existant ou de le recopier sur une autre catégorie).
  const [descriptionLoadedFor, setDescriptionLoadedFor] = useState<
    string | null
  >(null)
  const editingCategoryIdRef = useRef<string | null>(null)
  const [editingImage, setEditingImage] = useState<{
    id: string
    contentUrl?: string | null
  } | null>(null)

  const [selectedCategoryIds, setSelectedCategoryIds] = useState<string[]>([])
  const [bulkDeleteDialogOpen, setBulkDeleteDialogOpen] = useState(false)
  const [bulkDeleteProgress, setBulkDeleteProgress] = useState({
    completed: 0,
    total: 0,
    percentage: 0,
  })
  const [isBulkDeleting, setIsBulkDeleting] = useState(false)
  const [singleDeleteDialogOpen, setSingleDeleteDialogOpen] = useState(false)

  const [searchInput, setSearchInput] = useState('')
  const searchDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const { isFiltersOpen } = useAdminCategoryFiltersState()
  const { setFiltersOpen, toggleFilters } = useAdminCategoryFiltersActions()
  const [rebuildTargetId, setRebuildTargetId] = useState<string | null>(null)
  const [isRebuildingFromSearch, setIsRebuildingFromSearch] = useState(false)

  const isLanguageReadyForQueries = useMemo(() => {
    if (!i18n.isInitialized || authLoading) {
      return false
    }

    const userLanguage = authUser?.settings?.language
    if (!userLanguage) {
      return true
    }

    return getShortLanguage(i18n.language) === getShortLanguage(userLanguage)
  }, [
    authLoading,
    authUser?.settings?.language,
    i18n.isInitialized,
    i18n.language,
  ])

  const [createCategory, { loading: createLoading }] = useMutation(
    AdminCreateMaterialCategoryDocument
  )
  const [updateCategory, { loading: updateLoading }] = useMutation(
    AdminUpdateMaterialCategoryDocument
  )
  const [deleteCategory] = useMutation(AdminDeleteMaterialCategoryDocument)
  const [loadCategoryDescription] = useLazyQuery<{
    materialCategory?: { id: string; description?: string | null } | null
  }>(CATEGORY_DESCRIPTION_QUERY, { fetchPolicy: 'network-only' })
  const [updateCategoryDescription] = useMutation(
    UPDATE_CATEGORY_DESCRIPTION_MUTATION
  )
  const [createCategoryImage, { loading: imageUploadLoading }] = useMutation(
    AdminCreateMaterialCategoryImageDocument
  )
  const [deleteCategoryImage, { loading: imageDeleteLoading }] = useMutation(
    AdminDeleteMaterialCategoryImageDocument
  )
  const [searchCategories, { data: searchData, loading: searchLoading }] =
    useLazyQuery(AdminSearchMaterialCategoriesDocument)
  const [getCategoryPath] = useLazyQuery(AdminGetMaterialCategoryPathDocument)

  // Nos Communs : seules les grandes catégories sont demandées à l'API
  // (au plus 50 par page : le réglage de taille, partagé par toute l'admin, peut
  // valoir 100, valeur à laquelle l'API renvoyait une liste vide)
  const rootsPageSize = Math.min(pageSize, 50) // aussi pour les sous-catégories
  const rootsQuery = useQuery(ADMIN_ROOT_CATEGORIES_QUERY, {
    variables: {
      first: rootsCursors.before ? undefined : rootsPageSize,
      after: rootsCursors.after,
      before: rootsCursors.before,
      last: rootsCursors.before ? rootsPageSize : undefined,
    },
    skip: !isLanguageReadyForQueries,
  })

  const rootCategories = useMemo(() => {
    const edges = rootsQuery.data?.materialCategories?.edges ?? []
    return edges
      .map((e: { node?: AdminCategories_CategoryFragment | null }) => e?.node)
      .filter(
        (
          node: AdminCategories_CategoryFragment | null | undefined
        ): node is AdminCategories_CategoryFragment =>
          node != null && node.parent == null
      )
  }, [rootsQuery.data?.materialCategories?.edges])

  const rootsConn = rootsQuery.data?.materialCategories
  const rootsTotalCount = rootsConn?.totalCount ?? 0
  const rootsPaginated = rootCategories
  const rootsPageInfo = useMemo(
    (): PageInfo => ({
      hasNextPage: rootsConn?.pageInfo?.hasNextPage ?? false,
      hasPreviousPage: rootsConn?.pageInfo?.hasPreviousPage ?? false,
      startCursor: rootsConn?.pageInfo?.startCursor ?? undefined,
      endCursor: rootsConn?.pageInfo?.endCursor ?? undefined,
    }),
    [rootsConn?.pageInfo]
  )

  const childQueries = [
    useQuery(AdminCategoryChildrenDocument, {
      variables: {
        id: selectedPath[0] ?? '',
        first: childrenCursors[1]?.before ? undefined : rootsPageSize,
        after: childrenCursors[1]?.after,
        before: childrenCursors[1]?.before,
        last: childrenCursors[1]?.before ? rootsPageSize : undefined,
      },
      skip: !isLanguageReadyForQueries || selectedPath.length < 1,
    }),
    useQuery(AdminCategoryChildrenDocument, {
      variables: {
        id: selectedPath[1] ?? '',
        first: childrenCursors[2]?.before ? undefined : rootsPageSize,
        after: childrenCursors[2]?.after,
        before: childrenCursors[2]?.before,
        last: childrenCursors[2]?.before ? rootsPageSize : undefined,
      },
      skip: !isLanguageReadyForQueries || selectedPath.length < 2,
    }),
    useQuery(AdminCategoryChildrenDocument, {
      variables: {
        id: selectedPath[2] ?? '',
        first: childrenCursors[3]?.before ? undefined : rootsPageSize,
        after: childrenCursors[3]?.after,
        before: childrenCursors[3]?.before,
        last: childrenCursors[3]?.before ? rootsPageSize : undefined,
      },
      skip: !isLanguageReadyForQueries || selectedPath.length < 3,
    }),
    useQuery(AdminCategoryChildrenDocument, {
      variables: {
        id: selectedPath[3] ?? '',
        first: childrenCursors[4]?.before ? undefined : rootsPageSize,
        after: childrenCursors[4]?.after,
        before: childrenCursors[4]?.before,
        last: childrenCursors[4]?.before ? rootsPageSize : undefined,
      },
      skip: !isLanguageReadyForQueries || selectedPath.length < 4,
    }),
    useQuery(AdminCategoryChildrenDocument, {
      variables: {
        id: selectedPath[4] ?? '',
        first: childrenCursors[5]?.before ? undefined : rootsPageSize,
        after: childrenCursors[5]?.after,
        before: childrenCursors[5]?.before,
        last: childrenCursors[5]?.before ? rootsPageSize : undefined,
      },
      skip: !isLanguageReadyForQueries || selectedPath.length < 5,
    }),
  ]

  const childrenDataByColumn = useMemo(() => {
    const result: Record<number, ColumnData> = {}
    childQueries.forEach((q, i) => {
      const colIndex = i + 1
      if (selectedPath.length < colIndex) return
      const conn = q.data?.materialCategory?.children
      if (!conn) {
        result[colIndex] = {
          categories: [],
          pageInfo: null,
          totalCount: 0,
        }
        return
      }
      const edges = conn.edges ?? []
      const categories = edges
        .map((e: { node?: AdminCategories_CategoryFragment | null }) => e?.node)
        .filter(
          (
            n: AdminCategories_CategoryFragment | null | undefined
          ): n is AdminCategories_CategoryFragment => n != null
        )
      result[colIndex] = {
        categories,
        pageInfo: conn.pageInfo,
        totalCount: conn.totalCount,
      }
    })
    return result
  }, [
    selectedPath.length,
    childQueries[0]?.data,
    childQueries[1]?.data,
    childQueries[2]?.data,
    childQueries[3]?.data,
    childQueries[4]?.data,
  ])

  useEffect(() => {
    Object.entries(childrenDataByColumn).forEach(([colIndex, data]) => {
      const parentId = selectedPath[Number(colIndex) - 1]
      if (parentId) {
        setChildrenCache((prev) => ({ ...prev, [parentId]: data }))
      }
    })
  }, [childrenDataByColumn, selectedPath])

  useEffect(() => {
    if (selectedPath.length > 0) collapse()
  }, [selectedPath.length, collapse])

  useEffect(() => {
    if (!isLanguageReadyForQueries) return
    if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current)
    const term = searchInput.trim()
    if (!term) return
    searchDebounceRef.current = setTimeout(() => {
      searchCategories({ variables: { q: term } })
    }, SEARCH_DEBOUNCE_MS)
    return () => {
      if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current)
    }
  }, [isLanguageReadyForQueries, searchInput, searchCategories])

  useEffect(() => {
    if (!rebuildTargetId) return
    let cancelled = false
    const run = async () => {
      const path: string[] = []
      let id: string | null = rebuildTargetId
      while (id && !cancelled) {
        const res = await getCategoryPath({ variables: { id } })
        const cat = res.data?.materialCategory
        if (!cat || cancelled) break
        path.unshift(cat.id)
        id = cat.parent?.id ?? null
      }
      if (!cancelled && path.length > 0) {
        setSelectedPath(path)
        setChildrenCursors({})
        setIsRebuildingFromSearch(true)
      }
      setRebuildTargetId(null)
    }
    void run()
    return () => {
      cancelled = true
    }
  }, [rebuildTargetId, getCategoryPath])

  useEffect(() => {
    if (!isRebuildingFromSearch) return
    const rootsDone = !rootsQuery.loading
    const childrenDone = selectedPath.every((_, i) => {
      if (i === 0) return true
      return !childQueries[i - 1]?.loading
    })
    if (rootsDone && childrenDone) setIsRebuildingFromSearch(false)
  }, [
    isRebuildingFromSearch,
    rootsQuery.loading,
    selectedPath,
    childQueries[0]?.loading,
    childQueries[1]?.loading,
    childQueries[2]?.loading,
    childQueries[3]?.loading,
    childQueries[4]?.loading,
  ])

  type SearchCategoryNode = NonNullable<
    NonNullable<
      AdminSearchMaterialCategoriesQuery['searchMaterialCategories']
    >['edges']
  >[number]['node']

  const searchResults = useMemo((): NonNullable<SearchCategoryNode>[] => {
    const edges = searchData?.searchMaterialCategories?.edges ?? []
    return edges
      .map((e: { node?: SearchCategoryNode | null }) => e?.node)
      .filter(
        (
          n: SearchCategoryNode | null | undefined
        ): n is NonNullable<SearchCategoryNode> => n != null
      )
  }, [searchData?.searchMaterialCategories?.edges])

  const handleSearchSelect = useCallback((categoryId: string) => {
    setRebuildTargetId(categoryId)
    setSearchInput('')
  }, [])

  const handleColumnSelectionChange = useCallback(
    (columnCategoryIds: string[], idsInColumn: string[]) => {
      setSelectedCategoryIds((prev) => {
        const rest = prev.filter((id) => !columnCategoryIds.includes(id))
        return [...rest, ...idsInColumn]
      })
    },
    []
  )

  const handleBulkDeleteConfirm = useCallback(async () => {
    if (selectedCategoryIds.length === 0) return
    const total = selectedCategoryIds.length
    setIsBulkDeleting(true)
    setBulkDeleteProgress({ completed: 0, total, percentage: 0 })
    try {
      for (let i = 0; i < selectedCategoryIds.length; i++) {
        await deleteCategory({
          variables: { input: { id: selectedCategoryIds[i] } },
        })
        setBulkDeleteProgress({
          completed: i + 1,
          total,
          percentage: Math.round(((i + 1) / total) * 100),
        })
      }
      toast.success(t('admin:categories.delete.bulkSuccess', { count: total }))
      setSelectedCategoryIds([])
      setBulkDeleteDialogOpen(false)
      void rootsQuery.refetch()
      childQueries.forEach((q) => void q.refetch())
    } catch {
      toast.error(t('admin:categories.delete.error'))
    } finally {
      setIsBulkDeleting(false)
    }
  }, [selectedCategoryIds, deleteCategory, t, rootsQuery, childQueries])

  const handleSingleDeleteConfirm = useCallback(async () => {
    if (!editingCategoryId) return
    try {
      await deleteCategory({
        variables: { input: { id: editingCategoryId } },
      })
      toast.success(t('admin:categories.delete.success'))
      setEditingCategoryId(null)
      setEditingNameFr('')
      setEditingNameEn('')
      setSingleDeleteDialogOpen(false)
      if (editingColumnIndex === 0) {
        void rootsQuery.refetch()
      } else {
        void childQueries[editingColumnIndex - 1]?.refetch()
      }
    } catch {
      toast.error(t('admin:categories.delete.error'))
    }
  }, [
    editingCategoryId,
    editingColumnIndex,
    deleteCategory,
    t,
    rootsQuery,
    childQueries,
  ])

  const columns = useMemo(() => {
    const result: (ColumnData & { parentId: string | null })[] = []
    result.push({
      parentId: null,
      categories: rootsPaginated,
      pageInfo: rootsPageInfo,
      totalCount: rootsTotalCount,
    })
    for (let i = 0; i < selectedPath.length; i++) {
      const parentId = selectedPath[i]
      const colIndex = i + 1
      const data = childrenDataByColumn[colIndex] ?? childrenCache[parentId]
      if (data) {
        result.push({ parentId, ...data })
      } else {
        result.push({
          parentId,
          categories: [],
          pageInfo: null,
          totalCount: 0,
        })
      }
    }
    return result
  }, [
    rootsPaginated,
    rootsPageInfo,
    rootsTotalCount,
    selectedPath,
    childrenDataByColumn,
    childrenCache,
  ])

  const handleColumnSelect = useCallback(
    (columnIndex: number, categoryId: string) => {
      setSelectedPath((prev) => {
        const next = prev.slice(0, columnIndex + 1)
        if (next[columnIndex] === categoryId) return prev
        next[columnIndex] = categoryId
        return next
      })
      setChildrenCursors((prev) => {
        const next = { ...prev }
        Object.keys(next).forEach((k) => {
          if (Number(k) > columnIndex) delete next[Number(k)]
        })
        return next
      })
    },
    []
  )

  const handleBackToColumn = useCallback((columnIndex: number) => {
    setSelectedPath((prev) => prev.slice(0, columnIndex))
    setChildrenCursors((prev) => {
      const next = { ...prev }
      Object.keys(next).forEach((k) => {
        if (Number(k) >= columnIndex) delete next[Number(k)]
      })
      return next
    })
  }, [])

  const handleChildrenPage = useCallback(
    (columnIndex: number, after?: string, before?: string) => {
      setChildrenCursors((prev) => ({
        ...prev,
        [columnIndex]: { after, before },
      }))
    },
    []
  )

  const handleRootsPage = useCallback((after?: string, before?: string) => {
    setRootsCursors((prev) => ({
      ...(after !== undefined ? { after, before: undefined } : {}),
      ...(before !== undefined ? { before, after: undefined } : {}),
    }))
  }, [])

  const handlePageSizeChange = useCallback(
    (newPageSize: number) => {
      setPageSize(newPageSize)
      setRootsCursors({})
      setChildrenCursors({})
    },
    [setPageSize]
  )

  const handleCreateCategory = useCallback(
    async (colIndex: number) => {
      const name = newCategoryNameByColumn[colIndex]?.trim()
      if (!name) return
      const parentId = colIndex > 0 ? selectedPath[colIndex - 1] : undefined
      try {
        await createCategory({
          variables: {
            input: {
              name,
              nameFr: name,
              nameEn: name,
              ...(parentId ? { parent: parentId } : {}),
            },
          },
        })
        toast.success(t('admin:categories.create.success'))
        setNewCategoryNameByColumn((prev) => ({ ...prev, [colIndex]: '' }))
        if (colIndex === 0) {
          void rootsQuery.refetch()
        } else {
          void childQueries[colIndex - 1]?.refetch()
        }
      } catch {
        toast.error(t('admin:categories.create.error'))
      }
    },
    [
      newCategoryNameByColumn,
      selectedPath,
      createCategory,
      t,
      rootsQuery,
      childQueries,
    ]
  )

  const handleStartEdit = useCallback(
    (row: AdminCategoriesTableRow, colIndex: number) => {
      setEditingCategoryId(row.id)
      setEditingColumnIndex(colIndex)
      // Nos Communs : les catégories créées avant le correctif de l'API n'ont pas
      // de noms traduits enregistrés ; on pré-remplit avec le nom affiché.
      setEditingNameFr(row.nameFr || row.name)
      setEditingNameEn(row.nameEn || row.name)
      setEditingImage(row.image)
      setEditingDescription('')
      setDescriptionLoadedFor(null)
      editingCategoryIdRef.current = row.id
      loadCategoryDescription({ variables: { id: row.id } })
        .then(({ data, error }) => {
          // Réponse périmée (autre catégorie ouverte entre-temps) ou en erreur : ignorée
          if (error || editingCategoryIdRef.current !== row.id) return
          setEditingDescription(data?.materialCategory?.description ?? '')
          setDescriptionLoadedFor(row.id)
        })
        .catch(() => undefined)
    },
    [loadCategoryDescription]
  )

  const refetchEditingColumn = useCallback(() => {
    if (editingColumnIndex === 0) {
      void rootsQuery.refetch()
    } else {
      void childQueries[editingColumnIndex - 1]?.refetch()
    }
  }, [editingColumnIndex, rootsQuery, childQueries])

  const handleUploadImage = useCallback(
    (file: File) => {
      if (!editingCategoryId) return
      new Compressor(file, {
        quality: 0.8,
        success: (result) => {
          void (async () => {
            try {
              const { data } = await createCategoryImage({
                variables: { file: result, category: editingCategoryId },
              })
              const uploaded =
                data?.createMaterialCategoryImage?.materialCategoryImage
              if (uploaded) {
                setEditingImage(uploaded)
              }
              toast.success(t('admin:categories.image.uploadSuccess'))
              refetchEditingColumn()
            } catch {
              toast.error(t('admin:categories.image.uploadError'))
            }
          })()
        },
        error: () => {
          toast.error(t('admin:categories.image.uploadError'))
        },
      })
    },
    [editingCategoryId, createCategoryImage, t, refetchEditingColumn]
  )

  const handleDeleteImage = useCallback(async () => {
    if (!editingImage) return
    try {
      await deleteCategoryImage({ variables: { id: editingImage.id } })
      setEditingImage(null)
      toast.success(t('admin:categories.image.deleteSuccess'))
      refetchEditingColumn()
    } catch {
      toast.error(t('admin:categories.image.deleteError'))
    }
  }, [editingImage, deleteCategoryImage, t, refetchEditingColumn])

  const handleSaveEdit = useCallback(async () => {
    const fr = editingNameFr.trim()
    const en = editingNameEn.trim()
    if (!editingCategoryId || (fr === '' && en === '')) return
    try {
      await updateCategory({
        variables: {
          input: {
            id: editingCategoryId,
            nameFr: fr,
            nameEn: en,
          },
        },
      })
      if (descriptionLoadedFor === editingCategoryId) {
        await updateCategoryDescription({
          variables: {
            id: editingCategoryId,
            description: editingDescription.trim() || null,
          },
        })
      }
      toast.success(t('admin:categories.edit.success'))
      setEditingCategoryId(null)
      setEditingNameFr('')
      setEditingNameEn('')
      if (editingColumnIndex === 0) {
        void rootsQuery.refetch()
      } else {
        void childQueries[editingColumnIndex - 1]?.refetch()
      }
    } catch {
      toast.error(t('admin:categories.edit.error'))
    }
  }, [
    editingCategoryId,
    editingNameFr,
    editingNameEn,
    editingDescription,
    descriptionLoadedFor,
    editingColumnIndex,
    updateCategory,
    updateCategoryDescription,
    t,
    rootsQuery,
    childQueries,
  ])

  const handleCancelEdit = useCallback(() => {
    setEditingCategoryId(null)
    setEditingNameFr('')
    setEditingNameEn('')
    setEditingImage(null)
  }, [])

  const getEditProps = useCallback(
    (colIndex: number) => ({
      onStartEdit: (row: AdminCategoriesTableRow) =>
        handleStartEdit(row, colIndex),
    }),
    [handleStartEdit]
  )

  const loading = !isLanguageReadyForQueries || rootsQuery.loading
  const error = rootsQuery.error
  const dialogBg = useColorModeValue('white', 'gray.800')
  const categoryFiltersActiveCount = useMemo(
    () => (searchInput.trim() !== '' ? 1 : 0),
    [searchInput]
  )

  return (
    <>
      <Meta title={t('admin:categories.title')} />

      <AdminPageHeader
        title={t('admin:categories.title')}
        badge={{
          text: `${rootsQuery.data?.materialCategories?.totalCount ?? 0} ${t('admin:categories.categories')}`,
          colorPalette: 'blue',
        }}
        actions={
          <Button
            variant="outline"
            onClick={() => setFiltersOpen(true)}
            position="relative"
          >
            <LuFilter />
            {t('global:filters')}
            <FilterCountBadge count={categoryFiltersActiveCount} />
          </Button>
        }
      />

      <Container maxW="full" py="8">
        <Suspense fallback={<FullScreenLoader />}>
          {!isLanguageReadyForQueries ? (
            <FullScreenLoader />
          ) : error ? (
            <Text textAlign="center" color="red.500" py="8">
              {t('global:error')}
            </Text>
          ) : isRebuildingFromSearch ? (
            <Box
              overflowX="auto"
              overflowY="hidden"
              pb="4"
              css={{ scrollBehavior: 'smooth', scrollbarWidth: 'thin' }}
            >
              <Box
                borderWidth="1px"
                borderRadius="md"
                overflow="hidden"
                minW="min-content"
              >
                <Flex gap="0" minW="min-content" align="stretch">
                  {Array.from({ length: COLUMN_SKELETON_COUNT }).map(
                    (_, colIndex) => (
                      <Stack
                        key={colIndex}
                        minW="280px"
                        maxW="320px"
                        flex="0 0 auto"
                        gap="0"
                        borderRightWidth={
                          colIndex < COLUMN_SKELETON_COUNT - 1 ? '1px' : 0
                        }
                        borderColor="border"
                        bg="bg.subtle"
                        p="2"
                      >
                        {Array.from({ length: ROW_SKELETON_COUNT }).map(
                          (_, rowIndex) => (
                            <Skeleton
                              key={rowIndex}
                              height="8"
                              borderRadius="sm"
                              mb={rowIndex < ROW_SKELETON_COUNT - 1 ? '2' : 0}
                            />
                          )
                        )}
                      </Stack>
                    )
                  )}
                </Flex>
              </Box>
            </Box>
          ) : (
            <Box
              overflowX="auto"
              overflowY="hidden"
              pb="4"
              css={{ scrollBehavior: 'smooth', scrollbarWidth: 'thin' }}
            >
              <Box
                borderWidth="1px"
                borderRadius="md"
                overflow="hidden"
                minW="min-content"
              >
                <Flex gap="0" minW="min-content" align="stretch">
                  {columns.map((col, colIndex) => (
                    <Stack
                      key={col.parentId ?? 'root'}
                      minW="280px"
                      maxW="320px"
                      flex="0 0 auto"
                      gap="0"
                      borderRightWidth={
                        colIndex < columns.length - 1 ? '1px' : 0
                      }
                      borderColor="border"
                      bg="bg.subtle"
                    >
                      <AdminCategoriesTable
                        categories={col.categories}
                        onRowClick={(row) =>
                          handleColumnSelect(colIndex, row.id)
                        }
                        selectedId={
                          colIndex < selectedPath.length
                            ? selectedPath[colIndex]
                            : null
                        }
                        hideHeader
                        editProps={getEditProps(colIndex)}
                        enableRowSelection
                        selectedIds={selectedCategoryIds.filter((id) =>
                          col.categories.some((c) => c.id === id)
                        )}
                        onSelectionChange={(ids) =>
                          handleColumnSelectionChange(
                            col.categories.map((c) => c.id),
                            ids
                          )
                        }
                      />
                      {(colIndex === 0 &&
                        (rootsPageInfo.hasNextPage ||
                          rootsPageInfo.hasPreviousPage)) ||
                      (colIndex > 0 &&
                        (col.pageInfo?.hasNextPage ??
                          col.pageInfo?.hasPreviousPage ??
                          false)) ? (
                        <Pagination
                          pageInfo={
                            colIndex === 0
                              ? rootsPageInfo
                              : (col.pageInfo as PageInfo)
                          }
                          loading={
                            colIndex === 0
                              ? false
                              : (childQueries[colIndex - 1]?.loading ?? false)
                          }
                          setBeforeCursor={(c) =>
                            colIndex === 0
                              ? handleRootsPage(undefined, c ?? undefined)
                              : handleChildrenPage(
                                  colIndex,
                                  undefined,
                                  c ?? undefined
                                )
                          }
                          setAfterCursor={(c) =>
                            colIndex === 0
                              ? handleRootsPage(c ?? undefined)
                              : handleChildrenPage(colIndex, c ?? undefined)
                          }
                          currentPageSize={rootsPageSize}
                          onPageSizeChange={handlePageSizeChange}
                          pageSizeOptions={[10, 20, 50]}
                          showPageSizeSelector={false}
                        />
                      ) : null}
                      <HStack
                        p="2"
                        gap="2"
                        borderTopWidth="1px"
                        borderColor="border"
                      >
                        <Input
                          size="sm"
                          placeholder={t('admin:categories.create.placeholder')}
                          value={newCategoryNameByColumn[colIndex] ?? ''}
                          onChange={(e) =>
                            setNewCategoryNameByColumn((prev) => ({
                              ...prev,
                              [colIndex]: e.target.value,
                            }))
                          }
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault()
                              void handleCreateCategory(colIndex)
                            }
                          }}
                        />
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => void handleCreateCategory(colIndex)}
                          disabled={
                            !newCategoryNameByColumn[colIndex]?.trim() ||
                            createLoading
                          }
                          aria-label={t('admin:categories.create.button')}
                        >
                          <LuPlus />
                        </Button>
                      </HStack>
                    </Stack>
                  ))}
                </Flex>
              </Box>
            </Box>
          )}

          {!error && columns.length === 0 && !loading && (
            <Text textAlign="center" color="fg.muted" py="8">
              {t('global:noResult')}
            </Text>
          )}
        </Suspense>
      </Container>

      <AdminCategoryFiltersDrawer
        isOpen={isFiltersOpen}
        onClose={() => setFiltersOpen(false)}
        onToggle={toggleFilters}
        searchInput={searchInput}
        setSearchInput={setSearchInput}
        searchResults={searchResults}
        searchLoading={searchLoading}
        onSearchSelect={handleSearchSelect}
      />

      <BulkActionBar
        selectedCount={selectedCategoryIds.length}
        onDelete={() => setBulkDeleteDialogOpen(true)}
        isDeleting={isBulkDeleting}
        onClearSelection={() => setSelectedCategoryIds([])}
      />

      <ConfirmDialog
        title={t('admin:categories.delete.bulkTitle')}
        description={t('admin:categories.delete.bulkDescription', {
          count: selectedCategoryIds.length,
        })}
        progressText="global:progress"
        onConfirm={() => void handleBulkDeleteConfirm()}
        open={bulkDeleteDialogOpen}
        setOpen={setBulkDeleteDialogOpen}
        isActive={isBulkDeleting}
        progress={bulkDeleteProgress}
      />

      <ConfirmDialog
        title={t('admin:categories.delete.dialogTitle')}
        description={t('admin:categories.delete.dialogDescription')}
        progressText="global:progress"
        onConfirm={() => void handleSingleDeleteConfirm()}
        open={singleDeleteDialogOpen}
        setOpen={setSingleDeleteDialogOpen}
        isActive={false}
        progress={{
          completed: 1,
          total: 1,
          percentage: 100,
        }}
      />

      <DialogRoot
        open={editingCategoryId != null}
        onOpenChange={(e) => {
          if (!e.open) handleCancelEdit()
        }}
      >
        <DialogContent bg={dialogBg}>
          <DialogHeader>
            <DialogTitle>{t('admin:categories.edit.dialogTitle')}</DialogTitle>
          </DialogHeader>
          <DialogCloseTrigger />
          <DialogBody>
            <Stack gap="4">
              <Stack gap="1.5">
                <Text fontWeight="medium" fontSize="sm">
                  {t('admin:categories.edit.nameFr')}
                </Text>
                <Input
                  value={editingNameFr}
                  onChange={(e) => setEditingNameFr(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') void handleSaveEdit()
                    if (e.key === 'Escape') handleCancelEdit()
                  }}
                  placeholder={t('admin:categories.edit.nameFrPlaceholder')}
                  autoFocus
                />
              </Stack>
              <Stack gap="1.5">
                <Text fontWeight="medium" fontSize="sm">
                  {t('admin:categories.edit.nameEn')}
                </Text>
                <Input
                  value={editingNameEn}
                  onChange={(e) => setEditingNameEn(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') void handleSaveEdit()
                    if (e.key === 'Escape') handleCancelEdit()
                  }}
                  placeholder={t('admin:categories.edit.nameEnPlaceholder')}
                />
              </Stack>
              <Text fontSize="xs" color="fg.muted">
                {t('admin:categories.edit.validationAtLeastOne')}
              </Text>
              <Stack gap="1.5">
                <Text fontWeight="medium" fontSize="sm">
                  {t('admin:categories.edit.description')}
                </Text>
                <Textarea
                  value={editingDescription}
                  onChange={(e) => setEditingDescription(e.target.value)}
                  disabled={descriptionLoadedFor !== editingCategoryId}
                  placeholder={t('admin:categories.edit.descriptionPlaceholder')}
                  rows={4}
                  maxLength={2000}
                />
                <Text fontSize="xs" color="fg.muted">
                  {t('admin:categories.edit.descriptionHelp')}
                </Text>
              </Stack>
              <Stack gap="1.5">
                <Text fontWeight="medium" fontSize="sm">
                  {t('admin:categories.image.label')}
                </Text>
                <Box
                  opacity={imageUploadLoading || imageDeleteLoading ? 0.5 : 1}
                  pointerEvents={
                    imageUploadLoading || imageDeleteLoading ? 'none' : 'auto'
                  }
                >
                  <ImageDropzoneForm
                    directFileUpload
                    compactDropzone
                    preview={editingImage?.contentUrl ?? false}
                    onFileChange={(file) => handleUploadImage(file)}
                    onDelete={
                      editingImage ? () => void handleDeleteImage() : undefined
                    }
                  />
                </Box>
                <Text fontSize="xs" color="fg.muted">
                  {t('admin:categories.image.helperText')}
                </Text>
              </Stack>
            </Stack>
          </DialogBody>
          <DialogFooter>
            <Button
              variant="outline"
              colorPalette="red"
              mr="auto"
              onClick={() => setSingleDeleteDialogOpen(true)}
            >
              {t('admin:categories.delete.button')}
            </Button>
            <Button variant="outline" onClick={handleCancelEdit}>
              {t('admin:categories.edit.cancel')}
            </Button>
            <Button
              onClick={() => void handleSaveEdit()}
              disabled={
                (!editingNameFr.trim() && !editingNameEn.trim()) ||
                updateLoading
              }
            >
              {t('admin:categories.edit.save')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </DialogRoot>
    </>
  )
})
