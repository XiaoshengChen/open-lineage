import type { Archive } from '../types'

const KEY = 'open-lineage.archive.v1'
const TREE_KEY = 'open-lineage.active-tree.v1'

export type TreeSlot = 'demo' | 'user'

export function loadStoredArchive(): Archive | null {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return null
    return JSON.parse(raw) as Archive
  } catch {
    return null
  }
}

export function saveStoredArchive(archive: Archive): void {
  localStorage.setItem(KEY, JSON.stringify(archive))
}

export function clearStoredArchive(): void {
  localStorage.removeItem(KEY)
}

export function loadActiveTree(): TreeSlot {
  const value = localStorage.getItem(TREE_KEY)
  return value === 'user' ? 'user' : 'demo'
}

export function saveActiveTree(slot: TreeSlot): void {
  localStorage.setItem(TREE_KEY, slot)
}
