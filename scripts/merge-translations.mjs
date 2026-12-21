#!/usr/bin/env node
/**
 * Merges a flat translated map (key path -> value) back into the nested
 * target locale (en) catalog, preserving existing keys.
 *
 * Reads:  scripts/.i18n-tmp/translated-<catalog>.json   (flat: "a.b.c" -> "value")
 * Writes: src/translations/en/<catalog>.json             (nested, formatted)
 *
 * Usage:
 *   CATALOG=toasts node scripts/merge-translations.mjs
 *   node scripts/merge-translations.mjs        # all catalogs that have a translated file
 */

import { readFileSync, writeFileSync, existsSync } from 'fs'
import { resolve, dirname } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const TRANSLATIONS_DIR = resolve(__dirname, '../src/translations')
const TMP_DIR = resolve(__dirname, '.i18n-tmp')
const TARGET_LOCALE = 'en'
const ALL_CATALOGS = ['admin', 'global', 'messages', 'notifications', 'toasts']

function setNested(obj, path, value) {
  const parts = path.split('.')
  let node = obj
  for (let i = 0; i < parts.length - 1; i++) {
    const part = parts[i]
    if (
      typeof node[part] !== 'object' ||
      node[part] === null ||
      Array.isArray(node[part])
    ) {
      node[part] = {}
    }
    node = node[part]
  }
  node[parts[parts.length - 1]] = value
}

const catalogArg = process.env.CATALOG
const catalogs = catalogArg ? [catalogArg] : ALL_CATALOGS

for (const catalog of catalogs) {
  const tmpPath = resolve(TMP_DIR, `translated-${catalog}.json`)
  if (!existsSync(tmpPath)) continue

  const targetPath = resolve(TRANSLATIONS_DIR, TARGET_LOCALE, `${catalog}.json`)
  const target = existsSync(targetPath)
    ? JSON.parse(readFileSync(targetPath, 'utf-8'))
    : {}
  const translated = JSON.parse(readFileSync(tmpPath, 'utf-8'))

  let count = 0
  for (const [key, value] of Object.entries(translated)) {
    setNested(target, key, value)
    count++
  }

  writeFileSync(targetPath, JSON.stringify(target, null, 2) + '\n', 'utf-8')
  console.log(`${catalog}: merged ${count} key(s) → ${targetPath}`)
}
