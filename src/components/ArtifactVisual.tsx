import { useEffect, useState } from 'react'
import type { Artifact } from '../types'

function rng(seed: number) {
  let value = seed % 2147483647
  if (value <= 0) value += 2147483646
  return () => {
    value = (value * 16807) % 2147483647
    return (value - 1) / 2147483646
  }
}

export function ArtifactVisual({
  artifact,
  className = '',
  fit = 'cover',
}: {
  artifact: Artifact
  className?: string
  fit?: 'cover' | 'contain'
}) {
  const [imageFailed, setImageFailed] = useState(false)

  useEffect(() => {
    setImageFailed(false)
  }, [artifact.id, artifact.imageUrl])

  if (artifact.imageUrl && !imageFailed) {
    return (
      <img
        src={artifact.imageUrl}
        alt={artifact.title}
        className={className}
        style={{
          objectFit: fit,
          background: fit === 'contain' ? '#111' : undefined,
        }}
        onError={() => setImageFailed(true)}
      />
    )
  }

  return <ProceduralVisual artifact={artifact} className={className} />
}

function ProceduralVisual({ artifact, className }: { artifact: Artifact; className: string }) {
  const random = rng(artifact.visual.seed)
  const paper = artifact.visual.kind === 'portrait' ? '#d7c19a' : artifact.visual.kind === 'newspaper' ? '#efe6d2' : '#ead9b8'
  const ink = '#3a2f24'

  return (
    <svg viewBox="0 0 240 300" className={className} role="img" aria-label={artifact.title}>
      <defs>
        <filter id={`age-${artifact.id}`}>
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" result="noise" />
          <feColorMatrix type="saturate" values="0" />
          <feBlend in="SourceGraphic" mode="multiply" />
        </filter>
      </defs>
      <rect width="240" height="300" fill={paper} />
      <rect x="0" y="0" width="240" height="300" fill="#000" opacity="0.03" filter={`url(#age-${artifact.id})`} />
      <rect x="10" y="10" width="220" height="280" fill="none" stroke="#c4ae86" strokeWidth="1" />
      <ellipse cx={30 + random() * 80} cy={40 + random() * 40} rx="42" ry="20" fill="#b08958" opacity="0.16" />
      <ellipse cx={170} cy={230} rx="36" ry="22" fill="#8d6a3e" opacity="0.12" />
      {artifact.visual.kind === 'map' ? <MapMarks /> : null}
      {artifact.visual.kind === 'portrait' ? <Portrait /> : null}
      {artifact.visual.kind === 'census' ? <CensusGrid /> : null}
      {artifact.visual.kind === 'newspaper' ? <NewspaperCols /> : null}
      {artifact.visual.kind === 'parish' || artifact.visual.kind === 'letter' || artifact.visual.kind === 'will' ? (
        <HandLines random={random} />
      ) : null}
      <text x="22" y="34" fill={ink} fontFamily="Fraunces, serif" fontSize="11">
        {artifact.visual.heading.slice(0, 30)}
      </text>
      {artifact.visual.lines.slice(0, 7).map((line, index) => (
        <text key={index} x="22" y={168 + index * 14} fill={ink} fontFamily="Fraunces, serif" fontSize="8.5" opacity="0.88">
          {line.slice(0, 40)}
        </text>
      ))}
    </svg>
  )
}

function HandLines({ random }: { random: () => number }) {
  return (
    <g fill="none" stroke="#4a3b2c" strokeWidth="1.1" opacity="0.55">
      {Array.from({ length: 7 }).map((_, i) => {
        const y = 58 + i * 14
        const wobble = 6 + random() * 10
        return <path key={i} d={`M24 ${y} C 70 ${y - wobble / 3}, 130 ${y + wobble / 4}, 210 ${y - 1}`} />
      })}
    </g>
  )
}

function MapMarks() {
  return (
    <g opacity="0.6" stroke="#5c4a32" fill="none">
      <path d="M30 90 C 70 70, 100 120, 150 88 S 200 110, 220 80" />
      <path d="M36 120 C 90 100, 130 140, 200 118" />
      <circle cx="78" cy="96" r="3" fill="#5c4a32" />
      <circle cx="150" cy="108" r="2.5" fill="#5c4a32" />
      <text x="70" y="150" fontSize="8" fill="#5c4a32" fontFamily="Fraunces, serif">
        10 miles
      </text>
    </g>
  )
}

function Portrait() {
  return (
    <g>
      <ellipse cx="120" cy="118" rx="46" ry="58" fill="#cbb48a" />
      <ellipse cx="120" cy="100" rx="28" ry="32" fill="#e6d3b0" />
      <path d="M78 178 C 90 138, 150 138, 162 178" fill="#8c7350" />
    </g>
  )
}

function CensusGrid() {
  return (
    <g stroke="#b9a27a" strokeWidth="0.6">
      {Array.from({ length: 6 }).map((_, i) => (
        <line key={`h${i}`} x1="20" x2="220" y1={52 + i * 16} y2={52 + i * 16} />
      ))}
      {Array.from({ length: 4 }).map((_, i) => (
        <line key={`v${i}`} y1="52" y2="148" x1={20 + i * 66} x2={20 + i * 66} />
      ))}
    </g>
  )
}

function NewspaperCols() {
  return (
    <g fill="#3b3126" opacity="0.12">
      <rect x="22" y="50" width="90" height="100" />
      <rect x="128" y="50" width="90" height="100" />
    </g>
  )
}
