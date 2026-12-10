import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Plus, MapPin, Eye, X, TreeDeciduous, Check, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';

const EMPTY_FOREST_FORM = {
  name: '',
  location: '',
  latitude: null,
  longitude: null,
  oliveType: '',
  rows: 5,
  columns: 5,
};
const ForestLocationPicker = React.lazy(() => import('../../components/ForestLocationPicker')
  .then(({ ForestLocationPicker: LocationPicker }) => ({ default: LocationPicker })));

export function FarmerDashboard() {
  const { user } = useAuth();
  const [forests, setForests] = useState([]);
  const [viewingForest, setViewingForest] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [locationPickerTarget, setLocationPickerTarget] = useState(null);
  const [formData, setFormData] = useState(EMPTY_FOREST_FORM);

  useEffect(() => { fetchForests(); }, []);

  const fetchForests = async () => {
    const token = localStorage.getItem('token');
    try {
      const res = await fetch('/api/farmer/forests', { headers: { 'Authorization': `Bearer ${token}` } });
      if (res.ok) setForests(await res.json());
    } catch (err) { console.error(err); }
  };

  const handleAddForest = async (e) => {
    e.preventDefault();
    if (!Number.isFinite(formData.latitude) || !Number.isFinite(formData.longitude)) {
      toast.error('Choose the forest location on the map before creating it.');
      return;
    }

    const token = localStorage.getItem('token');
    try {
      const res = await fetch('/api/farmer/forests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify(formData)
      });

      if (!res.ok) {
        const message = await res.text();
        throw new Error(message || 'Could not create the forest.');
      }

      toast.success("Forest planted!");
      setIsModalOpen(false);
      setFormData(EMPTY_FOREST_FORM);
      fetchForests();
    } catch (error) {
      console.error(error);
      toast.error(error.message || 'Could not create the forest.');
    }
  };

  const saveForestLocation = async (forestId, position) => {
    const token = localStorage.getItem('token');
    try {
      const res = await fetch(`/api/farmer/forests/${forestId}/location`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify(position)
      });

      if (!res.ok) {
        const message = await res.text();
        throw new Error(message || 'Could not save this forest location.');
      }

      const updatedForest = await res.json();
      setForests(prev => prev.map(forest => forest.id === forestId ? updatedForest : forest));
      toast.success('Forest location saved.');
      return true;
    } catch (error) {
      console.error(error);
      toast.error(error.message || 'Could not save this forest location.');
      return false;
    }
  };

  const getValidTransitions = (currentStatus) => {
    switch (currentStatus) {
      case 'growing': return ['ready_to_be_harvested'];
      case 'harvested': return ['growing'];
      default: return [];
    }
  };

  const updateStatus = async (forestId, newStatus) => {
    const token = localStorage.getItem('token');
    setForests(prev => prev.map(f => f.id === forestId ? { ...f, status: newStatus } : f));
    if (viewingForest && viewingForest.id === forestId) {
      setViewingForest(prev => ({ ...prev, status: newStatus }));
    }

    const res = await fetch(`/api/farmer/forests/${forestId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'text/plain', 'Authorization': `Bearer ${token}` },
      body: newStatus
    });

    if (res.ok) {
      toast.success(`Status updated to ${newStatus.replace(/_/g, ' ')}`);
      fetchForests();
    } else {
      toast.error("Invalid transition");
      fetchForests();
    }
  };

  const isLargeGrid = (rows, cols) => (rows * cols) > 100; 
    const handleRefreshGrid = async () => {
    const toastId = toast.loading("Refreshing grid...");
    await fetchForests();
    
    // Re-find the viewing forest with fresh data
    const updatedForest = forests.find(f => f.id === viewingForest?.id);
    if (updatedForest) {
      setViewingForest(updatedForest);
    }
    
    toast.success("Grid refreshed", { id: toastId });
  };
  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between border-b-2 border-gray-100 pb-6">
        <div>
          <h1 className="text-4xl font-black text-olive-900 tracking-tight">My Groves</h1>
          <p className="text-gray-500 mt-2">Manage your olive forests and monitor tree lifecycle.</p>
        </div>
        <button onClick={() => setIsModalOpen(true)} className="btn-primary flex items-center gap-2">
          <Plus size={20} /> Add Forest
        </button>
      </div>

      {/* Forest Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {forests.map(forest => {
          const validOptions = getValidTransitions(forest.status);
          return (
            <div key={forest.id} className="card p-6 border-2 border-gray-100 hover:border-olive-600 transition-all">
              <div className="flex justify-between items-start mb-4 gap-3">
                <div>
                  <h3 className="text-xl font-black text-olive-900">{forest.name}</h3>
                  <p className="text-xs font-mono text-gray-400 flex items-center gap-1 mt-1">
                    <MapPin size={12} /> {forest.location || 'Location not provided'}
                  </p>
                </div>
                <button
                  className="shrink-0 text-xs font-bold text-olive-800 underline underline-offset-2 hover:text-olive-600"
                  onClick={() => setLocationPickerTarget({ type: 'forest', forest })}
                  type="button"
                >
                  {forest.latitude == null || forest.longitude == null ? 'Add map pin' : 'Change map pin'}
                </button>
              </div>
              
              <div className="mb-6">
                <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">Next Action</label>
                {validOptions.length > 0 ? (
                  <select 
                    value=""
                    onChange={(e) => updateStatus(forest.id, e.target.value)}
                    className="w-full p-2 bg-gray-50 border-2 border-gray-200 text-sm font-bold text-olive-900 rounded-none focus:border-olive-600 outline-none"
                  >
                    <option value="" disabled>Select action...</option>
                    {validOptions.map(opt => (
                      <option key={opt} value={opt}>{opt.replace(/_/g, ' ').toUpperCase()}</option>
                    ))}
                  </select>
                ) : (
                  <div className="p-2 bg-gray-100 border-2 border-gray-200 text-xs font-bold text-gray-500 text-center uppercase">
                    Waiting for Coordinators...
                  </div>
                )}
                <div className="mt-1 text-[10px] text-gray-400">
                  Current: <span className="font-bold text-olive-700">{forest.status.replace(/_/g, ' ')}</span>
                </div>
              </div>
              
              <button onClick={() => setViewingForest(forest)} className="btn-secondary w-full flex items-center justify-center gap-2 text-xs">
                <Eye size={16} /> View Tree Grid
              </button>
            </div>
          );
        })}
      </div>

      {/* Grid Viewer Modal */}
            {/* Grid Viewer Modal - FIXED SCROLLING */}
      {viewingForest && (
        <div className="fixed inset-0 bg-black/90 z-50 backdrop-blur-md overflow-y-auto">
          <div className="min-h-screen flex items-start justify-center p-4 pt-12">
            <div className="bg-white w-full max-w-6xl flex flex-col card relative shadow-2xl">
              {/* Sticky Header */}
            <div className="sticky top-0 z-10 p-6 border-b-2 border-gray-100 flex justify-between items-center bg-white/95 backdrop-blur-sm">
              <div>
                <h2 className="text-2xl font-black text-olive-900">{viewingForest.name}</h2>
                <p className="text-xs text-gray-500 font-mono mt-1">
                  {viewingForest.rows}x{viewingForest.columns} Grid • {viewingForest.trees?.length || 0} Trees
                </p>
              </div>
              <div className="flex items-center gap-3">
                <button 
                  onClick={handleRefreshGrid}
                  className="p-2 text-gray-400 hover:text-olive-900 hover:bg-olive-50 rounded-lg transition-all"
                  title="Refresh Grid Data"
                >
                  <RefreshCw size={20} />
                </button>
                <button 
                  onClick={() => setViewingForest(null)} 
                  className="text-gray-400 hover:text-black transition-colors"
                >
                  <X size={28} />
                </button>
              </div>
            </div>
              
              {/* Scrollable Grid Area */}
              <div className="flex-1 p-8 bg-gray-100 flex items-center justify-center">
                <div 
                  className={`bg-white p-6 border-2 border-gray-200 shadow-lg ${
                    isLargeGrid(viewingForest.rows, viewingForest.columns) ? 'gap-[1px]' : 'gap-4'
                  }`}
                  style={{ 
                    display: 'grid',
                    gridTemplateColumns: `repeat(${viewingForest.columns}, minmax(0, 1fr))`,
                    maxWidth: '100%'
                  }}
                >
                  {viewingForest.trees?.map(tree => {
                    const isPixelMode = isLargeGrid(viewingForest.rows, viewingForest.columns);
                    
                    let colorClass = "";
                    
                    if (tree.lifecycleStatus === 'growing') {
                      colorClass = isPixelMode ? 'bg-emerald-500 border-emerald-600' : 'bg-emerald-50 border-emerald-200 text-emerald-700';
                    } else if (tree.lifecycleStatus === 'fruiting') {
                      colorClass = isPixelMode ? 'bg-[#556B2F] border-[#3A4D28]' : 'bg-[#F0F4E8] border-[#B5C498] text-[#556B2F]';
                    } else if (tree.lifecycleStatus === 'harvesting') {
                      colorClass = isPixelMode ? 'bg-amber-500 border-amber-600' : 'bg-amber-50 border-amber-200 text-amber-700';
                    } else {
                      colorClass = isPixelMode ? 'bg-slate-400 border-slate-500' : 'bg-slate-50 border-slate-200 text-slate-500';
                    }

                    return (
                    <div 
                      key={tree.id} 
                      title={`${tree.lifecycleStatus} (Row ${tree.row}, Col ${tree.col})`}
                      className={`transition-all hover:scale-125 border flex items-center justify-center relative ${colorClass} ${
                        isPixelMode ? 'w-3 h-3 rounded-sm' : 'w-12 h-12 rounded-lg'
                      }`}
                    >
                      {!isPixelMode && (
                        <>
                          <TreeDeciduous size={24} />
                          
                          {/* Bottom-right tick badge for harvested trees */}
                          {tree.lifecycleStatus === 'harvested' && (
                            <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-emerald-600 border-2 border-white rounded-full flex items-center justify-center shadow-sm">
                              <Check size={12} strokeWidth={3} className="text-white" />
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  );
                  })}
                </div>
              </div>

              {/* Sticky Footer Legend */}
              <div className="sticky bottom-0 z-10 p-4 border-t-2 border-gray-100 flex gap-6 justify-center text-xs font-bold uppercase bg-white/95 backdrop-blur-sm">
                <div className="flex items-center gap-2"><TreeDeciduous size={14} className="text-emerald-700"/> Growing</div>
                <div className="flex items-center gap-2"><TreeDeciduous size={14} className="text-[#556B2F]"/> Fruiting</div>
                <div className="flex items-center gap-2"><TreeDeciduous size={14} className="text-amber-700"/> Harvesting</div>
                <div className="flex items-center gap-2"><TreeDeciduous size={14} className="text-slate-500"/> Harvested</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add Forest Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-md p-8 card relative">
            <button onClick={() => setIsModalOpen(false)} className="absolute top-4 right-4 text-gray-400 hover:text-black"><X /></button>
            <h2 className="text-2xl font-black mb-6">Plant New Forest</h2>
            <form onSubmit={handleAddForest} className="space-y-4">
              <input required placeholder="Name" className="input-field w-full" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} />
              <input required placeholder="Location" className="input-field w-full" value={formData.location} onChange={e => setFormData({...formData, location: e.target.value})} />
              <div>
                <button
                  className="btn-secondary flex w-full items-center justify-center gap-2"
                  onClick={() => setLocationPickerTarget({ type: 'new' })}
                  type="button"
                >
                  <MapPin size={18} />
                  {formData.latitude == null ? 'Choose location on map' : 'Update map location'}
                </button>
                <p className="mt-2 text-xs leading-5 text-gray-600" aria-live="polite">
                  {formData.latitude == null
                    ? 'A map pin is required to save this forest.'
                    : `Coordinates: ${formData.latitude.toFixed(6)}, ${formData.longitude.toFixed(6)}`}
                </p>
              </div>
              <input required placeholder="Olive Type" className="input-field w-full" value={formData.oliveType} onChange={e => setFormData({...formData, oliveType: e.target.value})} />
              <div className="grid grid-cols-2 gap-4">
                <input type="number" placeholder="Rows" className="input-field w-full" value={formData.rows} onChange={e => setFormData({...formData, rows: parseInt(e.target.value)})} />
                <input type="number" placeholder="Cols" className="input-field w-full" value={formData.columns} onChange={e => setFormData({...formData, columns: parseInt(e.target.value)})} />
              </div>
              <button type="submit" disabled={formData.latitude == null || formData.longitude == null} className="w-full btn-primary mt-4">
                Create Forest
              </button>
            </form>
          </div>
        </div>
      )}
      {locationPickerTarget && (
        <React.Suspense fallback={<div className="fixed inset-0 z-[70] flex items-center justify-center bg-gray-950/70 text-sm font-semibold text-white">Loading map…</div>}>
          <ForestLocationPicker
            initialPosition={locationPickerTarget.type === 'forest'
              ? locationPickerTarget.forest
              : formData.latitude == null ? null : formData}
            onCancel={() => setLocationPickerTarget(null)}
            onConfirm={async (position) => {
              if (locationPickerTarget.type === 'new') {
                setFormData({ ...formData, latitude: position.latitude, longitude: position.longitude });
                setLocationPickerTarget(null);
              } else if (await saveForestLocation(locationPickerTarget.forest.id, position)) {
                setLocationPickerTarget(null);
              }
            }}
          />
        </React.Suspense>
      )}
    </div>
  );
}