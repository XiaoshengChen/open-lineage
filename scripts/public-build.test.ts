import { mkdtemp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { build, createServer, preview } from 'vite'
import { expect, it } from 'vitest'

const configFile = fileURLToPath(new URL('../vite.config.ts', import.meta.url))
const map = '{"type":"FeatureCollection","features":[]}'
const archive = '{"title":"Fictional privacy-test archive"}'
const scan = 'Fictional privacy-test scan'

it('serves intake locally but excludes it and stale files from public build and preview', async () => {
  // Never modify or inspect the user's actual intake or local archive.
  const root = await mkdtemp(join(tmpdir(), 'open-lineage-privacy-'))
  const write = async (path: string, data: string) => {
    const target = join(root, path)
    await mkdir(dirname(target), { recursive: true })
    await writeFile(target, data)
  }
  try {
    await write('index.html', '<!doctype html><html><body>Demo fixture</body></html>')
    await write('public/world-110m.geojson', map)
    const config = { root, configFile, logLevel: 'silent' as const }

    // Normal build in a clean working tree.
    await build(config)
    expect((await readdir(join(root, 'dist'))).sort()).toEqual(['index.html', 'world-110m.geojson'])

    // A populated workstation and a stale artifact from an older release.
    await write('public/data/my-family.json', archive)
    await write('public/data/artifacts/scan.txt', scan)
    await write('public/another-local-file.txt', scan)
    await write('intake/original-scan.txt', scan)
    await write('dist/data/my-family.json', archive)
    await expect(preview({ ...config, preview: { port: 0 } })).rejects.toThrow('Preview refused')

    await build(config)
    expect((await readdir(join(root, 'dist'))).sort()).toEqual(['index.html', 'world-110m.geojson'])
    expect(await readFile(join(root, 'dist/world-110m.geojson'), 'utf8')).toBe(map)
    expect(await readFile(join(root, 'public/data/my-family.json'), 'utf8')).toBe(archive)
    expect(await readFile(join(root, 'public/data/artifacts/scan.txt'), 'utf8')).toBe(scan)

    // Verify the production preview's network boundary, not only the output list.
    const production = await preview({ ...config, preview: { port: 0 } })
    try {
      const address = production.httpServer.address()
      if (!address || typeof address === 'string') throw new Error('Missing preview address')
      expect(address.address).toBe('127.0.0.1')
      const origin = `http://127.0.0.1:${address.port}`
      expect(await (await fetch(origin + '/world-110m.geojson')).text()).toBe(map)
      // Vite may return the demo index as an SPA fallback. It must never
      // return private bytes, regardless of status code.
      for (const path of ['/data/my-family.json', '/data/artifacts/scan.txt', '/another-local-file.txt', '/intake/original-scan.txt']) {
        const body = await (await fetch(origin + path)).text()
        expect(body).not.toContain(archive)
        expect(body).not.toContain(scan)
      }
    } finally {
      await production.close()
    }

    // Local workflow is unchanged and binds only to loopback by default.
    const development = await createServer({ ...config, server: { port: 0 } })
    try {
      await development.listen()
      const address = development.httpServer?.address()
      if (!address || typeof address === 'string') throw new Error('Missing development address')
      expect(address.address).toBe('127.0.0.1')
      const origin = `http://127.0.0.1:${address.port}`
      expect(await (await fetch(origin + '/data/my-family.json')).text()).toBe(archive)
      expect(await (await fetch(origin + '/data/artifacts/scan.txt')).text()).toBe(scan)
    } finally {
      await development.close()
    }
  } finally {
    await rm(root, { recursive: true, force: true })
  }
}, 30_000)
