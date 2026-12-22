import type { Archive, Person, Sex } from '../types'
import { personName } from '../types'

interface GedNode {
  level: number
  tag: string
  xref?: string
  value: string
  children: GedNode[]
}

const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC']

export function parseGedcom(text: string): Archive {
  const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/)
  const roots: GedNode[] = []
  const stack: GedNode[] = []

  for (const raw of lines) {
    const line = raw.trim()
    if (!line) continue
    const match = line.match(/^(\d+)\s+(?:(@[^@]+@)\s+)?(\S+)(?:\s+(.*))?$/)
    if (!match) continue
    const node: GedNode = {
      level: Number(match[1]),
      xref: match[2],
      tag: match[3],
      value: match[4] ?? '',
      children: [],
    }
    while (stack.length && stack[stack.length - 1].level >= node.level) stack.pop()
    if (!stack.length) roots.push(node)
    else stack[stack.length - 1].children.push(node)
    stack.push(node)
  }

  const indis = roots.filter((node) => node.tag === 'INDI' && node.xref)
  const fams = roots.filter((node) => node.tag === 'FAM' && node.xref)

  const people: Person[] = indis.map((indi) => {
    const nameNode = child(indi, 'NAME')
    const parsed = parseName(nameNode?.value ?? 'Unknown')
    const sexValue = child(indi, 'SEX')?.value?.toUpperCase()
    const sex: Sex = sexValue === 'M' || sexValue === 'F' ? sexValue : 'U'
    return {
      id: stripXref(indi.xref ?? ''),
      givenName: parsed.givenName,
      surname: parsed.surname,
      sex,
      birthDate: eventDate(indi, 'BIRT'),
      deathDate: eventDate(indi, 'DEAT'),
      bio: noteText(indi) || `${parsed.givenName} ${parsed.surname}`.trim(),
      notes: noteText(indi) || undefined,
      spouseIds: [],
      artifactIds: [],
    }
  })

  const byId = new Map(people.map((person) => [person.id, person]))

  for (const fam of fams) {
    const husband = stripXref(child(fam, 'HUSB')?.value ?? '')
    const wife = stripXref(child(fam, 'WIFE')?.value ?? '')
    const childrenIds = fam.children.filter((node) => node.tag === 'CHIL').map((node) => stripXref(node.value))

    if (husband && wife && byId.has(husband) && byId.has(wife)) {
      addSpouse(byId.get(husband)!, wife)
      addSpouse(byId.get(wife)!, husband)
    }

    for (const childId of childrenIds) {
      const person = byId.get(childId)
      if (!person) continue
      if (husband && byId.has(husband)) person.fatherId = husband
      if (wife && byId.has(wife)) person.motherId = wife
    }
  }

  const rootPersonId =
    people.find((person) => !people.some((other) => other.fatherId === person.id || other.motherId === person.id))
      ?.id ??
    people[0]?.id ??
    'unknown'

  return {
    id: 'imported-gedcom',
    title: 'Imported GEDCOM',
    subtitle: 'Imported from a GEDCOM file',
    rootPersonId,
    people,
    places: [],
    artifacts: [],
    events: [],
    chapters: [],
  }
}

export function exportGedcom(archive: Archive): string {
  const lines: string[] = ['0 HEAD', '1 SOUR OpenLineage', '1 GEDC', '2 VERS 5.5.1', '2 FORM LINEAGE-LINKED', '1 CHAR UTF-8']
  const families = buildFamilies(archive)

  for (const person of archive.people) {
    lines.push(`0 @${person.id}@ INDI`)
    lines.push(`1 NAME ${person.givenName} /${person.surname}/`)
    if (person.sex !== 'U') lines.push(`1 SEX ${person.sex}`)
    if (person.birthDate) {
      lines.push('1 BIRT')
      lines.push(`2 DATE ${toGedcomDate(person.birthDate)}`)
    }
    if (person.deathDate) {
      lines.push('1 DEAT')
      lines.push(`2 DATE ${toGedcomDate(person.deathDate)}`)
    }
    if (person.notes || person.bio) {
      lines.push(`1 NOTE ${escapeGedcom(person.notes || person.bio)}`)
    }
    for (const fam of families) {
      if (fam.husbandId === person.id || fam.wifeId === person.id) {
        lines.push(`1 FAMS @${fam.id}@`)
      }
      if (fam.childIds.includes(person.id)) {
        lines.push(`1 FAMC @${fam.id}@`)
      }
    }
  }

  for (const fam of families) {
    lines.push(`0 @${fam.id}@ FAM`)
    if (fam.husbandId) lines.push(`1 HUSB @${fam.husbandId}@`)
    if (fam.wifeId) lines.push(`1 WIFE @${fam.wifeId}@`)
    for (const childId of fam.childIds) lines.push(`1 CHIL @${childId}@`)
  }

  lines.push('0 TRLR')
  return `${lines.join('\n')}\n`
}

export function archiveToJson(archive: Archive): string {
  return `${JSON.stringify(archive, null, 2)}\n`
}

export function archiveFromJson(text: string): Archive {
  const parsed = JSON.parse(text) as Archive
  if (!parsed || !Array.isArray(parsed.people) || !parsed.rootPersonId) {
    throw new Error('JSON archive is missing people or rootPersonId')
  }
  return {
    id: parsed.id || 'imported-json',
    title: parsed.title || 'Imported archive',
    subtitle: parsed.subtitle || '',
    rootPersonId: parsed.rootPersonId,
    people: parsed.people.map((person) => ({
      ...person,
      spouseIds: person.spouseIds ?? [],
      artifactIds: person.artifactIds ?? [],
    })),
    places: parsed.places ?? [],
    artifacts: parsed.artifacts ?? [],
    events: parsed.events ?? [],
    chapters: parsed.chapters ?? [],
  }
}

function child(node: GedNode, tag: string): GedNode | undefined {
  return node.children.find((item) => item.tag === tag)
}

function stripXref(value: string): string {
  return value.replace(/@/g, '').trim()
}

function parseName(value: string): { givenName: string; surname: string } {
  const match = value.match(/^(.*?)\s*\/([^/]*)\/\s*(.*)$/)
  if (match) {
    return {
      givenName: `${match[1]} ${match[3]}`.trim() || 'Unknown',
      surname: match[2].trim(),
    }
  }
  const parts = value.trim().split(/\s+/)
  return {
    givenName: parts.slice(0, -1).join(' ') || parts[0] || 'Unknown',
    surname: parts.length > 1 ? parts[parts.length - 1] : '',
  }
}

function eventDate(indi: GedNode, tag: string): string | undefined {
  const event = child(indi, tag)
  const date = event ? child(event, 'DATE')?.value : undefined
  return date ? fromGedcomDate(date) : undefined
}

function noteText(indi: GedNode): string {
  const note = child(indi, 'NOTE')
  if (!note) return ''
  const extra = note.children.filter((item) => item.tag === 'CONT' || item.tag === 'CONC').map((item) => item.value)
  return [note.value, ...extra].filter(Boolean).join(' ')
}

function addSpouse(person: Person, spouseId: string) {
  if (!person.spouseIds.includes(spouseId)) person.spouseIds.push(spouseId)
}

function fromGedcomDate(value: string): string {
  const cleaned = value.replace(/^(ABT|EST|CAL|BEF|AFT)\s+/i, '').trim()
  const match = cleaned.match(/^(?:(\d{1,2})\s+)?(?:([A-Z]{3})\s+)?(\d{3,4})$/i)
  if (!match) return value
  const day = match[1] ? match[1].padStart(2, '0') : undefined
  const month = match[2] ? String(MONTHS.indexOf(match[2].toUpperCase()) + 1).padStart(2, '0') : undefined
  const year = match[3]
  if (day && month && month !== '00') return `${year}-${month}-${day}`
  if (month && month !== '00') return `${year}-${month}`
  return year
}

function toGedcomDate(value: string): string {
  const iso = value.match(/^(\d{3,4})(?:-(\d{2})(?:-(\d{2}))?)?$/)
  if (!iso) return value
  const year = iso[1]
  const month = iso[2] ? MONTHS[Number(iso[2]) - 1] : undefined
  const day = iso[3] ? String(Number(iso[3])) : undefined
  return [day, month, year].filter(Boolean).join(' ')
}

function escapeGedcom(value: string): string {
  return value.replace(/\n/g, ' ').slice(0, 240)
}

interface FamilyRecord {
  id: string
  husbandId?: string
  wifeId?: string
  childIds: string[]
}

function buildFamilies(archive: Archive): FamilyRecord[] {
  const families: FamilyRecord[] = []
  const keyToFamily = new Map<string, FamilyRecord>()
  const byId = new Map(archive.people.map((person) => [person.id, person]))

  const familyKey = (a?: string, b?: string) => [a ?? '', b ?? ''].sort().join('|')

  for (const person of archive.people) {
    if (!person.fatherId && !person.motherId) continue
    const key = familyKey(person.fatherId, person.motherId)
    let family = keyToFamily.get(key)
    if (!family) {
      const father = person.fatherId ? byId.get(person.fatherId) : undefined
      const mother = person.motherId ? byId.get(person.motherId) : undefined
      family = {
        id: `F${families.length + 1}`,
        husbandId: father?.sex === 'F' ? mother?.id : father?.id ?? (mother?.sex === 'M' ? mother.id : undefined),
        wifeId: mother?.sex === 'M' ? father?.id : mother?.id ?? (father?.sex === 'F' ? father.id : undefined),
        childIds: [],
      }
      if (!family.husbandId && father && father.sex !== 'F') family.husbandId = father.id
      if (!family.wifeId && mother && mother.sex !== 'M') family.wifeId = mother.id
      families.push(family)
      keyToFamily.set(key, family)
    }
    family.childIds.push(person.id)
  }

  for (const person of archive.people) {
    for (const spouseId of person.spouseIds) {
      if (person.id > spouseId) continue
      const spouse = byId.get(spouseId)
      if (!spouse) continue
      const key = familyKey(person.id, spouseId)
      if (keyToFamily.has(key)) continue
      const family: FamilyRecord = {
        id: `F${families.length + 1}`,
        husbandId: person.sex === 'F' ? spouse.id : person.id,
        wifeId: person.sex === 'F' ? person.id : spouse.id,
        childIds: [],
      }
      families.push(family)
      keyToFamily.set(key, family)
    }
  }

  return families
}

export function gedcomPreviewName(archive: Archive): string {
  const root = archive.people.find((person) => person.id === archive.rootPersonId)
  return root ? personName(root) : archive.title
}
