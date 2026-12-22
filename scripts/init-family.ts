import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { createBlankArchive } from '../src/data/blankArchive'
import { DEFAULT_ARCHIVE, ROOT, fileExists, readFlag } from './cli-utils'

const force = readFlag(process.argv.slice(2), '--force')
const artifactsDir = resolve(ROOT, 'public/data/artifacts')

mkdirSync(dirname(DEFAULT_ARCHIVE), { recursive: true })
mkdirSync(artifactsDir, { recursive: true })

if (fileExists(DEFAULT_ARCHIVE) && !force) {
  process.stdout.write(
    `${JSON.stringify(
      {
        ok: true,
        created: false,
        path: DEFAULT_ARCHIVE,
        message: 'public/data/my-family.json already exists. Pass --force to overwrite it.',
      },
      null,
      2,
    )}\n`,
  )
  process.exit(0)
}

const archive = {
  ...createBlankArchive(),
  id: 'my-family',
  title: 'My Family Archive',
  subtitle: 'A local archive ready for people, documents, and places.',
}

writeFileSync(DEFAULT_ARCHIVE, `${JSON.stringify(archive, null, 2)}\n`)
process.stdout.write(
  `${JSON.stringify(
    {
      ok: true,
      created: true,
      path: DEFAULT_ARCHIVE,
      overwritten: force,
    },
    null,
    2,
  )}\n`,
)
