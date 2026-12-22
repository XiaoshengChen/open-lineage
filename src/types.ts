export type Sex = 'M' | 'F' | 'U'

export type BranchId = 'paternalA' | 'paternalB' | 'maternalA' | 'maternalB' | 'root'

export type ArtifactCategory =
  | 'letter'
  | 'census'
  | 'map'
  | 'certificate'
  | 'will'
  | 'photograph'
  | 'newspaper'
  | 'ledger'
  | 'parish'

export type EventKind =
  | 'birth'
  | 'death'
  | 'marriage'
  | 'migration'
  | 'census'
  | 'residence'
  | 'other'

export type ViewId = 'tree' | 'artifacts' | 'timeline' | 'places' | 'summary'

export type ArtifactVisualKind =
  | 'letter'
  | 'parish'
  | 'census'
  | 'map'
  | 'will'
  | 'newspaper'
  | 'ledger'
  | 'portrait'
  | 'certificate'
  | 'deed'

export interface Person {
  id: string
  givenName: string
  surname: string
  sex: Sex
  birthDate?: string
  deathDate?: string
  birthPlaceId?: string
  deathPlaceId?: string
  bio: string
  notes?: string
  fatherId?: string
  motherId?: string
  spouseIds: string[]
  artifactIds: string[]
}

export interface Place {
  id: string
  name: string
  region?: string
  country: string
  lat: number
  lng: number
}

export interface ParsedText {
  originalLang: string
  original: string
  english: string
  french: string
  chinese: string
}

export interface ArtifactVisual {
  kind: ArtifactVisualKind
  seed: number
  heading: string
  lines: string[]
  accent?: string
}

export interface Artifact {
  id: string
  title: string
  category: ArtifactCategory
  date?: string
  placeId?: string
  description: string
  personIds: string[]
  visual: ArtifactVisual
  parsedText: ParsedText
  /** Optional scan or photo. Relative URLs such as `./data/artifacts/letter.jpg` are served from `public/`. */
  imageUrl?: string
}

export interface LifeEvent {
  id: string
  title: string
  date: string
  placeId?: string
  description: string
  personIds: string[]
  artifactIds: string[]
  kind: EventKind
  story: boolean
  era: string
}

export interface Citation {
  n: number
  artifactId?: string
  note: string
}

export interface Chapter {
  id: string
  kicker: string
  title: string
  paragraphs: string[]
  citations: Citation[]
  illustrationArtifactId?: string
  mapPlaceIds?: string[]
}

export interface Archive {
  id: string
  title: string
  subtitle: string
  rootPersonId: string
  people: Person[]
  places: Place[]
  artifacts: Artifact[]
  events: LifeEvent[]
  chapters: Chapter[]
}

export interface PedigreePath {
  personIds: string[]
  labels: string[]
}

export function personName(person: Person): string {
  return `${person.givenName} ${person.surname}`.trim()
}

export function yearOf(date?: string): number | undefined {
  if (!date) return undefined
  const match = date.match(/(\d{3,4})/)
  return match ? Number(match[1]) : undefined
}

export function lifespan(person: Person): string {
  const birth = yearOf(person.birthDate)
  const death = yearOf(person.deathDate)
  if (birth && death) return `${birth}–${death}`
  if (birth) return `b. ${birth}`
  if (death) return `d. ${death}`
  return ''
}
