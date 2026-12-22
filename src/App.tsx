import { useEffect, useMemo, useRef, useState } from 'react'
import type { Archive, ArtifactCategory, Person, ViewId } from './types'
import { personName } from './types'
import { buildDemoArchive } from './data/buildDemoArchive'
import { createBlankArchive } from './data/blankArchive'
import { FanChart } from './components/FanChart'
import { PersonDrawer } from './components/PersonDrawer'
import { ArtifactViewer, ArtifactsView } from './components/ArtifactsView'
import { TimelineView } from './components/TimelineView'
import { PlacesView } from './components/PlacesView'
import { SummaryView } from './components/SummaryView'
import { archiveFromJson, archiveToJson, exportGedcom, parseGedcom } from './lib/gedcom'
import { downloadText, readFile } from './lib/download'
import { searchArchive } from './lib/search'
import {
  clearStoredArchive,
  loadActiveTree,
  loadStoredArchive,
  saveActiveTree,
  saveStoredArchive,
  type TreeSlot,
} from './lib/storage'
import { uid } from './lib/ids'
import { maxKnownGeneration } from './lib/relationships'
import { hydrateFamilyArchive } from './lib/familyArchive'

const VIEWS: { id: ViewId; label: string }[] = [
  { id: 'tree', label: 'Tree' },
  { id: 'artifacts', label: 'Artifacts' },
  { id: 'timeline', label: 'Timeline' },
  { id: 'places', label: 'Places' },
  { id: 'summary', label: 'Summary' },
]

const DEPTHS = [5, 8, 12, 19]

export default function App() {
  const demo = useMemo(() => buildDemoArchive(), [])
  const [slot, setSlot] = useState<TreeSlot>(() => loadActiveTree())
  const [userArchive, setUserArchive] = useState<Archive>(() => loadStoredArchive() ?? createBlankArchive())
  const [demoArchive, setDemoArchive] = useState<Archive>(demo)
  const [hydrated, setHydrated] = useState(false)
  const archive = slot === 'demo' ? demoArchive : userArchive
  const setArchive = (next: Archive) => {
    if (slot === 'demo') setDemoArchive(next)
    else {
      setUserArchive(next)
      saveStoredArchive(next)
    }
  }

  const [view, setView] = useState<ViewId>('tree')
  const [rootId, setRootId] = useState(archive.rootPersonId)
  const [generations, setGenerations] = useState(8)
  const [treeZoom, setTreeZoom] = useState(1)
  const [person, setPerson] = useState<Person | null>(null)
  const [artifactId, setArtifactId] = useState<string | null>(null)
  const [searchOpen, setSearchOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [menuOpen, setMenuOpen] = useState(false)
  const [addOpen, setAddOpen] = useState(false)
  const [galleryMode, setGalleryMode] = useState<'gallery' | 'index'>('gallery')
  const [artifactQuery, setArtifactQuery] = useState('')
  const [category, setCategory] = useState<ArtifactCategory | 'all'>('all')
  const [storiesOnly, setStoriesOnly] = useState(true)
  const [era, setEra] = useState('all')
  const [yearFilter, setYearFilter] = useState('all')
  const fileRef = useRef<HTMLInputElement>(null)
  const jsonRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    let cancelled = false
    hydrateFamilyArchive()
      .then((loaded) => {
        if (cancelled) return
        if (loaded.userArchive) setUserArchive(loaded.userArchive)
        setSlot(loaded.slot)
        setHydrated(true)
      })
      .catch(() => {
        if (!cancelled) setHydrated(true)
      })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    setRootId(archive.rootPersonId)
    setPerson(null)
  }, [archive.id, archive.rootPersonId, slot])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setSearchOpen(true)
      }
      if (event.key === 'Escape') {
        setSearchOpen(false)
        setAddOpen(false)
        setMenuOpen(false)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const eras = [...new Set(archive.events.map((event) => event.era))]
  const hits = searchArchive(archive, query)
  const knownDepth = Math.max(5, maxKnownGeneration(archive, rootId))

  const switchSlot = (next: TreeSlot) => {
    setSlot(next)
    saveActiveTree(next)
    setMenuOpen(false)
  }

  const resetDemo = () => {
    setDemoArchive(buildDemoArchive())
    clearStoredArchive()
    setUserArchive(createBlankArchive())
    setSlot('demo')
    saveActiveTree('demo')
    setMenuOpen(false)
  }

  if (!hydrated) {
    return (
      <div className="paper-grain flex h-full w-full items-center justify-center">
        <p className="serif text-2xl italic text-[#5c564c]">Opening the archive…</p>
      </div>
    )
  }

  return (
    <div className="paper-grain relative h-full w-full overflow-hidden">
      {!artifactId ? (
      <header className="no-print pointer-events-none absolute inset-x-0 top-0 z-[1000] flex items-start justify-between p-5">
        <div className="pointer-events-auto relative">
          <button className="serif text-2xl italic" onClick={() => setMenuOpen((value) => !value)}>
            Family Tree <span className="text-base not-italic">▾</span>
          </button>
          {menuOpen ? (
            <div className="pill mt-2 w-64 rounded-2xl p-2 text-sm">
              <button className="block w-full rounded-xl px-3 py-2 text-left hover:bg-[#f4f1ea]" onClick={() => switchSlot('demo')}>
                Hartwell Demo
              </button>
              <button className="block w-full rounded-xl px-3 py-2 text-left hover:bg-[#f4f1ea]" onClick={() => switchSlot('user')}>
                My Family Archive
              </button>
              <button className="block w-full rounded-xl px-3 py-2 text-left hover:bg-[#f4f1ea]" onClick={() => fileRef.current?.click()}>
                Import GEDCOM
              </button>
              <button className="block w-full rounded-xl px-3 py-2 text-left hover:bg-[#f4f1ea]" onClick={() => jsonRef.current?.click()}>
                Import JSON
              </button>
              <button
                className="block w-full rounded-xl px-3 py-2 text-left hover:bg-[#f4f1ea]"
                onClick={() => downloadText('open-lineage.ged', exportGedcom(archive))}
              >
                Export GEDCOM
              </button>
              <button
                className="block w-full rounded-xl px-3 py-2 text-left hover:bg-[#f4f1ea]"
                onClick={() => downloadText('open-lineage.json', archiveToJson(archive), 'application/json')}
              >
                Export JSON
              </button>
              <button className="block w-full rounded-xl px-3 py-2 text-left hover:bg-[#f4f1ea]" onClick={resetDemo}>
                Reset to demo
              </button>
            </div>
          ) : null}
        </div>
        <div className="pointer-events-auto flex items-center gap-2">
          <button className="pill flex items-center gap-2 rounded-full px-4 py-2 text-sm" onClick={() => setSearchOpen(true)}>
            Search <span className="text-[#8a8378]">⌘K</span>
          </button>
          <button className="pill flex h-10 w-10 items-center justify-center rounded-full text-xl" onClick={() => setAddOpen(true)}>
            +
          </button>
        </div>
      </header>
      ) : null}

      <main className="h-full">
        {view === 'tree' ? (
          <FanChart
            archive={archive}
            rootId={rootId}
            generations={Math.min(generations, knownDepth)}
            selectedId={person?.id}
            onSelect={setPerson}
            zoom={treeZoom}
            onZoom={setTreeZoom}
          />
        ) : null}
        {view === 'artifacts' ? (
          <ArtifactsView
            archive={archive}
            mode={galleryMode}
            query={artifactQuery}
            category={category}
            onOpen={setArtifactId}
          />
        ) : null}
        {view === 'timeline' ? (
          <TimelineView
            archive={archive}
            storiesOnly={storiesOnly}
            era={era}
            onPerson={setPerson}
            onArtifact={setArtifactId}
          />
        ) : null}
        {view === 'places' ? <PlacesView archive={archive} yearFilter={yearFilter} onPerson={setPerson} /> : null}
        {view === 'summary' ? <SummaryView archive={archive} onArtifact={setArtifactId} /> : null}
      </main>

      {!artifactId ? (
      <nav className="no-print absolute inset-x-0 bottom-5 z-[1000] flex items-end justify-between px-5">
        <div className="pill flex rounded-full p-1 text-sm">
          {VIEWS.map((item) => (
            <button
              key={item.id}
              className={`rounded-full px-3 py-2 ${view === item.id ? 'bg-white font-semibold shadow-sm' : 'text-[#5c564c]'}`}
              onClick={() => {
                setView(item.id)
                setPerson(null)
              }}
            >
              {item.label}
            </button>
          ))}
        </div>
        <div className="pill flex items-center gap-2 rounded-full px-3 py-2 text-sm">
          {view === 'tree' ? (
            <>
              <select
                className="bg-transparent"
                value={generations}
                onChange={(event) => setGenerations(Number(event.target.value))}
              >
                {DEPTHS.map((depth) => (
                  <option key={depth} value={depth}>
                    {depth} generations
                  </option>
                ))}
              </select>
              <span className="text-[#8a8378]">Fan chart</span>
              <button onClick={() => setTreeZoom((value) => Math.max(0.55, value - 0.15))}>−</button>
              <span>{Math.round(treeZoom * 100)}%</span>
              <button onClick={() => setTreeZoom((value) => Math.min(4.2, value + 0.15))}>+</button>
              <button
                onClick={() => {
                  setRootId(archive.rootPersonId)
                  setTreeZoom(1)
                }}
              >
                Fit
              </button>
            </>
          ) : null}
          {view === 'artifacts' ? (
            <>
              <button className={galleryMode === 'gallery' ? 'font-semibold' : ''} onClick={() => setGalleryMode('gallery')}>
                Gallery
              </button>
              <button className={galleryMode === 'index' ? 'font-semibold' : ''} onClick={() => setGalleryMode('index')}>
                Index
              </button>
              <select className="bg-transparent" value={category} onChange={(event) => setCategory(event.target.value as typeof category)}>
                <option value="all">All categories</option>
                {['letter', 'census', 'map', 'certificate', 'will', 'photograph', 'newspaper', 'ledger', 'parish'].map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
              <input
                className="w-28 bg-transparent outline-none"
                placeholder="Filter"
                value={artifactQuery}
                onChange={(event) => setArtifactQuery(event.target.value)}
              />
            </>
          ) : null}
          {view === 'timeline' ? (
            <>
              <button className={storiesOnly ? 'font-semibold' : ''} onClick={() => setStoriesOnly(true)}>
                Stories
              </button>
              <button className={!storiesOnly ? 'font-semibold' : ''} onClick={() => setStoriesOnly(false)}>
                All events
              </button>
              <select className="bg-transparent" value={era} onChange={(event) => setEra(event.target.value)}>
                <option value="all">All eras</option>
                {eras.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </>
          ) : null}
          {view === 'places' ? (
            <select className="bg-transparent" value={yearFilter} onChange={(event) => setYearFilter(event.target.value)}>
              <option value="all">All years</option>
              <option value="1682">1682</option>
              <option value="1818">1818</option>
              <option value="1892">1892</option>
              <option value="1966">1966</option>
            </select>
          ) : null}
          {view === 'summary' ? <span>Family book</span> : null}
        </div>
      </nav>
      ) : null}

      {person ? (
        <PersonDrawer
          archive={archive}
          person={person}
          rootId={rootId}
          onClose={() => setPerson(null)}
          onSelectPerson={setPerson}
          onSelectArtifact={setArtifactId}
          onSetRoot={(id) => {
            setRootId(id)
            setView('tree')
          }}
        />
      ) : null}

      {artifactId ? (
        <ArtifactViewer
          artifacts={archive.artifacts}
          activeId={artifactId}
          onClose={() => setArtifactId(null)}
          onChange={setArtifactId}
        />
      ) : null}

      {searchOpen ? (
        <div className="fixed inset-0 z-30 bg-[#1c1915]/20 p-6" onClick={() => setSearchOpen(false)}>
          <div className="pill mx-auto mt-20 max-w-xl rounded-3xl p-4" onClick={(event) => event.stopPropagation()}>
            <input
              autoFocus
              className="w-full bg-transparent px-2 py-2 text-lg outline-none"
              placeholder="Search people, artifacts, events, places"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            <ul className="mt-2 max-h-80 overflow-y-auto">
              {hits.map((hit) => (
                <li key={`${hit.kind}-${hit.id}`}>
                  <button
                    className="block w-full rounded-xl px-3 py-2 text-left hover:bg-[#f4f1ea]"
                    onClick={() => {
                      setSearchOpen(false)
                      if (hit.kind === 'person') {
                        const found = archive.people.find((item) => item.id === hit.id)
                        if (found) setPerson(found)
                      } else if (hit.kind === 'artifact') {
                        setArtifactId(hit.id)
                        setView('artifacts')
                      } else if (hit.kind === 'event') {
                        setView('timeline')
                      } else {
                        setView('places')
                      }
                    }}
                  >
                    <div className="text-xs tracking-wide text-[#8a8378] uppercase">{hit.kind}</div>
                    <div className="serif text-lg">{hit.title}</div>
                    <div className="text-xs text-[#5c564c]">{hit.subtitle}</div>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      ) : null}

      {addOpen ? (
        <AddDialog
          archive={archive}
          onClose={() => setAddOpen(false)}
          onSave={(next) => {
            setArchive(next)
            setAddOpen(false)
          }}
        />
      ) : null}

      <input
        ref={fileRef}
        type="file"
        accept=".ged,text/plain"
        className="hidden"
        onChange={async (event) => {
          const file = event.target.files?.[0]
          if (!file) return
          const parsed = parseGedcom(await readFile(file))
          setUserArchive(parsed)
          saveStoredArchive(parsed)
          setSlot('user')
          saveActiveTree('user')
          event.target.value = ''
        }}
      />
      <input
        ref={jsonRef}
        type="file"
        accept="application/json,.json"
        className="hidden"
        onChange={async (event) => {
          const file = event.target.files?.[0]
          if (!file) return
          const parsed = archiveFromJson(await readFile(file))
          setUserArchive(parsed)
          saveStoredArchive(parsed)
          setSlot('user')
          saveActiveTree('user')
          event.target.value = ''
        }}
      />
    </div>
  )
}

function AddDialog({
  archive,
  onClose,
  onSave,
}: {
  archive: Archive
  onClose: () => void
  onSave: (archive: Archive) => void
}) {
  const [kind, setKind] = useState<'person' | 'artifact' | 'event'>('person')
  const [name, setName] = useState('')
  const [detail, setDetail] = useState('')

  return (
    <div className="fixed inset-0 z-30 bg-[#1c1915]/20 p-6" onClick={onClose}>
      <div className="pill mx-auto mt-24 max-w-md rounded-3xl p-5" onClick={(event) => event.stopPropagation()}>
        <h2 className="serif text-2xl">Add to the archive</h2>
        <div className="mt-3 flex gap-2 text-sm">
          {(['person', 'artifact', 'event'] as const).map((item) => (
            <button
              key={item}
              className={`rounded-full px-3 py-1 capitalize ${kind === item ? 'bg-[#1c1915] text-white' : 'bg-[#f4f1ea]'}`}
              onClick={() => setKind(item)}
            >
              {item}
            </button>
          ))}
        </div>
        <input
          className="mt-4 w-full rounded-xl border border-[#e0d8c8] px-3 py-2"
          placeholder={kind === 'person' ? 'Full name' : 'Title'}
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
        <textarea
          className="mt-3 w-full rounded-xl border border-[#e0d8c8] px-3 py-2"
          placeholder="Notes or description"
          value={detail}
          onChange={(event) => setDetail(event.target.value)}
        />
        <div className="mt-4 flex justify-end gap-2">
          <button className="px-3 py-2 text-sm" onClick={onClose}>
            Cancel
          </button>
          <button
            className="rounded-full bg-[#1c1915] px-4 py-2 text-sm text-white"
            onClick={() => {
              if (!name.trim()) return
              if (kind === 'person') {
                const [givenName, ...rest] = name.trim().split(/\s+/)
                const person: Person = {
                  id: uid('p'),
                  givenName,
                  surname: rest.join(' ') || 'Unknown',
                  sex: 'U',
                  bio: detail || `${name} was added to this archive.`,
                  spouseIds: [],
                  artifactIds: [],
                }
                onSave({ ...archive, people: [...archive.people, person] })
              } else if (kind === 'artifact') {
                onSave({
                  ...archive,
                  artifacts: [
                    ...archive.artifacts,
                    {
                      id: uid('a'),
                      title: name,
                      category: 'letter',
                      description: detail,
                      personIds: [],
                      visual: { kind: 'letter', seed: Date.now() % 1000, heading: name, lines: [detail || name] },
                      parsedText: {
                        originalLang: 'en',
                        original: detail || name,
                        english: detail || name,
                        french: detail || name,
                        chinese: detail || name,
                      },
                    },
                  ],
                })
              } else {
                onSave({
                  ...archive,
                  events: [
                    ...archive.events,
                    {
                      id: uid('e'),
                      title: name,
                      date: String(new Date().getFullYear()),
                      description: detail,
                      personIds: [],
                      artifactIds: [],
                      kind: 'other',
                      story: true,
                      era: 'Living memory',
                    },
                  ],
                })
              }
            }}
          >
            Save
          </button>
        </div>
        <p className="mt-3 text-xs text-[#8a8378]">
          Adding to {archive.title}. Current root: {personName(archive.people.find((item) => item.id === archive.rootPersonId) ?? archive.people[0])}
        </p>
      </div>
    </div>
  )
}
