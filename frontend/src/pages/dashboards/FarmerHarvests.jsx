import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { 
  Plus, Calendar, AlertCircle, Scale, Truck, Factory, Droplets, 
  CheckCircle2, PackageCheck, Eye, X, Clock, MapPin, 
  TreeDeciduous
} from 'lucide-react';
import { toast } from 'sonner';

const STATUS_STEPS = [
  { key: 'PLANNED', icon: AlertCircle, label: 'Planned' },
  { key: 'GATHERING', icon: TreeDeciduous, label: 'Gathering' },
  { key: 'GATHERED', icon: PackageCheck, label: 'Gathered' },
  { key: 'IN_TRANSIT', icon: Truck, label: 'In Transit' },
  { key: 'PRESSING', icon: Factory, label: 'Pressing' },
  { key: 'PRESSED', icon: Droplets, label: 'Pressed' },
  { key: 'DELIVERED', icon: CheckCircle2, label: 'Delivered' },
  { key: 'COMPLETED', icon: CheckCircle2, label: 'Completed' },
];

export function FarmerHarvests() {
  const { user } = useAuth();
  const [harvests, setHarvests] = useState([]);
  const [forests, setForests] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [viewDetails, setViewDetails] = useState(null);
  const [formData, setFormData] = useState({ 
    forestId: '', urgency: 'NORMAL', 
    plannedStart: '', plannedEnd: '' 
  });

  useEffect(() => { fetchData(); }, []);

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

  const getAvailableForests = () => {
    const activeForestIds = new Set(
      harvests
        .filter(h => h.status !== 'COMPLETED')
        .map(h => h.forestId)
    );
    return forests.filter(f => (
      !activeForestIds.has(f.id)
      && f.trees?.length > 0
      && f.trees.every(tree => tree?.lifecycleStatus === 'fruiting')
    ));
  };

  const createHarvest = async (e) => {
    e.preventDefault();
    if (!user?.id) { toast.error("Session invalid"); return; }
    
    const token = localStorage.getItem('token');
    const selectedForest = forests.find(f => f.id === formData.forestId);
    
    try {
      const res = await fetch('/api/harvest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({
          forestId: formData.forestId,
          forestName: selectedForest?.name || 'Unknown',
          urgency: formData.urgency,
          farmerId: user.id,
          plannedStartDate: formData.plannedStart ? new Date(formData.plannedStart).toISOString() : null,
          plannedEndDate: formData.plannedEnd ? new Date(formData.plannedEnd).toISOString() : null,
          effectiveStartDate: null,
          effectiveEndDate: null
        })
      });

      if (!res.ok) {
        const responseText = await res.text();
        let message = responseText;
        try {
          const errorBody = JSON.parse(responseText);
          message = errorBody.message || errorBody.detail || errorBody.error || responseText;
        } catch {
          message = responseText;
        }
        throw new Error(message || 'Failed to create harvest plan.');
      }

      toast.success("Harvest plan created!");
      setIsModalOpen(false);
      setFormData({ forestId: '', urgency: 'NORMAL', plannedStart: '', plannedEnd: '' });
      fetchData();
    } catch (error) {
      console.error(error);
      toast.error(error.message || 'Failed to create harvest plan.');
    }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return 'Not set';
    return new Date(dateStr).toLocaleDateString('en-US', { 
      month: 'short', day: 'numeric', year: 'numeric' 
    });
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
                    <Calendar size={12} /> Planned: {formatDate(harvest.plannedStartDate)}
                  </p>
                </div>
                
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

              {/* ✅ FIX #3: Fixed Pipeline Visualization - no cropping */}
              <div className="flex items-center gap-0 overflow-x-auto pb-2 pt-2">
                {STATUS_STEPS.map((step, idx) => {
                  const Icon = step.icon;
                  const isPast = idx < currentIdx;
                  const isCurrent = idx === currentIdx;
                  
                  return (
                    <React.Fragment key={step.key}>
                      <div className="flex flex-col items-center shrink-0">
                        <div 
                          className={`w-10 h-10 rounded-full flex items-center justify-center transition-all border-2 ${
                            isCurrent ? 'bg-olive-900 text-white border-olive-900 scale-110 shadow-md z-10' :
                            isPast ? 'bg-olive-100 text-olive-800 border-olive-300' :
                            'bg-white text-gray-300 border-gray-200'
                          }`}
                          title={step.label}
                        >
                          <Icon size={16} strokeWidth={2} />
                        </div>
                        <span className={`text-[9px] font-bold uppercase mt-1.5 text-center w-16 leading-tight ${
                          isCurrent ? 'text-olive-900' : isPast ? 'text-olive-700' : 'text-gray-300'
                        }`}>
                          {step.label}
                        </span>
                      </div>
                      
                      {idx < STATUS_STEPS.length - 1 && (
                        <div className={`h-0.5 w-8 shrink-0 mb-6 ${
                          isPast ? 'bg-olive-300' : 'bg-gray-200'
                        }`} />
                      )}
                    </React.Fragment>
                  );
                })}
              </div>

              <div className="mt-4 flex items-center justify-between pt-3 border-t border-gray-100">
                <span className="text-xs font-bold uppercase text-olive-700">
                  Current: {harvest.status.replace(/_/g, ' ')}
                </span>
                {/* ✅ FIX #2: View Details now works */}
                <button 
                  onClick={() => setViewDetails(harvest)}
                  className="text-xs font-bold text-gray-400 hover:text-olive-900 uppercase flex items-center gap-1 transition-colors"
                >
                  <Eye size={12} /> View Details
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Create Harvest Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white w-full max-w-lg p-8 card relative max-h-[90vh] overflow-y-auto">
            <button onClick={() => setIsModalOpen(false)} className="absolute top-4 right-4 text-gray-400 hover:text-black">
              <X size={24} />
            </button>
            <h2 className="text-2xl font-black mb-2">New Harvest Plan</h2>
            <p className="text-sm text-gray-500 mb-6">Schedule your next olive harvest</p>
            
            <form onSubmit={createHarvest} className="space-y-5">
              <div>
                <label className="block text-xs font-bold text-gray-400 uppercase mb-1.5">Select Forest</label>
                {getAvailableForests().length === 0 ? (
                  <div className="p-3 bg-amber-50 border-2 border-amber-200 text-amber-800 text-sm font-medium rounded-none">
                    A harvest plan requires a grove with no active plan and with every tree in the fruiting stage.
                  </div>
                ) : (
                  <select 
                    required
                    className="input-field w-full bg-white"
                    value={formData.forestId}
                    onChange={e => setFormData({...formData, forestId: e.target.value})}
                  >
                    <option value="">Choose a forest...</option>
                    {getAvailableForests().map(f => (
                      <option key={f.id} value={f.id}>
                        {f.name} ({f.trees?.length || 0} trees) • {f.location}
                      </option>
                    ))}
                  </select>
                )}
              </div>
              
              {/* ✅ FIX #4: Planned Start & End Dates */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase mb-1.5">Planned Start</label>
                  <input 
                    type="date" 
                    className="input-field w-full"
                    value={formData.plannedStart}
                    onChange={e => setFormData({...formData, plannedStart: e.target.value})}
                    min={new Date().toISOString().split('T')[0]}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase mb-1.5">Planned End</label>
                  <input 
                    type="date" 
                    className="input-field w-full"
                    value={formData.plannedEnd}
                    onChange={e => setFormData({...formData, plannedEnd: e.target.value})}
                    min={formData.plannedStart || new Date().toISOString().split('T')[0]}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-400 uppercase mb-1.5">Urgency Level</label>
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
                    Normal Priority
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
                    Urgent Priority
                  </button>
                </div>
              </div>

              <button type="submit" className="w-full btn-primary mt-2 py-3.5">Create Harvest Plan</button>
            </form>
          </div>
        </div>
      )}

      {/* ✅ FIX #2: View Details Modal */}
      {viewDetails && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white w-full max-w-2xl p-8 card relative max-h-[90vh] overflow-y-auto">
            <button onClick={() => setViewDetails(null)} className="absolute top-4 right-4 text-gray-400 hover:text-black">
              <X size={24} />
            </button>
            
            <div className="flex items-start justify-between mb-6">
              <div>
                <h2 className="text-2xl font-black text-olive-900">{viewDetails.forestName}</h2>
                <div className="flex items-center gap-2 mt-1 text-sm text-gray-500">
                  <MapPin size={14} /> {forests.find(f => f.id === viewDetails.forestId)?.location || 'Unknown Location'}
                </div>
              </div>
              {viewDetails.urgency === 'URGENT' && (
                <span className="px-3 py-1 bg-red-100 text-red-700 text-xs font-bold uppercase rounded-none border border-red-200">
                  Urgent
                </span>
              )}
            </div>

            {/* Status Pipeline in Details */}
            <div className="mb-8 p-4 bg-gray-50 border-2 border-gray-100 rounded-none">
              <p className="text-[10px] font-bold text-gray-400 uppercase mb-3">Current Status</p>
              <div className="flex items-center gap-2">
                {STATUS_STEPS.map((step, idx) => {
                  const Icon = step.icon;
                  const isPast = idx < STATUS_STEPS.findIndex(s => s.key === viewDetails.status);
                  const isCurrent = step.key === viewDetails.status;
                  return (
                    <React.Fragment key={step.key}>
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                        isCurrent ? 'bg-olive-900 text-white' : isPast ? 'bg-olive-200 text-olive-800' : 'bg-gray-200 text-gray-400'
                      }`}>
                        <Icon size={14} />
                      </div>
                      {idx < STATUS_STEPS.length - 1 && (
                        <div className={`h-0.5 w-4 ${isPast ? 'bg-olive-300' : 'bg-gray-200'}`} />
                      )}
                    </React.Fragment>
                  );
                })}
              </div>
              <p className="mt-2 text-sm font-bold text-olive-900 uppercase">{viewDetails.status.replace(/_/g, ' ')}</p>
            </div>

            {/* Dates Grid */}
            <div className="grid grid-cols-2 gap-4 mb-6">
              <DetailItem icon={Calendar} label="Planned Start" value={formatDate(viewDetails.plannedStartDate)} />
              <DetailItem icon={Calendar} label="Planned End" value={formatDate(viewDetails.plannedEndDate)} />
              <DetailItem icon={Clock} label="Effective Start" value={formatDate(viewDetails.effectiveStartDate)} highlight={!!viewDetails.effectiveStartDate} />
              <DetailItem icon={Clock} label="Effective End" value={formatDate(viewDetails.effectiveEndDate)} highlight={!!viewDetails.effectiveEndDate} />
            </div>

            {/* Stats */}
            <div className="grid grid-cols-2 gap-4">
              <DetailItem icon={Scale} label="Total Olive Weight" value={viewDetails.totalOliveWeightKg ? `${viewDetails.totalOliveWeightKg} KG` : 'Not recorded'} />
              <DetailItem icon={Droplets} label="Oil Produced" value={viewDetails.totalOilLiters ? `${viewDetails.totalOilLiters} Liters` : 'Not recorded'} />
            </div>

            {/* Audit Log */}
            {viewDetails.historyLog && viewDetails.historyLog.length > 0 && (
              <div className="mt-8 pt-6 border-t-2 border-gray-100">
                <p className="text-[10px] font-bold text-gray-400 uppercase mb-3">Activity Log</p>
                <div className="space-y-2">
                  {viewDetails.historyLog.slice().reverse().map((log, i) => (
                    <div key={i} className="flex items-start gap-3 text-sm">
                      <div className="w-2 h-2 rounded-full bg-olive-400 mt-1.5 shrink-0" />
                      <div>
                        <span className="font-bold text-olive-900">{log.action}</span>
                        <span className="text-gray-500"> by {log.actorRole}</span>
                        <p className="text-xs text-gray-400 font-mono mt-0.5">
                          {new Date(log.timestamp).toLocaleString()}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function DetailItem({ icon: Icon, label, value, highlight }) {
  return (
    <div className={`p-4 border-2 rounded-none ${highlight ? 'border-olive-300 bg-olive-50' : 'border-gray-100 bg-gray-50'}`}>
      <div className="flex items-center gap-2 mb-1">
        <Icon size={14} className={highlight ? 'text-olive-700' : 'text-gray-400'} />
        <span className="text-[10px] font-bold text-gray-400 uppercase">{label}</span>
      </div>
      <p className={`font-black ${highlight ? 'text-olive-900' : 'text-gray-700'}`}>{value}</p>
    </div>
  );
}