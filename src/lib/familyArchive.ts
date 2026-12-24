import type { Archive } from '../types'
import { archiveFromJson } from './gedcom'
import { validateArchive } from './validateArchive'
import {
  loadActiveTree,
  loadFamilyFingerprint,
  loadStoredArchive,
  saveActiveTree,
  saveFamilyFingerprint,
  saveStoredArchive,
  type TreeSlot,
} from './storage'

export const MY_FAMILY_URL = './data/my-family.json'

export interface HydratedArchive {
  userArchive: Archive | null
  slot: TreeSlot
  loadedFromFile: boolean
}

export function fingerprintText(text: string): string {
  let hash = 2166136261
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return (hash >>> 0).toString(16)
}

export function archiveFromUnknown(input: unknown): Archive | null {
  const result = validateArchive(input)
  if (!result.ok) return null
  try {
    return archiveFromJson(JSON.stringify(input))
  } catch {
    return null
  }
}

export async function fetchMyFamilyArchive(
  fetcher: typeof fetch = fetch,
): Promise<{ archive: Archive; fingerprint: string } | null> {
  try {
    const response = await fetcher(MY_FAMILY_URL)
    if (!response.ok) return null
    const text = await response.text()
    const parsed = JSON.parse(text) as unknown
    const archive = archiveFromUnknown(parsed)
    if (!archive) return null
    return { archive, fingerprint: fingerprintText(text) }
  } catch {
    return null
  }
}

export async function hydrateFamilyArchive(fetcher: typeof fetch = fetch): Promise<HydratedArchive> {
  const stored = loadStoredArchive()
  const previousSlot = loadActiveTree()
  // Hosted demo builds must not request the private local-intake URL.
  // Browser-imported archives can still be restored from localStorage.
  const file = import.meta.env.DEV ? await fetchMyFamilyArchive(fetcher) : null

  if (!file) {
    return {
      userArchive: stored,
      slot: previousSlot,
      loadedFromFile: false,
    }
  }

  const previousFingerprint = loadFamilyFingerprint()
  const fileChanged = previousFingerprint !== file.fingerprint

  if (!stored || fileChanged) {
    saveStoredArchive(file.archive)
    saveFamilyFingerprint(file.fingerprint)
    saveActiveTree('user')
    return { userArchive: file.archive, slot: 'user', loadedFromFile: true }
  }

  return {
    userArchive: stored,
    slot: previousSlot === 'user' || previousSlot === 'demo' ? previousSlot : 'user',
    loadedFromFile: false,
  }
}
