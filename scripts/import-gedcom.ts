import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { basename, dirname, resolve } from 'node:path'
import { gedcomToArchiveJson } from '../src/lib/gedcomArchive'
import { validateArchive } from '../src/lib/validateArchive'
import { DEFAULT_ARCHIVE, fileExists, positionalArgs } from './cli-utils'

const args = positionalArgs(process.argv.slice(2))
const input = args[0]
const output = args[1] ? resolve(process.cwd(), args[1]) : DEFAULT_ARCHIVE

if (!input) {
  process.stderr.write('Usage: npm run import:gedcom -- <path-to-file.ged> [output-path]\n')
  process.exit(1)
}

const inputPath = resolve(process.cwd(), input)
if (!fileExists(inputPath)) {
  process.stderr.write(`GEDCOM file not found: ${inputPath}\n`)
  process.exit(1)
}

const json = gedcomToArchiveJson(readFileSync(inputPath, 'utf8'), basename(inputPath))
const parsed = JSON.parse(json) as unknown
const result = validateArchive(parsed)
if (!result.ok) {
  process.stdout.write(`${JSON.stringify({ ok: false, path: output, errors: result.errors }, null, 2)}\n`)
  process.exit(1)
}

mkdirSync(dirname(output), { recursive: true })
writeFileSync(output, json)
const archive = parsed as { people: unknown[]; rootPersonId: string }
process.stdout.write(
  `${JSON.stringify(
    {
      ok: true,
      input: inputPath,
      path: output,
      people: archive.people.length,
      rootPersonId: archive.rootPersonId,
    },
    null,
    2,
  )}\n`,
)
