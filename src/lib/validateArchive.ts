import type {
  Archive,
  ArtifactCategory,
  ArtifactVisualKind,
  EventKind,
  Sex,
} from '../types'

export interface ArchiveIssue {
  code: string
  message: string
  path?: string
}

export interface ArchiveValidation {
  ok: boolean
  errors: ArchiveIssue[]
  warnings: ArchiveIssue[]
}

export interface ValidateArchiveOptions {
  /** When set, relative `imageUrl` values are checked against this `public/` directory. */
  publicDir?: string
  fileExists?: (absolutePath: string) => boolean
}

const SEXES: Sex[] = ['M', 'F', 'U']
const CATEGORIES: ArtifactCategory[] = [
  'letter',
  'census',
  'map',
  'certificate',
  'will',
  'photograph',
  'newspaper',
  'ledger',
  'parish',
]
const VISUAL_KINDS: ArtifactVisualKind[] = [
  'letter',
  'parish',
  'census',
  'map',
  'will',
  'newspaper',
  'ledger',
  'portrait',
  'certificate',
  'deed',
]
const EVENT_KINDS: EventKind[] = ['birth', 'death', 'marriage', 'migration', 'census', 'residence', 'other']
const DATE_RE = /^\d{3,4}(?:-\d{2}(?:-\d{2})?)?$/

export function isArchiveDate(value: string): boolean {
  if (!DATE_RE.test(value)) return false
  const [year, month, day] = value.split('-').map(Number)
  if (!year || year < 1) return false
  if (month !== undefined && (month < 1 || month > 12)) return false
  if (day !== undefined && (day < 1 || day > 31)) return false
  return true
}

export function validateArchive(input: unknown, options: ValidateArchiveOptions = {}): ArchiveValidation {
  const errors: ArchiveIssue[] = []
  const warnings: ArchiveIssue[] = []

  const error = (code: string, message: string, path?: string) => {
    errors.push({ code, message, path })
  }
  const warn = (code: string, message: string, path?: string) => {
    warnings.push({ code, message, path })
  }

  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    error('invalid_archive', 'Archive must be a JSON object.', '$')
    return { ok: false, errors, warnings }
  }

  const archive = input as Partial<Archive> & Record<string, unknown>
  requireString(archive.id, 'id', error)
  requireString(archive.title, 'title', error)
  if (archive.subtitle !== undefined && typeof archive.subtitle !== 'string') {
    error('invalid_type', 'subtitle must be a string.', 'subtitle')
  }
  requireString(archive.rootPersonId, 'rootPersonId', error)

  const people = asArray(archive.people, 'people', error)
  const places = asArray(archive.places, 'places', error)
  const artifacts = asArray(archive.artifacts, 'artifacts', error)
  const events = asArray(archive.events, 'events', error)
  const chapters = asArray(archive.chapters, 'chapters', error)

  const personIds = collectIds(people, 'people', error)
  const placeIds = collectIds(places, 'places', error)
  const artifactIds = collectIds(artifacts, 'artifacts', error)
  collectIds(events, 'events', error)
  collectIds(chapters, 'chapters', error)

  if (typeof archive.rootPersonId === 'string' && archive.rootPersonId && !personIds.has(archive.rootPersonId)) {
    error('missing_root', `rootPersonId "${archive.rootPersonId}" does not match any person.`, 'rootPersonId')
  }

  people.forEach((item, index) => {
    const path = `people[${index}]`
    if (!isRecord(item)) {
      error('invalid_type', 'Each person must be an object.', path)
      return
    }
    requireString(item.id, `${path}.id`, error)
    requireString(item.givenName, `${path}.givenName`, error)
    if (typeof item.surname !== 'string') error('invalid_type', 'surname must be a string.', `${path}.surname`)
    if (!SEXES.includes(item.sex as Sex)) error('invalid_sex', `sex must be M, F, or U.`, `${path}.sex`)
    requireString(item.bio, `${path}.bio`, error)
    checkDate(item.birthDate, `${path}.birthDate`, error)
    checkDate(item.deathDate, `${path}.deathDate`, error)
    checkRef(item.fatherId, personIds, `${path}.fatherId`, 'unknown_father', 'fatherId', error)
    checkRef(item.motherId, personIds, `${path}.motherId`, 'unknown_mother', 'motherId', error)
    checkRef(item.birthPlaceId, placeIds, `${path}.birthPlaceId`, 'unknown_place', 'birthPlaceId', error)
    checkRef(item.deathPlaceId, placeIds, `${path}.deathPlaceId`, 'unknown_place', 'deathPlaceId', error)
    checkIdList(item.spouseIds, personIds, `${path}.spouseIds`, 'unknown_spouse', 'spouseIds', error)
    checkIdList(item.artifactIds, artifactIds, `${path}.artifactIds`, 'unknown_artifact', 'artifactIds', error)
    if (item.notes !== undefined && typeof item.notes !== 'string') {
      error('invalid_type', 'notes must be a string.', `${path}.notes`)
    }
  })

  places.forEach((item, index) => {
    const path = `places[${index}]`
    if (!isRecord(item)) {
      error('invalid_type', 'Each place must be an object.', path)
      return
    }
    requireString(item.id, `${path}.id`, error)
    requireString(item.name, `${path}.name`, error)
    requireString(item.country, `${path}.country`, error)
    if (item.region !== undefined && typeof item.region !== 'string') {
      error('invalid_type', 'region must be a string.', `${path}.region`)
    }
    checkCoord(item.lat, -90, 90, `${path}.lat`, 'latitude', error)
    checkCoord(item.lng, -180, 180, `${path}.lng`, 'longitude', error)
  })

  artifacts.forEach((item, index) => {
    const path = `artifacts[${index}]`
    if (!isRecord(item)) {
      error('invalid_type', 'Each artifact must be an object.', path)
      return
    }
    requireString(item.id, `${path}.id`, error)
    requireString(item.title, `${path}.title`, error)
    requireString(item.description, `${path}.description`, error)
    if (!CATEGORIES.includes(item.category as ArtifactCategory)) {
      error('invalid_category', `Unknown artifact category "${String(item.category)}".`, `${path}.category`)
    }
    checkDate(item.date, `${path}.date`, error)
    checkRef(item.placeId, placeIds, `${path}.placeId`, 'unknown_place', 'placeId', error)
    checkIdList(item.personIds, personIds, `${path}.personIds`, 'unknown_person', 'personIds', error)
    if (!isRecord(item.visual)) {
      error('invalid_type', 'visual must be an object.', `${path}.visual`)
    } else {
      if (!VISUAL_KINDS.includes(item.visual.kind as ArtifactVisualKind)) {
        error('invalid_visual', `Unknown visual.kind "${String(item.visual.kind)}".`, `${path}.visual.kind`)
      }
      if (typeof item.visual.seed !== 'number' || !Number.isFinite(item.visual.seed)) {
        error('invalid_type', 'visual.seed must be a finite number.', `${path}.visual.seed`)
      }
      requireString(item.visual.heading, `${path}.visual.heading`, error)
      if (!Array.isArray(item.visual.lines) || item.visual.lines.some((line) => typeof line !== 'string')) {
        error('invalid_type', 'visual.lines must be an array of strings.', `${path}.visual.lines`)
      }
    }
    if (!isRecord(item.parsedText)) {
      error('invalid_type', 'parsedText must be an object.', `${path}.parsedText`)
    } else {
      for (const key of ['originalLang', 'original', 'english', 'french', 'chinese'] as const) {
        requireString(item.parsedText[key], `${path}.parsedText.${key}`, error)
      }
    }
    if (item.imageUrl !== undefined) {
      if (typeof item.imageUrl !== 'string' || !item.imageUrl.trim()) {
        error('invalid_image_url', 'imageUrl must be a non-empty string when present.', `${path}.imageUrl`)
      } else {
        checkImageUrl(item.imageUrl, `${path}.imageUrl`, options, error, warn)
      }
    }
  })

  events.forEach((item, index) => {
    const path = `events[${index}]`
    if (!isRecord(item)) {
      error('invalid_type', 'Each event must be an object.', path)
      return
    }
    requireString(item.id, `${path}.id`, error)
    requireString(item.title, `${path}.title`, error)
    requireString(item.description, `${path}.description`, error)
    requireString(item.era, `${path}.era`, error)
    if (typeof item.date !== 'string' || !item.date) {
      error('missing_field', 'Event date is required.', `${path}.date`)
    } else {
      checkDate(item.date, `${path}.date`, error)
    }
    if (!EVENT_KINDS.includes(item.kind as EventKind)) {
      error('invalid_event_kind', `Unknown event kind "${String(item.kind)}".`, `${path}.kind`)
    }
    if (typeof item.story !== 'boolean') error('invalid_type', 'story must be a boolean.', `${path}.story`)
    checkRef(item.placeId, placeIds, `${path}.placeId`, 'unknown_place', 'placeId', error)
    checkIdList(item.personIds, personIds, `${path}.personIds`, 'unknown_person', 'personIds', error)
    checkIdList(item.artifactIds, artifactIds, `${path}.artifactIds`, 'unknown_artifact', 'artifactIds', error)
  })

  chapters.forEach((item, index) => {
    const path = `chapters[${index}]`
    if (!isRecord(item)) {
      error('invalid_type', 'Each chapter must be an object.', path)
      return
    }
    requireString(item.id, `${path}.id`, error)
    requireString(item.kicker, `${path}.kicker`, error)
    requireString(item.title, `${path}.title`, error)
    if (!Array.isArray(item.paragraphs) || item.paragraphs.some((paragraph) => typeof paragraph !== 'string')) {
      error('invalid_type', 'paragraphs must be an array of strings.', `${path}.paragraphs`)
    }
    if (!Array.isArray(item.citations)) {
      error('invalid_type', 'citations must be an array.', `${path}.citations`)
    } else {
      item.citations.forEach((citation, citationIndex) => {
        const citationPath = `${path}.citations[${citationIndex}]`
        if (!isRecord(citation)) {
          error('invalid_type', 'Each citation must be an object.', citationPath)
          return
        }
        if (typeof citation.n !== 'number') error('invalid_type', 'citation.n must be a number.', `${citationPath}.n`)
        requireString(citation.note, `${citationPath}.note`, error)
        checkRef(citation.artifactId, artifactIds, `${citationPath}.artifactId`, 'unknown_artifact', 'artifactId', error)
      })
    }
    checkRef(
      item.illustrationArtifactId,
      artifactIds,
      `${path}.illustrationArtifactId`,
      'unknown_artifact',
      'illustrationArtifactId',
      error,
    )
    if (item.mapPlaceIds !== undefined) {
      checkIdList(item.mapPlaceIds, placeIds, `${path}.mapPlaceIds`, 'unknown_place', 'mapPlaceIds', error)
    }
  })

  return { ok: errors.length === 0, errors, warnings }
}

export function parseArchiveJson(text: string): unknown {
  return JSON.parse(text) as unknown
}

function asArray(
  value: unknown,
  path: string,
  error: (code: string, message: string, path?: string) => void,
): unknown[] {
  if (!Array.isArray(value)) {
    error('missing_field', `${path} must be an array.`, path)
    return []
  }
  return value
}

function collectIds(
  items: unknown[],
  path: string,
  error: (code: string, message: string, path?: string) => void,
): Set<string> {
  const ids = new Set<string>()
  items.forEach((item, index) => {
    if (!isRecord(item) || typeof item.id !== 'string' || !item.id) return
    if (ids.has(item.id)) {
      error('duplicate_id', `Duplicate id "${item.id}".`, `${path}[${index}].id`)
    }
    ids.add(item.id)
  })
  return ids
}

function requireString(
  value: unknown,
  path: string,
  error: (code: string, message: string, path?: string) => void,
) {
  if (typeof value !== 'string' || !value.trim()) {
    error('missing_field', `${path} must be a non-empty string.`, path)
  }
}

function checkDate(
  value: unknown,
  path: string,
  error: (code: string, message: string, path?: string) => void,
) {
  if (value === undefined || value === null || value === '') return
  if (typeof value !== 'string' || !isArchiveDate(value)) {
    error('invalid_date', `Date "${String(value)}" must be YYYY, YYYY-MM, or YYYY-MM-DD.`, path)
  }
}

function checkCoord(
  value: unknown,
  min: number,
  max: number,
  path: string,
  label: string,
  error: (code: string, message: string, path?: string) => void,
) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max) {
    error('invalid_coordinate', `${label} must be a finite number between ${min} and ${max}.`, path)
  }
}

function checkRef(
  value: unknown,
  ids: Set<string>,
  path: string,
  code: string,
  label: string,
  error: (code: string, message: string, path?: string) => void,
) {
  if (value === undefined || value === null || value === '') return
  if (typeof value !== 'string') {
    error('invalid_type', `${label} must be a string.`, path)
    return
  }
  if (!ids.has(value)) error(code, `${label} "${value}" does not match a known id.`, path)
}

function checkIdList(
  value: unknown,
  ids: Set<string>,
  path: string,
  code: string,
  label: string,
  error: (code: string, message: string, path?: string) => void,
) {
  if (!Array.isArray(value)) {
    error('missing_field', `${label} must be an array.`, path)
    return
  }
  value.forEach((id, index) => {
    if (typeof id !== 'string' || !id) {
      error('invalid_type', `${label} entries must be non-empty strings.`, `${path}[${index}]`)
      return
    }
    if (!ids.has(id)) error(code, `${label} entry "${id}" does not match a known id.`, `${path}[${index}]`)
  })
}

function checkImageUrl(
  imageUrl: string,
  path: string,
  options: ValidateArchiveOptions,
  error: (code: string, message: string, path?: string) => void,
  warn: (code: string, message: string, path?: string) => void,
) {
  if (/^https?:\/\//i.test(imageUrl) || imageUrl.startsWith('data:')) return
  if (!options.publicDir || !options.fileExists) {
    warn('unchecked_image', `imageUrl "${imageUrl}" was not checked against disk.`, path)
    return
  }
  const relative = imageUrl.replace(/^\.\//, '').replace(/^\//, '')
  const absolute = joinPublic(options.publicDir, relative)
  if (!options.fileExists(absolute)) {
    error('missing_image', `imageUrl "${imageUrl}" does not exist under public/.`, path)
  }
}

function joinPublic(publicDir: string, relative: string): string {
  const trimmed = publicDir.replace(/[\\/]+$/, '')
  return `${trimmed}/${relative}`
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}
