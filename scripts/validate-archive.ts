import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { buildDemoArchive } from '../src/data/buildDemoArchive'
import { parseArchiveJson, validateArchive } from '../src/lib/validateArchive'
import { DEFAULT_ARCHIVE, PUBLIC_DIR, fileExists, positionalArgs, readFlag } from './cli-utils'

const args = process.argv.slice(2)
const useDemo = readFlag(args, '--demo')
const requested = positionalArgs(args)[0]

function printResult(payload: Record<string, unknown>, ok: boolean) {
  process.stdout.write(`${JSON.stringify(payload, null, 2)}\n`)
  if (!ok) {
    const errors = Array.isArray(payload.errors) ? payload.errors : []
    for (const issue of errors) {
      if (issue && typeof issue === 'object' && 'message' in issue) {
        const path = 'path' in issue && issue.path ? ` (${String(issue.path)})` : ''
        process.stderr.write(`error: ${String(issue.message)}${path}\n`)
      }
    }
  }
}

if (useDemo || (!requested && !fileExists(DEFAULT_ARCHIVE))) {
  const archive = buildDemoArchive()
  const result = validateArchive(archive)
  printResult(
    {
      ok: result.ok,
      source: 'hartwell-demo',
      path: null,
      people: archive.people.length,
      artifacts: archive.artifacts.length,
      errors: result.errors,
      warnings: result.warnings,
    },
    result.ok,
  )
  process.exit(result.ok ? 0 : 1)
}

const target = requested ? resolve(process.cwd(), requested) : DEFAULT_ARCHIVE

if (!fileExists(target)) {
  printResult(
    {
      ok: false,
      path: target,
      errors: [{ code: 'file_not_found', message: `Archive file not found: ${target}` }],
      warnings: [],
    },
    false,
  )
  process.exit(1)
}

let parsed: unknown
try {
  parsed = parseArchiveJson(readFileSync(target, 'utf8'))
} catch (error) {
  printResult(
    {
      ok: false,
      path: target,
      errors: [
        {
          code: 'invalid_json',
          message: error instanceof Error ? error.message : 'Archive is not valid JSON.',
        },
      ],
      warnings: [],
    },
    false,
  )
  process.exit(1)
}

const result = validateArchive(parsed, { publicDir: PUBLIC_DIR, fileExists })
const archive = parsed as { people?: unknown[]; artifacts?: unknown[] }
printResult(
  {
    ok: result.ok,
    source: 'file',
    path: target,
    people: Array.isArray(archive.people) ? archive.people.length : 0,
    artifacts: Array.isArray(archive.artifacts) ? archive.artifacts.length : 0,
    errors: result.errors,
    warnings: result.warnings,
  },
  result.ok,
)
process.exit(result.ok ? 0 : 1)
