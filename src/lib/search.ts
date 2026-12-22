import type { Archive } from '../types'
import { personName } from '../types'

export type SearchHit = {
  id: string
  kind: 'person' | 'artifact' | 'event' | 'place'
  title: string
  subtitle: string
}

export function searchArchive(archive: Archive, query: string): SearchHit[] {
  const q = query.trim().toLowerCase()
  if (!q) {
    return archive.people.slice(0, 8).map((person) => ({
      id: person.id,
      kind: 'person' as const,
      title: personName(person),
      subtitle: person.bio.slice(0, 80),
    }))
  }

  const hits: SearchHit[] = []

  for (const person of archive.people) {
    const hay = `${personName(person)} ${person.bio} ${person.notes ?? ''}`.toLowerCase()
    if (hay.includes(q)) {
      hits.push({
        id: person.id,
        kind: 'person',
        title: personName(person),
        subtitle: person.bio.slice(0, 90),
      })
    }
  }

  for (const artifact of archive.artifacts) {
    const hay = `${artifact.title} ${artifact.description} ${artifact.parsedText.english}`.toLowerCase()
    if (hay.includes(q)) {
      hits.push({
        id: artifact.id,
        kind: 'artifact',
        title: artifact.title,
        subtitle: artifact.description.slice(0, 90),
      })
    }
  }

  for (const event of archive.events) {
    const hay = `${event.title} ${event.description} ${event.date}`.toLowerCase()
    if (hay.includes(q)) {
      hits.push({
        id: event.id,
        kind: 'event',
        title: event.title,
        subtitle: `${event.date} · ${event.description.slice(0, 70)}`,
      })
    }
  }

  for (const place of archive.places) {
    const hay = `${place.name} ${place.region ?? ''} ${place.country}`.toLowerCase()
    if (hay.includes(q)) {
      hits.push({
        id: place.id,
        kind: 'place',
        title: place.name,
        subtitle: [place.region, place.country].filter(Boolean).join(', '),
      })
    }
  }

  return hits.slice(0, 40)
}
