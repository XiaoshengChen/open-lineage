import { useMemo, useState } from 'react'
import type { Archive, Person } from '../types'
import { lifespan, personName } from '../types'
import {
  childrenOf,
  describePath,
  findPedigreePaths,
  parentsOf,
  pathSummary,
  peopleById,
  relationshipLabel,
} from '../lib/relationships'
import { ArtifactVisual } from './ArtifactVisual'

type Tab = 'story' | 'family' | 'sources' | 'notes'

export function PersonDrawer({
  archive,
  person,
  rootId,
  onClose,
  onSelectPerson,
  onSelectArtifact,
  onSetRoot,
}: {
  archive: Archive
  person: Person
  rootId: string
  onClose: () => void
  onSelectPerson: (person: Person) => void
  onSelectArtifact: (id: string) => void
  onSetRoot: (id: string) => void
}) {
  const [tab, setTab] = useState<Tab>('story')
  const index = useMemo(() => peopleById(archive), [archive])
  const events = archive.events.filter((event) => event.personIds.includes(person.id))
  const artifacts = archive.artifacts.filter(
    (artifact) => person.artifactIds.includes(artifact.id) || artifact.personIds.includes(person.id),
  )
  const paths = findPedigreePaths(archive, person.id, rootId)
  const places = archive.places

  return (
    <aside className="drawer-shadow absolute top-0 right-0 z-[1100] flex h-full w-full max-w-[420px] flex-col bg-[#fffdf8]">
      <div className="flex items-start justify-between px-6 pt-6 pb-3">
        <div className="flex gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#efe8da] serif text-lg">
            {person.givenName.slice(0, 1)}
            {person.surname.slice(0, 1)}
          </div>
          <div>
            <h2 className="serif text-2xl leading-tight">{personName(person)}</h2>
            <p className="mt-1 text-sm text-[#5c564c]">
              {relationshipLabel(archive, person.id, rootId)}
              {lifespan(person) ? ` · ${lifespan(person)}` : ''}
            </p>
          </div>
        </div>
        <button className="rounded-full px-2 py-1 text-lg text-[#5c564c]" onClick={onClose} aria-label="Close">
          ×
        </button>
      </div>
      <div className="flex gap-2 px-6 pb-3">
        <button
          className="rounded-full bg-[#1c1915] px-3 py-1.5 text-xs text-white"
          onClick={() => onSetRoot(person.id)}
        >
          Show in tree
        </button>
      </div>
      <div className="mx-6 mb-3 flex rounded-full bg-[#f4f1ea] p-1 text-sm">
        {(['story', 'family', 'sources', 'notes'] as Tab[]).map((item) => (
          <button
            key={item}
            className={`flex-1 rounded-full px-2 py-1 capitalize ${tab === item ? 'bg-white shadow-sm' : 'text-[#5c564c]'}`}
            onClick={() => setTab(item)}
          >
            {item}
          </button>
        ))}
      </div>
      <div className="flex-1 overflow-y-auto px-6 pb-10">
        {tab === 'story' ? (
          <div className="space-y-5">
            <div className="inline-flex rounded-full bg-[#f4f1ea] px-3 py-1 text-xs">
              {pathSummary(archive, person.id, rootId)}
            </div>
            {paths.length > 1 ? (
              <ul className="space-y-1 text-xs text-[#5c564c]">
                {paths.map((path, i) => (
                  <li key={i}>
                    Path {i + 1}: {describePath(archive, path)}
                  </li>
                ))}
              </ul>
            ) : null}
            <p className="serif text-[17px] leading-7">{person.bio}</p>
            {artifacts.length ? (
              <div>
                <h3 className="mb-2 text-xs tracking-wide text-[#5c564c] uppercase">Artifacts</h3>
                <div className="flex gap-3 overflow-x-auto pb-2">
                  {artifacts.map((artifact) => (
                    <button
                      key={artifact.id}
                      className="w-24 shrink-0 overflow-hidden rounded-md border border-[#e6dfd2]"
                      onClick={() => onSelectArtifact(artifact.id)}
                    >
                      <ArtifactVisual artifact={artifact} className="h-28 w-full object-cover" />
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
            <div>
              <h3 className="mb-3 text-xs tracking-wide text-[#5c564c] uppercase">Life events</h3>
              <ol className="space-y-4 border-l border-[#e0d8c8] pl-4">
                {events.map((event) => {
                  const place = places.find((item) => item.id === event.placeId)
                  return (
                    <li key={event.id}>
                      <div className="text-xs text-[#5c564c]">
                        {event.date}
                        {place ? ` · ${place.name}` : ''}
                      </div>
                      <div className="serif text-lg">{event.title}</div>
                      <p className="text-sm leading-6 text-[#3f3a33]">{event.description}</p>
                    </li>
                  )
                })}
                {!events.length ? <li className="text-sm text-[#5c564c]">No recorded events yet.</li> : null}
              </ol>
            </div>
          </div>
        ) : null}
        {tab === 'family' ? (
          <div className="space-y-4 text-sm">
            <FamilyGroup
              label="Parents"
              people={parentsOf(archive, person)}
              onSelect={onSelectPerson}
            />
            <FamilyGroup
              label="Spouses"
              people={person.spouseIds.map((id) => index.get(id)).filter((item): item is Person => Boolean(item))}
              onSelect={onSelectPerson}
            />
            <FamilyGroup label="Children" people={childrenOf(archive, person.id)} onSelect={onSelectPerson} />
          </div>
        ) : null}
        {tab === 'sources' ? (
          <ul className="space-y-3">
            {artifacts.map((artifact) => (
              <li key={artifact.id}>
                <button className="text-left" onClick={() => onSelectArtifact(artifact.id)}>
                  <div className="serif text-lg">{artifact.title}</div>
                  <div className="text-xs text-[#5c564c]">{artifact.date}</div>
                </button>
              </li>
            ))}
            {!artifacts.length ? <li className="text-sm text-[#5c564c]">No sources linked.</li> : null}
          </ul>
        ) : null}
        {tab === 'notes' ? (
          <p className="serif leading-7">{person.notes || 'No private notes on this person yet.'}</p>
        ) : null}
      </div>
    </aside>
  )
}

function FamilyGroup({
  label,
  people,
  onSelect,
}: {
  label: string
  people: Person[]
  onSelect: (person: Person) => void
}) {
  return (
    <div>
      <h3 className="mb-2 text-xs tracking-wide text-[#5c564c] uppercase">{label}</h3>
      {people.length ? (
        <ul className="space-y-1">
          {people.map((person) => (
            <li key={person.id}>
              <button className="serif text-lg" onClick={() => onSelect(person)}>
                {personName(person)}
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-[#5c564c]">None recorded</p>
      )}
    </div>
  )
}
