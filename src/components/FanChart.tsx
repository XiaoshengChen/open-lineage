import { useMemo, useRef, useState } from 'react'
import type { Archive, Person } from '../types'
import { personName } from '../types'
import { ancestorDepth } from '../lib/relationships'

const BRANCH_FILL: Record<string, string> = {
  root: '#efe8da',
  paternalA: '#c9d7bc',
  paternalB: '#c5d0dc',
  maternalA: '#e0c4be',
  maternalB: '#e2d3b0',
}

const BRANCH_STROKE: Record<string, string> = {
  root: '#cbbfa8',
  paternalA: '#7f9a70',
  paternalB: '#7f93a8',
  maternalA: '#b88880',
  maternalB: '#b59a62',
}

type Props = {
  archive: Archive
  rootId: string
  generations: number
  selectedId?: string
  onSelect: (person: Person) => void
  zoom: number
  onZoom: (zoom: number) => void
}

export function FanChart({ archive, rootId, generations, selectedId, onSelect, zoom, onZoom }: Props) {
  const [pan, setPan] = useState({ x: 0, y: 0 })
  const drag = useRef<{ x: number; y: number; tx: number; ty: number } | null>(null)
  const [hover, setHover] = useState<{ name: string; x: number; y: number } | null>(null)

  const people = useMemo(() => new Map(archive.people.map((person) => [person.id, person])), [archive])
  const placed = useMemo(
    () => ancestorDepth(archive, rootId, generations),
    [archive, rootId, generations],
  )

  const ring = Math.max(26, Math.min(58, 470 / Math.max(generations, 1)))
  const rootR = 46

  const sectors = useMemo(() => {
    const items: {
      person: Person
      generation: number
      slot: number
      branch: string
      d: string
      labelPath: string
      showLabel: boolean
      fontSize: number
    }[] = []

    for (const [id, info] of placed) {
      if (info.generation === 0 || info.generation > generations) continue
      const person = people.get(id)
      if (!person) continue
      const slots = 2 ** info.generation
      const sweep = Math.PI / slots
      const start = Math.PI - info.slot * sweep
      const end = start - sweep
      const inner = rootR + 8 + (info.generation - 1) * ring
      const outer = inner + ring - 2
      const radius = (inner + outer) / 2
      const arcLen = sweep * radius
      items.push({
        person,
        generation: info.generation,
        slot: info.slot,
        branch: info.branch,
        d: arcPath(0, 0, inner, outer, start, end),
        labelPath: labelArc(0, 0, radius, start, end),
        showLabel: arcLen * zoom > 42,
        fontSize: Math.max(7, Math.min(11, arcLen / 8)),
      })
    }
    return items
  }, [placed, people, generations, ring, zoom])

  const root = people.get(rootId)

  return (
    <div className="relative h-full w-full overflow-hidden">
      <svg
        className="h-full w-full cursor-grab active:cursor-grabbing"
        viewBox="-620 -560 1240 760"
        onWheel={(event) => {
          event.preventDefault()
          onZoom(Math.min(4.2, Math.max(0.55, zoom * (event.deltaY > 0 ? 0.92 : 1.08))))
        }}
        onPointerDown={(event) => {
          drag.current = { x: event.clientX, y: event.clientY, tx: pan.x, ty: pan.y }
        }}
        onPointerMove={(event) => {
          if (!drag.current) return
          setPan({
            x: drag.current.tx + (event.clientX - drag.current.x),
            y: drag.current.ty + (event.clientY - drag.current.y),
          })
        }}
        onPointerUp={() => {
          drag.current = null
        }}
      >
        <g transform={`translate(${pan.x} ${pan.y + 70}) scale(${zoom})`}>
          {sectors.map((sector) => {
            const selected = selectedId === sector.person.id
            const labelId = `lbl-${sector.person.id}-${sector.generation}-${sector.slot}`
            return (
              <g
                key={`${sector.person.id}-${sector.slot}`}
                className="cursor-pointer"
                onClick={(event) => {
                  event.stopPropagation()
                  onSelect(sector.person)
                }}
                onPointerEnter={(event) =>
                  setHover({ name: personName(sector.person), x: event.clientX, y: event.clientY })
                }
                onPointerLeave={() => setHover(null)}
              >
                <path
                  d={sector.d}
                  fill={BRANCH_FILL[sector.branch] ?? BRANCH_FILL.paternalA}
                  stroke={selected ? '#1c1915' : BRANCH_STROKE[sector.branch]}
                  strokeWidth={selected ? 1.8 : 0.7}
                />
                <path id={labelId} d={sector.labelPath} fill="none" />
                {sector.showLabel ? (
                  <text fill="#2a261f" fontSize={sector.fontSize} fontFamily="Fraunces, serif">
                    <textPath href={`#${labelId}`} startOffset="50%" textAnchor="middle">
                      {personName(sector.person)}
                    </textPath>
                  </text>
                ) : null}
              </g>
            )
          })}
          {root ? (
            <g className="cursor-pointer" onClick={() => onSelect(root)}>
              <circle r={rootR} fill="#fffdf8" stroke="#1c1915" strokeWidth="1.2" />
              <text textAnchor="middle" y="-4" fontFamily="Fraunces, serif" fontSize="14" fill="#1c1915" pointerEvents="none">
                {root.givenName}
              </text>
              <text textAnchor="middle" y="14" fontFamily="Fraunces, serif" fontSize="14" fill="#1c1915" pointerEvents="none">
                {root.surname}
              </text>
            </g>
          ) : null}
        </g>
      </svg>
      {hover ? (
        <div
          className="pointer-events-none fixed z-30 rounded-full bg-[#1c1915] px-3 py-1 text-xs text-white"
          style={{ left: hover.x + 12, top: hover.y + 12 }}
        >
          {hover.name}
        </div>
      ) : null}
    </div>
  )
}

function polar(cx: number, cy: number, r: number, angle: number) {
  return { x: cx + r * Math.cos(angle), y: cy - r * Math.sin(angle) }
}

function arcPath(cx: number, cy: number, inner: number, outer: number, start: number, end: number) {
  const large = Math.abs(start - end) > Math.PI ? 1 : 0
  const o1 = polar(cx, cy, outer, start)
  const o2 = polar(cx, cy, outer, end)
  const i1 = polar(cx, cy, inner, end)
  const i2 = polar(cx, cy, inner, start)
  return [
    `M ${o1.x} ${o1.y}`,
    `A ${outer} ${outer} 0 ${large} 1 ${o2.x} ${o2.y}`,
    `L ${i1.x} ${i1.y}`,
    `A ${inner} ${inner} 0 ${large} 0 ${i2.x} ${i2.y}`,
    'Z',
  ].join(' ')
}

function labelArc(cx: number, cy: number, r: number, start: number, end: number) {
  const a = polar(cx, cy, r, start)
  const b = polar(cx, cy, r, end)
  return `M ${a.x} ${a.y} A ${r} ${r} 0 0 1 ${b.x} ${b.y}`
}
