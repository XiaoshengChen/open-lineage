import { describe, expect, it } from 'vitest'
import { gedcomToArchive, gedcomToArchiveJson } from './gedcomArchive'
import { validateArchive } from './validateArchive'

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

describe('GEDCOM to Open Lineage archive', () => {
  it('converts a GEDCOM file into a valid family archive', () => {
    const archive = gedcomToArchive(SAMPLE, 'lovelace.ged')
    expect(archive.id).toBe('my-family')
    expect(archive.title).toBe('lovelace family archive')
    expect(archive.people).toHaveLength(3)
    expect(archive.people.find((person) => person.id === 'I3')?.motherId).toBe('I1')
    expect(archive.chapters.length).toBeGreaterThan(0)
    expect(validateArchive(archive).ok).toBe(true)
  })

  it('serializes the converted archive as pretty JSON', () => {
    const json = gedcomToArchiveJson(SAMPLE, 'family.ged')
    const parsed = JSON.parse(json) as { rootPersonId: string; people: unknown[] }
    expect(parsed.people).toHaveLength(3)
    expect(parsed.rootPersonId).toBeTruthy()
    expect(json.endsWith('\n')).toBe(true)
  })
})
