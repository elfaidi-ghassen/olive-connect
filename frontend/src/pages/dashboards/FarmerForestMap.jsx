import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { ForestStatusMap, hasForestCoordinates } from '../../components/ForestStatusMap'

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

  const locatedForests = useMemo(() => forests.filter(hasForestCoordinates), [forests])
  const unlocatedCount = forests.length - locatedForests.length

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
        <ForestStatusMap forests={forests} isLoading={isLoading} />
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
