import { describe, expect, it } from 'vitest'
import { buildDemoArchive } from '../data/buildDemoArchive'
import { archiveFromJson, archiveToJson, exportGedcom, parseGedcom } from './gedcom'

const SAMPLE = `0 HEAD
1 CHAR UTF-8
0 @I1@ INDI
1 NAME Ada /Lovelace/
1 SEX F
1 BIRT
2 DATE 10 DEC 1815
1 FAMS @F1@
0 @I2@ INDI
1 NAME William /King/
1 SEX M
1 FAMS @F1@
0 @I3@ INDI
1 NAME Byron /King/
1 SEX M
1 FAMC @F1@
0 @F1@ FAM
1 HUSB @I2@
1 WIFE @I1@
1 CHIL @I3@
0 TRLR
`

describe('GEDCOM parser and exporter', () => {
  it('parses individuals, families, and parent links', () => {
    const archive = parseGedcom(SAMPLE)
    expect(archive.people).toHaveLength(3)
    const child = archive.people.find((person) => person.id === 'I3')
    expect(child?.fatherId).toBe('I2')
    expect(child?.motherId).toBe('I1')
    expect(child?.birthDate).toBeUndefined()
    const ada = archive.people.find((person) => person.id === 'I1')
    expect(ada?.birthDate).toBe('1815-12-10')
    expect(ada?.spouseIds).toContain('I2')
  })

  it('round-trips a demo archive through GEDCOM without losing people', () => {
    const demo = buildDemoArchive()
    const ged = exportGedcom(demo)
    expect(ged).toContain('0 HEAD')
    expect(ged).toContain('TRLR')
    const parsed = parseGedcom(ged)
    expect(parsed.people.length).toBe(demo.people.length)
    const clara = parsed.people.find((person) => person.givenName === 'Clara')
    expect(clara?.surname).toBe('Hartwell')
    const james = parsed.people.find((person) => person.givenName === 'James' && person.surname === 'Hartwell')
    expect(clara?.fatherId).toBe(james?.id)
  })

  it('round-trips JSON archives', () => {
    const demo = buildDemoArchive()
    const restored = archiveFromJson(archiveToJson(demo))
    expect(restored.rootPersonId).toBe('clara')
    expect(restored.artifacts.length).toBeGreaterThanOrEqual(20)
    expect(restored.people.length).toBe(demo.people.length)
  })
})
