import { useState } from 'react'
import { MapContainer, TileLayer, CircleMarker, useMapEvents } from 'react-leaflet'
import { Check, MapPin, X } from 'lucide-react'

const TUNISIA_CENTER = [34, 9.5]

function MapClickHandler({ onSelect }) {
  useMapEvents({
    click(event) {
      onSelect({
        latitude: Number(event.latlng.lat.toFixed(6)),
        longitude: Number(event.latlng.lng.toFixed(6)),
      })
    },
  })

  return null
}

export function ForestLocationPicker({ initialPosition, onCancel, onConfirm }) {
  const [selection, setSelection] = useState(initialPosition || null)
  const mapCenter = initialPosition
    ? [initialPosition.latitude, initialPosition.longitude]
    : TUNISIA_CENTER

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-gray-950/70 p-3 sm:p-6">
      <section
        aria-labelledby="location-picker-title"
        aria-modal="true"
        className="w-full max-w-4xl overflow-hidden rounded-sm bg-white shadow-2xl"
        role="dialog"
      >
        <header className="flex items-start justify-between gap-4 border-b border-gray-200 px-5 py-4 sm:px-7">
          <div>
            <h2 className="text-xl font-black text-olive-900" id="location-picker-title">
              Choose the grove location
            </h2>
            <p className="mt-1 text-sm text-gray-600">
              Click the map where your olive grove is located.
            </p>
          </div>
          <button
            aria-label="Close location picker"
            className="rounded-sm p-2 text-gray-500 hover:bg-gray-100 hover:text-gray-900"
            onClick={onCancel}
            type="button"
          >
            <X size={20} />
          </button>
        </header>

        <MapContainer
          center={mapCenter}
          className="h-[50vh] min-h-[320px] w-full sm:h-[58vh]"
          scrollWheelZoom
          zoom={initialPosition ? 14 : 6}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <MapClickHandler onSelect={setSelection} />
          {selection && (
            <CircleMarker
              center={[selection.latitude, selection.longitude]}
              pathOptions={{ color: '#243724', fillColor: '#72a072', fillOpacity: 0.9, weight: 3 }}
              radius={10}
            />
          )}
        </MapContainer>

        <footer className="flex flex-col gap-4 border-t border-gray-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-7">
          <p aria-live="polite" className="flex items-center gap-2 text-sm text-gray-700">
            <MapPin className="shrink-0 text-olive-700" size={17} />
            {selection
              ? `${selection.latitude.toFixed(6)}, ${selection.longitude.toFixed(6)}`
              : 'No point selected yet'}
          </p>
          <div className="flex justify-end gap-3">
            <button className="btn-secondary px-4 py-2" onClick={onCancel} type="button">
              Cancel
            </button>
            <button
              className="btn-primary flex items-center justify-center gap-2 px-4 py-2"
              disabled={!selection}
              onClick={() => onConfirm(selection)}
              type="button"
            >
              <Check size={17} />
              Use this location
            </button>
          </div>
        </footer>
      </section>
    </div>
  )
}
