#!/usr/bin/env node
/**
 * Scans translation files to find keys present in the reference locale (fr)
 * but missing or empty in the target locale (en).
 *
 * Usage:
 *   CATALOG=admin node scripts/scan-missing-translations.mjs
 *   node scripts/scan-missing-translations.mjs        # scans all catalogs
 */

import { readFileSync, existsSync } from 'fs'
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

function scanCatalog(catalog) {
  const ref = loadJson(REFERENCE_LOCALE, catalog)
  const target = loadJson(TARGET_LOCALE, catalog)

  if (!ref) {
    console.error(
      `  ✗ Reference file not found: ${REFERENCE_LOCALE}/${catalog}.json`
    )
    return { catalog, missing: [], empty: [], total: 0 }
  }

  const refFlat = flattenKeys(ref)
  const targetFlat = target ? flattenKeys(target) : {}
  const total = Object.keys(refFlat).length

  const missing = []
  const empty = []

  for (const key of Object.keys(refFlat)) {
    if (!(key in targetFlat)) {
      missing.push(key)
    } else if (targetFlat[key] === '' || targetFlat[key] === null) {
      empty.push(key)
    }
  }

  return { catalog, missing, empty, total }
}

function printResults(results) {
  let grandTotal = 0
  let grandIssues = 0

  for (const { catalog, missing, empty, total } of results) {
    const issues = missing.length + empty.length
    grandTotal += total
    grandIssues += issues

    const status = issues === 0 ? '✓' : '✗'
    const pct = total > 0 ? Math.round(((total - issues) / total) * 100) : 100
    console.log(
      `\n${status} ${catalog}.json — ${pct}% translated (${issues} issue(s) / ${total} keys)`
    )

    if (missing.length > 0) {
      console.log(`  Missing keys (${missing.length}):`)
      for (const key of missing) console.log(`    - ${key}`)
    }
    if (empty.length > 0) {
      console.log(`  Empty keys (${empty.length}):`)
      for (const key of empty) console.log(`    ~ ${key}`)
    }
  }

  console.log('\n─────────────────────────────────────────')
  const totalPct =
    grandTotal > 0
      ? Math.round(((grandTotal - grandIssues) / grandTotal) * 100)
      : 100
  const overall =
    grandIssues === 0
      ? 'All translations complete.'
      : `${grandIssues} key(s) to translate across ${grandTotal} total.`
  console.log(`Overall [${TARGET_LOCALE}]: ${totalPct}% — ${overall}\n`)
}

const catalogArg = process.env.CATALOG
const catalogs = catalogArg ? [catalogArg] : ALL_CATALOGS

const unknown = catalogs.filter((c) => !ALL_CATALOGS.includes(c))
if (unknown.length > 0) {
  console.error(`Unknown catalog(s): ${unknown.join(', ')}`)
  console.error(`Available: ${ALL_CATALOGS.join(', ')}`)
  process.exit(1)
}

console.log(
  `Scanning ${TARGET_LOCALE} translations against ${REFERENCE_LOCALE}…`
)
const results = catalogs.map(scanCatalog)
printResults(results)

const hasIssues = results.some((r) => r.missing.length + r.empty.length > 0)
process.exit(hasIssues ? 1 : 0)
