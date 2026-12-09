import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Plus, Calendar, AlertCircle, Scale, Truck, Factory, Droplets, CheckCircle2, PackageCheck, Eye } from 'lucide-react';
import { toast } from 'sonner';

// Visual mapping for the mini-pipeline in the list view
const STATUS_STEPS = [
  { key: 'PLANNED', icon: AlertCircle },
  { key: 'GATHERING', icon: Scale },
  { key: 'GATHERED', icon: PackageCheck },
  { key: 'IN_TRANSIT', icon: Truck },
  { key: 'PRESSING', icon: Factory },
  { key: 'PRESSED', icon: Droplets },
  { key: 'DELIVERED', icon: CheckCircle2 },
  { key: 'COMPLETED', icon: CheckCircle2 },
];

export function FarmerHarvests() {
  const { user } = useAuth();
  const [harvests, setHarvests] = useState([]);
  const [forests, setForests] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({ forestId: '', urgency: 'NORMAL' });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    const token = localStorage.getItem('token');
    try {
      const [hRes, fRes] = await Promise.all([
        fetch('/api/harvest/my-harvests', { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch('/api/farmer/forests', { headers: { 'Authorization': `Bearer ${token}` } })
      ]);
      if (hRes.ok) setHarvests(await hRes.json());
      if (fRes.ok) setForests(await fRes.json());
    } catch (err) { console.error(err); }
  };

  const createHarvest = async (e) => {
    e.preventDefault();
     if (!user || !user.id) {
    toast.error("User session invalid. Please log out and back in.");
    return;
  }
    const token = localStorage.getItem('token');
    const selectedForest = forests.find(f => f.id === formData.forestId);
    
    const res = await fetch('/api/harvest', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
      body: JSON.stringify({
        ...formData,
        forestName: selectedForest?.name || 'Unknown Forest',
        farmerId: user.id // Assuming user object has MongoDB ID
      })
    });

    if (res.ok) {
      toast.success("Harvest plan created!");
      setIsModalOpen(false);
      setFormData({ forestId: '', urgency: 'NORMAL' });
      fetchData();
    } else {
      toast.error("Failed to create harvest plan");
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between border-b-2 border-gray-100 pb-6">
        <div>
          <h1 className="text-4xl font-black text-olive-900 tracking-tight">Harvest Plans</h1>
          <p className="text-gray-500 mt-2">Create plans and track your harvest progress.</p>
        </div>
        <button onClick={() => setIsModalOpen(true)} className="btn-primary flex items-center gap-2">
          <Plus size={20} /> New Harvest Plan
        </button>
      </div>

      {/* Harvest List */}
      <div className="space-y-4">
        {harvests.length === 0 && (
          <div className="card p-12 text-center text-gray-400 border-2 border-dashed">
            No active harvest plans. Create one to get started!
          </div>
        )}

        {harvests.map(harvest => {
          const currentIdx = STATUS_STEPS.findIndex(s => s.key === harvest.status);
          
          return (
            <div key={harvest.id} className="card p-6 border-2 border-gray-100 hover:border-olive-300 transition-all">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <div className="flex items-center gap-3 mb-1">
                    <h3 className="text-xl font-black text-olive-900">{harvest.forestName}</h3>
                    {harvest.urgency === 'URGENT' && (
                      <span className="px-2 py-0.5 bg-red-100 text-red-700 text-[10px] font-bold uppercase rounded-none border border-red-200">
                        Urgent
                      </span>
                    )}
                  </div>
                  <p className="text-xs font-mono text-gray-400 flex items-center gap-1">
                    <Calendar size={12} /> Planned: {new Date(harvest.plannedDate).toLocaleDateString()}
                  </p>
                </div>
                
                {/* Stats Badges */}
                <div className="flex gap-2">
                  {harvest.totalOliveWeightKg && (
                    <span className="px-3 py-1 bg-emerald-50 text-emerald-700 text-xs font-bold border border-emerald-200 rounded-none">
                      {harvest.totalOliveWeightKg} KG
                    </span>
                  )}
                  {harvest.totalOilLiters && (
                    <span className="px-3 py-1 bg-yellow-50 text-yellow-700 text-xs font-bold border border-yellow-200 rounded-none">
                      {harvest.totalOilLiters} L
                    </span>
                  )}
                </div>
              </div>

              {/* Mini Pipeline Visualization */}
              <div className="flex items-center gap-1 overflow-x-auto pb-2">
                {STATUS_STEPS.map((step, idx) => {
                  const Icon = step.icon;
                  const isPast = idx < currentIdx;
                  const isCurrent = idx === currentIdx;
                  
                  return (
                    <React.Fragment key={step.key}>
                      <div 
                        className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition-all ${
                          isCurrent ? 'bg-olive-900 text-white scale-110 shadow-md' :
                          isPast ? 'bg-olive-200 text-olive-800' :
                          'bg-gray-100 text-gray-300'
                        }`}
                        title={step.key.replace(/_/g, ' ')}
                      >
                        <Icon size={14} />
                      </div>
                      {idx < STATUS_STEPS.length - 1 && (
                        <div className={`h-0.5 w-4 shrink-0 ${
                          isPast ? 'bg-olive-300' : 'bg-gray-200'
                        }`} />
                      )}
                    </React.Fragment>
                  );
                })}
              </div>

              <div className="mt-3 flex items-center justify-between">
                <span className="text-xs font-bold uppercase text-olive-700">
                  Current: {harvest.status.replace(/_/g, ' ')}
                </span>
                <button className="text-xs font-bold text-gray-400 hover:text-olive-900 uppercase flex items-center gap-1">
                  <Eye size={12} /> View Details
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Create Harvest Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-md p-8 card relative">
            <button onClick={() => setIsModalOpen(false)} className="absolute top-4 right-4 text-gray-400 hover:text-black">✕</button>
            <h2 className="text-2xl font-black mb-6">New Harvest Plan</h2>
            <form onSubmit={createHarvest} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-400 uppercase mb-1">Select Forest</label>
                <select 
                  required
                  className="input-field w-full bg-white"
                  value={formData.forestId}
                  onChange={e => setFormData({...formData, forestId: e.target.value})}
                >
                  <option value="">Choose a forest...</option>
                  {forests.map(f => (
                    <option key={f.id} value={f.id}>{f.name} ({f.trees?.length || 0} trees)</option>
                  ))}
                </select>
              </div>
              
              <div>
                <label className="block text-xs font-bold text-gray-400 uppercase mb-1">Urgency</label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setFormData({...formData, urgency: 'NORMAL'})}
                    className={`p-3 border-2 text-sm font-bold uppercase rounded-none transition-all ${
                      formData.urgency === 'NORMAL' 
                        ? 'border-olive-600 bg-olive-50 text-olive-900' 
                        : 'border-gray-200 text-gray-400 hover:border-gray-300'
                    }`}
                  >
                    Normal
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormData({...formData, urgency: 'URGENT'})}
                    className={`p-3 border-2 text-sm font-bold uppercase rounded-none transition-all ${
                      formData.urgency === 'URGENT' 
                        ? 'border-red-600 bg-red-50 text-red-900' 
                        : 'border-gray-200 text-gray-400 hover:border-gray-300'
                    }`}
                  >
                    Urgent
                  </button>
                </div>
              </div>

              <button type="submit" className="w-full btn-primary mt-4">Create Plan</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}