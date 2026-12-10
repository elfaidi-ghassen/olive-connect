import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  BarChart3,
  ClipboardList,
  Droplets,
  Factory,
  PackageCheck,
  RefreshCw,
  Truck,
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
const PRESSING_STAGES = ['IN_TRANSIT', 'PRESSING', 'PRESSED', 'DELIVERED'];
const ACTIVE_PRESSING_STAGES = new Set(['IN_TRANSIT', 'PRESSING', 'PRESSED']);

export function CoordinatorPressoirDashboard() {
  const navigate = useNavigate();
  const [harvests, setHarvests] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    const fetchHarvests = async () => {
      const token = localStorage.getItem('token');
      if (!token) {
        navigate('/login');
        return;
      }

      setIsLoading(true);
      setError('');
      try {
        const response = await fetch('/api/coordinators/harvest-plans', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!response.ok) {
          throw new Error(`Harvest plans request failed (${response.status})`);
        }
        const plans = await response.json();
        setHarvests(plans.map(({ harvest, ...progress }) => ({ ...harvest, ...progress })));
      } catch (requestError) {
        console.error(requestError);
        setError('Unable to load production data. Please try again.');
      } finally {
        setIsLoading(false);
      }
    };

    fetchHarvests();
  }, [navigate, refreshKey]);

  const stageCounts = useMemo(
    () => Object.fromEntries(PRESSING_STAGES.map((status) => [
      status,
      harvests.filter((harvest) => harvest.status === status).length,
    ])),
    [harvests],
  );
  const pressingPipelineCount = Object.values(stageCounts).reduce((total, count) => total + count, 0);
  const totalOilLiters = harvests.reduce((total, harvest) => {
    const liters = Number(harvest.totalOilLiters);
    return Number.isFinite(liters) ? total + liters : total;
  }, 0);

  const activeBatches = useMemo(
    () => harvests
      .filter((harvest) => ACTIVE_PRESSING_STAGES.has(harvest.status))
      .sort((first, second) => {
        if (first.urgency === 'URGENT' && second.urgency !== 'URGENT') return -1;
        if (second.urgency === 'URGENT' && first.urgency !== 'URGENT') return 1;
        return new Date(first.plannedStartDate || 0) - new Date(second.plannedStartDate || 0);
      })
      .slice(0, 6),
    [harvests],
  );
  const oilProductionData = useMemo(
    () => harvests
      .filter((harvest) => Number(harvest.totalOilLiters) > 0)
      .sort((first, second) => Number(second.totalOilLiters) - Number(first.totalOilLiters))
      .slice(0, 6)
      .map((harvest) => ({
        name: shortenName(harvest.forestName || 'Unnamed grove'),
        full: harvest.forestName || 'Unnamed grove',
        liters: Number(harvest.totalOilLiters),
      })),
    [harvests],
  );

  if (isLoading) {
    return <div className="p-12 text-center font-mono text-olive-900">LOADING PRESSING OPERATIONS...</div>;
  }

  if (error) {
    return (
      <div className="card border-2 border-red-200 p-8 text-center">
        <AlertTriangle className="mx-auto mb-3 text-red-700" size={28} />
        <p className="font-bold text-gray-800">{error}</p>
        <button
          onClick={() => setRefreshKey((key) => key + 1)}
          className="btn-secondary mt-5 inline-flex items-center gap-2"
        >
          <RefreshCw size={16} /> Retry
        </button>
      </div>
    );
  }

  const pipelineData = PRESSING_STAGES.map((status) => ({
    name: status.replace(/_/g, ' '),
    value: stageCounts[status],
  }));
  const distributionData = pipelineData.filter((stage) => stage.value > 0);

  return (
    <div className="space-y-8">
      <div className="flex items-end justify-between border-b-2 border-gray-100 pb-6">
        <div>
          <h1 className="text-4xl font-black tracking-tight text-olive-900">Pressing Overview</h1>
          <p className="mt-2 font-medium text-gray-500">A live view of mill intake, pressing activity, and oil production.</p>
        </div>
        <button
          onClick={() => setRefreshKey((key) => key + 1)}
          className="hidden items-center gap-2 border border-olive-200 bg-olive-50 px-3 py-1 text-xs font-bold uppercase text-olive-700 transition-colors hover:bg-olive-100 md:flex"
        >
          <RefreshCw size={14} /> Refresh data
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
        <StatCard title="Awaiting Intake" value={stageCounts.IN_TRANSIT} icon={Truck} highlight />
        <StatCard title="Currently Pressing" value={stageCounts.PRESSING} icon={Factory} />
        <StatCard title="Pressed Batches" value={stageCounts.PRESSED} icon={PackageCheck} />
        <StatCard title="Oil Produced" value={`${totalOilLiters.toLocaleString(undefined, { maximumFractionDigits: 1 })} L`} icon={Droplets} />
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        <section className="card p-8 lg:col-span-2">
          <h2 className="mb-8 flex items-center gap-2 text-lg font-black uppercase tracking-wide text-olive-900">
            <BarChart3 size={20} /> Pressing Pipeline
          </h2>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={pipelineData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
                <XAxis
                  dataKey="name"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#9ca3af', fontSize: 10, fontWeight: 600 }}
                  angle={-15}
                  textAnchor="end"
                  height={50}
                />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#9ca3af', fontSize: 11, fontWeight: 600 }} />
                <Tooltip
                  cursor={{ fill: '#f9fafb' }}
                  contentStyle={{ borderRadius: 0, border: '2px solid #e5e7eb', fontWeight: 'bold' }}
                />
                <Bar dataKey="value" name="Harvests" radius={[0, 0, 0, 0]} barSize={36}>
                  {pipelineData.map((stage, index) => (
                    <Cell key={stage.name} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="card flex flex-col p-8">
          <h2 className="mb-8 flex items-center gap-2 text-lg font-black uppercase tracking-wide text-olive-900">
            <Factory size={20} /> Batch Status
          </h2>
          <div className="relative h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={distributionData}
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={2}
                  dataKey="value"
                  stroke="none"
                >
                  {distributionData.map((stage, index) => (
                    <Cell key={stage.name} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ borderRadius: 0, border: '2px solid #e5e7eb', fontWeight: 'bold' }} />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <div className="text-center">
                <span className="block text-3xl font-black text-olive-900">{pressingPipelineCount}</span>
                <span className="text-[10px] font-bold uppercase text-gray-400">In Pipeline</span>
              </div>
            </div>
          </div>
          <div className="mt-8 space-y-3">
            {distributionData.map((stage, index) => (
              <div key={stage.name} className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-3">
                  <span className="h-3 w-3" style={{ backgroundColor: COLORS[index % COLORS.length] }} />
                  <span className="font-bold capitalize text-gray-600">{stage.name.toLowerCase()}</span>
                </div>
                <span className="font-black text-olive-900">{stage.value}</span>
              </div>
            ))}
            {distributionData.length === 0 && (
              <p className="text-sm text-gray-400">No harvests have reached the pressing pipeline yet.</p>
            )}
          </div>
        </section>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        <section className="card p-8 lg:col-span-2">
          <div className="mb-6 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-lg font-black uppercase tracking-wide text-olive-900">
              <Factory size={20} /> Active Pressing Queue
            </h2>
            <span className="border border-olive-200 bg-olive-50 px-2 py-1 text-xs font-black text-olive-700">
              {activeBatches.length}
            </span>
          </div>
          {activeBatches.length > 0 ? (
            <div className="divide-y-2 divide-gray-100">
              {activeBatches.map((harvest) => (
                <div key={harvest.id} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="font-black text-olive-900">{harvest.forestName || 'Unnamed grove'}</p>
                    <p className="mt-1 text-xs font-medium text-gray-500">
                      Planned {formatDate(harvest.plannedStartDate)}
                      {harvest.totalOliveWeightKg != null && ` · ${Number(harvest.totalOliveWeightKg).toLocaleString()} kg olives`}
                      {harvest.totalOilLiters != null && ` · ${Number(harvest.totalOilLiters).toLocaleString()} L oil`}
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
              No harvests are currently awaiting or undergoing pressing.
            </div>
          )}
        </section>

        <section className="card p-8">
          <h2 className="mb-8 flex items-center gap-2 text-lg font-black uppercase tracking-wide text-olive-900">
            <Droplets size={20} /> Oil Output by Grove
          </h2>
          {oilProductionData.length > 0 ? (
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={oilProductionData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
                  <XAxis
                    dataKey="name"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: '#9ca3af', fontSize: 10, fontWeight: 600 }}
                    dy={8}
                  />
                  <YAxis axisLine={false} tickLine={false} tick={{ fill: '#9ca3af', fontSize: 11, fontWeight: 600 }} />
                  <Tooltip
                    cursor={{ fill: '#f9fafb' }}
                    contentStyle={{ borderRadius: 0, border: '2px solid #e5e7eb', fontWeight: 'bold' }}
                    formatter={(value, _name, item) => [`${Number(value).toLocaleString()} L`, item.payload.full]}
                  />
                  <Bar dataKey="liters" name="Oil produced" fill={COLORS[1]} barSize={32} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="flex h-[300px] flex-col items-center justify-center border-2 border-dashed border-gray-200 p-6 text-center">
              <Droplets className="mb-3 text-olive-500" size={28} />
              <p className="text-sm font-medium text-gray-500">Oil output will appear here after batches are pressed.</p>
            </div>
          )}
          <button
            onClick={() => navigate('/pressoir/harvest-plans')}
            className="btn-secondary mt-6 flex w-full items-center justify-center gap-2 text-xs"
          >
            <ClipboardList size={15} /> View harvest plans
          </button>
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

function shortenName(name) {
  return name.length > 10 ? `${name.slice(0, 8)}..` : name;
}

function formatDate(date) {
  if (!date) return 'Date not set';
  return new Date(date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}
