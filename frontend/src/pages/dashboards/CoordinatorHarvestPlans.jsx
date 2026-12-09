import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ClipboardList,
  Clock3,
  Droplets,
  Eye,
  Factory,
  Plus,
  PackageCheck,
  Search,
  Scale,
  TreeDeciduous,
  Truck,
  UserRound,
  UserMinus,
  X,
} from 'lucide-react';
import { toast } from 'sonner';

const STATUS_STEPS = [
  { key: 'PLANNED', icon: AlertTriangle, label: 'Planned' },
  { key: 'GATHERING', icon: TreeDeciduous, label: 'Gathering' },
  { key: 'GATHERED', icon: PackageCheck, label: 'Gathered' },
  { key: 'IN_TRANSIT', icon: Truck, label: 'In Transit' },
  { key: 'PRESSING', icon: Factory, label: 'Pressing' },
  { key: 'PRESSED', icon: Droplets, label: 'Pressed' },
  { key: 'DELIVERED', icon: CheckCircle2, label: 'Delivered' },
  { key: 'COMPLETED', icon: CheckCircle2, label: 'Completed' },
];

const STAFFING_STATUSES = new Set(['PLANNED', 'GATHERING', 'GATHERED', 'IN_TRANSIT']);

export function CoordinatorHarvestPlans() {
  const navigate = useNavigate();
  const [harvests, setHarvests] = useState([]);
  const [staff, setStaff] = useState([]);
  const [selectedHarvest, setSelectedHarvest] = useState(null);
  const [selectedStaffIds, setSelectedStaffIds] = useState([]);
  const [staffSearch, setStaffSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [isLoading, setIsLoading] = useState(true);
  const [savingId, setSavingId] = useState(null);

  const loadPlansAndStaff = useCallback(async () => {
    const token = localStorage.getItem('token');
    try {
      const headers = { Authorization: `Bearer ${token}` };
      const [plansResponse, staffResponse] = await Promise.all([
        fetch('/api/coordinators/general/harvest-plans', { headers }),
        fetch('/api/coordinators/general/staff', { headers }),
      ]);
      if (!plansResponse.ok) throw new Error(`Harvest plans request failed (${plansResponse.status})`);
      if (!staffResponse.ok) throw new Error(`Staff request failed (${staffResponse.status})`);

      const [plans, staffMembers] = await Promise.all([
        plansResponse.json(),
        staffResponse.json(),
      ]);
      setHarvests(plans);
      setStaff(staffMembers);
    } catch (error) {
      console.error(error);
      toast.error('Unable to load harvest plans and staff.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPlansAndStaff();
  }, [loadPlansAndStaff]);

  const openPlan = (harvest) => {
    setSelectedHarvest(harvest);
    setSelectedStaffIds(harvest.staffIds || []);
    setStaffSearch('');
    setCategoryFilter('ALL');
  };

  const closePlan = () => {
    setSelectedHarvest(null);
    setSelectedStaffIds([]);
  };

  const moveStaff = (staffId, assign) => {
    setSelectedStaffIds((current) => {
      if (assign) return current.includes(staffId) ? current : [...current, staffId];
      return current.filter((id) => id !== staffId);
    });
  };

  const saveAssignments = async () => {
    if (!selectedHarvest) return;
    setSavingId(selectedHarvest.id);
    const token = localStorage.getItem('token');
    try {
      const response = await fetch(
        `/api/coordinators/general/harvest-plans/${selectedHarvest.id}/staff`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ staffIds: selectedStaffIds }),
        },
      );
      if (!response.ok) {
        const message = await response.text();
        throw new Error(message || `Assignment failed (${response.status})`);
      }

      const updatedHarvest = await response.json();
      setHarvests((current) => current.map((plan) => (
        plan.id === updatedHarvest.id ? updatedHarvest : plan
      )));
      toast.success('Harvest team assignments saved and availability updated.');
      closePlan();
      await loadPlansAndStaff();
    } catch (error) {
      console.error(error);
      toast.error(error.message || 'Unable to save harvest assignments.');
    } finally {
      setSavingId(null);
    }
  };

  const staffById = new Map(staff.map((member) => [member.id, member]));
  const assignedStaff = staff.filter((member) => selectedStaffIds.includes(member.id));
  const rosterStaff = staff.filter((member) => !selectedStaffIds.includes(member.id));
  const filteredStaff = rosterStaff.filter((member) => {
    const matchesSearch = String(member.name || '').toLowerCase().includes(staffSearch.trim().toLowerCase());
    const matchesCategory = categoryFilter === 'ALL' || member.category === categoryFilter;
    return matchesSearch && matchesCategory;
  });
  const categories = [...new Set(rosterStaff.map((member) => member.category))];
  const originalStaffIds = selectedHarvest?.staffIds || [];
  const originalStaffIdSet = new Set(originalStaffIds);
  const assignmentsChanged = selectedStaffIds.length !== originalStaffIds.length
    || selectedStaffIds.some((id) => !originalStaffIdSet.has(id));

  const isAvailableInDraft = (member) => {
    if (member.available) return true;
    const assignedToThisHarvest = originalStaffIds.includes(member.id);
    const assignedElsewhere = harvests.some((plan) => (
      plan.id !== selectedHarvest?.id
      && STAFFING_STATUSES.has(plan.status)
      && (plan.staffIds || []).includes(member.id)
    ));
    return assignedToThisHarvest && !assignedElsewhere;
  };

  if (isLoading) {
    return <div className="p-12 text-center font-mono text-olive-900">LOADING HARVEST PLANS...</div>;
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between border-b-2 border-gray-100 pb-6">
        <div>
          <h1 className="text-4xl font-black tracking-tight text-olive-900">Harvest Plans</h1>
          <p className="mt-2 font-medium text-gray-500">Track harvest progress and manage each plan's crew.</p>
        </div>
      </div>

      {harvests.length === 0 ? (
        <div className="card border-2 border-dashed border-gray-200 p-12 text-center">
          <ClipboardList className="mx-auto mb-4 text-olive-600" size={32} />
          <p className="font-bold text-gray-700">No harvest plans have been created yet.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {harvests.map((harvest) => {
            const assignedStaff = (harvest.staffIds || [])
              .map((id) => staffById.get(id))
              .filter(Boolean);
            const currentIdx = STATUS_STEPS.findIndex((step) => step.key === harvest.status);
            return (
              <article
                key={harvest.id}
                role="button"
                tabIndex={0}
                aria-label={`Open harvest plan for ${harvest.forestName || 'unnamed grove'}`}
                onClick={() => openPlan(harvest)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    openPlan(harvest);
                  }
                }}
                className="card cursor-pointer border-2 border-gray-100 p-6 transition-colors hover:border-olive-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-olive-600"
              >
                <div className="mb-4 flex items-start justify-between gap-4">
                  <div>
                    <div className="mb-1 flex flex-wrap items-center gap-3">
                      <h2 className="text-xl font-black text-olive-900">
                        {harvest.forestName || 'Unnamed grove'}
                      </h2>
                      {harvest.urgency === 'URGENT' && (
                        <span className="flex items-center gap-1 border border-red-200 bg-red-50 px-2 py-0.5 text-[10px] font-black uppercase text-red-700">
                          <AlertTriangle size={11} /> Urgent
                        </span>
                      )}
                    </div>
                    <p className="flex items-center gap-1 text-xs font-mono text-gray-400">
                      <Calendar size={12} /> Planned: {formatDate(harvest.plannedStartDate)}
                    </p>
                  </div>
                  <div className="flex flex-wrap justify-end gap-2">
                    {harvest.totalOliveWeightKg && (
                      <span className="border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
                        {harvest.totalOliveWeightKg} KG
                      </span>
                    )}
                    {harvest.totalOilLiters && (
                      <span className="border border-yellow-200 bg-yellow-50 px-3 py-1 text-xs font-bold text-yellow-700">
                        {harvest.totalOilLiters} L
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-0 overflow-x-auto pb-2 pt-2">
                  {STATUS_STEPS.map((step, index) => {
                    const Icon = step.icon;
                    const isPast = index < currentIdx;
                    const isCurrent = index === currentIdx;
                    return (
                      <div key={step.key} className="flex items-center">
                        <div className="flex shrink-0 flex-col items-center">
                          <div
                            className={`flex h-10 w-10 items-center justify-center rounded-full border-2 transition-all ${
                              isCurrent ? 'z-10 scale-110 border-olive-900 bg-olive-900 text-white' :
                              isPast ? 'border-olive-300 bg-olive-100 text-olive-800' :
                              'border-gray-200 bg-white text-gray-300'
                            }`}
                            title={step.label}
                          >
                            <Icon size={16} strokeWidth={2} />
                          </div>
                          <span className={`mt-1.5 w-16 text-center text-[9px] font-bold uppercase leading-tight ${
                            isCurrent ? 'text-olive-900' : isPast ? 'text-olive-700' : 'text-gray-300'
                          }`}>
                            {step.label}
                          </span>
                        </div>
                        {index < STATUS_STEPS.length - 1 && (
                          <div className={`mb-6 h-0.5 w-8 shrink-0 ${isPast ? 'bg-olive-300' : 'bg-gray-200'}`} />
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-3">
                  <div className="flex flex-wrap items-center gap-4">
                    <span className="text-xs font-bold uppercase text-olive-700">
                      Current: {String(harvest.status || 'UNKNOWN').replace(/_/g, ' ')}
                    </span>
                    <span className="flex items-center gap-2 text-xs font-bold text-gray-500">
                      <UserRound size={14} className="text-olive-700" />
                      {assignedStaff.length} staff assigned
                    </span>
                  </div>
                  <span className="flex items-center gap-1 text-xs font-bold uppercase text-gray-400 transition-colors">
                    <Eye size={13} /> View Details
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {selectedHarvest && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/60 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && savingId !== selectedHarvest.id) closePlan();
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="harvest-modal-title"
            className="card relative my-auto max-h-[92vh] w-full max-w-3xl overflow-y-auto bg-white shadow-2xl"
          >
            <header className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b-2 border-gray-100 bg-white/95 p-6 backdrop-blur-sm">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 id="harvest-modal-title" className="text-2xl font-black text-olive-900">
                    {selectedHarvest.forestName || 'Harvest plan'}
                  </h2>
                  {selectedHarvest.urgency === 'URGENT' && (
                    <span className="border border-red-200 bg-red-50 px-2 py-1 text-[10px] font-black uppercase text-red-700">
                      Urgent
                    </span>
                  )}
                </div>
                <p className="mt-1 text-sm text-gray-500">Harvest plan details and crew assignments.</p>
              </div>
              <button
                type="button"
                onClick={closePlan}
                disabled={savingId === selectedHarvest.id}
                className="shrink-0 p-1 text-gray-400 transition-colors hover:text-black disabled:opacity-40"
                aria-label="Close harvest plan"
              >
                <X size={24} />
              </button>
            </header>

            <div className="space-y-7 p-6">
              <section className="border-2 border-gray-100 bg-gray-50 p-4">
                <p className="mb-3 text-[10px] font-black uppercase tracking-wide text-gray-400">
                  Current status
                </p>
                <div className="flex items-center gap-1 overflow-x-auto pb-2">
                  {STATUS_STEPS.map((step, index) => {
                    const Icon = step.icon;
                    const currentIndex = STATUS_STEPS.findIndex(
                      (statusStep) => statusStep.key === selectedHarvest.status,
                    );
                    const isPast = index < currentIndex;
                    const isCurrent = step.key === selectedHarvest.status;
                    return (
                      <div key={step.key} className="flex shrink-0 items-center">
                        <div
                          className={`flex h-8 w-8 items-center justify-center rounded-full ${
                            isCurrent ? 'bg-olive-900 text-white' :
                            isPast ? 'bg-olive-200 text-olive-800' :
                            'bg-gray-200 text-gray-400'
                          }`}
                          title={step.label}
                        >
                          <Icon size={14} />
                        </div>
                        {index < STATUS_STEPS.length - 1 && (
                          <div className={`mx-1 h-0.5 w-4 ${isPast ? 'bg-olive-300' : 'bg-gray-200'}`} />
                        )}
                      </div>
                    );
                  })}
                </div>
                <p className="mt-1 text-sm font-black uppercase text-olive-900">
                  {String(selectedHarvest.status || 'UNKNOWN').replace(/_/g, ' ')}
                </p>
              </section>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                <PlanDetail icon={Calendar} label="Planned start">
                  {formatDate(selectedHarvest.plannedStartDate)}
                </PlanDetail>
                <PlanDetail icon={Calendar} label="Planned end">
                  {formatDate(selectedHarvest.plannedEndDate)}
                </PlanDetail>
                <PlanDetail icon={Clock3} label="Effective start">
                  {formatDate(selectedHarvest.effectiveStartDate)}
                </PlanDetail>
                <PlanDetail icon={Clock3} label="Effective end">
                  {formatDate(selectedHarvest.effectiveEndDate)}
                </PlanDetail>
                <PlanDetail icon={Scale} label="Olives / oil">
                  {selectedHarvest.totalOliveWeightKg
                    ? `${selectedHarvest.totalOliveWeightKg} kg`
                    : 'Weight pending'}
                  {' / '}
                  {selectedHarvest.totalOilLiters
                    ? `${selectedHarvest.totalOilLiters} L`
                    : 'Oil pending'}
                </PlanDetail>
              </div>

              <section>
                <div className="mb-4 flex flex-wrap items-end justify-between gap-2 border-b-2 border-gray-100 pb-3">
                  <div>
                    <h3 className="flex items-center gap-2 text-base font-black uppercase tracking-wide text-olive-900">
                      <UserRound size={18} /> Assign harvest staff
                    </h3>
                    <p className="mt-1 text-xs text-gray-500">
                      Save your changes to update assignments and staff availability.
                    </p>
                  </div>
                  <span className="border border-olive-200 bg-olive-50 px-2 py-1 text-xs font-black text-olive-700">
                    {selectedStaffIds.length} selected
                  </span>
                </div>

                {staff.length === 0 ? (
                  <div className="border-2 border-dashed border-gray-200 p-6 text-center">
                    <UserRound className="mx-auto mb-2 text-gray-400" size={24} />
                    <p className="text-sm font-bold text-gray-700">No staff members available yet.</p>
                    <button
                      type="button"
                      onClick={() => { closePlan(); navigate('/coord-general/staff'); }}
                      className="mt-3 text-xs font-black uppercase text-olive-700 underline underline-offset-2"
                    >
                      Go to staff management
                    </button>
                  </div>
                ) : (
                  <div className="grid gap-5 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
                    <div className="min-w-0">
                      <div className="mb-3 grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto]">
                        <label className="relative block">
                          <span className="sr-only">Search staff</span>
                          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                          <input
                            type="search"
                            value={staffSearch}
                            onChange={(event) => setStaffSearch(event.target.value)}
                            placeholder="Search staff..."
                            className="input-field w-full pl-9"
                          />
                        </label>
                        <label>
                          <span className="sr-only">Filter by category</span>
                          <span className="relative block">
                            <select
                              value={categoryFilter}
                              onChange={(event) => setCategoryFilter(event.target.value)}
                              className="input-field w-full appearance-none bg-white pr-12 sm:w-auto"
                            >
                              <option value="ALL">All categories</option>
                              {categories.map((category) => (
                                <option key={category} value={category}>{formatCategory(category)}</option>
                              ))}
                            </select>
                            <ChevronDown
                              size={18}
                              aria-hidden="true"
                              className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-gray-900"
                            />
                          </span>
                        </label>
                      </div>
                      <p className="mb-2 text-[10px] font-black uppercase tracking-wide text-gray-400">
                        Staff roster
                      </p>
                      <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
                        {filteredStaff.length === 0 ? (
                          <p className="border-2 border-dashed border-gray-200 p-5 text-center text-xs text-gray-400">
                            No staff match this search.
                          </p>
                        ) : filteredStaff.map((member) => {
                          const availableInDraft = isAvailableInDraft(member);
                          const canAdd = availableInDraft && STAFFING_STATUSES.has(selectedHarvest.status);
                          return (
                            <div key={member.id} className="flex items-center gap-3 border-2 border-gray-100 p-3">
                              <span className="min-w-0 flex-1">
                                <span className="block truncate text-sm font-bold text-olive-900">{member.name}</span>
                                <span className="mt-0.5 block text-[10px] font-bold uppercase text-gray-400">
                                  {formatCategory(member.category)}
                                </span>
                              </span>
                              <span className={`shrink-0 text-[10px] font-black uppercase ${
                                availableInDraft ? 'text-emerald-700' : 'text-red-600'
                              }`}>
                                {availableInDraft ? 'Available' : 'Unavailable'}
                              </span>
                              <button
                                type="button"
                                disabled={!canAdd || savingId === selectedHarvest.id}
                                onClick={() => moveStaff(member.id, true)}
                                className="flex shrink-0 items-center gap-1 border-2 border-olive-200 px-2 py-1.5 text-[10px] font-black uppercase text-olive-800 transition-colors hover:bg-olive-50 disabled:cursor-not-allowed disabled:border-gray-100 disabled:text-gray-300"
                              >
                                <Plus size={13} /> {savingId === selectedHarvest.id ? 'Saving' : 'Add'}
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    <div className="min-w-0">
                      <div className="mb-2 flex items-center justify-between">
                        <p className="text-[10px] font-black uppercase tracking-wide text-gray-400">Assigned team</p>
                        <span className="text-[10px] font-bold text-gray-400">{assignedStaff.length} members</span>
                      </div>
                      <div className="max-h-64 space-y-2 overflow-y-auto">
                        {assignedStaff.length === 0 ? (
                          <p className="border-2 border-dashed border-gray-200 p-5 text-center text-xs text-gray-400">
                            No staff assigned to this plan.
                          </p>
                        ) : assignedStaff.map((member) => (
                          <div key={member.id} className="flex items-center gap-3 border-2 border-olive-200 bg-olive-50/60 p-3">
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-sm font-bold text-olive-900">{member.name}</span>
                              <span className="mt-0.5 block text-[10px] font-bold uppercase text-gray-500">
                                {formatCategory(member.category)}
                              </span>
                            </span>
                            <button
                              type="button"
                              disabled={savingId === selectedHarvest.id}
                              onClick={() => moveStaff(member.id, false)}
                              className="flex shrink-0 items-center gap-1 border-2 border-gray-200 bg-white px-2 py-1.5 text-[10px] font-black uppercase text-gray-600 transition-colors hover:border-red-200 hover:text-red-700 disabled:cursor-not-allowed disabled:opacity-50"
                              aria-label={`Remove ${member.name} from this plan`}
                            >
                              <UserMinus size={13} /> {savingId === selectedHarvest.id ? 'Saving' : 'Remove'}
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
                {!['PLANNED', 'GATHERING', 'GATHERED', 'IN_TRANSIT'].includes(selectedHarvest.status) && (
                  <p className="mt-3 text-xs font-medium text-gray-400">
                    Staff can be added only before the harvest enters pressing; assigned staff can still be removed.
                  </p>
                )}
              </section>

              {selectedHarvest.historyLog?.length > 0 && (
                <section>
                  <h3 className="mb-3 text-xs font-black uppercase tracking-wide text-gray-500">Plan activity</h3>
                  <div className="max-h-36 space-y-2 overflow-y-auto border-l-2 border-olive-200 pl-4">
                    {selectedHarvest.historyLog.map((entry, index) => (
                      <div key={`${entry.timestamp}-${index}`} className="text-xs">
                        <span className="font-bold uppercase text-olive-800">
                          {String(entry.action || 'Update').replace(/_/g, ' ')}
                        </span>
                        <span className="ml-2 text-gray-400">{formatDateTime(entry.timestamp)}</span>
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </div>

            <footer className="sticky bottom-0 flex justify-end gap-3 border-t-2 border-gray-100 bg-white/95 p-5 backdrop-blur-sm">
              <button
                type="button"
                onClick={closePlan}
                disabled={savingId === selectedHarvest.id}
                className="btn-secondary"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={saveAssignments}
                disabled={savingId === selectedHarvest.id || !assignmentsChanged}
                className="btn-primary min-w-40 disabled:opacity-60"
              >
                {savingId === selectedHarvest.id ? 'Saving...' : 'Save team'}
              </button>
            </footer>
          </section>
        </div>
      )}
    </div>
  );
}

function PlanDetail({ icon: Icon, label, children }) {
  return (
    <div className="border-2 border-gray-100 p-3">
      <p className="mb-1 flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wide text-gray-400">
        <Icon size={12} /> {label}
      </p>
      <p className="text-sm font-bold capitalize text-olive-900">{children}</p>
    </div>
  );
}

function formatDate(date) {
  if (!date) return 'Not set';
  return new Date(date).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

function formatDateTime(date) {
  if (!date) return '';
  return new Date(date).toLocaleString(undefined, { dateStyle: 'short', timeStyle: 'short' });
}

function formatCategory(category) {
  return String(category || 'OTHER').replace(/_/g, ' ').toLowerCase();
}
