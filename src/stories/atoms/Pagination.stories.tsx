import { Box } from '@chakra-ui/react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import React from 'react'

import { Pagination } from '@/components/ui/pagination'

const meta: Meta<typeof Pagination> = {
  title: 'atoms/Pagination',
  component: Pagination,
  decorators: [
    (Story) => (
      <Box w={800} p={4}>
        <Story />
      </Box>
    ),
  ],
}

export default meta
type Story = StoryObj<typeof Pagination>

export const Default: Story = {
  args: {
    pageInfo: {
      hasNextPage: true,
      hasPreviousPage: false,
      startCursor: 'start-cursor',
      endCursor: 'end-cursor',
    },
    totalCount: 100,
    pageSize: 10,
    pageSizeOptions: [10, 20, 50],
    showPageSizeSelector: true,
    onNextPage: () => console.log('Next page'),
    onPreviousPage: () => console.log('Previous page'),
    onPageSizeChange: (size) => console.log('Page size:', size),
  },
}

export const WithBothDirections: Story = {
  args: {
    pageInfo: {
      hasNextPage: true,
      hasPreviousPage: true,
      startCursor: 'start-cursor',
      endCursor: 'end-cursor',
    },
    totalCount: 100,
    pageSize: 20,
    pageSizeOptions: [10, 20, 50],
    showPageSizeSelector: true,
    onNextPage: () => console.log('Next page'),
    onPreviousPage: () => console.log('Previous page'),
    onPageSizeChange: (size) => console.log('Page size:', size),
  },
}

export const OnlyPageSizeSelector: Story = {
  args: {
    pageInfo: {
      hasNextPage: false,
      hasPreviousPage: false,
      startCursor: 'start-cursor',
      endCursor: 'end-cursor',
    },
    totalCount: 15,
    pageSize: 20,
    pageSizeOptions: [10, 20, 50],
    showPageSizeSelector: true,
    onNextPage: () => console.log('Next page'),
    onPreviousPage: () => console.log('Previous page'),
    onPageSizeChange: (size) => console.log('Page size:', size),
  },
}

export const WithoutPageSizeSelector: Story = {
  args: {
    pageInfo: {
      hasNextPage: true,
      hasPreviousPage: true,
      startCursor: 'start-cursor',
      endCursor: 'end-cursor',
    },
    totalCount: 100,
    pageSize: 10,
    showPageSizeSelector: false,
    onNextPage: () => console.log('Next page'),
    onPreviousPage: () => console.log('Previous page'),
  },
}

export const Compact: Story = {
  args: {
    pageInfo: {
      hasNextPage: true,
      hasPreviousPage: true,
      startCursor: 'start-cursor',
      endCursor: 'end-cursor',
    },
    compact: true,
    loading: false,
    currentPageSize: 20,
    pageSizeOptions: [10, 20, 50],
    showPageSizeSelector: true,
    setBeforeCursor: (cursor) => console.log('Before cursor:', cursor),
    setAfterCursor: (cursor) => console.log('After cursor:', cursor),
    onPageSizeChange: (size) => console.log('Page size:', size),
  },
}

export const LegacyInterface: Story = {
  args: {
    pageInfo: {
      hasNextPage: true,
      hasPreviousPage: true,
      startCursor: 'start-cursor',
      endCursor: 'end-cursor',
    },
    loading: false,
    currentPageSize: 20,
    pageSizeOptions: [10, 20, 50],
    showPageSizeSelector: true,
    setBeforeCursor: (cursor) => console.log('Before cursor:', cursor),
    setAfterCursor: (cursor) => console.log('After cursor:', cursor),
    onPageSizeChange: (size) => console.log('Page size:', size),
  },
}
