import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Calendar,
  ChevronRight,
  Clock3,
  Droplets,
  Leaf,
  MapPin,
  RefreshCw,
  Scale,
  TreeDeciduous,
  Users,
  X,
} from 'lucide-react';
import { toast } from 'sonner';

export function CoordinatorFarmers() {
  const [farmers, setFarmers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [selectedFarmer, setSelectedFarmer] = useState(null);
  const [farmerDetails, setFarmerDetails] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState('');
  const detailsRequestId = useRef(0);

  const loadFarmers = useCallback(async () => {
    setIsLoading(true);
    setLoadError('');
    const token = localStorage.getItem('token');

    try {
      const response = await fetch('/api/coordinators/general/farmers', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error(`Farmers request failed (${response.status})`);
      setFarmers(await response.json());
    } catch (error) {
      console.error(error);
      setLoadError(error.message || 'Unable to load farmers.');
      toast.error('Unable to load farmers.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadFarmers();
  }, [loadFarmers]);

  const loadFarmerDetails = async (farmer) => {
    const requestId = detailsRequestId.current + 1;
    detailsRequestId.current = requestId;
    setSelectedFarmer(farmer);
    setFarmerDetails(null);
    setDetailsError('');
    setDetailsLoading(true);

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`/api/coordinators/general/farmers/${farmer.id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error(`Farmer details request failed (${response.status})`);
      const details = await response.json();
      if (requestId === detailsRequestId.current) setFarmerDetails(details);
    } catch (error) {
      if (requestId !== detailsRequestId.current) return;
      console.error(error);
      setDetailsError(error.message || 'Unable to load farmer details.');
      toast.error('Unable to load farmer details.');
    } finally {
      if (requestId === detailsRequestId.current) setDetailsLoading(false);
    }
  };

  const closeFarmerDetails = () => {
    detailsRequestId.current += 1;
    setSelectedFarmer(null);
    setFarmerDetails(null);
    setDetailsError('');
    setDetailsLoading(false);
  };

  const totalForests = farmers.reduce((total, farmer) => total + farmer.forestCount, 0);
  const totalTrees = farmers.reduce((total, farmer) => total + farmer.treeCount, 0);
  const detailGroves = farmerDetails?.groves || [];
  const detailHarvestPlans = farmerDetails?.harvestPlans || [];

  return (
    <div className="space-y-8">
      <div className="flex items-end justify-between border-b-2 border-gray-100 pb-6">
        <div>
          <h1 className="text-4xl font-black tracking-tight text-olive-900">Farmers</h1>
          <p className="mt-2 font-medium text-gray-500">Read-only directory of farmers and their groves.</p>
        </div>
        <button
          type="button"
          onClick={loadFarmers}
          disabled={isLoading}
          className="btn-secondary flex items-center gap-2 px-4 py-2 text-xs disabled:opacity-60"
        >
          <RefreshCw size={15} className={isLoading ? 'animate-spin' : ''} />
          Refresh
        </button>
      </div>

      {loadError ? (
        <div className="card border-2 border-red-200 bg-red-50 p-8 text-center">
          <p className="font-bold text-red-800">{loadError}</p>
          <button type="button" onClick={loadFarmers} className="btn-secondary mt-4">
            Retry
          </button>
        </div>
      ) : isLoading ? (
        <div className="p-12 text-center font-mono text-olive-900">LOADING FARMERS...</div>
      ) : (
        <>
          <div className="flex flex-wrap gap-3 text-xs font-black uppercase tracking-wide">
            <span className="border-2 border-gray-200 bg-white px-3 py-2 text-gray-600">
              {farmers.length} farmers
            </span>
            <span className="border-2 border-olive-200 bg-olive-50 px-3 py-2 text-olive-800">
              {totalForests} groves
            </span>
            <span className="border-2 border-emerald-200 bg-emerald-50 px-3 py-2 text-emerald-800">
              {totalTrees} trees
            </span>
          </div>

          {farmers.length === 0 ? (
            <div className="card border-2 border-dashed border-gray-200 p-12 text-center">
              <Users className="mx-auto mb-4 text-olive-600" size={32} />
              <p className="font-bold text-gray-700">No farmers registered.</p>
            </div>
          ) : (
            <div className="card overflow-hidden border-2 border-gray-100 p-0">
              <div className="hidden grid-cols-[minmax(0,1.5fr)_minmax(0,0.65fr)_minmax(0,0.65fr)] gap-4 border-b-2 border-gray-100 bg-gray-50 px-5 py-3 text-[10px] font-black uppercase tracking-widest text-gray-400 sm:grid">
                <span>Farmer</span>
                <span>Groves</span>
                <span>Trees</span>
              </div>
              <div className="divide-y-2 divide-gray-100">
                {farmers.map((farmer) => (
                  <div
                    key={farmer.id}
                    role="button"
                    tabIndex={0}
                    aria-label={`View details for ${farmer.username || 'farmer'}`}
                    onClick={() => loadFarmerDetails(farmer)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault();
                        loadFarmerDetails(farmer);
                      }
                    }}
                    className="grid cursor-pointer gap-4 px-4 py-4 transition-colors hover:bg-olive-50/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-olive-600 sm:grid-cols-[minmax(0,1.5fr)_minmax(0,0.65fr)_minmax(0,0.65fr)] sm:items-center sm:px-5"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center border-2 border-olive-100 bg-olive-50 text-olive-700">
                        <Users size={18} />
                      </div>
                      <div className="min-w-0">
                        <h2 className="truncate font-black text-olive-900">{farmer.username || 'Unnamed farmer'}</h2>
                        <p className="mt-0.5 text-[10px] font-bold uppercase tracking-wide text-gray-500">
                          Farmer account
                        </p>
                      </div>
                      <ChevronRight size={17} className="ml-auto shrink-0 text-gray-400" />
                    </div>

                    <div className="flex items-center gap-2 sm:block">
                      <span className="text-[10px] font-bold uppercase text-gray-400 sm:hidden">Groves</span>
                      <span className="inline-flex items-center gap-1 font-black text-olive-800">
                        <TreeDeciduous size={15} className="text-olive-600" /> {farmer.forestCount}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 sm:block">
                      <span className="text-[10px] font-bold uppercase text-gray-400 sm:hidden">Trees</span>
                      <span className="inline-flex items-center gap-1 font-black text-olive-800">
                        <Leaf size={14} className="text-olive-600" /> {farmer.treeCount}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}

      {selectedFarmer && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/60 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeFarmerDetails();
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="farmer-details-title"
            className="card relative my-auto max-h-[92vh] w-full max-w-4xl overflow-y-auto bg-white shadow-2xl"
          >
            <header className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b-2 border-gray-100 bg-white/95 p-6 backdrop-blur-sm">
              <div>
                <h2 id="farmer-details-title" className="text-2xl font-black text-olive-900">
                  {farmerDetails?.username || selectedFarmer.username || 'Farmer details'}
                </h2>
                <p className="mt-1 text-sm text-gray-500">Read-only groves and harvest activity.</p>
              </div>
              <button
                type="button"
                onClick={closeFarmerDetails}
                className="shrink-0 p-1 text-gray-400 transition-colors hover:text-black"
                aria-label="Close farmer details"
              >
                <X size={24} />
              </button>
            </header>

            <div className="space-y-7 p-6">
              {detailsLoading ? (
                <div className="p-12 text-center font-mono text-olive-900">LOADING FARMER DETAILS...</div>
              ) : detailsError ? (
                <div className="border-2 border-red-200 bg-red-50 p-8 text-center">
                  <p className="font-bold text-red-800">{detailsError}</p>
                  <button
                    type="button"
                    onClick={() => loadFarmerDetails(selectedFarmer)}
                    className="btn-secondary mt-4"
                  >
                    Retry
                  </button>
                </div>
              ) : farmerDetails ? (
                <>
                  <div className="flex flex-wrap gap-3 text-xs font-black uppercase tracking-wide">
                    <span className="border-2 border-olive-200 bg-olive-50 px-3 py-2 text-olive-800">
                      {detailGroves.length} groves
                    </span>
                    <span className="border-2 border-emerald-200 bg-emerald-50 px-3 py-2 text-emerald-800">
                      {detailGroves.reduce((total, grove) => total + grove.treeCount, 0)} trees
                    </span>
                    <span className="border-2 border-gray-200 bg-white px-3 py-2 text-gray-600">
                      {detailHarvestPlans.length} harvest plans
                    </span>
                  </div>

                  <section>
                    <div className="mb-4 border-b-2 border-gray-100 pb-3">
                      <h3 className="flex items-center gap-2 text-base font-black uppercase tracking-wide text-olive-900">
                        <TreeDeciduous size={18} /> Groves
                      </h3>
                    </div>
                    {detailGroves.length === 0 ? (
                      <p className="border-2 border-dashed border-gray-200 p-6 text-center text-sm text-gray-500">
                        This farmer has no registered groves.
                      </p>
                    ) : (
                      <div className="grid gap-3 md:grid-cols-2">
                        {detailGroves.map((grove) => (
                          <article key={grove.id} className="border-2 border-gray-100 p-4">
                            <div className="flex items-start justify-between gap-3">
                              <div>
                                <h4 className="font-black text-olive-900">{grove.name || 'Unnamed grove'}</h4>
                                <p className="mt-1 flex items-center gap-1 text-xs text-gray-500">
                                  <MapPin size={13} /> {grove.location || 'Location not set'}
                                </p>
                              </div>
                              <span className="border border-olive-200 bg-olive-50 px-2 py-1 text-[10px] font-black uppercase text-olive-800">
                                {formatStatus(grove.status)}
                              </span>
                            </div>
                            <div className="mt-4 grid grid-cols-2 gap-3 border-t border-gray-100 pt-3 text-xs">
                              <div>
                                <span className="block text-[10px] font-bold uppercase text-gray-400">Olive type</span>
                                <span className="mt-1 block font-bold text-gray-700">{grove.oliveType || 'Not set'}</span>
                              </div>
                              <div>
                                <span className="block text-[10px] font-bold uppercase text-gray-400">Grid</span>
                                <span className="mt-1 block font-bold text-gray-700">{grove.rows} × {grove.columns}</span>
                              </div>
                              <div className="col-span-2 flex items-center gap-1 font-bold text-olive-800">
                                <Leaf size={14} /> {grove.treeCount} trees
                              </div>
                            </div>
                          </article>
                        ))}
                      </div>
                    )}
                  </section>

                  <section>
                    <div className="mb-4 border-b-2 border-gray-100 pb-3">
                      <h3 className="flex items-center gap-2 text-base font-black uppercase tracking-wide text-olive-900">
                        <Calendar size={18} /> Harvest plans
                      </h3>
                    </div>
                    {detailHarvestPlans.length === 0 ? (
                      <p className="border-2 border-dashed border-gray-200 p-6 text-center text-sm text-gray-500">
                        This farmer has no harvest plans.
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {detailHarvestPlans.map((plan) => (
                          <article key={plan.id} className="border-2 border-gray-100 p-4">
                            <div className="flex flex-wrap items-start justify-between gap-3">
                              <div>
                                <h4 className="font-black text-olive-900">{plan.forestName || 'Unnamed grove'}</h4>
                                <p className="mt-1 text-xs font-bold uppercase text-olive-700">
                                  {formatStatus(plan.status)}
                                </p>
                              </div>
                              {plan.urgency === 'URGENT' && (
                                <span className="border border-red-200 bg-red-50 px-2 py-1 text-[10px] font-black uppercase text-red-700">
                                  Urgent
                                </span>
                              )}
                            </div>
                            <div className="mt-4 grid gap-3 border-t border-gray-100 pt-3 sm:grid-cols-2 lg:grid-cols-3">
                              <DetailValue icon={Calendar} label="Planned start" value={formatDate(plan.plannedStartDate)} />
                              <DetailValue icon={Calendar} label="Planned end" value={formatDate(plan.plannedEndDate)} />
                              <DetailValue icon={Clock3} label="Effective start" value={formatDate(plan.effectiveStartDate)} />
                              <DetailValue icon={Clock3} label="Effective end" value={formatDate(plan.effectiveEndDate)} />
                              <DetailValue icon={Scale} label="Olives" value={plan.totalOliveWeightKg ? `${plan.totalOliveWeightKg} kg` : 'Not recorded'} />
                              <DetailValue icon={Droplets} label="Oil" value={plan.totalOilLiters ? `${plan.totalOilLiters} L` : 'Not recorded'} />
                            </div>
                          </article>
                        ))}
                      </div>
                    )}
                  </section>
                </>
              ) : null}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

function DetailValue({ icon: Icon, label, value }) {
  return (
    <div>
      <p className="mb-1 flex items-center gap-1 text-[10px] font-bold uppercase text-gray-400">
        <Icon size={12} /> {label}
      </p>
      <p className="text-sm font-bold text-gray-700">{value}</p>
    </div>
  );
}

function formatStatus(status) {
  return String(status || 'UNKNOWN').replace(/_/g, ' ');
}

function formatDate(date) {
  if (!date) return 'Not set';
  const value = new Date(date);
  return Number.isNaN(value.getTime())
    ? 'Not set'
    : value.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}
