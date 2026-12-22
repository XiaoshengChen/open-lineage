import type { Archive, Person } from '../types'
import { personName, yearOf } from '../types'
import { ArtifactVisual } from './ArtifactVisual'

export function TimelineView({
  archive,
  storiesOnly,
  era,
  onPerson,
  onArtifact,
}: {
  archive: Archive
  storiesOnly: boolean
  era: string
  onPerson: (person: Person) => void
  onArtifact: (id: string) => void
}) {
  const events = archive.events
    .filter((event) => (storiesOnly ? event.story : true))
    .filter((event) => (era === 'all' ? true : event.era === era))
    .slice()
    .sort((a, b) => (yearOf(a.date) ?? 0) - (yearOf(b.date) ?? 0))

  let lastYear: number | undefined

  return (
    <div className="h-full overflow-y-auto px-6 pt-24 pb-28 md:px-16">
      <div className="mx-auto max-w-4xl">
        {events.map((event) => {
          const year = yearOf(event.date)
          const showYear = year !== lastYear
          lastYear = year
          const artifact = archive.artifacts.find((item) => item.id === event.artifactIds[0])
          return (
            <article key={event.id} className="grid grid-cols-[88px_1fr] gap-6 py-8 md:grid-cols-[120px_1fr]">
              <div className="serif text-3xl text-[#5c564c]">{showYear ? year : ''}</div>
              <div className="border-l border-[#ddd4c4] pl-6">
                <h2 className="serif text-3xl">{event.title}</h2>
                <p className="mt-3 max-w-2xl leading-7 text-[#3f3a33]">{event.description}</p>
                {artifact ? (
                  <button className="mt-4 block w-40 overflow-hidden rounded-sm" onClick={() => onArtifact(artifact.id)}>
                    <ArtifactVisual artifact={artifact} className="h-auto w-full" fit="contain" />
                  </button>
                ) : null}
                <div className="mt-4 flex flex-wrap gap-2">
                  {event.personIds.map((id) => {
                    const person = archive.people.find((item) => item.id === id)
                    if (!person) return null
                    return (
                      <button
                        key={id}
                        className="rounded-full bg-white px-3 py-1 text-xs shadow-sm"
                        onClick={() => onPerson(person)}
                      >
                        {personName(person)}
                      </button>
                    )
                  })}
                </div>
              </div>
            </article>
          )
        })}
      </div>
    </div>
  )
}
