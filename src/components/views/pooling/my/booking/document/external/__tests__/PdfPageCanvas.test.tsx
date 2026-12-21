import { act, screen, waitFor } from '@testing-library/react'
import type { PDFPageProxy } from 'pdfjs-dist'
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { PdfPageCanvas } from '../PdfPageCanvas'
import { renderWithChakra } from './zonesTestUtils'

class FakeOutputScale {
  sx = 2
  sy = 2
  get scaled() {
    return this.sx !== 1 || this.sy !== 1
  }
  limitCanvas = vi.fn(() => false)
}

const outputScales: FakeOutputScale[] = []

vi.mock('../pdfDocumentLoader', () => ({
  createOutputScale: () => {
    const scale = new FakeOutputScale()
    outputScales.push(scale)
    return Promise.resolve(scale)
  },
}))

/** pdf.js pages measure in points: 600 × 800 pt = 800 × 1066.67 CSS px at zoom 1. */
const makePage = () => {
  const tasks: { cancel: ReturnType<typeof vi.fn> }[] = []
  const page = {
    getViewport: vi.fn(({ scale }: { scale: number }) => ({
      width: 600 * scale,
      height: 800 * scale,
    })),
    render: vi.fn(() => {
      const task = { cancel: vi.fn(), promise: new Promise(() => {}) }
      tasks.push(task)
      return task
    }),
  }
  return { page, tasks }
}

type ObserverCallback = (entries: { isIntersecting: boolean }[]) => void
let observers: ObserverCallback[] = []

const stubIntersectionObserver = () => {
  observers = []
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(callback: ObserverCallback) {
        observers.push(callback)
      }
      observe() {}
      disconnect() {}
      unobserve() {}
    }
  )
}

const comeIntoView = () =>
  act(() =>
    observers.forEach((callback) => callback([{ isIntersecting: true }]))
  )

describe('PdfPageCanvas', () => {
  beforeEach(() => {
    outputScales.length = 0
    stubIntersectionObserver()
  })
  afterEach(() => vi.unstubAllGlobals())

  it('keeps a placeholder of the page size until the page nears the viewport', async () => {
    const { page } = makePage()
    const getPage = vi.fn(() =>
      Promise.resolve(page as unknown as PDFPageProxy)
    )
    renderWithChakra(
      <PdfPageCanvas getPage={getPage} pageNumber={2} zoom={0.75} />
    )

    const wrapper = await screen.findByTestId('pdf-page-2')
    await waitFor(() => expect(wrapper).toHaveStyle({ width: '600px' }))
    expect(wrapper).toHaveStyle({ height: '800px' })
    expect(getPage).toHaveBeenCalledWith(2)
    expect(page.render).not.toHaveBeenCalled()
    expect(wrapper.querySelector('canvas')).toBeNull()
  })

  it('draws at the device pixel ratio once near, within the canvas limits', async () => {
    const { page } = makePage()
    const getPage = () => Promise.resolve(page as unknown as PDFPageProxy)
    renderWithChakra(
      <PdfPageCanvas getPage={getPage} pageNumber={1} zoom={0.75} />
    )
    await waitFor(() => expect(page.getViewport).toHaveBeenCalled())
    comeIntoView()

    await waitFor(() => expect(page.render).toHaveBeenCalledTimes(1))
    const canvas = screen.getByTestId('pdf-page-1').querySelector('canvas')
    expect(canvas).not.toBeNull()
    expect(outputScales[0].limitCanvas).toHaveBeenCalledWith(
      600,
      800,
      2 ** 24,
      8192
    )
    expect(canvas?.width).toBe(1200)
    expect(canvas?.height).toBe(1600)
    expect(page.render).toHaveBeenCalledWith(
      expect.objectContaining({ canvas, transform: [2, 0, 0, 2, 0, 0] })
    )
  })

  it('cancels the running render when the zoom changes', async () => {
    const { page, tasks } = makePage()
    const getPage = () => Promise.resolve(page as unknown as PDFPageProxy)
    const { rerender } = renderWithChakra(
      <PdfPageCanvas getPage={getPage} pageNumber={1} zoom={0.75} />
    )
    await waitFor(() => expect(page.getViewport).toHaveBeenCalled())
    comeIntoView()
    await waitFor(() => expect(page.render).toHaveBeenCalledTimes(1))

    rerender(<PdfPageCanvas getPage={getPage} pageNumber={1} zoom={1.5} />)

    await waitFor(() => expect(page.render).toHaveBeenCalledTimes(2))
    expect(tasks[0].cancel).toHaveBeenCalled()
    expect(tasks[1].cancel).not.toHaveBeenCalled()
  })

  it('renders its overlay over the page', async () => {
    const { page } = makePage()
    renderWithChakra(
      <PdfPageCanvas
        getPage={() => Promise.resolve(page as unknown as PDFPageProxy)}
        pageNumber={1}
        zoom={1}
      >
        <div data-testid="overlay" />
      </PdfPageCanvas>
    )
    expect(await screen.findByTestId('overlay')).toBeInTheDocument()
  })
})
