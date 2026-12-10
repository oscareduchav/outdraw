/**
 * Loads .env without a dependency. Import this first: some modules read their settings as soon
 * as they are imported. Skipped under `node --test`, so the test suite never picks up a real
 * API key or bot token from the developer's .env.
 */
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'

function loadEnvFile() {
  const envPath = resolve(process.cwd(), '.env')
  if (!existsSync(envPath)) return
  for (const line of readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    const eq = trimmed.indexOf('=')
    if (eq <= 0) continue
    const key = trimmed.slice(0, eq).trim()
    const value = trimmed.slice(eq + 1).trim().replace(/^['"]|['"]$/g, '')
    // An empty line in .env means "use the default", not "set to empty".
    if (value && !(key in process.env)) process.env[key] = value
  }
}

if (!process.env.NODE_TEST_CONTEXT) loadEnvFile()
