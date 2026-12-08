import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell
} from 'recharts';
import { Users, Sprout, Factory, ClipboardList, Shield, TrendingUp, Activity } from 'lucide-react';

// Monochromatic Olive Palette
const COLORS = ['#3A4D28', '#556B2F', '#8A9A5B', '#B5C498']; 
// Dark Olive, Primary Olive, Sage, Pale Olive

export function AdminOverview() {
  const navigate = useNavigate();
  const [stats, setStats] = useState({ total: 0, roles: {} });
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      const token = localStorage.getItem('token');
      if (!token) { navigate('/login'); return; }

      try {
        const res = await fetch('/api/admin/users', {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (res.ok) {
          const users = await res.json();
          const roleCounts = {};
          
          users.forEach(u => {
            roleCounts[u.role] = (roleCounts[u.role] || 0) + 1;
          });

          setStats({
            total: users.length,
            roles: roleCounts
          });
        }
      } catch (err) { console.error(err); }
      finally { setIsLoading(false); }
    };

    fetchStats();
  }, [navigate]);

  // Prepare data for charts
  const pieData = Object.keys(stats.roles).map(role => ({
    name: role.replace('_', ' '),
    value: stats.roles[role]
  }));

  const barData = [
    { name: 'Farmers', value: stats.roles.farmer || 0 },
    { name: 'Coord. Gen', value: stats.roles.coordinator_general || 0 },
    { name: 'Coord. Press', value: stats.roles.coordinator_pressoir || 0 },
    { name: 'Admins', value: stats.roles.admin || 0 },
  ];

  if (isLoading) return <div className="p-12 text-center font-mono text-olive-900">LOADING STATISTICS...</div>;

  return (
    <div className="space-y-8">
      <div className="flex items-end justify-between border-b-2 border-gray-100 pb-6">
        <div>
          <h1 className="text-4xl font-black text-olive-900 tracking-tight">Platform Overview</h1>
          <p className="text-gray-500 mt-2 font-medium">Real-time insights into Olive-Connect operations.</p>
        </div>
        <div className="hidden md:flex items-center gap-2 text-xs font-bold uppercase text-olive-600 bg-olive-50 px-3 py-1 border border-olive-200">
          <Activity size={14} /> Live Data
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard title="Total Users" value={stats.total} icon={Users} />
        <StatCard title="Active Farmers" value={stats.roles.farmer || 0} icon={Sprout} highlight />
        <StatCard title="Coordinators" value={(stats.roles.coordinator_general || 0) + (stats.roles.coordinator_pressoir || 0)} icon={ClipboardList} />
        <StatCard title="Administrators" value={stats.roles.admin || 0} icon={Shield} />
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Bar Chart - Takes up 2 columns */}
        <div className="card p-8 lg:col-span-2">
          <h3 className="text-lg font-black mb-8 flex items-center gap-2 text-olive-900 uppercase tracking-wide">
            <TrendingUp size={20} /> User Distribution
          </h3>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={barData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
                <XAxis 
                  dataKey="name" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fill: '#9ca3af', fontSize: 11, fontWeight: 600 }} 
                  dy={10} 
                />
                <YAxis 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fill: '#9ca3af', fontSize: 11, fontWeight: 600 }} 
                />
                <Tooltip 
                  cursor={{ fill: '#f9fafb' }}
                  contentStyle={{ 
                    borderRadius: 0, 
                    border: '2px solid #e5e7eb', 
                    boxShadow: 'none',
                    fontFamily: 'sans-serif',
                    fontWeight: 'bold'
                  }}
                />
                <Bar dataKey="value" radius={[0, 0, 0, 0]} barSize={40}>
                  {barData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Pie Chart - Takes up 1 column */}
        <div className="card p-8 flex flex-col">
          <h3 className="text-lg font-black mb-8 flex items-center gap-2 text-olive-900 uppercase tracking-wide">
            <Factory size={20} /> Role Breakdown
          </h3>
          <div className="h-[250px] w-full relative">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={2}
                  dataKey="value"
                  stroke="none"
                >
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ borderRadius: 0, border: '2px solid #e5e7eb', fontWeight: 'bold' }}
                />
              </PieChart>
            </ResponsiveContainer>
            {/* Center Text for Donut Chart */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="text-center">
                <span className="block text-3xl font-black text-olive-900">{stats.total}</span>
                <span className="text-[10px] font-bold uppercase text-gray-400">Total</span>
              </div>
            </div>
          </div>
          <div className="mt-8 space-y-3">
            {pieData.map((entry, index) => (
              <div key={entry.name} className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-3">
                  <div className="w-3 h-3 rounded-none" style={{ backgroundColor: COLORS[index % COLORS.length] }}></div>
                  <span className="font-bold text-gray-600 capitalize">{entry.name}</span>
                </div>
                <span className="font-black text-olive-900">{entry.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({ title, value, icon: Icon, highlight }) {
  return (
    <div className={`p-6 border-2 rounded-none flex items-center justify-between transition-all hover:-translate-y-1 hover:shadow-lg ${
      highlight ? 'bg-olive-900 border-olive-900 text-white' : 'bg-white border-gray-100 text-olive-900'
    }`}>
      <div>
        <p className={`text-xs font-black uppercase tracking-widest mb-1 ${highlight ? 'text-olive-200' : 'text-gray-400'}`}>{title}</p>
        <p className="text-4xl font-black">{value}</p>
      </div>
      <Icon size={28} strokeWidth={1.5} className={highlight ? 'text-olive-300' : 'text-olive-600'} />
    </div>
  );
}