/** Six hex digits with the hash, which is the only shape the API stores. */
export const isCompleteHex = (value: string): boolean =>
  /^#[0-9a-f]{6}$/i.test(value.trim())
