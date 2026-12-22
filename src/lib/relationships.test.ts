import { describe, expect, it } from 'vitest'
import { buildDemoArchive } from '../data/buildDemoArchive'
import { findPedigreePaths, pathSummary, relationshipLabel } from './relationships'

describe('pedigree pathfinder', () => {
  const archive = buildDemoArchive()

  it('finds a single path from a parent to the root', () => {
    const paths = findPedigreePaths(archive, 'james', 'clara')
    expect(paths).toHaveLength(1)
    expect(paths[0].personIds).toEqual(['clara', 'james'])
    expect(relationshipLabel(archive, 'james', 'clara')).toBe('Father')
  })

  it('finds two pedigree paths when cousin marriage collapses the tree', () => {
    const paths = findPedigreePaths(archive, 'nathaniel', 'clara')
    expect(paths.length).toBe(2)
    expect(pathSummary(archive, 'nathaniel', 'clara')).toBe('2 family paths to Clara Hartwell')
    const middles = paths.map((path) => path.personIds.join('>'))
    expect(middles.some((item) => item.includes('edward'))).toBe(true)
    expect(middles.some((item) => item.includes('anne-hartwell'))).toBe(true)
  })

  it('returns no path for an unrelated identifier', () => {
    expect(findPedigreePaths(archive, 'missing', 'clara')).toEqual([])
  })
})
