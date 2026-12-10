import { useCallback, useEffect, useMemo, useState } from 'react'
import L from 'leaflet'
import { renderToStaticMarkup } from 'react-dom/server'
import { MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet'
import { Link } from 'react-router-dom'
import { TreeDeciduous } from 'lucide-react'
import { toast } from 'sonner'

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

function hasCoordinates(forest) {
  const latitude = Number(forest.latitude)
  const longitude = Number(forest.longitude)
  return forest.latitude != null && forest.longitude != null
    && Number.isFinite(latitude) && latitude >= -90 && latitude <= 90
    && Number.isFinite(longitude) && longitude >= -180 && longitude <= 180
}

function getTreeStatusBreakdown(forest) {
  const trees = Array.isArray(forest.trees) ? forest.trees.filter(Boolean) : []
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

function createForestIcon(forest) {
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
    <span class="forest-map-marker" aria-label="${total} trees">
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
    iconSize: [64, 64],
    iconAnchor: [32, 32],
  })
}

function MapBounds({ points }) {
  const map = useMap()

  useEffect(() => {
    const resizeObserver = new ResizeObserver(() => {
      map.invalidateSize({ animate: false, pan: false })
    })
    resizeObserver.observe(map.getContainer())

    if (points.length === 0) {
      map.setView(TUNISIA_CENTER, 6)
    } else if (points.length === 1) {
      map.setView(points[0], 13)
    } else {
      map.fitBounds(points, { padding: [48, 48], maxZoom: 12 })
    }

    return () => resizeObserver.disconnect()
  }, [map, points])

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

function ForestMarker({ forest }) {
  const breakdown = getTreeStatusBreakdown(forest)
  const position = [Number(forest.latitude), Number(forest.longitude)]

  return (
    <Marker icon={createForestIcon(forest)} position={position}>
      <Popup minWidth={260}>
        <div className="min-w-[220px] py-1">
          <h2 className="text-base font-bold text-olive-900">{forest.name}</h2>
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

export function FarmerForestMap() {
  const [forests, setForests] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')

  const fetchForests = useCallback(async () => {
    setIsLoading(true)
    setLoadError('')

    try {
      const token = localStorage.getItem('token')
      const response = await fetch('/api/farmer/forests', {
        headers: { Authorization: `Bearer ${token}` },
      })

      if (!response.ok) {
        throw new Error('Could not load your forests. Please try again.')
      }

      setForests(await response.json())
    } catch (error) {
      setLoadError(error.message || 'Could not load your forests. Please try again.')
      toast.error(error.message || 'Could not load your forests.')
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchForests()
  }, [fetchForests])

  const locatedForests = useMemo(
    () => forests.filter(hasCoordinates),
    [forests],
  )
  const unlocatedCount = forests.length - locatedForests.length
  const points = useMemo(
    () => locatedForests.map((forest) => [Number(forest.latitude), Number(forest.longitude)]),
    [locatedForests],
  )
  const hasOtherStatuses = useMemo(
    () => forests.some((forest) => getTreeStatusBreakdown(forest).statuses.some((status) => status.key === 'other')),
    [forests],
  )

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 border-b border-gray-200 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-black tracking-tight text-olive-900 sm:text-4xl">
            Forest Map
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-gray-600">
            Explore your groves and see each tree lifecycle status at a glance.
          </p>
        </div>
        <Link className="btn-secondary inline-flex items-center justify-center px-4 py-2" to="/farmer/groves">
          Manage groves
        </Link>
      </header>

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

      {unlocatedCount > 0 && (
        <p className="border border-amber-300 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-950">
          {unlocatedCount} {unlocatedCount === 1 ? 'grove has' : 'groves have'} no saved coordinates and cannot appear on the map yet. Add or change the map pin in{' '}
          <Link className="font-bold underline underline-offset-2" to="/farmer/groves">
            My Groves
          </Link>
          .
        </p>
      )}

      {loadError ? (
        <div className="flex flex-col items-start gap-3 border border-red-200 bg-red-50 p-6 text-red-900 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm">{loadError}</p>
          <button className="btn-secondary px-4 py-2" onClick={fetchForests} type="button">
            Try again
          </button>
        </div>
      ) : (
        <div className="relative overflow-hidden border border-gray-200 bg-[#e8eee4]">
          {isLoading && (
            <div className="absolute inset-0 z-[500] flex items-center justify-center bg-white/80">
              <p className="rounded-sm bg-white px-4 py-3 text-sm font-semibold text-olive-900 shadow-lg">
                Loading your forest map…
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
            {locatedForests.map((forest) => (
              <ForestMarker forest={forest} key={forest.id} />
            ))}
          </MapContainer>
        </div>
      )}

      {!isLoading && !loadError && forests.length === 0 && (
        <div className="border-t border-gray-200 py-5 text-sm text-gray-600">
          No groves yet.{' '}
          <Link className="font-semibold text-olive-800 underline underline-offset-2" to="/farmer/groves">
            Add your first forest
          </Link>{' '}
          to see it here.
        </div>
      )}
    </div>
  )
}
