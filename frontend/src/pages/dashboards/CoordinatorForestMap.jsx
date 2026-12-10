import { useCallback, useEffect, useMemo, useState } from 'react'
import { RefreshCw } from 'lucide-react'
import { toast } from 'sonner'
import { ForestStatusMap, hasForestCoordinates } from '../../components/ForestStatusMap'

const FOREST_FILTERS = [
  { value: 'exclude-growing-only', label: 'Exclude 100% growing' },
  { value: 'all', label: 'All forests' },
  { value: 'growing', label: 'Contains growing trees' },
  { value: 'fruiting', label: 'Contains fruiting trees' },
  { value: 'harvesting', label: 'Contains harvesting trees' },
  { value: 'harvested', label: 'Contains harvested trees' },
]

function getTreeStatuses(forest) {
  if (Array.isArray(forest.treeStatuses)) return forest.treeStatuses
  if (Array.isArray(forest.trees)) {
    return forest.trees.filter(Boolean).map((tree) => tree.lifecycleStatus)
  }
  return []
}

export function CoordinatorForestMap() {
  const [forests, setForests] = useState([])
  const [statusFilter, setStatusFilter] = useState('exclude-growing-only')
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')

  const loadForests = useCallback(async () => {
    setIsLoading(true)
    setLoadError('')

    try {
      const token = localStorage.getItem('token')
      const response = await fetch('/api/coordinators/general/forests', {
        headers: { Authorization: `Bearer ${token}` },
      })

      if (!response.ok) {
        throw new Error(`Forest map request failed (${response.status}).`)
      }

      setForests(await response.json())
    } catch (error) {
      console.error(error)
      setLoadError(error.message || 'Unable to load farmer forests. Please try again.')
      toast.error('Unable to load farmer forests.')
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    loadForests()
  }, [loadForests])

  const visibleForests = useMemo(
    () => forests.filter((forest) => {
      const statuses = getTreeStatuses(forest)
      if (statusFilter === 'all') return true
      if (statusFilter === 'exclude-growing-only') {
        return statuses.length === 0 || !statuses.every((status) => status === 'growing')
      }
      return statuses.includes(statusFilter)
    }),
    [forests, statusFilter],
  )
  const locatedCount = useMemo(
    () => visibleForests.filter(hasForestCoordinates).length,
    [visibleForests],
  )
  const unlocatedCount = visibleForests.length - locatedCount
  const farmerCount = useMemo(
    () => new Set(visibleForests.map((forest) => forest.farmerId).filter(Boolean)).size,
    [visibleForests],
  )
  const treeCount = useMemo(
    () => visibleForests.reduce((total, forest) => total + getTreeStatuses(forest).length, 0),
    [visibleForests],
  )

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 border-b border-gray-200 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-black tracking-tight text-olive-900 sm:text-4xl">
            All Forests
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-gray-600">
            Explore every farmer’s grove. Markers shrink when zoomed out and grow as you zoom in.
          </p>
        </div>
        <button
          className="btn-secondary inline-flex items-center justify-center gap-2 px-4 py-2"
          disabled={isLoading}
          onClick={loadForests}
          type="button"
        >
          <RefreshCw className={isLoading ? 'animate-spin' : ''} size={15} />
          Refresh
        </button>
      </header>

      {!loadError && (
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div aria-live="polite" className="flex flex-wrap gap-3 text-xs font-black uppercase tracking-wide">
          <span className="border border-gray-200 bg-white px-3 py-2 text-gray-700">
            {farmerCount} {farmerCount === 1 ? 'farmer' : 'farmers'} represented
          </span>
          <span className="border border-olive-200 bg-olive-50 px-3 py-2 text-olive-800">
            {visibleForests.length} of {forests.length} forests
          </span>
          <span className="border border-emerald-200 bg-emerald-50 px-3 py-2 text-emerald-800">
            {locatedCount} on map · {treeCount} trees
          </span>
          </div>
          <div className="w-full sm:max-w-xs">
            <label
              className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-gray-600"
              htmlFor="forest-status-filter"
            >
              Filter forests by tree status
            </label>
            <select
              className="input-field w-full bg-white"
              disabled={isLoading || forests.length === 0}
              id="forest-status-filter"
              onChange={(event) => setStatusFilter(event.target.value)}
              value={statusFilter}
            >
              {FOREST_FILTERS.map((filter) => (
                <option key={filter.value} value={filter.value}>{filter.label}</option>
              ))}
            </select>
          </div>
        </div>
      )}

      {unlocatedCount > 0 && !loadError && (
        <p className="border border-amber-300 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-950">
          {unlocatedCount} {unlocatedCount === 1 ? 'forest has' : 'forests have'} no saved coordinates and cannot appear on the map. Ask those farmers to add map pins from their My Groves pages.
        </p>
      )}

      {loadError ? (
        <div className="flex flex-col items-start gap-3 border border-red-200 bg-red-50 p-6 text-red-900 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm">{loadError}</p>
          <button className="btn-secondary px-4 py-2" onClick={loadForests} type="button">
            Try again
          </button>
        </div>
      ) : (
        <ForestStatusMap forests={visibleForests} isLoading={isLoading} showFarmerNames />
      )}

      {!isLoading && !loadError && forests.length === 0 && (
        <div className="border-t border-gray-200 py-5 text-sm text-gray-600">
          No farmer forests are registered yet.
        </div>
      )}
      {!isLoading && !loadError && forests.length > 0 && visibleForests.length === 0 && (
        <div className="border-t border-gray-200 py-5 text-sm text-gray-600">
          No forests match this status filter. Choose another filter to see more forests.
        </div>
      )}
    </div>
  )
}
