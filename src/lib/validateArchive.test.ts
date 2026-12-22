import { describe, expect, it } from 'vitest'
import { buildDemoArchive } from '../data/buildDemoArchive'
import { createBlankArchive } from '../data/blankArchive'
import { validateArchive } from './validateArchive'

describe('validateArchive', () => {
  it('accepts the Hartwell demo archive and a blank starter archive', () => {
    expect(validateArchive(buildDemoArchive()).ok).toBe(true)
    expect(validateArchive(createBlankArchive()).ok).toBe(true)
  })

  it('reports a missing root person', () => {
    const archive = createBlankArchive()
    archive.rootPersonId = 'nobody'
    const result = validateArchive(archive)
    expect(result.ok).toBe(false)
    expect(result.errors.some((issue) => issue.code === 'missing_root')).toBe(true)
  })

  it('reports broken family, place, artifact, and citation references', () => {
    const archive = buildDemoArchive()
    archive.people[0].fatherId = 'missing-father'
    archive.people[0].spouseIds = ['missing-spouse']
    archive.people[0].artifactIds = ['missing-artifact']
    archive.events[0].personIds = ['missing-person']
    archive.events[0].placeId = 'missing-place'
    archive.chapters[0].citations = [{ n: 1, artifactId: 'missing-cite', note: 'Broken citation' }]
    const result = validateArchive(archive)
    expect(result.ok).toBe(false)
    const codes = result.errors.map((issue) => issue.code)
    expect(codes).toEqual(
      expect.arrayContaining(['unknown_father', 'unknown_spouse', 'unknown_artifact', 'unknown_person', 'unknown_place']),
    )
  })

  it('rejects bad dates and out-of-range coordinates', () => {
    const archive = buildDemoArchive()
    archive.people[0].birthDate = '12 March 1994'
    archive.places[0].lat = 120
    archive.places[0].lng = -200
    const result = validateArchive(archive)
    expect(result.ok).toBe(false)
    expect(result.errors.some((issue) => issue.code === 'invalid_date')).toBe(true)
    expect(result.errors.filter((issue) => issue.code === 'invalid_coordinate')).toHaveLength(2)
  })

  it('flags a missing local imageUrl when a file checker is provided', () => {
    const archive = createBlankArchive()
    archive.artifacts = [
      {
        id: 'scan-1',
        title: 'Letter',
        category: 'letter',
        description: 'A scanned letter.',
        personIds: ['you'],
        visual: { kind: 'letter', seed: 1, heading: 'Letter', lines: ['Dear family'] },
        parsedText: {
          originalLang: 'en',
          original: 'Dear family',
          english: 'Dear family',
          french: 'Chère famille',
          chinese: '亲爱的家人',
        },
        imageUrl: './data/artifacts/missing-letter.jpg',
      },
    ]
    const result = validateArchive(archive, {
      publicDir: '/tmp/open-lineage-public',
      fileExists: () => false,
    })
    expect(result.ok).toBe(false)
    expect(result.errors.some((issue) => issue.code === 'missing_image')).toBe(true)
  })
})
