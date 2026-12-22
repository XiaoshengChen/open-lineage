import { useEffect, useMemo, useRef, useState } from 'react'
import L from 'leaflet'
import type { Archive, Person } from '../types'
import { personName, yearOf } from '../types'

type Cluster = {
  id: string
  lat: number
  lng: number
  count: number
  placeIds: string[]
}

export function PlacesView({
  archive,
  yearFilter,
  onPerson,
}: {
  archive: Archive
  yearFilter: string
  onPerson: (person: Person) => void
}) {
  const mapEl = useRef<HTMLDivElement>(null)
  const mapRef = useRef<L.Map | null>(null)
  const layerRef = useRef<L.LayerGroup | null>(null)
  const [selectedPlaceId, setSelectedPlaceId] = useState<string | null>(null)
  const [filter, setFilter] = useState('')
  const [zoom, setZoom] = useState(3)

  const placeStats = useMemo(() => {
    return archive.places.map((place) => {
      const events = archive.events.filter((event) => event.placeId === place.id)
      const peopleIds = new Set<string>()
      archive.people.forEach((person) => {
        if (person.birthPlaceId === place.id || person.deathPlaceId === place.id) peopleIds.add(person.id)
      })
      events.forEach((event) => event.personIds.forEach((id) => peopleIds.add(id)))
      const years = [
        ...events.map((event) => yearOf(event.date)).filter((value): value is number => Boolean(value)),
        ...archive.people
          .filter((person) => person.birthPlaceId === place.id)
          .map((person) => yearOf(person.birthDate))
          .filter((value): value is number => Boolean(value)),
      ]
      return {
        place,
        events,
        peopleIds: [...peopleIds],
        minYear: years.length ? Math.min(...years) : undefined,
        maxYear: years.length ? Math.max(...years) : undefined,
      }
    })
  }, [archive])

  const visible = placeStats.filter((item) => {
    if (yearFilter === 'all') return item.peopleIds.length + item.events.length > 0
    const year = Number(yearFilter)
    return (item.minYear ?? 0) <= year && (item.maxYear ?? 9999) >= year
  })

  useEffect(() => {
    if (!mapEl.current || mapRef.current) return
    const map = L.map(mapEl.current, { zoomControl: false, attributionControl: true }).setView([42, -40], 3)
    map.getContainer().style.background = '#d5e2e6'
    fetch('./world-110m.geojson')
      .then((response) => response.json())
      .then((world: GeoJSON.GeoJsonObject) => {
        L.geoJSON(world, {
          style: {
            color: '#c5d0c8',
            weight: 0.6,
            fillColor: '#f6f3ec',
            fillOpacity: 1,
          },
        }).addTo(map)
      })
      .catch(() => {
        map.getContainer().style.background = '#d5e2e6'
      })
    map.attributionControl.addAttribution('Natural Earth')
    const layer = L.layerGroup().addTo(map)
    mapRef.current = map
    layerRef.current = layer
    map.on('zoomend', () => setZoom(map.getZoom()))
    return () => {
      map.remove()
      mapRef.current = null
    }
  }, [])

  useEffect(() => {
    const map = mapRef.current
    const layer = layerRef.current
    if (!map || !layer) return
    layer.clearLayers()
    const clusters = clusterPlaces(
      visible.map((item) => ({
        id: item.place.id,
        lat: item.place.lat,
        lng: item.place.lng,
        count: Math.max(1, item.peopleIds.length),
      })),
      zoom,
    )
    for (const cluster of clusters) {
      const clustered = cluster.placeIds.length > 1
      const size = clustered ? 28 + Math.min(16, cluster.count / 6) : 16
      const label = clustered
        ? String(cluster.count)
        : archive.places.find((place) => place.id === cluster.placeIds[0])?.name ?? ''
      const marker = L.marker([cluster.lat, cluster.lng], {
        icon: L.divIcon({
          className: 'ol-marker',
          html: clustered
            ? `<div class="ol-cluster" style="width:${size}px;height:${size}px">${cluster.count}</div>`
            : `<div class="ol-pin"></div><div class="ol-pin-label">${label}</div>`,
          iconSize: clustered ? [size, size] : [16, 16],
          iconAnchor: clustered ? [size / 2, size / 2] : [8, 8],
        }),
      })
      marker.on('click', () => {
        if (clustered) {
          map.setView([cluster.lat, cluster.lng], Math.min(zoom + 2, 8))
        } else {
          setSelectedPlaceId(cluster.placeIds[0])
        }
      })
      marker.addTo(layer)
    }
  }, [visible, zoom, archive.places])

  const selected = placeStats.find((item) => item.place.id === selectedPlaceId)
  const selectedPeople = (selected?.peopleIds ?? [])
    .map((id) => archive.people.find((person) => person.id === id))
    .filter((person): person is Person => Boolean(person))
    .filter((person) => personName(person).toLowerCase().includes(filter.toLowerCase()) || person.bio.toLowerCase().includes(filter.toLowerCase()))

  return (
    <div className="relative h-full">
      <div ref={mapEl} className="h-full w-full" />
      {selected ? (
        <aside className="drawer-shadow absolute top-0 right-0 z-[1100] flex h-full w-full max-w-[400px] flex-col bg-[#fffdf8] p-6">
          <div className="flex items-start justify-between">
            <div>
              <h2 className="serif text-3xl">{selected.place.name}</h2>
              <p className="mt-1 text-sm text-[#5c564c]">
                {[selected.place.region, selected.place.country].filter(Boolean).join(', ')}
                {selected.minYear ? ` · ${selected.minYear} – ${selected.maxYear}` : ''}
              </p>
              <p className="text-sm text-[#5c564c]">
                {selected.peopleIds.length} people · {selected.events.length} events
              </p>
            </div>
            <button onClick={() => setSelectedPlaceId(null)}>×</button>
          </div>
          <input
            className="mt-4 rounded-full border border-[#e0d8c8] bg-white px-4 py-2 text-sm"
            placeholder="Filter by name, year or event"
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
          />
          <div className="mt-4 flex-1 space-y-4 overflow-y-auto">
            {selectedPeople.map((person) => (
              <button key={person.id} className="block w-full text-left" onClick={() => onPerson(person)}>
                <div className="serif text-lg">{personName(person)}</div>
                {selected.events
                  .filter((event) => event.personIds.includes(person.id))
                  .map((event) => (
                    <div key={event.id} className="text-sm text-[#5c564c]">
                      {event.date} · {event.title}
                    </div>
                  ))}
              </button>
            ))}
          </div>
        </aside>
      ) : null}
    </div>
  )
}

function clusterPlaces(
  points: { id: string; lat: number; lng: number; count: number }[],
  zoom: number,
): Cluster[] {
  if (zoom >= 6) {
    return points.map((point) => ({
      id: point.id,
      lat: point.lat,
      lng: point.lng,
      count: point.count,
      placeIds: [point.id],
    }))
  }
  const cell = zoom <= 3 ? 12 : zoom === 4 ? 6 : 3
  const buckets = new Map<string, typeof points>()
  for (const point of points) {
    const key = `${Math.round(point.lat / cell)}:${Math.round(point.lng / cell)}`
    const list = buckets.get(key) ?? []
    list.push(point)
    buckets.set(key, list)
  }
  return [...buckets.values()].map((list) => ({
    id: list.map((item) => item.id).join('-'),
    lat: list.reduce((sum, item) => sum + item.lat, 0) / list.length,
    lng: list.reduce((sum, item) => sum + item.lng, 0) / list.length,
    count: list.reduce((sum, item) => sum + item.count, 0),
    placeIds: list.map((item) => item.id),
  }))
}
