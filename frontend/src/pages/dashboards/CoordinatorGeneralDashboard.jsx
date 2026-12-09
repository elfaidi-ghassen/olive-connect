import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  CheckCircle,
  ClipboardList,
  Factory,
  RefreshCw,
  Sprout,
  TreeDeciduous,
  Users,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

const COLORS = ['#3A4D28', '#556B2F', '#8A9A5B', '#B5C498'];

const HARVEST_STAGES = [
  'PLANNED',
  'GATHERING',
  'GATHERED',
  'IN_TRANSIT',
  'PRESSING',
  'PRESSED',
  'DELIVERED',
  'COMPLETED',
];

export function CoordinatorGeneralDashboard() {
  const navigate = useNavigate();
  const [overview, setOverview] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    const fetchOverview = async () => {
      const token = localStorage.getItem('token');
      if (!token) {
        navigate('/login');
        return;
      }

      setIsLoading(true);
      setError('');
      try {
        const response = await fetch('/api/coordinators/overview', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!response.ok) {
          throw new Error(`Overview request failed (${response.status})`);
        }
        setOverview(await response.json());
      } catch (requestError) {
        console.error(requestError);
        setError('Unable to load operational data. Please try again.');
      } finally {
        setIsLoading(false);
      }
    };

    fetchOverview();
  }, [navigate, refreshKey]);

  if (isLoading) {
    return <div className="p-12 text-center font-mono text-olive-900">LOADING OPERATIONS...</div>;
  }

  if (error || !overview) {
    return (
      <div className="card border-2 border-red-200 p-8 text-center">
        <AlertTriangle className="mx-auto mb-3 text-red-700" size={28} />
        <p className="font-bold text-gray-800">{error || 'Operational data is unavailable.'}</p>
        <button
          onClick={() => setRefreshKey((key) => key + 1)}
          className="btn-secondary mt-5 inline-flex items-center gap-2"
        >
          <RefreshCw size={16} /> Retry
        </button>
      </div>
    );
  }

  const harvestData = HARVEST_STAGES.map((status) => ({
    name: status.replace(/_/g, ' '),
    value: overview.harvestStatusBreakdown?.[status] || 0,
  }));
  const forestData = Object.entries(overview.forestStatusBreakdown || {}).map(([status, value]) => ({
    name: status.replace(/_/g, ' '),
    value,
  }));

  return (
    <div className="space-y-8">
      <div className="flex items-end justify-between border-b-2 border-gray-100 pb-6">
        <div>
          <h1 className="text-4xl font-black tracking-tight text-olive-900">Operations Overview</h1>
          <p className="mt-2 font-medium text-gray-500">A live view of farmers, groves, and harvest activity.</p>
        </div>
        <button
          onClick={() => setRefreshKey((key) => key + 1)}
          className="hidden items-center gap-2 border border-olive-200 bg-olive-50 px-3 py-1 text-xs font-bold uppercase text-olive-700 transition-colors hover:bg-olive-100 md:flex"
        >
          <RefreshCw size={14} /> Refresh data
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
        <StatCard title="Farmers" value={overview.farmerCount} icon={Users} highlight />
        <StatCard title="Total Groves" value={overview.forestCount} icon={TreeDeciduous} />
        <StatCard title="Trees Managed" value={overview.totalTrees?.toLocaleString()} icon={Sprout} />
        <StatCard title="Active Harvests" value={overview.activeHarvestCount} icon={ClipboardList} />
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        <div className="card p-8 lg:col-span-2">
          <h2 className="mb-8 flex items-center gap-2 text-lg font-black uppercase tracking-wide text-olive-900">
            <BarChart3 size={20} /> Harvest Pipeline
          </h2>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={harvestData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
                <XAxis
                  dataKey="name"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#9ca3af', fontSize: 10, fontWeight: 600 }}
                  angle={-20}
                  textAnchor="end"
                  height={55}
                />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#9ca3af', fontSize: 11, fontWeight: 600 }} />
                <Tooltip
                  cursor={{ fill: '#f9fafb' }}
                  contentStyle={{ borderRadius: 0, border: '2px solid #e5e7eb', fontWeight: 'bold' }}
                />
                <Bar dataKey="value" name="Harvests" radius={[0, 0, 0, 0]} barSize={32}>
                  {harvestData.map((entry, index) => (
                    <Cell key={entry.name} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card flex flex-col p-8">
          <h2 className="mb-8 flex items-center gap-2 text-lg font-black uppercase tracking-wide text-olive-900">
            <Activity size={20} /> Grove Status
          </h2>
          <div className="relative h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={forestData} innerRadius={60} outerRadius={80} paddingAngle={2} dataKey="value" stroke="none">
                  {forestData.map((entry, index) => (
                    <Cell key={entry.name} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ borderRadius: 0, border: '2px solid #e5e7eb', fontWeight: 'bold' }} />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <div className="text-center">
                <span className="block text-3xl font-black text-olive-900">{overview.forestCount}</span>
                <span className="text-[10px] font-bold uppercase text-gray-400">Groves</span>
              </div>
            </div>
          </div>
          <div className="mt-8 space-y-3">
            {forestData.map((entry, index) => (
              <div key={entry.name} className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-3">
                  <span className="h-3 w-3" style={{ backgroundColor: COLORS[index % COLORS.length] }} />
                  <span className="font-bold capitalize text-gray-600">{entry.name}</span>
                </div>
                <span className="font-black text-olive-900">{entry.value}</span>
              </div>
            ))}
            {forestData.length === 0 && <p className="text-sm text-gray-400">No groves registered yet.</p>}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        <section className="card p-8 lg:col-span-2">
          <div className="mb-6 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-lg font-black uppercase tracking-wide text-olive-900">
              <Factory size={20} /> Active Harvests
            </h2>
            <span className="border border-olive-200 bg-olive-50 px-2 py-1 text-xs font-black text-olive-700">
              {overview.activeHarvestCount}
            </span>
          </div>
          {overview.activeHarvests?.length > 0 ? (
            <div className="divide-y-2 divide-gray-100">
              {overview.activeHarvests.map((harvest) => (
                <div key={harvest.id} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="font-black text-olive-900">{harvest.forestName || 'Unnamed grove'}</p>
                    <p className="mt-1 text-xs font-medium text-gray-500">
                      Farmer: {harvest.farmerName || 'Unknown'}{harvest.plannedStartDate && ` · Planned ${formatDate(harvest.plannedStartDate)}`}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {harvest.urgency === 'URGENT' && (
                      <span className="flex items-center gap-1 border border-red-200 bg-red-50 px-2 py-1 text-[10px] font-black uppercase text-red-700">
                        <AlertTriangle size={12} /> Urgent
                      </span>
                    )}
                    <span className="border border-gray-200 bg-gray-50 px-2 py-1 text-[10px] font-black uppercase text-gray-600">
                      {String(harvest.status || 'UNKNOWN').replace(/_/g, ' ')}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="border-2 border-dashed border-gray-200 p-8 text-center text-sm font-medium text-gray-400">
              No active harvests at the moment.
            </div>
          )}
        </section>

        <section className="space-y-4">
          <StatCard title="Open Requests" value={overview.openRequestCount} icon={AlertTriangle} />
          <StatCard title="Urgent Requests" value={overview.urgentRequestCount} icon={AlertTriangle} />
          <StatCard title="Completed Harvests" value={overview.completedHarvestCount} icon={CheckCircle} />
          <div className="grid grid-cols-2 gap-3">
            <button onClick={() => navigate('/coord-general/farmers')} className="btn-secondary flex items-center justify-center gap-2 text-xs">
              <Users size={15} /> Farmers
            </button>
            <button onClick={() => navigate('/coord-general/reports')} className="btn-secondary flex items-center justify-center gap-2 text-xs">
              <BarChart3 size={15} /> Reports
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}

function StatCard({ title, value, icon: Icon, highlight = false }) {
  return (
    <div className={`flex items-center justify-between rounded-none border-2 p-6 ${
      highlight ? 'border-olive-900 bg-olive-900 text-white' : 'border-gray-100 bg-white text-olive-900'
    }`}>
      <div>
        <p className={`mb-1 text-xs font-black uppercase tracking-widest ${highlight ? 'text-olive-200' : 'text-gray-400'}`}>
          {title}
        </p>
        <p className="text-4xl font-black">{value ?? 0}</p>
      </div>
      <Icon size={28} strokeWidth={1.5} className={highlight ? 'text-olive-300' : 'text-olive-600'} />
    </div>
  );
}

function formatDate(date) {
  return new Date(date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}