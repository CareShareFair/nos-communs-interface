#!/usr/bin/env node
/**
 * Extracts keys present in the reference locale (fr) but missing in the
 * target locale (en), writing their French source values into a flat JSON
 * map per catalog under scripts/.i18n-tmp/missing-<catalog>.json.
 *
 * Usage:
 *   node scripts/extract-missing-translations.mjs           # all catalogs
 *   CATALOG=messages node scripts/extract-missing-translations.mjs
 */

import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs'
import { resolve, dirname } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const TRANSLATIONS_DIR = resolve(__dirname, '../src/translations')
const REFERENCE_LOCALE = 'fr'
const TARGET_LOCALE = 'en'
const ALL_CATALOGS = ['admin', 'global', 'messages', 'notifications', 'toasts']

function flattenKeys(obj, prefix = '') {
  const result = {}
  for (const [key, value] of Object.entries(obj)) {
    const fullKey = prefix ? `${prefix}.${key}` : key
    if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
      Object.assign(result, flattenKeys(value, fullKey))
    } else {
      result[fullKey] = value
    }
  }
  return result
}

function loadJson(locale, catalog) {
  const path = resolve(TRANSLATIONS_DIR, locale, `${catalog}.json`)
  if (!existsSync(path)) return null
  return JSON.parse(readFileSync(path, 'utf-8'))
}

const OUT_DIR = resolve(__dirname, '.i18n-tmp')
mkdirSync(OUT_DIR, { recursive: true })

const catalogArg = process.env.CATALOG
const catalogs = catalogArg ? [catalogArg] : ALL_CATALOGS

for (const catalog of catalogs) {
  const ref = loadJson(REFERENCE_LOCALE, catalog)
  const target = loadJson(TARGET_LOCALE, catalog)
  if (!ref) continue

  const refFlat = flattenKeys(ref)
  const targetFlat = target ? flattenKeys(target) : {}

  const missing = {}
  for (const key of Object.keys(refFlat)) {
    if (
      !(key in targetFlat) ||
      targetFlat[key] === '' ||
      targetFlat[key] === null
    ) {
      missing[key] = refFlat[key]
    }
  }

  const count = Object.keys(missing).length
  const out = resolve(OUT_DIR, `missing-${catalog}.json`)
  writeFileSync(out, JSON.stringify(missing, null, 2), 'utf-8')
  console.log(`${catalog}: ${count} missing → ${out}`)
}
