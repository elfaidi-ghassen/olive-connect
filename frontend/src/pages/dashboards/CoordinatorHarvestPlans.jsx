import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  ArrowRight,
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Check,
  ChevronDown,
  ClipboardList,
  Clock3,
  Droplets,
  Eye,
  Factory,
  MousePointer2,
  Plus,
  PackageCheck,
  Pin,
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
  const { user } = useAuth();
  const isGeneralCoordinator = user?.role === 'coordinator_general';
  const [harvests, setHarvests] = useState([]);
  const [staff, setStaff] = useState([]);
  const [pinnedHarvestIds, setPinnedHarvestIds] = useState([]);
  const [selectedHarvest, setSelectedHarvest] = useState(null);
  const [selectedStaffIds, setSelectedStaffIds] = useState([]);
  const [staffSearch, setStaffSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [isLoading, setIsLoading] = useState(true);
  const [savingId, setSavingId] = useState(null);
  const [statusSavingId, setStatusSavingId] = useState(null);
  const [transitionRequest, setTransitionRequest] = useState(null);
  const [transitionMetric, setTransitionMetric] = useState('');
  const [selectedGridHarvest, setSelectedGridHarvest] = useState(null);
  const [groveGrid, setGroveGrid] = useState(null);
  const [gridLoading, setGridLoading] = useState(false);
  const [gridSavingTreeId, setGridSavingTreeId] = useState(null);
  const [gridBatchSaving, setGridBatchSaving] = useState(false);
  const [treeSelectionMode, setTreeSelectionMode] = useState(false);
  const [isTreeDragSelecting, setIsTreeDragSelecting] = useState(false);
  const [selectedTreeIds, setSelectedTreeIds] = useState([]);
  const [gridError, setGridError] = useState('');
  const pinStorageKey = `olive-connect:coordinator:pinned-harvests:${user?.id || 'default'}`;

  useEffect(() => {
    if (!treeSelectionMode) return undefined;
    const stopSelecting = () => setIsTreeDragSelecting(false);
    window.addEventListener('pointerup', stopSelecting);
    window.addEventListener('pointercancel', stopSelecting);
    return () => {
      window.removeEventListener('pointerup', stopSelecting);
      window.removeEventListener('pointercancel', stopSelecting);
    };
  }, [treeSelectionMode]);

  useEffect(() => {
    try {
      const savedPins = JSON.parse(localStorage.getItem(pinStorageKey) || '[]');
      if (!Array.isArray(savedPins) || savedPins.some((id) => typeof id !== 'string')) {
        throw new Error('Stored pinned harvest plans are invalid.');
      }
      setPinnedHarvestIds(savedPins);
    } catch (error) {
      console.error(error);
      setPinnedHarvestIds([]);
    }
  }, [pinStorageKey]);

  const loadPlansAndStaff = useCallback(async () => {
    const token = localStorage.getItem('token');
    try {
      const headers = { Authorization: `Bearer ${token}` };
      const plansResponse = await fetch('/api/coordinators/harvest-plans', { headers });
      if (!plansResponse.ok) throw new Error(`Harvest plans request failed (${plansResponse.status})`);
      const planProgress = await plansResponse.json();
      const plans = planProgress.map(({ harvest, ...progress }) => ({ ...harvest, ...progress }));
      setHarvests(plans);

      if (isGeneralCoordinator) {
        const staffResponse = await fetch('/api/coordinators/general/staff', { headers });
        if (!staffResponse.ok) throw new Error(`Staff request failed (${staffResponse.status})`);
        setStaff(await staffResponse.json());
      } else {
        setStaff([]);
      }
    } catch (error) {
      console.error(error);
      toast.error('Unable to load harvest plans and staff.');
    } finally {
      setIsLoading(false);
    }
  }, [isGeneralCoordinator]);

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

  const loadGroveGrid = async (harvest) => {
    setSelectedGridHarvest(harvest);
    setGroveGrid(null);
    setGridError('');
    setTreeSelectionMode(false);
    setIsTreeDragSelecting(false);
    setSelectedTreeIds([]);
    setGridLoading(true);
    try {
      const response = await fetch(
        `/api/coordinators/general/harvest-plans/${harvest.id}/grove-grid`,
        { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } },
      );
      if (!response.ok) throw new Error(await response.text() || `Grove grid request failed (${response.status})`);
      setGroveGrid(await response.json());
    } catch (error) {
      console.error(error);
      setGridError(error.message || 'Unable to load grove grid.');
      toast.error('Unable to load grove grid.');
    } finally {
      setGridLoading(false);
    }
  };

  const closeGroveGrid = () => {
    setSelectedGridHarvest(null);
    setGroveGrid(null);
    setGridError('');
    setTreeSelectionMode(false);
    setIsTreeDragSelecting(false);
    setSelectedTreeIds([]);
  };

  const advanceTree = async (tree) => {
    if (!selectedGridHarvest || !groveGrid || gridSavingTreeId || gridBatchSaving) return;
    const newStatus = getNextTreeStatus(tree.lifecycleStatus);
    if (!newStatus) return;

    setGridSavingTreeId(tree.id);
    try {
      const response = await fetch(
        `/api/coordinators/general/harvest-plans/${selectedGridHarvest.id}/grove-grid/trees/${encodeURIComponent(tree.id)}`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'text/plain',
            Authorization: `Bearer ${localStorage.getItem('token')}`,
          },
          body: newStatus,
        },
      );
      if (!response.ok) throw new Error(await response.text() || `Tree update failed (${response.status})`);

      const updatedGrid = await response.json();
      const harvestedTreeCount = updatedGrid.trees.filter(
        (groveTree) => groveTree.lifecycleStatus === 'harvested',
      ).length;
      setGroveGrid(updatedGrid);
      setHarvests((current) => current.map((plan) => (
        plan.id === selectedGridHarvest.id
          ? { ...plan, treeCount: updatedGrid.trees.length, harvestedTreeCount }
          : plan
      )));
      toast.success(`Tree status updated to ${formatStatus(newStatus)}.`);
    } catch (error) {
      console.error(error);
      toast.error(error.message || 'Unable to update tree status.');
    } finally {
      setGridSavingTreeId(null);
    }
  };

  const selectTreeForBatch = (tree) => {
    if (!getNextTreeStatus(tree.lifecycleStatus) || gridBatchSaving) return;

    setSelectedTreeIds((current) => {
      if (current.includes(tree.id)) return current;

      const selectedStatus = groveGrid?.trees.find((groveTree) => current.includes(groveTree.id))?.lifecycleStatus;
      if (selectedStatus && selectedStatus !== tree.lifecycleStatus) return current;
      return [...current, tree.id];
    });
  };

  const startTreeDragSelection = (event, tree) => {
    if (event.pointerType !== 'mouse' || event.button !== 0) return;
    event.preventDefault();
    setIsTreeDragSelecting(true);
    selectTreeForBatch(tree);
  };

  const continueTreeDragSelection = (event, tree) => {
    if (!isTreeDragSelecting || event.pointerType !== 'mouse' || (event.buttons & 1) !== 1) return;
    selectTreeForBatch(tree);
  };

  const advanceSelectedTrees = async () => {
    if (!selectedGridHarvest || !groveGrid || selectedTreeIds.length === 0 || gridSavingTreeId || gridBatchSaving) return;
    const selectedTrees = groveGrid.trees.filter((tree) => selectedTreeIds.includes(tree.id));
    const newStatus = getNextTreeStatus(selectedTrees[0]?.lifecycleStatus);
    if (!newStatus || selectedTrees.some((tree) => getNextTreeStatus(tree.lifecycleStatus) !== newStatus)) return;

    setGridBatchSaving(true);
    try {
      const response = await fetch(
        `/api/coordinators/general/harvest-plans/${selectedGridHarvest.id}/grove-grid/batch-trees`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${localStorage.getItem('token')}`,
          },
          body: JSON.stringify({
            treeIds: selectedTrees.map((tree) => tree.id),
            newStatus,
          }),
        },
      );
      if (!response.ok) {
        throw new Error(await response.text() || `Bulk tree update failed (${response.status})`);
      }

      const updatedGrid = await response.json();
      const harvestedTreeCount = updatedGrid.trees.filter(
        (groveTree) => groveTree.lifecycleStatus === 'harvested',
      ).length;
      setGroveGrid(updatedGrid);
      setHarvests((current) => current.map((plan) => (
        plan.id === selectedGridHarvest.id
          ? { ...plan, treeCount: updatedGrid.trees.length, harvestedTreeCount }
          : plan
      )));
      setSelectedTreeIds([]);
      setTreeSelectionMode(false);
      setIsTreeDragSelecting(false);
      toast.success(`${selectedTrees.length} trees advanced to ${formatStatus(newStatus)}.`);
    } catch (error) {
      console.error(error);
      toast.error(error.message || 'Unable to update selected trees.');
    } finally {
      setGridBatchSaving(false);
    }
  };

  const updateHarvestStatus = async (harvest, newStatus, metricValue) => {
    if (statusSavingId) return;
    setStatusSavingId(harvest.id);
    const params = new URLSearchParams({ newStatus });
    if (newStatus === 'PRESSING') params.set('weightKg', metricValue);
    if (newStatus === 'PRESSED') params.set('oilLiters', metricValue);

    try {
      const response = await fetch(
        `/api/harvest/${encodeURIComponent(harvest.id)}/status?${params.toString()}`,
        {
          method: 'PATCH',
          headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
        },
      );
      if (!response.ok) {
        const responseText = await response.text();
        let message = responseText;
        try {
          const errorBody = JSON.parse(responseText);
          message = errorBody.message || errorBody.detail || errorBody.error || responseText;
        } catch {
          message = responseText;
        }
        throw new Error(message || `Status update failed (${response.status})`);
      }

      toast.success(`Harvest status updated to ${formatStatus(newStatus)}.`);
      setTransitionRequest(null);
      setTransitionMetric('');
      await loadPlansAndStaff();
    } catch (error) {
      console.error(error);
      toast.error(error.message || 'Unable to update harvest status.');
    } finally {
      setStatusSavingId(null);
    }
  };

  const requestHarvestStatusChange = (harvest, newStatus) => {
    if (statusSavingId) return;
    if (newStatus === 'PRESSING' || newStatus === 'PRESSED') {
      setTransitionRequest({ harvest, newStatus });
      setTransitionMetric('');
      return;
    }
    updateHarvestStatus(harvest, newStatus);
  };

  const submitMetricTransition = (event) => {
    event.preventDefault();
    if (!transitionRequest) return;
    const value = Number(transitionMetric);
    if (!Number.isFinite(value) || value <= 0) {
      toast.error('Enter a value greater than zero.');
      return;
    }
    updateHarvestStatus(transitionRequest.harvest, transitionRequest.newStatus, value);
  };

  const togglePinned = (harvestId) => {
    const nextPinnedIds = pinnedHarvestIds.includes(harvestId)
      ? pinnedHarvestIds.filter((id) => id !== harvestId)
      : [...pinnedHarvestIds, harvestId];
    try {
      localStorage.setItem(pinStorageKey, JSON.stringify(nextPinnedIds));
      setPinnedHarvestIds(nextPinnedIds);
    } catch (error) {
      console.error(error);
      toast.error('Unable to save pinned harvest plans.');
    }
  };

  const staffById = new Map(staff.map((member) => [member.id, member]));
  const orderedHarvests = [
    ...harvests.filter((harvest) => pinnedHarvestIds.includes(harvest.id)),
    ...harvests.filter((harvest) => !pinnedHarvestIds.includes(harvest.id)),
  ];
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
  const selectedGridTrees = groveGrid?.trees.filter((tree) => selectedTreeIds.includes(tree.id)) || [];
  const selectedGridStatus = selectedGridTrees[0]?.lifecycleStatus;
  const selectedNextTreeStatus = getNextTreeStatus(selectedGridStatus);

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
          <p className="mt-2 font-medium text-gray-500">
            {isGeneralCoordinator
              ? "Track harvest progress and manage each plan's crew."
              : 'Track operational progress across harvest plans.'}
          </p>
        </div>
      </div>

      {harvests.length === 0 ? (
        <div className="card border-2 border-dashed border-gray-200 p-12 text-center">
          <ClipboardList className="mx-auto mb-4 text-olive-600" size={32} />
          <p className="font-bold text-gray-700">No harvest plans have been created yet.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {orderedHarvests.map((harvest) => {
            const assignedStaff = (harvest.staffIds || [])
              .map((id) => staffById.get(id))
              .filter(Boolean);
            const currentIdx = STATUS_STEPS.findIndex((step) => step.key === harvest.status);
            const allTreesHarvested = harvest.treeCount > 0
              && harvest.harvestedTreeCount >= harvest.treeCount;
            const nextStatus = getNextHarvestStatus(user?.role, harvest.status, allTreesHarvested);
            const isGathering = isGeneralCoordinator && harvest.status === 'GATHERING';
            return (
              <div key={harvest.id} className="relative">
                <article
                  className="card relative border-2 border-gray-100 p-6 transition-colors hover:border-olive-300"
                >
                <button
                  type="button"
                  aria-label={`Open harvest plan for ${harvest.forestName || 'unnamed grove'}`}
                  onClick={() => openPlan(harvest)}
                  className="absolute inset-0 z-0 cursor-pointer bg-transparent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-olive-600"
                >
                  <span className="sr-only">Open harvest plan details</span>
                </button>
                <div className="relative z-10 pointer-events-none">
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
                  <div className="flex flex-wrap justify-end gap-2 pr-12">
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
                    {isGeneralCoordinator && (
                      <span className="flex items-center gap-2 text-xs font-bold text-gray-500">
                        <UserRound size={14} className="text-olive-700" />
                        {assignedStaff.length} staff assigned
                      </span>
                    )}
                  </div>
                  <span className="flex items-center gap-1 text-xs font-bold uppercase text-gray-400 transition-colors">
                    <Eye size={13} /> View Details
                  </span>
                </div>
                </div>

                {(isGathering || nextStatus) && (
                  <div className="relative z-20 mt-4 flex flex-wrap items-center justify-between gap-3 border-t-2 border-gray-100 pt-4">
                    {isGathering && (
                      <div className="flex flex-wrap items-center gap-3">
                        <span className="text-xs font-bold text-gray-500">
                          {harvest.harvestedTreeCount || 0} / {harvest.treeCount || 0} trees harvested
                        </span>
                        <button
                          type="button"
                          onClick={() => loadGroveGrid(harvest)}
                          className="btn-secondary flex items-center gap-2 px-3 py-2 text-xs"
                        >
                          <TreeDeciduous size={15} /> Update Grove Grid
                        </button>
                      </div>
                    )}
                    {nextStatus && (
                      <button
                        type="button"
                        onClick={() => requestHarvestStatusChange(harvest, nextStatus)}
                        disabled={Boolean(statusSavingId)}
                        className="btn-primary flex items-center gap-2 px-4 py-2 text-xs disabled:opacity-60"
                      >
                        {statusSavingId === harvest.id ? 'Updating...' : getTransitionLabel(nextStatus)}
                        <ArrowRight size={15} />
                      </button>
                    )}
                    {isGathering && !nextStatus && (
                      <button
                        type="button"
                        disabled
                        className="btn-secondary ml-auto flex cursor-not-allowed items-center gap-2 px-4 py-2 text-xs opacity-50"
                        title="Every tree must be harvested first"
                      >
                        Mark Gathered <ArrowRight size={15} />
                      </button>
                    )}
                  </div>
                )}
                </article>
                <button
                  type="button"
                  aria-label={`${pinnedHarvestIds.includes(harvest.id) ? 'Unpin' : 'Pin'} ${harvest.forestName || 'harvest plan'}`}
                  aria-pressed={pinnedHarvestIds.includes(harvest.id)}
                  title={pinnedHarvestIds.includes(harvest.id) ? 'Unpin harvest plan' : 'Pin harvest plan'}
                  onClick={() => togglePinned(harvest.id)}
                  className="absolute right-8 top-8 z-10 flex h-9 w-9 items-center justify-center border-2 border-gray-200 bg-white text-gray-500 transition-colors hover:border-olive-600 hover:text-olive-800"
                >
                  <Pin
                    size={16}
                    className={pinnedHarvestIds.includes(harvest.id) ? 'fill-olive-700 text-olive-700' : ''}
                  />
                </button>
              </div>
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
                <p className="mt-1 text-sm text-gray-500">
                  {isGeneralCoordinator ? 'Harvest plan details and crew assignments.' : 'Read-only harvest plan details.'}
                </p>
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

              {isGeneralCoordinator && (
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
              )}

              {selectedHarvest.historyLog?.length > 0 && (
                <section>
                  <h3 className="mb-3 text-xs font-black uppercase tracking-wide text-gray-500">Plan activity</h3>
                  <div className="max-h-56 space-y-3 overflow-y-auto border-l-2 border-olive-200 pl-4">
                    {selectedHarvest.historyLog.slice().reverse().map((entry, index) => {
                      const details = formatHarvestLogDetails(entry);
                      return (
                        <div key={`${entry.timestamp}-${index}`} className="relative text-xs">
                          <span className="absolute -left-[1.32rem] top-1 h-2 w-2 rounded-full bg-olive-500" />
                          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                            <span className="font-bold uppercase text-olive-800">
                              {getHarvestLogTitle(entry)}
                            </span>
                            <span className="text-gray-400">{formatDateTime(entry.timestamp)}</span>
                          </div>
                          {entry.actorRole && (
                            <p className="mt-1 text-[10px] font-bold uppercase text-gray-500">
                              By {entry.actorRole}
                            </p>
                          )}
                          {details.length > 0 && (
                            <div className="mt-1 space-y-0.5 text-gray-600">
                              {details.map((detail) => <p key={detail}>{detail}</p>)}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}
            </div>

            <footer className="sticky bottom-0 flex justify-end gap-3 border-t-2 border-gray-100 bg-white/95 p-5 backdrop-blur-sm">
              {isGeneralCoordinator ? (
                <>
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
                </>
              ) : (
                <button type="button" onClick={closePlan} className="btn-secondary">
                  Close
                </button>
              )}
            </footer>
          </section>
        </div>
      )}

      {transitionRequest && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && statusSavingId !== transitionRequest.harvest.id) {
              setTransitionRequest(null);
            }
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="transition-modal-title"
            className="card w-full max-w-md bg-white p-6 shadow-2xl"
          >
            <h2 id="transition-modal-title" className="text-xl font-black text-olive-900">
              {transitionRequest.newStatus === 'PRESSING' ? 'Record olive weight' : 'Record oil volume'}
            </h2>
            <p className="mt-2 text-sm text-gray-500">
              Enter the {transitionRequest.newStatus === 'PRESSING' ? 'harvest weight in kilograms' : 'produced oil volume in liters'} to continue.
            </p>
            <form onSubmit={submitMetricTransition} className="mt-5 space-y-4">
              <label className="block">
                <span className="mb-1 block text-xs font-black uppercase text-gray-500">
                  {transitionRequest.newStatus === 'PRESSING' ? 'Weight (kg)' : 'Oil volume (L)'}
                </span>
                <input
                  autoFocus
                  required
                  type="number"
                  min="0.01"
                  step="any"
                  value={transitionMetric}
                  onChange={(event) => setTransitionMetric(event.target.value)}
                  className="input-field w-full"
                />
              </label>
              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setTransitionRequest(null)}
                  disabled={statusSavingId === transitionRequest.harvest.id}
                  className="btn-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={statusSavingId === transitionRequest.harvest.id}
                  className="btn-primary disabled:opacity-60"
                >
                  {statusSavingId === transitionRequest.harvest.id ? 'Saving...' : 'Save and continue'}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {selectedGridHarvest && (
        <div
          className="fixed inset-0 z-[60] overflow-y-auto bg-black/70 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !gridSavingTreeId && !gridBatchSaving) closeGroveGrid();
          }}
        >
          <div className="flex min-h-full items-start justify-center py-6">
            <section
              role="dialog"
              aria-modal="true"
              aria-labelledby="grove-grid-title"
              className="card relative flex w-full max-w-6xl flex-col bg-white shadow-2xl"
            >
              <header className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b-2 border-gray-100 bg-white/95 p-5 backdrop-blur-sm">
                <div>
                  <h2 id="grove-grid-title" className="text-2xl font-black text-olive-900">
                    {groveGrid?.name || selectedGridHarvest.forestName || 'Grove grid'}
                  </h2>
                  <p className="mt-1 text-xs font-mono text-gray-500">
                    {groveGrid
                      ? `${groveGrid.rows} x ${groveGrid.columns} grid - ${groveGrid.trees.length} trees`
                      : 'Tree-by-tree harvest progress'}
                    {groveGrid?.location ? ` - ${groveGrid.location}` : ''}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={closeGroveGrid}
                  disabled={Boolean(gridSavingTreeId) || gridBatchSaving}
                  className="flex h-11 w-11 shrink-0 items-center justify-center border-2 border-gray-200 bg-white text-gray-500 transition-colors hover:border-gray-400 hover:text-gray-900 disabled:opacity-40"
                  aria-label="Close grove grid"
                  title="Close grove grid"
                >
                  <X size={24} />
                </button>
              </header>

              <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-gray-100 bg-gray-50 px-5 py-3">
                <p className="text-sm font-bold text-olive-900">
                  {groveGrid
                    ? `${groveGrid.trees.filter((tree) => tree.lifecycleStatus === 'harvested').length} of ${groveGrid.trees.length} trees harvested`
                    : 'Loading tree progress...'}
                </p>
                <div className="flex flex-wrap items-center gap-3">
                  <p className="text-xs font-medium text-gray-500">
                    {treeSelectionMode
                      ? 'Drag across trees at the same stage; release to finish selecting.'
                      : 'Click one tree to advance it, or enable drag-select for several.'}
                  </p>
                  {isGeneralCoordinator && groveGrid && (
                    <button
                      type="button"
                      aria-pressed={treeSelectionMode}
                      disabled={Boolean(gridSavingTreeId) || gridBatchSaving}
                      onClick={() => {
                        setTreeSelectionMode((enabled) => !enabled);
                        setIsTreeDragSelecting(false);
                        setSelectedTreeIds([]);
                      }}
                      className={`inline-flex min-h-11 shrink-0 items-center gap-2 border-2 px-4 text-xs font-black uppercase tracking-wide transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                        treeSelectionMode
                          ? 'border-amber-500 bg-amber-50 text-amber-900 hover:bg-amber-100'
                          : 'border-olive-900 bg-white text-olive-900 hover:bg-olive-900 hover:text-white'
                      }`}
                    >
                      <MousePointer2 size={16} />
                      {treeSelectionMode ? 'Exit drag-select' : 'Drag to select'}
                    </button>
                  )}
                </div>
              </div>

              {treeSelectionMode && groveGrid && (
                <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-olive-100 bg-olive-50 px-5 py-3">
                  <p className="text-sm font-bold text-olive-900">
                    {selectedTreeIds.length > 0
                      ? `${selectedTreeIds.length} ${formatStatus(selectedGridStatus)} tree${selectedTreeIds.length === 1 ? '' : 's'} selected`
                      : 'Click and hold, then drag across trees at the same lifecycle stage.'}
                  </p>
                  <span className="min-w-10 border-2 border-olive-200 bg-white px-3 py-1 text-center text-sm font-black text-olive-900">
                    {selectedTreeIds.length}
                  </span>
                </div>
              )}

              {gridError ? (
                <div className="m-5 border-2 border-red-200 bg-red-50 p-5 text-sm font-bold text-red-700">
                  {gridError}
                </div>
              ) : gridLoading ? (
                <div className="p-12 text-center font-mono text-olive-900">LOADING GROVE GRID...</div>
              ) : groveGrid ? (
                <div className="max-h-[65vh] overflow-auto bg-gray-100 p-4 sm:p-8">
                  <div
                    className="mx-auto grid w-max gap-1 border-2 border-gray-200 bg-white p-3 sm:gap-2 sm:p-5"
                    style={{ gridTemplateColumns: `repeat(${Math.max(groveGrid.columns, 1)}, minmax(0, 1fr))` }}
                  >
                    {groveGrid.trees.map((tree) => {
                      const nextTreeStatus = getNextTreeStatus(tree.lifecycleStatus);
                      const isPixelMode = groveGrid.trees.length > 100;
                      const isTreeSelected = selectedTreeIds.includes(tree.id);
                      const selectedStatusMismatch = selectedGridStatus && selectedGridStatus !== tree.lifecycleStatus;
                      return (
                        <button
                          key={tree.id}
                          type="button"
                          onClick={() => (treeSelectionMode ? selectTreeForBatch(tree) : advanceTree(tree))}
                          onPointerDown={(event) => {
                            if (treeSelectionMode) startTreeDragSelection(event, tree);
                          }}
                          onPointerEnter={(event) => {
                            if (treeSelectionMode) continueTreeDragSelection(event, tree);
                          }}
                          disabled={
                            (!nextTreeStatus && !treeSelectionMode)
                            || Boolean(gridSavingTreeId)
                            || gridBatchSaving
                          }
                          aria-disabled={
                            treeSelectionMode && (!nextTreeStatus || Boolean(selectedStatusMismatch))
                          }
                          aria-pressed={treeSelectionMode ? isTreeSelected : undefined}
                          aria-label={`Tree row ${tree.row}, column ${tree.col}: ${formatStatus(tree.lifecycleStatus)}${treeSelectionMode
                            ? `; ${isTreeSelected ? 'deselect' : 'select'} for bulk update`
                            : nextTreeStatus ? `; advance to ${formatStatus(nextTreeStatus)}` : ''}`}
                          title={`Row ${tree.row}, column ${tree.col} - ${formatStatus(tree.lifecycleStatus)}${treeSelectionMode
                            ? `; ${isTreeSelected ? 'deselect' : 'select'} for bulk update`
                            : nextTreeStatus ? ` to ${formatStatus(nextTreeStatus)}` : ''}`}
                          className={`relative flex items-center justify-center border transition-transform hover:scale-110 disabled:cursor-default disabled:hover:scale-100 ${getTreeStatusStyle(tree.lifecycleStatus)} ${
                            isPixelMode ? 'h-4 w-4' : 'h-10 w-10 sm:h-12 sm:w-12'
                          } ${treeSelectionMode && (!nextTreeStatus || selectedStatusMismatch)
                            ? 'cursor-not-allowed opacity-50'
                            : treeSelectionMode ? 'cursor-crosshair' : ''
                          } ${
                            isTreeSelected ? 'z-10 ring-2 ring-amber-500 ring-offset-1' : ''
                          }`}
                        >
                          {!isPixelMode && (
                            <>
                              <TreeDeciduous size={22} />
                              {tree.lifecycleStatus === 'harvested' && (
                                <span className="absolute -bottom-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full border border-white bg-emerald-700 text-white">
                                  <Check size={10} strokeWidth={4} />
                                </span>
                              )}
                            </>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : null}

              <footer className="sticky bottom-0 flex flex-wrap items-center justify-between gap-4 border-t-2 border-gray-100 bg-white/95 p-4 backdrop-blur-sm">
                <div className="flex flex-wrap gap-x-4 gap-y-2 text-[10px] font-black uppercase text-gray-600">
                  {[
                    ['growing', 'Growing'],
                    ['fruiting', 'Fruiting'],
                    ['harvesting', 'Harvesting'],
                    ['harvested', 'Harvested'],
                  ].map(([status, label]) => (
                    <span key={status} className="flex items-center gap-1.5">
                      <span className={`h-3 w-3 border ${getTreeStatusStyle(status)}`} />
                      {label}
                    </span>
                  ))}
                </div>
                <div className="flex flex-wrap items-center justify-end gap-2">
                  {treeSelectionMode && (
                    <>
                      <button
                        type="button"
                        onClick={() => setSelectedTreeIds([])}
                        disabled={!selectedTreeIds.length || gridBatchSaving}
                        className="inline-flex min-h-11 items-center gap-2 border-2 border-gray-300 bg-white px-4 text-xs font-black uppercase tracking-wide text-gray-700 transition-colors hover:border-gray-500 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <X size={15} /> Clear
                      </button>
                      <button
                        type="button"
                        onClick={advanceSelectedTrees}
                        disabled={!selectedTreeIds.length || !selectedNextTreeStatus || gridBatchSaving}
                        className="inline-flex min-h-11 items-center gap-2 border-2 border-olive-900 bg-olive-900 px-4 text-xs font-black uppercase tracking-wide text-white transition-colors hover:bg-olive-700 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        {gridBatchSaving
                          ? 'Updating...'
                          : selectedTreeIds.length
                            ? `Advance ${selectedTreeIds.length} to ${formatStatus(selectedNextTreeStatus)}`
                            : 'Advance selected'}
                        <ArrowRight size={15} />
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={closeGroveGrid}
                    disabled={Boolean(gridSavingTreeId) || gridBatchSaving}
                    className="btn-secondary min-h-11 px-5 py-2 text-xs"
                  >
                    Close
                  </button>
                </div>
              </footer>
            </section>
          </div>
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

function getNextHarvestStatus(role, status, allTreesHarvested) {
  if (role === 'coordinator_general') {
    if (status === 'PLANNED') return 'GATHERING';
    if (status === 'GATHERING' && allTreesHarvested) return 'GATHERED';
    if (status === 'GATHERED') return 'IN_TRANSIT';
    if (status === 'DELIVERED') return 'COMPLETED';
  }
  if (role === 'coordinator_logistique') {
    if (status === 'IN_TRANSIT') return 'PRESSING';
    if (status === 'PRESSED') return 'DELIVERED';
  }
  if (role === 'coordinator_pressoir' && status === 'PRESSING') return 'PRESSED';
  return null;
}

function getTransitionLabel(status) {
  const labels = {
    GATHERING: 'Start Gathering',
    GATHERED: 'Mark Gathered',
    IN_TRANSIT: 'Move to Transit',
    PRESSING: 'Send to Pressing',
    PRESSED: 'Mark Pressed',
    DELIVERED: 'Mark Delivered',
    COMPLETED: 'Complete Harvest',
  };
  return labels[status] || `Move to ${formatStatus(status)}`;
}

function getNextTreeStatus(status) {
  const transitions = {
    growing: 'fruiting',
    fruiting: 'harvesting',
    harvesting: 'harvested',
  };
  return transitions[status] || null;
}

function getTreeStatusStyle(status) {
  const styles = {
    growing: 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100',
    fruiting: 'border-[#B5C498] bg-[#F0F4E8] text-[#556B2F] hover:bg-[#e6ecd9]',
    harvesting: 'border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100',
    harvested: 'border-slate-200 bg-slate-100 text-slate-500',
  };
  return styles[status] || 'border-gray-200 bg-gray-50 text-gray-500';
}

function formatStatus(status) {
  return String(status || 'unknown')
    .replace(/_/g, ' ')
    .toLowerCase()
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function formatHarvestLogDetails(entry) {
  const details = entry.details && typeof entry.details === 'object' ? entry.details : {};
  const nestedDetails = details.details && typeof details.details === 'object'
    ? details.details
    : {};
  const values = { ...details, ...nestedDetails };
  delete values.details;

  const descriptions = [];
  delete values.from;
  delete values.to;

  Object.entries(values).forEach(([key, value]) => {
    if (value === null || value === undefined || value === '') return;
    const label = key
      .replace(/([a-z])([A-Z])/g, '$1 $2')
      .replace(/_/g, ' ')
      .replace(/\b\w/g, (letter) => letter.toUpperCase());
    const formattedValue = typeof value === 'object'
      ? JSON.stringify(value)
      : String(value);
    descriptions.push(`${label}: ${formattedValue}`);
  });
  return descriptions;
}

function getHarvestLogTitle(entry) {
  const details = entry.details && typeof entry.details === 'object' ? entry.details : {};
  const nestedDetails = details.details && typeof details.details === 'object'
    ? details.details
    : {};
  const from = details.from || nestedDetails.from;
  const to = details.to || nestedDetails.to;

  if (entry.action === 'STATUS_CHANGED' && (from || to)) {
    return `${formatStatus(from || 'Unknown')} → ${formatStatus(to || 'Unknown')}`;
  }
  return formatStatus(entry.action || 'Update');
}
