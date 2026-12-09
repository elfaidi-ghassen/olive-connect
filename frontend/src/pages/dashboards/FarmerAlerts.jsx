import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { 
  Plus, Bell, Clock, X, Send, Truck, Factory, Wrench, Users, HelpCircle, 
  CheckCircle2, AlertCircle, MessageSquare 
} from 'lucide-react';
import { toast } from 'sonner';

const ALERT_CATEGORIES = [
  { value: 'TRANSPORT', label: 'Transport / Logistics', icon: Truck },
  { value: 'PRESSING', label: 'Pressoir / Milling', icon: Factory },
  { value: 'EQUIPMENT', label: 'Equipment Repair', icon: Wrench },
  { value: 'LABOR', label: 'Labor / Workers', icon: Users },
  { value: 'OTHER', label: 'Other Request', icon: HelpCircle },
];

export function FarmerAlerts() {
  const { user } = useAuth();
  const [alerts, setAlerts] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [forests, setForests] = useState([]);
  
  const [formData, setFormData] = useState({ 
    forestId: '', message: '', urgency: 'NORMAL', 
    category: 'OTHER', targetServiceDate: '' 
  });

  useEffect(() => { fetchData(); }, []);

  // ✅ Silent polling every 5s
  useEffect(() => {
    const poll = async () => {
      try {
        const res = await fetch('/api/farmer/notifications/unread', { 
          headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } 
        });
        if (res.ok) setNotifications(await res.json());
      } catch (err) { /* silent fail */ }
    };
    poll();
    const id = setInterval(poll, 5000);
    return () => clearInterval(id);
  }, []);

  const fetchData = async () => {
    const token = localStorage.getItem('token');
    try {
      const [aRes, fRes] = await Promise.all([
        fetch('/api/farmer/alerts/my-forests', { headers: { Authorization: `Bearer ${token}` } }),
        fetch('/api/farmer/forests', { headers: { Authorization: `Bearer ${token}` } })
      ]);
      if (aRes.ok) setAlerts(await aRes.json());
      if (fRes.ok) setForests(await fRes.json());
    } catch (err) { console.error(err); }
  };

  const createAlert = async (e) => {
    e.preventDefault();
    const selectedForest = forests.find(f => f.id === formData.forestId);
    const payload = { ...formData, forestName: selectedForest?.name, targetServiceDate: formData.targetServiceDate || null };
    
    const res = await fetch('/api/farmer/alerts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${localStorage.getItem('token')}` },
      body: JSON.stringify(payload)
    });

    if (res.ok) {
      toast.success("Request submitted");
      setIsModalOpen(false);
      setFormData({ forestId: '', message: '', urgency: 'NORMAL', category: 'OTHER', targetServiceDate: '' });
      fetchData();
    } else {
      toast.error(await res.text());
    }
  };

  const markNotifRead = async (id) => {
    await fetch(`/api/farmer/notifications/${id}/read`, { 
      method: 'PATCH', headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } 
    });
    setNotifications(prev => prev.filter(n => n.id !== id));
  };

  const fmtDate = (d) => d ? new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '—';
  const fmtFull = (d) => d ? new Date(d).toLocaleString() : '—';

  return (
    <div className="space-y-8">
      {/* ✅ System-Aligned Header: Matches Harvests & Overview exactly */}
      <div className="flex items-center justify-between border-b-2 border-gray-100 pb-6">
        <div>
          <h1 className="text-4xl font-black text-olive-900 tracking-tight">Requests & Alerts</h1>
          <p className="text-gray-500 mt-2 font-medium">Coordinate services and track responses</p>
        </div>
        <div className="flex items-center gap-4">
          {notifications.length > 0 && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-olive-900 text-white text-xs font-bold rounded-none border border-olive-900">
              <Bell size={12} /> {notifications.length} Update{notifications.length !== 1 ? 's' : ''}
            </span>
          )}
          <button onClick={() => setIsModalOpen(true)} className="btn-primary flex items-center gap-2">
            <Plus size={18} /> New Request
          </button>
        </div>
      </div>

      {/* ✅ Inbox as a proper card matching the system */}
      {notifications.length > 0 && (
        <div className="card p-0 overflow-hidden border-2 border-olive-900/10">
          <div className="bg-olive-900 text-white px-6 py-3 flex items-center justify-between border-b-2 border-olive-800">
            <div className="flex items-center gap-2">
              <Bell size={16} />
              <span className="text-sm font-bold uppercase tracking-wider">Inbox</span>
            </div>
            <span className="text-xs text-olive-300">{notifications.length} unread</span>
          </div>
          <div className="divide-y divide-gray-100">
            {notifications.map(n => (
              <div key={n.id} className="px-6 py-4 flex items-center justify-between hover:bg-gray-50 transition-colors group">
                <div className="flex items-start gap-3">
                  <div className="w-2 h-2 rounded-none bg-olive-500 mt-1.5 shrink-0" />
                  <div>
                    <p className="text-sm font-medium text-gray-900">{n.message}</p>
                    <p className="text-xs text-gray-400 mt-0.5 font-mono">
                      {fmtFull(n.createdAt)}
                    </p>
                  </div>
                </div>
                <button 
                  onClick={() => markNotifRead(n.id)} 
                  className="opacity-0 group-hover:opacity-100 text-xs font-bold text-olive-700 hover:text-olive-900 uppercase tracking-wider transition-opacity"
                >
                  Mark Read
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ✅ Alerts List: Uses exact same card structure as Harvests */}
      <div className="space-y-4">
        <h2 className="text-xs font-bold text-gray-400 uppercase tracking-widest">Active Requests</h2>
        
        {alerts.length === 0 && (
          <div className="card p-12 text-center text-gray-400 border-2 border-dashed">
            <MessageSquare size={32} className="mx-auto mb-3 opacity-50" />
            <p className="font-medium">No active requests</p>
            <p className="text-xs mt-1 opacity-70">Create one when you need coordinator assistance</p>
          </div>
        )}

        {alerts.map(alert => (
          <div 
            key={alert.id} 
            className={`card p-6 border-2 transition-all hover:shadow-md ${
              alert.status === 'OPEN' 
                ? 'border-gray-200 bg-white' 
                : 'border-emerald-200 bg-emerald-50/30'
            }`}
          >
            <div className="flex justify-between items-start gap-4">
              <div className="flex-1 min-w-0">
                {/* Forest name + metadata using system typography */}
                <div className="flex items-center gap-2 mb-2 flex-wrap">
                  <h3 className="text-lg font-black text-olive-900 truncate">{alert.forestName}</h3>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 px-2 py-0.5 border border-gray-200 rounded-none bg-white">
                    {alert.category}
                  </span>
                  {alert.urgency === 'URGENT' && (
                    <span className="text-[10px] font-bold uppercase tracking-wider text-red-700 px-2 py-0.5 border border-red-200 rounded-none bg-red-50">
                      Urgent
                    </span>
                  )}
                </div>

                {/* Metadata row matching Harvests style */}
                <div className="flex items-center gap-4 text-xs font-mono text-gray-500 mb-3">
                  <span className="flex items-center gap-1">
                    <Clock size={11} /> Created {fmtDate(alert.createdAt)}
                  </span>
                  {alert.targetServiceDate && (
                    <span className="flex items-center gap-1 text-olive-700 font-semibold">
                      Needed by {fmtDate(alert.targetServiceDate)}
                    </span>
                  )}
                </div>

                <p className="text-sm text-gray-700 leading-relaxed mb-4">{alert.message}</p>

                {/* Agent Response: Uses same blockquote style as Harvest details */}
                {alert.agentResponse && (
                  <div className="bg-gray-50 border-2 border-gray-200 p-4 rounded-none">
                    <div className="flex items-center gap-2 mb-2">
                      <CheckCircle2 size={14} className="text-emerald-700" />
                      <span className="text-[10px] font-bold uppercase text-emerald-800 tracking-wider">Resolved by {alert.resolvedBy}</span>
                    </div>
                    <p className="text-sm text-gray-800">{alert.agentResponse}</p>
                    <p className="text-[10px] text-gray-400 mt-2 font-mono">
                      {fmtFull(alert.resolvedAt)}
                    </p>
                  </div>
                )}
              </div>

              {/* Status indicator matching Harvest pipeline style */}
              <div className="shrink-0 text-right">
                {alert.status === 'OPEN' ? (
                  <div className="flex flex-col items-end gap-1">
                    <AlertCircle size={20} className="text-olive-900" />
                    <span className="text-[10px] font-bold uppercase text-olive-900 tracking-wider">Open</span>
                  </div>
                ) : (
                  <div className="flex flex-col items-end gap-1">
                    <CheckCircle2 size={20} className="text-emerald-700" />
                    <span className="text-[10px] font-bold uppercase text-emerald-700 tracking-wider">Done</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Modal: Uses exact same structure as Harvest creation modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white w-full max-w-lg p-8 card relative max-h-[90vh] overflow-y-auto shadow-2xl">
            <button onClick={() => setIsModalOpen(false)} className="absolute top-4 right-4 text-gray-400 hover:text-black">
              <X size={24}/>
            </button>
            <h2 className="text-2xl font-black mb-1">New Request</h2>
            <p className="text-sm text-gray-500 mb-6">Submit a service request to coordinators</p>
            <form onSubmit={createAlert} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-400 uppercase mb-1">Target Forest</label>
                <select required className="input-field w-full bg-white" value={formData.forestId} 
                  onChange={e => setFormData({...formData, forestId: e.target.value})}>
                  <option value="">Select forest...</option>
                  {forests.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-400 uppercase mb-1">Category</label>
                <div className="grid grid-cols-2 gap-2">
                  {ALERT_CATEGORIES.map(cat => {
                    const Icon = cat.icon;
                    const isSelected = formData.category === cat.value;
                    return (
                      <button key={cat.value} type="button"
                        onClick={() => setFormData({...formData, category: cat.value})}
                        className={`p-3 border-2 rounded-none flex items-center gap-2 text-sm font-bold transition-all ${
                          isSelected ? 'border-olive-600 bg-olive-50 text-olive-900' : 'border-gray-200 text-gray-500 hover:border-gray-300'
                        }`}
                      >
                        <Icon size={16} /> {cat.label}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase mb-1">Urgency</label>
                  <select className="input-field w-full bg-white" value={formData.urgency} 
                    onChange={e => setFormData({...formData, urgency: e.target.value})}>
                    <option value="NORMAL">Normal</option>
                    <option value="URGENT">Urgent</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase mb-1">Needed By</label>
                  <input type="date" className="input-field w-full" value={formData.targetServiceDate} 
                    onChange={e => setFormData({...formData, targetServiceDate: e.target.value})} 
                    min={new Date().toISOString().split('T')[0]} />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-400 uppercase mb-1">Details</label>
                <textarea required rows={4} className="input-field w-full resize-none" 
                  placeholder="Quantities, specific requirements, context..." 
                  value={formData.message} 
                  onChange={e => setFormData({...formData, message: e.target.value})} />
              </div>
              <button type="submit" className="w-full btn-primary flex items-center justify-center gap-2 mt-2">
                <Send size={16}/> Submit Request
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}