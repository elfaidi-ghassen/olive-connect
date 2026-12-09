import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Plus, MapPin, Sprout, Eye, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';

export function FarmerDashboard() {
  const { user } = useAuth();
  const [forests, setForests] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [viewingForest, setViewingForest] = useState(null);
  
  // Form State
  const [formData, setFormData] = useState({
    name: '', location: '', oliveType: '', rows: 5, columns: 5
  });

  useEffect(() => {
    fetchForests();
  }, []);

  const fetchForests = async () => {
    const token = localStorage.getItem('token');
    try {
      const res = await fetch('/api/farmer/forests', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) setForests(await res.json());
    } catch (err) { console.error(err); }
  };

  const handleAddForest = async (e) => {
    e.preventDefault();
    const token = localStorage.getItem('token');
    const toastId = toast.loading("Planting forest...");
    
    try {
      const res = await fetch('/api/farmer/forests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify(formData)
      });
      
      if (res.ok) {
        toast.success("Forest added successfully", { id: toastId });
        setIsModalOpen(false);
        setFormData({ name: '', location: '', oliveType: '', rows: 5, columns: 5 });
        fetchForests();
      } else {
        toast.error("Failed to add forest", { id: toastId });
      }
    } catch (err) { toast.error("Network error", { id: toastId }); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Clear this forest?")) return;
    const token = localStorage.getItem('token');
    await fetch(`/api/farmer/forests/${id}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${token}` }
    });
    fetchForests();
  };

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between border-b-2 border-gray-100 pb-6">
        <div>
          <h1 className="text-4xl font-black text-olive-900 tracking-tight">My Groves</h1>
          <p className="text-gray-500 mt-2">Manage your olive forests and monitor tree health.</p>
        </div>
        <button onClick={() => setIsModalOpen(true)} className="btn-primary flex items-center gap-2">
          <Plus size={20} /> Add Forest
        </button>
      </div>

      {/* Forest Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {forests.map(forest => (
          <div key={forest.id} className="card p-6 hover:border-olive-600 transition-colors group relative">
            <div className="flex justify-between items-start mb-4">
              <div>
                <h3 className="text-xl font-black text-olive-900">{forest.name}</h3>
                <p className="text-xs font-mono text-gray-400 flex items-center gap-1 mt-1">
                  <MapPin size={12} /> {forest.location}
                </p>
              </div>
              <span className={`text-[10px] font-bold uppercase px-2 py-1 border rounded-none ${
                forest.status === 'growing' ? 'bg-green-50 text-green-700 border-green-200' :
                forest.status === 'ready_to_be_harvested' ? 'bg-yellow-50 text-yellow-700 border-yellow-200' :
                'bg-gray-50 text-gray-700 border-gray-200'
              }`}>
                {forest.status.replace(/_/g, ' ')}
              </span>
            </div>
            
            <div className="space-y-2 text-sm text-gray-600 mb-6">
              <div className="flex justify-between"><span>Type:</span> <span className="font-bold">{forest.oliveType}</span></div>
              <div className="flex justify-between"><span>Trees:</span> <span className="font-bold">{forest.trees?.length || 0}</span></div>
              <div className="flex justify-between"><span>Layout:</span> <span className="font-bold">{forest.rows}x{forest.columns}</span></div>
            </div>

            <div className="flex gap-2">
              <button onClick={() => setViewingForest(forest)} className="btn-secondary flex-1 flex items-center justify-center gap-2 text-xs">
                <Eye size={16} /> View Grid
              </button>
              <button onClick={() => handleDelete(forest.id)} className="p-2 text-gray-400 hover:text-red-600 border-2 border-gray-100 hover:border-red-200 transition-colors">
                <Trash2 size={16} />
              </button>
            </div>
          </div>
        ))}
        
        {forests.length === 0 && (
          <div className="col-span-full p-12 text-center border-2 border-dashed border-gray-200 text-gray-400">
            No forests found. Start by adding your first grove.
          </div>
        )}
      </div>

      {/* Add Forest Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-md p-8 card relative">
            <button onClick={() => setIsModalOpen(false)} className="absolute top-4 right-4 text-gray-400 hover:text-black"><X /></button>
            <h2 className="text-2xl font-black mb-6">Plant New Forest</h2>
            <form onSubmit={handleAddForest} className="space-y-4">
              <input required placeholder="Forest Name" className="input-field w-full" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} />
              <input required placeholder="Location / Coordinates" className="input-field w-full" value={formData.location} onChange={e => setFormData({...formData, location: e.target.value})} />
              <input required placeholder="Olive Type (e.g. Picholine)" className="input-field w-full" value={formData.oliveType} onChange={e => setFormData({...formData, oliveType: e.target.value})} />
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-gray-400 uppercase">Rows</label>
                  <input type="number" min="1" max="20" className="input-field w-full" value={formData.rows} onChange={e => setFormData({...formData, rows: parseInt(e.target.value)})} />
                </div>
                <div>
                  <label className="text-xs font-bold text-gray-400 uppercase">Columns</label>
                  <input type="number" min="1" max="20" className="input-field w-full" value={formData.columns} onChange={e => setFormData({...formData, columns: parseInt(e.target.value)})} />
                </div>
              </div>
              <button type="submit" className="w-full btn-primary mt-4">Create Forest</button>
            </form>
          </div>
        </div>
      )}

      {/* Tree Grid Viewer Modal */}
      {viewingForest && (
        <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white w-full max-w-4xl h-[80vh] flex flex-col card relative">
            <div className="p-6 border-b-2 border-gray-100 flex justify-between items-center">
              <div>
                <h2 className="text-2xl font-black text-olive-900">{viewingForest.name}</h2>
                <p className="text-sm text-gray-500">Tree Health Visualization</p>
              </div>
              <button onClick={() => setViewingForest(null)} className="text-gray-400 hover:text-black"><X size={24} /></button>
            </div>
            
            <div className="flex-1 overflow-auto p-8 bg-gray-50 flex items-center justify-center">
              <div 
                className="grid gap-2 bg-white p-4 border-2 border-gray-200 shadow-inner"
                style={{ gridTemplateColumns: `repeat(${viewingForest.columns}, minmax(0, 1fr))` }}
              >
                {viewingForest.trees?.map(tree => (
                  <div 
                    key={tree.id} 
                    title={`Row ${tree.row}, Col ${tree.col} - ${tree.lifecycleStatus}`}
                    className={`w-8 h-8 rounded-none border transition-all hover:scale-110 cursor-pointer ${
                      tree.lifecycleStatus === 'growing' ? 'bg-green-600 border-green-800' :
                      tree.lifecycleStatus === 'fruiting' ? 'bg-olive-900 border-black' : 
                      tree.lifecycleStatus === 'harvesting' ? 'bg-yellow-500 border-yellow-700 animate-pulse' :
                      'bg-gray-300 border-gray-500' // harvested
                    }`}
                  />
                ))}
              </div>
            </div>

              <div className="p-4 border-t-2 border-gray-100 flex gap-4 justify-center text-xs font-bold uppercase">
              <div className="flex items-center gap-2"><div className="w-3 h-3 bg-green-600"></div> Growing</div>
              <div className="flex items-center gap-2"><div className="w-3 h-3 bg-olive-900"></div> Fruiting (Ready)</div>
              <div className="flex items-center gap-2"><div className="w-3 h-3 bg-yellow-500"></div> Harvesting</div>
              <div className="flex items-center gap-2"><div className="w-3 h-3 bg-gray-300"></div> Harvested</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}