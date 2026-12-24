import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createBlankArchive } from '../data/blankArchive'
import { fingerprintText, hydrateFamilyArchive } from './familyArchive'
import { loadStoredArchive, saveActiveTree, saveStoredArchive } from './storage'

function memoryStorage() {
  const store = new Map<string, string>()
  return {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, value)
    },
    removeItem: (key: string) => {
      store.delete(key)
    },
  }
}

describe('family archive hydration', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', memoryStorage())
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.unstubAllEnvs()
  })

  it('does not request the local-intake path in production but restores browser imports', async () => {
    vi.stubEnv('DEV', false)
    const stored = { ...createBlankArchive(), title: 'Browser-only import' }
    saveStoredArchive(stored)
    saveActiveTree('user')
    const fetcher = vi.fn(async () => new Response(JSON.stringify(createBlankArchive())))
    const loaded = await hydrateFamilyArchive(fetcher as unknown as typeof fetch)
    expect(fetcher).not.toHaveBeenCalled()
    expect(loaded).toEqual({ userArchive: stored, slot: 'user', loadedFromFile: false })
  })

  it('loads a valid my-family.json file as the active archive', async () => {
    const archive = { ...createBlankArchive(), id: 'my-family', title: 'Chen Family' }
    const text = `${JSON.stringify(archive)}\n`
    const fetcher = vi.fn(async () => new Response(text, { status: 200 }))
    const loaded = await hydrateFamilyArchive(fetcher as unknown as typeof fetch)
    expect(loaded.loadedFromFile).toBe(true)
    expect(loaded.slot).toBe('user')
    expect(loaded.userArchive?.title).toBe('Chen Family')
    expect(loadStoredArchive()?.title).toBe('Chen Family')
  })

  it('keeps localStorage edits when the family file has not changed', async () => {
    const fileArchive = { ...createBlankArchive(), id: 'my-family', title: 'From file' }
    const text = `${JSON.stringify(fileArchive)}\n`
    const fetcher = vi.fn(async () => new Response(text, { status: 200 }))
    await hydrateFamilyArchive(fetcher as unknown as typeof fetch)

    const edited = { ...fileArchive, title: 'Edited in the browser' }
    saveStoredArchive(edited)
    saveActiveTree('demo')

    const loaded = await hydrateFamilyArchive(fetcher as unknown as typeof fetch)
    expect(loaded.loadedFromFile).toBe(false)
    expect(loaded.slot).toBe('demo')
    expect(loaded.userArchive?.title).toBe('Edited in the browser')
  })

  it('reloads the family file when its contents change', async () => {
    const first = `${JSON.stringify({ ...createBlankArchive(), title: 'First' })}\n`
    const second = `${JSON.stringify({ ...createBlankArchive(), title: 'Second' })}\n`
    await hydrateFamilyArchive((async () => new Response(first, { status: 200 })) as unknown as typeof fetch)
    saveStoredArchive({ ...createBlankArchive(), title: 'Stale edit' })

    const loaded = await hydrateFamilyArchive((async () => new Response(second, { status: 200 })) as unknown as typeof fetch)
    expect(loaded.loadedFromFile).toBe(true)
    expect(loaded.userArchive?.title).toBe('Second')
    expect(fingerprintText(first)).not.toBe(fingerprintText(second))
  })
})
