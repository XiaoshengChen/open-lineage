import { useEffect, useMemo, useRef, useState } from 'react'
import type { Archive, Artifact, ArtifactCategory } from '../types'
import { ArtifactVisual } from './ArtifactVisual'

export function ArtifactsView({
  archive,
  mode,
  query,
  category,
  onOpen,
}: {
  archive: Archive
  mode: 'gallery' | 'index'
  query: string
  category: ArtifactCategory | 'all'
  onOpen: (id: string) => void
}) {
  const items = useMemo(() => {
    return archive.artifacts.filter((artifact) => {
      const matchesCategory = category === 'all' || artifact.category === category
      const hay = `${artifact.title} ${artifact.description}`.toLowerCase()
      return matchesCategory && hay.includes(query.toLowerCase())
    })
  }, [archive.artifacts, category, query])

  if (mode === 'index') {
    return (
      <div className="h-full overflow-y-auto px-8 pt-24 pb-28">
        <table className="w-full text-left text-sm">
          <thead className="text-xs tracking-wide text-[#5c564c] uppercase">
            <tr>
              <th className="py-2">Title</th>
              <th>Date</th>
              <th>Category</th>
              <th>Place</th>
            </tr>
          </thead>
          <tbody>
            {items.map((artifact) => {
              const place = archive.places.find((item) => item.id === artifact.placeId)
              return (
                <tr
                  key={artifact.id}
                  className="cursor-pointer border-t border-[#e6dfd2] hover:bg-white/50"
                  onClick={() => onOpen(artifact.id)}
                >
                  <td className="serif py-3 text-lg">{artifact.title}</td>
                  <td>{artifact.date ?? '—'}</td>
                  <td className="capitalize">{artifact.category}</td>
                  <td>{place?.name ?? '—'}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    )
  }

  return (
    <div className="h-full overflow-y-auto px-8 pt-24 pb-28">
      <div className="columns-2 gap-6 md:columns-3 lg:columns-4">
        {items.map((artifact, index) => (
          <button
            key={artifact.id}
            className="mb-6 block w-full break-inside-avoid text-left"
            onClick={() => onOpen(artifact.id)}
          >
            <div
              className="overflow-hidden rounded-sm shadow-[0_10px_24px_rgba(50,40,20,0.08)]"
              style={{ transform: `rotate(${index % 2 === 0 ? -0.6 : 0.5}deg)` }}
            >
              <ArtifactVisual artifact={artifact} className="h-auto w-full" fit="contain" />
            </div>
            <div className="serif mt-2 text-base">{artifact.title}</div>
            <div className="text-xs text-[#5c564c]">{artifact.date}</div>
          </button>
        ))}
      </div>
    </div>
  )
}

export function ArtifactViewer({
  artifacts,
  activeId,
  onClose,
  onChange,
}: {
  artifacts: Artifact[]
  activeId: string
  onClose: () => void
  onChange: (id: string) => void
}) {
  const index = Math.max(0, artifacts.findIndex((item) => item.id === activeId))
  const artifact = artifacts[index]
  const [zoom, setZoom] = useState(1)
  const [info, setInfo] = useState(true)
  const [parsed, setParsed] = useState(false)
  const [lang, setLang] = useState<'original' | 'english' | 'french' | 'chinese'>('english')
  const viewerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    viewerRef.current?.focus()
  }, [activeId])

  if (!artifact) return null

  const go = (delta: number) => {
    const next = artifacts[(index + delta + artifacts.length) % artifacts.length]
    onChange(next.id)
    setZoom(1)
  }

  const text =
    lang === 'original'
      ? artifact.parsedText.original
      : lang === 'french'
        ? artifact.parsedText.french
        : lang === 'chinese'
          ? artifact.parsedText.chinese
          : artifact.parsedText.english

  return (
    <div
      className="fixed inset-0 z-[1200] flex bg-[#111] text-[#f4f1ea]"
      tabIndex={0}
      ref={viewerRef}
      onKeyDown={(event) => {
        if (event.key === 'Escape') onClose()
        if (event.key === 'ArrowRight') go(1)
        if (event.key === 'ArrowLeft') go(-1)
      }}
    >
      <div className="relative flex min-w-0 flex-1 flex-col">
        <div className="flex items-center justify-between px-6 py-4 text-sm tracking-wide">
          <div>
            {String(index + 1).padStart(3, '0')} / {String(artifacts.length).padStart(3, '0')}
          </div>
          <div className="flex gap-2">
            <button className="rounded-full bg-white/10 px-3 py-1" onClick={() => setParsed((value) => !value)}>
              Parsed text
            </button>
            <button className="rounded-full bg-white/10 px-3 py-1" onClick={() => setInfo((value) => !value)}>
              i
            </button>
            <button className="rounded-full bg-white/10 px-3 py-1" onClick={onClose}>
              ×
            </button>
          </div>
        </div>
        <div className="relative flex flex-1 items-center justify-center overflow-hidden">
          <button className="absolute left-4 text-3xl text-white/70" onClick={() => go(-1)}>
            ‹
          </button>
          <div style={{ transform: `scale(${zoom})` }} className="transition-transform">
            <ArtifactVisual artifact={artifact} className="max-h-[70vh] max-w-[min(70vw,720px)] w-auto shadow-2xl" fit="contain" />
          </div>
          <button className="absolute right-4 text-3xl text-white/70" onClick={() => go(1)}>
            ›
          </button>
        </div>
        <div className="flex items-center justify-center gap-3 pb-6 text-sm">
          <div className="serif text-xl">{artifact.title}</div>
          <button className="rounded-full bg-white/10 px-2" onClick={() => setZoom((z) => Math.max(0.6, z - 0.1))}>
            −
          </button>
          <span>{Math.round(zoom * 100)}%</span>
          <button className="rounded-full bg-white/10 px-2" onClick={() => setZoom((z) => Math.min(2.4, z + 0.1))}>
            +
          </button>
        </div>
      </div>
      {info || parsed ? (
        <aside className="w-full max-w-md overflow-y-auto border-l border-white/10 bg-[#171717] p-6">
          {parsed ? (
            <div>
              <div className="mb-4 flex items-center justify-between">
                <h2 className="serif text-2xl">Parsed text</h2>
                <select
                  className="rounded bg-white/10 px-2 py-1 text-sm"
                  value={lang}
                  onChange={(event) => setLang(event.target.value as typeof lang)}
                >
                  <option value="original">Original ({artifact.parsedText.originalLang})</option>
                  <option value="english">English</option>
                  <option value="french">French</option>
                  <option value="chinese">Chinese</option>
                </select>
              </div>
              <p className="serif text-lg leading-8 whitespace-pre-wrap">{text}</p>
            </div>
          ) : (
            <div>
              <div className="text-xs tracking-wide text-white/50 uppercase">{artifact.date}</div>
              <h2 className="serif mt-2 text-3xl">{artifact.title}</h2>
              <p className="mt-4 leading-7 text-white/80">{artifact.description}</p>
              <button className="mt-6 text-sm underline" onClick={() => setParsed(true)}>
                Open parsed text
              </button>
            </div>
          )}
        </aside>
      ) : null}
    </div>
  )
}
