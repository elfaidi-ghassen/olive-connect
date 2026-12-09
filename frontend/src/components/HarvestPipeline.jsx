import React, { useState } from 'react';
import { CheckCircle2, ArrowRight, Droplets, Scale, Truck, Factory, PackageCheck, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';

const STATUS_FLOW = [
  { key: 'PLANNED', label: 'Planned', icon: AlertCircle, color: 'bg-gray-100 text-gray-600' },
  { key: 'GATHERING', label: 'Gathering', icon: Scale, color: 'bg-emerald-50 text-emerald-700' },
  { key: 'GATHERED', label: 'Gathered', icon: PackageCheck, color: 'bg-blue-50 text-blue-700' },
  { key: 'IN_TRANSIT', label: 'In Transit', icon: Truck, color: 'bg-amber-50 text-amber-700' },
  { key: 'PRESSING', label: 'Pressing', icon: Factory, color: 'bg-olive-50 text-olive-800' },
  { key: 'PRESSED', label: 'Pressed', icon: Droplets, color: 'bg-yellow-50 text-yellow-700' },
  { key: 'DELIVERED', label: 'Delivered', icon: CheckCircle2, color: 'bg-green-50 text-green-700' },
  { key: 'COMPLETED', label: 'Completed', icon: CheckCircle2, color: 'bg-olive-900 text-white' },
];

export function HarvestPipeline({ harvest, onUpdateStatus }) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [nextStatus, setNextStatus] = useState('');
  const [inputs, setInputs] = useState({ weightKg: '', oilLiters: '' });

  // Determine what inputs are needed for the NEXT status
  const getRequiredInputs = (current, next) => {
    if (current === 'GATHERING' && next === 'GATHERED') return ['weightKg'];
    if (current === 'PRESSING' && next === 'PRESSED') return ['oilLiters'];
    return [];
  };

  const handleAdvance = () => {
    const currentIndex = STATUS_FLOW.findIndex(s => s.key === harvest.status);
    if (currentIndex < STATUS_FLOW.length - 1) {
      const next = STATUS_FLOW[currentIndex + 1].key;
      setNextStatus(next);
      setInputs({ weightKg: '', oilLiters: '' });
      setIsModalOpen(true);
    }
  };

  const submitUpdate = async () => {
    try {
      await onUpdateStatus(harvest.id, nextStatus, inputs.weightKg || null, inputs.oilLiters || null);
      toast.success(`Harvest moved to ${nextStatus}`);
      setIsModalOpen(false);
    } catch (err) {
      toast.error(err.message || 'Failed to update status');
    }
  };

  const currentIdx = STATUS_FLOW.findIndex(s => s.key === harvest.status);
  const canAdvance = currentIdx < STATUS_FLOW.length - 1;

  return (
    <div className="card p-6 space-y-6">
      {/* Pipeline Visualizer */}
      <div className="flex items-center justify-between overflow-x-auto pb-4 gap-2">
        {STATUS_FLOW.map((step, idx) => {
          const isActive = idx === currentIdx;
          const isPast = idx < currentIdx;
          const Icon = step.icon;
          
          return (
            <div key={step.key} className="flex flex-col items-center min-w-[80px]">
              <div className={`w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all ${
                isActive ? step.color + ' border-current scale-110 shadow-md' :
                isPast ? 'bg-olive-900 text-white border-olive-900' :
                'bg-white text-gray-300 border-gray-200'
              }`}>
                <Icon size={18} />
              </div>
              <span className={`text-[10px] font-bold uppercase mt-2 text-center ${
                isActive ? 'text-olive-900' : isPast ? 'text-olive-700' : 'text-gray-400'
              }`}>
                {step.label}
              </span>
            </div>
          );
        })}
      </div>

      {/* Action Bar */}
      <div className="flex items-center justify-between pt-4 border-t-2 border-gray-100">
        <div className="text-sm text-gray-500">
          Current: <span className="font-black text-olive-900">{harvest.status}</span>
          {harvest.urgency === 'URGENT' && (
            <span className="ml-3 px-2 py-0.5 bg-red-100 text-red-700 text-xs font-bold uppercase rounded-none">Urgent</span>
          )}
        </div>
        
        {canAdvance ? (
          <button 
            onClick={handleAdvance}
            className="btn-primary flex items-center gap-2"
          >
            Advance Status <ArrowRight size={16} />
          </button>
        ) : (
          <span className="text-xs font-bold text-gray-400 uppercase">Cycle Complete</span>
        )}
      </div>

      {/* Input Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-md p-8 card relative">
            <h3 className="text-xl font-black mb-4">Confirm: {nextStatus.replace(/_/g, ' ')}</h3>
            
            <div className="space-y-4 mb-6">
              {getRequiredInputs(harvest.status, nextStatus).includes('weightKg') && (
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase mb-1">Total Olive Weight (KG)</label>
                  <input 
                    type="number" 
                    step="0.1"
                    className="input-field w-full"
                    value={inputs.weightKg}
                    onChange={e => setInputs({...inputs, weightKg: e.target.value})}
                    placeholder="e.g., 1500"
                  />
                </div>
              )}
              
              {getRequiredInputs(harvest.status, nextStatus).includes('oilLiters') && (
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase mb-1">Oil Produced (Liters)</label>
                  <input 
                    type="number" 
                    step="0.1"
                    className="input-field w-full"
                    value={inputs.oilLiters}
                    onChange={e => setInputs({...inputs, oilLiters: e.target.value})}
                    placeholder="e.g., 225"
                  />
                </div>
              )}
            </div>

            <div className="flex gap-3">
              <button onClick={() => setIsModalOpen(false)} className="btn-secondary flex-1">Cancel</button>
              <button onClick={submitUpdate} className="btn-primary flex-1">Confirm</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}