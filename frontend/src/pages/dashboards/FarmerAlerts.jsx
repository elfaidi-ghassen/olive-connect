import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { 
  Plus, Bell, Clock, X, Send, Truck, Factory, Wrench, Users, HelpCircle, 
  CheckCircle2, AlertCircle, MessageSquare, ArrowUpRight 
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
    <div className="max-w-4xl mx-auto py-12 px-6">
      {/* ✅ Minimal Header */}
      <div className="flex items-end justify-between mb-12 border-b border-gray-200 pb-6">
        <div>
          <h1 className="text-4xl font-black text-olive-950 tracking-tight leading-none">Requests</h1>
          <p className="text-sm text-gray-400 mt-3 font-medium">Service coordination & agent communication</p>
        </div>
        <div className="flex items-center gap-4">
          {notifications.length > 0 && (
            <button onClick={() => document.getElementById('inbox-section')?.scrollIntoView({ behavior: 'smooth' })} 
              className="flex items-center gap-2 text-sm font-bold text-olive-900 hover:text-olive-700 transition-colors">
              <Bell size={16} /> {notifications.length} update{notifications.length !== 1 ? 's' : ''}
            </button>
          )}
          <button onClick={() => setIsModalOpen(true)} className="btn-primary flex items-center gap-2">
            <Plus size={18} /> New Request
          </button>
        </div>
      </div>

      {/* ✅ Inbox as a discrete section, not a floating card */}
      {notifications.length > 0 && (
        <div id="inbox-section" className="mb-16">
          <h2 className="text-[10px] font-bold text-gray-400 uppercase tracking-[0.2em] mb-4">Inbox</h2>
          <div className="border-t border-gray-200 divide-y divide-gray-100">
            {notifications.map(n => (
              <div key={n.id} className="py-5 flex items-start justify-between group">
                <div className="flex gap-4">
                  <div className="w-1.5 h-1.5 rounded-full bg-olive-900 mt-2 shrink-0" />
                  <div>
                    <p className="text-base font-medium text-gray-900 leading-snug">{n.message}</p>
                    <p className="text-xs text-gray-400 font-mono mt-1">{fmtFull(n.createdAt)}</p>
                  </div>
                </div>
                <button onClick={() => markNotifRead(n.id)} 
                  className="opacity-0 group-hover:opacity-100 text-xs font-bold text-gray-400 hover:text-olive-900 uppercase tracking-wider transition-all">
                  Dismiss
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ✅ Alerts as a clean ledger list */}
      <div>
        <h2 className="text-[10px] font-bold text-gray-400 uppercase tracking-[0.2em] mb-4">Active Requests</h2>
        
        {alerts.length === 0 && (
          <div className="py-20 text-center border-t border-gray-200">
            <MessageSquare size={24} className="mx-auto text-gray-300 mb-3" />
            <p className="text-sm text-gray-400 font-medium">No active requests</p>
          </div>
        )}

        <div className="border-t border-gray-200 divide-y divide-gray-100">
          {alerts.map(alert => (
            <div key={alert.id} className="py-8 group">
              <div className="flex items-start justify-between gap-6">
                <div className="flex-1 min-w-0">
                  {/* Forest name + category on same line, separated by subtle divider */}
                  <div className="flex items-center gap-3 mb-3">
                    <h3 className="text-lg font-black text-olive-950 truncate">{alert.forestName}</h3>
                    <span className="text-gray-300 text-sm">/</span>
                    <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">{alert.category}</span>
                    {alert.urgency === 'URGENT' && (
                      <>
                        <span className="text-gray-300 text-sm">/</span>
                        <span className="text-xs font-bold text-red-700 uppercase tracking-wider">Urgent</span>
                      </>
                    )}
                  </div>

                  <p className="text-sm text-gray-600 leading-relaxed mb-4 max-w-2xl">{alert.message}</p>

                  {/* Metadata row: only dates, no icons */}
                  <div className="flex items-center gap-6 text-xs font-mono text-gray-400">
                    <span>Created {fmtDate(alert.createdAt)}</span>
                    {alert.targetServiceDate && (
                      <span className="text-olive-800 font-semibold">Needed by {fmtDate(alert.targetServiceDate)}</span>
                    )}
                  </div>

                  {/* Agent response as indented blockquote, not a colored box */}
                  {alert.agentResponse && (
                    <blockquote className="mt-5 pl-5 border-l-2 border-olive-900/20">
                      <p className="text-sm text-gray-800 leading-relaxed">{alert.agentResponse}</p>
                      <footer className="text-[10px] text-gray-400 font-mono mt-2 uppercase tracking-wider">
                        Resolved by {alert.resolvedBy} • {fmtFull(alert.resolvedAt)}
                      </footer>
                    </blockquote>
                  )}
                </div>

                {/* Status as pure typography, no icons, no colors */}
                <div className="shrink-0 text-right pt-1">
                  <span className={`text-xs font-black uppercase tracking-[0.15em] ${
                    alert.status === 'OPEN' ? 'text-olive-950' : 'text-emerald-800'
                  }`}>
                    {alert.status === 'OPEN' ? 'Pending' : 'Resolved'}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Modal kept minimal and consistent with the ledger aesthetic */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-6 backdrop-blur-sm">
          <div className="bg-white w-full max-w-lg p-10 shadow-2xl relative">
            <button onClick={() => setIsModalOpen(false)} className="absolute top-6 right-6 text-gray-400 hover:text-black">
              <X size={20}/>
            </button>
            <h2 className="text-2xl font-black text-olive-950 mb-1">New Request</h2>
            <p className="text-sm text-gray-400 mb-8">Submit a service request to coordinators</p>
            <form onSubmit={createAlert} className="space-y-5">
              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2">Target Forest</label>
                <select required className="input-field w-full bg-white" value={formData.forestId} 
                  onChange={e => setFormData({...formData, forestId: e.target.value})}>
                  <option value="">Select forest...</option>
                  {forests.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2">Category</label>
                <div className="grid grid-cols-2 gap-2">
                  {ALERT_CATEGORIES.map(cat => {
                    const Icon = cat.icon;
                    const isSelected = formData.category === cat.value;
                    return (
                      <button key={cat.value} type="button"
                        onClick={() => setFormData({...formData, category: cat.value})}
                        className={`p-3 border text-sm font-bold transition-all flex items-center gap-2 ${
                          isSelected ? 'border-olive-900 bg-olive-950 text-white' : 'border-gray-200 text-gray-500 hover:border-gray-300'
                        }`}
                      >
                        <Icon size={14} /> {cat.label}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2">Urgency</label>
                  <select className="input-field w-full bg-white" value={formData.urgency} 
                    onChange={e => setFormData({...formData, urgency: e.target.value})}>
                    <option value="NORMAL">Normal</option>
                    <option value="URGENT">Urgent</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2">Needed By</label>
                  <input type="date" className="input-field w-full" value={formData.targetServiceDate} 
                    onChange={e => setFormData({...formData, targetServiceDate: e.target.value})} 
                    min={new Date().toISOString().split('T')[0]} />
                </div>
              </div>
              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2">Details</label>
                <textarea required rows={4} className="input-field w-full resize-none" 
                  placeholder="Quantities, specific requirements, context..." 
                  value={formData.message} 
                  onChange={e => setFormData({...formData, message: e.target.value})} />
              </div>
              <button type="submit" className="w-full btn-primary flex items-center justify-center gap-2 mt-4">
                <Send size={16}/> Submit Request
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}