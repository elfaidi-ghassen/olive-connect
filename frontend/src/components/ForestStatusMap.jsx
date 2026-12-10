import { useEffect, useMemo, useState } from 'react'
import L from 'leaflet'
import { renderToStaticMarkup } from 'react-dom/server'
import { MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet'
import { TreeDeciduous } from 'lucide-react'

const TUNISIA_CENTER = [34, 9.5]
const TREE_STATUSES = [
  { key: 'growing', label: 'Growing', color: '#3d6a3d' },
  { key: 'fruiting', label: 'Fruiting', color: '#8a9a5b' },
  { key: 'harvesting', label: 'Harvesting', color: '#c2782c' },
  { key: 'harvested', label: 'Harvested', color: '#64748b' },
]
const OTHER_STATUS = { key: 'other', label: 'Other', color: '#94a3b8' }
const RING_RADIUS = 26
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS

export function hasForestCoordinates(forest) {
  const latitude = Number(forest.latitude)
  const longitude = Number(forest.longitude)
  return forest.latitude != null && forest.longitude != null
    && Number.isFinite(latitude) && latitude >= -90 && latitude <= 90
    && Number.isFinite(longitude) && longitude >= -180 && longitude <= 180
}

function getTreeStatusBreakdown(forest) {
  const trees = Array.isArray(forest.trees)
    ? forest.trees.filter(Boolean)
    : (forest.treeStatuses || []).map((lifecycleStatus) => ({ lifecycleStatus }))
  const counts = Object.fromEntries(TREE_STATUSES.map(({ key }) => [key, 0]))

  trees.forEach((tree) => {
    if (Object.hasOwn(counts, tree.lifecycleStatus)) {
      counts[tree.lifecycleStatus] += 1
    }
  })

  const knownCount = Object.values(counts).reduce((sum, count) => sum + count, 0)
  counts.other = trees.length - knownCount

  const statuses = [...TREE_STATUSES, OTHER_STATUS]
    .map((status) => ({
      ...status,
      count: counts[status.key],
      percentage: trees.length ? (counts[status.key] / trees.length) * 100 : 0,
    }))
    .filter((status) => status.count > 0)

  return { total: trees.length, statuses }
}

function markerDiameterForZoom(zoom) {
  return Math.round(Math.max(20, Math.min(60, 18 + (zoom - 4) * 3.5)))
}

function createForestIcon(forest, diameter) {
  const { total, statuses } = getTreeStatusBreakdown(forest)
  let percentageBefore = 0

  const statusArcs = statuses.map((status) => {
    const arcLength = (status.percentage / 100) * RING_CIRCUMFERENCE
    const arc = `<circle cx="32" cy="32" r="${RING_RADIUS}" fill="none" stroke="${status.color}" stroke-width="5" stroke-dasharray="${arcLength} ${RING_CIRCUMFERENCE - arcLength}" stroke-dashoffset="${-(percentageBefore / 100) * RING_CIRCUMFERENCE}" />`
    percentageBefore += status.percentage
    return arc
  }).join('')

  const treeIcon = renderToStaticMarkup(
    <TreeDeciduous className="forest-map-marker-tree" size={23} strokeWidth={2.2} />,
  )
  const html = `
    <span class="forest-map-marker" style="--marker-size:${diameter}px" aria-label="${total} trees">
      <svg aria-hidden="true" class="forest-map-marker-ring" viewBox="0 0 64 64">
        <circle cx="32" cy="32" r="${RING_RADIUS}" fill="none" stroke="#e4e8df" stroke-width="5" />
        ${statusArcs}
      </svg>
      <span class="forest-map-marker-center">${treeIcon}</span>
    </span>
  `

  return L.divIcon({
    className: 'forest-map-marker-icon',
    html,
    iconSize: [diameter, diameter],
    iconAnchor: [diameter / 2, diameter / 2],
  })
}

function MapBounds({ points }) {
  const map = useMap()

  useEffect(() => {
    const fitMap = () => {
      if (points.length === 0) {
        map.setView(TUNISIA_CENTER, 6)
      } else if (points.length === 1) {
        map.setView(points[0], 13)
      } else {
        map.fitBounds(points, { padding: [48, 48], maxZoom: 12 })
      }
    }
    const resizeObserver = new ResizeObserver(() => {
      map.invalidateSize({ animate: false, pan: false })
      fitMap()
    })
    resizeObserver.observe(map.getContainer())
    fitMap()

    return () => resizeObserver.disconnect()
  }, [map, points])

  return null
}

function MapZoomTracker({ onZoomChange }) {
  const map = useMap()

  useEffect(() => {
    const updateZoom = () => onZoomChange(map.getZoom())
    map.on('zoomend', updateZoom)
    updateZoom()
    return () => map.off('zoomend', updateZoom)
  }, [map, onZoomChange])

  return null
}

function StatusSummary({ statuses, total }) {
  if (total === 0) {
    return <p className="mt-3 text-xs text-gray-500">No tree lifecycle data available.</p>
  }

  return (
    <div className="mt-4 space-y-2.5">
      {statuses.map((status) => (
        <div className="flex items-center gap-2.5" key={status.key}>
          <span
            aria-hidden="true"
            className="h-2.5 w-2.5 shrink-0 rounded-full"
            style={{ backgroundColor: status.color }}
          />
          <span className="min-w-0 flex-1 text-sm text-gray-700">{status.label}</span>
          <span className="text-xs font-bold tabular-nums" style={{ color: status.color }}>
            {status.percentage.toFixed(1)}%
          </span>
          <span className="w-12 text-right text-xs tabular-nums text-gray-500">
            {status.count} {status.count === 1 ? 'tree' : 'trees'}
          </span>
        </div>
      ))}
    </div>
  )
}

function ForestMarker({ forest, zoom, showFarmerNames }) {
  const breakdown = getTreeStatusBreakdown(forest)
  const position = [Number(forest.latitude), Number(forest.longitude)]
  const diameter = markerDiameterForZoom(zoom)

  return (
    <Marker icon={createForestIcon(forest, diameter)} position={position}>
      <Popup minWidth={260}>
        <div className="min-w-[220px] py-1">
          <h2 className="text-base font-bold text-olive-900">{forest.name}</h2>
          {showFarmerNames && (
            <p className="mt-1 text-xs font-semibold text-olive-800">
              Farmer: {forest.farmerName || 'Unknown farmer'}
            </p>
          )}
          <p className="mt-1 text-xs text-gray-600">{forest.location || 'Location not provided'}</p>
          <p className="mt-2 text-xs font-medium text-gray-700">
            {breakdown.total} {breakdown.total === 1 ? 'tree' : 'trees'}
          </p>
          <StatusSummary statuses={breakdown.statuses} total={breakdown.total} />
        </div>
      </Popup>
    </Marker>
  )
}

export function ForestStatusMap({ forests, isLoading = false, showFarmerNames = false }) {
  const [zoom, setZoom] = useState(6)
  const locatedForests = useMemo(
    () => forests.filter(hasForestCoordinates),
    [forests],
  )
  const points = useMemo(
    () => locatedForests.map((forest) => [Number(forest.latitude), Number(forest.longitude)]),
    [locatedForests],
  )
  const hasOtherStatuses = useMemo(
    () => forests.some((forest) => getTreeStatusBreakdown(forest).statuses.some((status) => status.key === 'other')),
    [forests],
  )

  return (
    <div className="space-y-4">
      <section aria-label="Tree status legend" className="flex flex-wrap gap-x-6 gap-y-3">
        {TREE_STATUSES.map((status) => (
          <div className="flex items-center gap-2 text-sm font-medium text-gray-700" key={status.key}>
            <span
              aria-hidden="true"
              className="h-3 w-3 rounded-full"
              style={{ backgroundColor: status.color }}
            />
            {status.label}
          </div>
        ))}
        {hasOtherStatuses && (
          <div className="flex items-center gap-2 text-sm font-medium text-gray-700">
            <span aria-hidden="true" className="h-3 w-3 rounded-full bg-slate-400" />
            Other
          </div>
        )}
      </section>

      <div className="relative overflow-hidden border border-gray-200 bg-[#e8eee4]">
        {isLoading && (
          <div className="absolute inset-0 z-[500] flex items-center justify-center bg-white/80">
            <p className="rounded-sm bg-white px-4 py-3 text-sm font-semibold text-olive-900 shadow-lg">
              Loading forest locations…
            </p>
          </div>
        )}
        <MapContainer
          center={TUNISIA_CENTER}
          className="h-[55vh] min-h-[380px] w-full sm:h-[68vh] sm:min-h-[480px]"
          scrollWheelZoom
          zoom={6}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <MapBounds points={points} />
          <MapZoomTracker onZoomChange={setZoom} />
          {locatedForests.map((forest) => (
            <ForestMarker
              forest={forest}
              key={`${forest.farmerId || ''}-${forest.id}`}
              showFarmerNames={showFarmerNames}
              zoom={zoom}
            />
          ))}
        </MapContainer>
      </div>
    </div>
  )
}
