/**
 * Waits until an element matching `selector` exists in the document.
 */
export function waitForSelector(
  selector: string,
  timeoutMs = 10000
): Promise<Element> {
  const existing = document.querySelector(selector)
  if (existing) {
    return Promise.resolve(existing)
  }

  return new Promise((resolve, reject) => {
    const observer = new MutationObserver(() => {
      const el = document.querySelector(selector)
      if (el) {
        observer.disconnect()
        clearTimeout(timer)
        resolve(el)
      }
    })
    observer.observe(document.body, { childList: true, subtree: true })
    const timer = window.setTimeout(() => {
      observer.disconnect()
      reject(new Error(`waitForSelector timeout: ${selector}`))
    }, timeoutMs)
  })
}
