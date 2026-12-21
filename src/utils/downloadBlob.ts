/**
 * Triggers a browser download of a Blob under the given filename.
 * Standard anchor-click idiom (same as the material import/export flows).
 */
export const downloadBlob = (blob: Blob, filename: string): void => {
  const url = globalThis.URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.append(link)
  link.click()
  link.remove()
  globalThis.URL.revokeObjectURL(url)
}
