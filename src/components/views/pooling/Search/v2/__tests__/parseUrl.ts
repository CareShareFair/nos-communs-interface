import { loadSearchParams } from '../searchParams'

/** Parse the search of an app path such as `/pooling?q=barnum`. */
export const parseUrl = (path: string) =>
  loadSearchParams(new URL(path, 'https://communo.test'))
