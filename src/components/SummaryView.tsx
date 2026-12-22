import { useEffect, useRef, useState } from 'react'
import type { Archive } from '../types'
import { archiveToJson } from '../lib/gedcom'
import { downloadText } from '../lib/download'
import { ArtifactVisual } from './ArtifactVisual'

export function SummaryView({
  archive,
  onArtifact,
}: {
  archive: Archive
  onArtifact: (id: string) => void
}) {
  const scroller = useRef<HTMLDivElement>(null)
  const [progress, setProgress] = useState(0)
  const [menu, setMenu] = useState(false)

  useEffect(() => {
    const node = scroller.current
    if (!node) return
    const onScroll = () => {
      const max = node.scrollHeight - node.clientHeight
      setProgress(max > 0 ? node.scrollTop / max : 0)
    }
    node.addEventListener('scroll', onScroll)
    return () => node.removeEventListener('scroll', onScroll)
  }, [])

  const markdown = archive.chapters
    .map((chapter) => `# ${chapter.title}\n\n${chapter.paragraphs.join('\n\n')}`)
    .join('\n\n')

  return (
    <div className="relative h-full">
      <div className="no-print absolute top-28 left-4 hidden h-[50vh] w-px bg-[#e0d8c8] md:block">
        <div className="w-px bg-[#1c1915]" style={{ height: `${progress * 100}%` }} />
      </div>
      <div ref={scroller} className="print-book h-full overflow-y-auto px-6 pt-24 pb-32">
        <div className="mx-auto max-w-2xl">
          <h1 className="serif text-center text-5xl md:text-6xl">{archive.title}</h1>
          <p className="mt-4 text-center text-[#5c564c]">{archive.subtitle}</p>
          {archive.chapters.map((chapter) => {
            const illustration = archive.artifacts.find((item) => item.id === chapter.illustrationArtifactId)
            return (
              <section key={chapter.id} className="mt-16">
                <div className="text-center text-sm text-[#7f93a8] italic">{chapter.kicker}</div>
                <h2 className="serif mt-2 text-center text-4xl">{chapter.title}</h2>
                {chapter.paragraphs.map((paragraph, index) => (
                  <p key={index} className="serif mt-5 text-lg leading-8">
                    {renderCitations(paragraph, chapter.citations, onArtifact)}
                  </p>
                ))}
                {illustration ? (
                  <button className="mx-auto mt-8 block w-56" onClick={() => onArtifact(illustration.id)}>
                    <ArtifactVisual artifact={illustration} className="h-auto w-full shadow-md" fit="contain" />
                    <div className="mt-2 text-center text-sm text-[#5c564c] italic">{illustration.title}</div>
                  </button>
                ) : null}
                {chapter.mapPlaceIds?.length ? (
                  <ol className="mt-6 list-decimal pl-6 text-sm text-[#5c564c]">
                    {chapter.mapPlaceIds.map((id) => {
                      const place = archive.places.find((item) => item.id === id)
                      return <li key={id}>{place ? `${place.name}, ${place.country}` : id}</li>
                    })}
                  </ol>
                ) : null}
                <ol className="mt-6 space-y-1 text-xs text-[#5c564c]">
                  {chapter.citations.map((citation) => (
                    <li key={citation.n}>
                      {citation.n}. {citation.note}
                    </li>
                  ))}
                </ol>
              </section>
            )
          })}
        </div>
      </div>
      <div className="no-print absolute right-6 bottom-24">
        <button className="pill rounded-full px-4 py-2 text-sm" onClick={() => setMenu((value) => !value)}>
          Download
        </button>
        {menu ? (
          <div className="pill absolute right-0 bottom-12 w-44 rounded-2xl p-2 text-sm">
            <button className="block w-full rounded-xl px-3 py-2 text-left hover:bg-[#f4f1ea]" onClick={() => window.print()}>
              Print / PDF
            </button>
            <button
              className="block w-full rounded-xl px-3 py-2 text-left hover:bg-[#f4f1ea]"
              onClick={() => downloadText('open-lineage-book.md', markdown, 'text/markdown')}
            >
              Markdown
            </button>
            <button
              className="block w-full rounded-xl px-3 py-2 text-left hover:bg-[#f4f1ea]"
              onClick={() => downloadText('open-lineage-archive.json', archiveToJson(archive), 'application/json')}
            >
              JSON archive
            </button>
          </div>
        ) : null}
      </div>
    </div>
  )
}

function renderCitations(
  paragraph: string,
  citations: { n: number; artifactId?: string }[],
  onArtifact: (id: string) => void,
) {
  const parts = paragraph.split(/([¹²³⁴⁵⁶⁷⁸⁹]+)/)
  return parts.map((part, index) => {
    const n = superscriptToNumber(part)
    const citation = citations.find((item) => item.n === n)
    if (n && citation?.artifactId) {
      return (
        <button
          key={index}
          className="align-super text-xs text-[#7f93a8]"
          onClick={() => onArtifact(citation.artifactId!)}
        >
          {n}
        </button>
      )
    }
    return <span key={index}>{part}</span>
  })
}

function superscriptToNumber(value: string): number | undefined {
  const map: Record<string, number> = {
    '¹': 1,
    '²': 2,
    '³': 3,
    '⁴': 4,
    '⁵': 5,
    '⁶': 6,
    '⁷': 7,
    '⁸': 8,
    '⁹': 9,
  }
  return map[value]
}
