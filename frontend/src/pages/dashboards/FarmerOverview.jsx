import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell 
} from 'recharts';
import { TreeDeciduous, Sprout, CheckCircle, AlertTriangle, Leaf, Activity, Droplets } from 'lucide-react';

// STRICT Monochromatic Olive Palette
const COLORS = ['#3A4D28', '#556B2F', '#8A9A5B', '#B5C498']; 

export function FarmerOverview() {
  const navigate = useNavigate();
  const [stats, setStats] = useState({
    totalForests: 0,
    totalTrees: 0,
    forestStatusBreakdown: {},
    treeLifecycleBreakdown: {}, // NEW: Deep tree-level stats
    avgYieldPerGrove: [],       // NEW: Yield analytics
    forestSizes: []
  });
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      const token = localStorage.getItem('token');
      if (!token) { navigate('/login'); return; }

      try {
        const res = await fetch('/api/farmer/forests', {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (res.ok) {
          const forests = await res.json();
          
          let totalTrees = 0;
          const forestStatusCounts = { growing: 0, ready_to_be_harvested: 0, harvested: 0 };
          const treeLifecycleCounts = { growing: 0, fruiting: 0, harvesting: 0, harvested: 0 };
          const sizeData = [];
          const yieldData = [];

          forests.forEach(f => {
            const trees = f.trees || [];
            const treeCount = trees.length;
            totalTrees += treeCount;
            
            // Forest-level status
            if (forestStatusCounts.hasOwnProperty(f.status)) {
              forestStatusCounts[f.status]++;
            }

            // Tree-level lifecycle aggregation
            trees.forEach(t => {
              if (treeLifecycleCounts.hasOwnProperty(t.lifecycleStatus)) {
                treeLifecycleCounts[t.lifecycleStatus]++;
              }
            });

            // Calculate average yield for this grove
            const totalYield = trees.reduce((sum, t) => sum + (t.lastYieldLiters || 0), 0);
            const avgYield = treeCount > 0 ? (totalYield / treeCount).toFixed(1) : 0;

            sizeData.push({
              name: f.name.length > 10 ? f.name.substring(0, 10) + '...' : f.name,
              trees: treeCount,
              full: f.name
            });

            yieldData.push({
              name: f.name.length > 8 ? f.name.substring(0, 8) + '..' : f.name,
              yield: parseFloat(avgYield),
              full: f.name
            });
          });

          setStats({
            totalForests: forests.length,
            totalTrees,
            forestStatusBreakdown: forestStatusCounts,
            treeLifecycleBreakdown: treeLifecycleCounts,
            avgYieldPerGrove: yieldData,
            forestSizes: sizeData
          });
        }
      } catch (err) { console.error(err); }
      finally { setIsLoading(false); }
    };

    fetchStats();
  }, [navigate]);

  const pieData = Object.entries(stats.treeLifecycleBreakdown).map(([key, value]) => ({
    name: key.toUpperCase(),
    value
  }));

  if (isLoading) return <div className="p-12 text-center font-mono text-olive-900">LOADING FIELD DATA...</div>;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-end justify-between border-b-2 border-gray-100 pb-6">
        <div>
          <h1 className="text-4xl font-black text-olive-900 tracking-tight">My Fields</h1>
          <p className="text-gray-500 mt-2 font-medium">Deep insights into your groves and tree health.</p>
        </div>
        <div className="hidden md:flex items-center gap-2 text-xs font-bold uppercase text-olive-600 bg-olive-50 px-3 py-1 border border-olive-200">
          <Activity size={14} /> Live Data
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard title="Total Forests" value={stats.totalForests} icon={TreeDeciduous} highlight />
        <StatCard title="Total Trees" value={stats.totalTrees.toLocaleString()} icon={Sprout} />
        <StatCard 
          title="Ready to Harvest" 
          value={stats.forestStatusBreakdown.ready_to_be_harvested || 0} 
          icon={CheckCircle} 
        />
        <StatCard 
          title="Growing / Fallow" 
          value={(stats.forestStatusBreakdown.growing || 0)} 
          icon={AlertTriangle} 
        />
      </div>

      {/* DEEP STATS ROW */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Tree Lifecycle Pie Chart */}
        <div className="card p-8 flex flex-col">
          <h3 className="text-lg font-black mb-8 flex items-center gap-2 text-olive-900 uppercase tracking-wide">
            <Sprout size={20} /> Individual Tree Status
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
                <Tooltip contentStyle={{ borderRadius: 0, border: '2px solid #e5e7eb', fontWeight: 'bold' }} />
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="text-center">
                <span className="block text-3xl font-black text-olive-900">{stats.totalTrees}</span>
                <span className="text-[10px] font-bold uppercase text-gray-400">Trees</span>
              </div>
            </div>
          </div>
          <div className="mt-8 space-y-3">
            {pieData.map((entry, index) => (
              <div key={entry.name} className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-3">
                  <div className="w-3 h-3 rounded-none" style={{ backgroundColor: COLORS[index % COLORS.length] }}></div>
                  <span className="font-bold text-gray-600 capitalize">{entry.name.toLowerCase()}</span>
                </div>
                <span className="font-black text-olive-900">{entry.value}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Average Yield Bar Chart */}
        <div className="card p-8">
          <h3 className="text-lg font-black mb-8 flex items-center gap-2 text-olive-900 uppercase tracking-wide">
            <Droplets size={20} /> Avg Yield (Liters/Tree)
          </h3>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.avgYieldPerGrove} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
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
                  contentStyle={{ borderRadius: 0, border: '2px solid #e5e7eb', fontWeight: 'bold' }}
                  formatter={(value, name, props) => [`${value} L`, props.payload.full]}
                />
                <Bar dataKey="yield" radius={[0, 0, 0, 0]} barSize={40}>
                  {stats.avgYieldPerGrove.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Original Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="card p-8 lg:col-span-2">
          <h3 className="text-lg font-black mb-8 flex items-center gap-2 text-olive-900 uppercase tracking-wide">
            <Leaf size={20} /> Trees per Grove
          </h3>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.forestSizes} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#9ca3af', fontSize: 11, fontWeight: 600 }} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#9ca3af', fontSize: 11, fontWeight: 600 }} />
                <Tooltip cursor={{ fill: '#f9fafb' }} contentStyle={{ borderRadius: 0, border: '2px solid #e5e7eb', fontWeight: 'bold' }} formatter={(value, name, props) => [`${value} Trees`, props.payload.full]} />
                <Bar dataKey="trees" radius={[0, 0, 0, 0]} barSize={40}>
                  {stats.forestSizes.map((entry, index) => (<Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-8 flex flex-col">
          <h3 className="text-lg font-black mb-8 flex items-center gap-2 text-olive-900 uppercase tracking-wide">
            <Activity size={20} /> Grove Status
          </h3>
          <div className="h-[250px] w-full relative">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={Object.entries(stats.forestStatusBreakdown).map(([k,v]) => ({name: k.replace(/_/g,' ').toUpperCase(), value: v}))} innerRadius={60} outerRadius={80} paddingAngle={2} dataKey="value" stroke="none">
                  {Object.entries(stats.forestStatusBreakdown).map((entry, index) => (<Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />))}
                </Pie>
                <Tooltip contentStyle={{ borderRadius: 0, border: '2px solid #e5e7eb', fontWeight: 'bold' }} />
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="text-center">
                <span className="block text-3xl font-black text-olive-900">{stats.totalForests}</span>
                <span className="text-[10px] font-bold uppercase text-gray-400">Groves</span>
              </div>
            </div>
          </div>
          <div className="mt-8 space-y-3">
            {Object.entries(stats.forestStatusBreakdown).map((entry, index) => (
              <div key={entry[0]} className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-3">
                  <div className="w-3 h-3 rounded-none" style={{ backgroundColor: COLORS[index % COLORS.length] }}></div>
                  <span className="font-bold text-gray-600 capitalize">{entry[0].replace(/_/g, ' ')}</span>
                </div>
                <span className="font-black text-olive-900">{entry[1]}</span>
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