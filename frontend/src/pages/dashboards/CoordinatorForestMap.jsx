import { useCallback, useEffect, useMemo, useState } from 'react'
import { RefreshCw } from 'lucide-react'
import { toast } from 'sonner'
import { ForestStatusMap, hasForestCoordinates } from '../../components/ForestStatusMap'

export function CoordinatorForestMap() {
  const [forests, setForests] = useState([])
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

  const locatedCount = useMemo(
    () => forests.filter(hasForestCoordinates).length,
    [forests],
  )
  const unlocatedCount = forests.length - locatedCount
  const farmerCount = useMemo(
    () => new Set(forests.map((forest) => forest.farmerId).filter(Boolean)).size,
    [forests],
  )
  const treeCount = useMemo(
    () => forests.reduce((total, forest) => total + (forest.treeStatuses?.length || 0), 0),
    [forests],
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
        <div aria-live="polite" className="flex flex-wrap gap-3 text-xs font-black uppercase tracking-wide">
          <span className="border border-gray-200 bg-white px-3 py-2 text-gray-700">
            {farmerCount} {farmerCount === 1 ? 'farmer' : 'farmers'} represented
          </span>
          <span className="border border-olive-200 bg-olive-50 px-3 py-2 text-olive-800">
            {forests.length} {forests.length === 1 ? 'forest' : 'forests'}
          </span>
          <span className="border border-emerald-200 bg-emerald-50 px-3 py-2 text-emerald-800">
            {locatedCount} on map · {treeCount} trees
          </span>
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
        <ForestStatusMap forests={forests} isLoading={isLoading} showFarmerNames />
      )}

      {!isLoading && !loadError && forests.length === 0 && (
        <div className="border-t border-gray-200 py-5 text-sm text-gray-600">
          No farmer forests are registered yet.
        </div>
      )}
    </div>
  )
}
