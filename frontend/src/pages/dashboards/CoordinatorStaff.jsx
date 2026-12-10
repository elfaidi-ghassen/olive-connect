import { useCallback, useEffect, useState } from 'react';
import { Pencil, Plus, Trash2, Users, X } from 'lucide-react';
import { toast } from 'sonner';

const STAFF_CATEGORIES = [
  { value: 'COLLECTOR', label: 'Collector' },
  { value: 'DRIVER', label: 'Driver' },
  { value: 'SUPERVISOR', label: 'Supervisor' },
  { value: 'LOADER', label: 'Loader' },
  { value: 'EQUIPMENT_OPERATOR', label: 'Equipment operator' },
  { value: 'MECHANIC', label: 'Mechanic' },
  { value: 'OTHER', label: 'Other' },
];

const EMPTY_FORM = { name: '', category: 'COLLECTOR', available: true };

export function CoordinatorStaff() {
  const [staff, setStaff] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingStaff, setEditingStaff] = useState(null);
  const [formData, setFormData] = useState(EMPTY_FORM);

  const loadStaff = useCallback(async () => {
    const token = localStorage.getItem('token');
    try {
      const response = await fetch('/api/coordinators/general/staff', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error(`Staff request failed (${response.status})`);
      setStaff(await response.json());
    } catch (error) {
      console.error(error);
      toast.error('Unable to load staff.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStaff();
  }, [loadStaff]);

  const openForm = (member = null) => {
    setEditingStaff(member);
    setFormData(member
      ? { name: member.name, category: member.category, available: member.available }
      : EMPTY_FORM);
    setIsModalOpen(true);
  };

  const saveStaff = async (event) => {
    event.preventDefault();
    setIsSaving(true);
    const token = localStorage.getItem('token');
    const isEditing = !!editingStaff;

    try {
      const response = await fetch(
        isEditing
          ? `/api/coordinators/general/staff/${editingStaff.id}`
          : '/api/coordinators/general/staff',
        {
          method: isEditing ? 'PUT' : 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(formData),
        },
      );
      if (!response.ok) {
        const message = await response.text();
        throw new Error(message || `Save failed (${response.status})`);
      }

      toast.success(isEditing ? 'Staff member updated.' : 'Staff member added.');
      setIsModalOpen(false);
      setEditingStaff(null);
      setFormData(EMPTY_FORM);
      await loadStaff();
    } catch (error) {
      console.error(error);
      toast.error(error.message || 'Unable to save staff member.');
    } finally {
      setIsSaving(false);
    }
  };

  const deleteStaff = async (member) => {
    if (!window.confirm(`Delete ${member.name}?`)) return;
    const token = localStorage.getItem('token');
    try {
      const response = await fetch(`/api/coordinators/general/staff/${member.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) {
        const message = await response.text();
        throw new Error(message || `Delete failed (${response.status})`);
      }
      setStaff((current) => current.filter((entry) => entry.id !== member.id));
      toast.success('Staff member deleted.');
    } catch (error) {
      console.error(error);
      toast.error(error.message || 'Unable to delete staff member.');
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex items-end justify-between border-b-2 border-gray-100 pb-6">
        <div>
          <h1 className="text-4xl font-black tracking-tight text-olive-900">Harvest Staff</h1>
          <p className="mt-2 font-medium text-gray-500">Manage the people assigned to harvest operations.</p>
        </div>
        <button onClick={() => openForm()} className="btn-primary flex items-center gap-2">
          <Plus size={18} /> Add staff
        </button>
      </div>

      {!isLoading && staff.length > 0 && (
        <div className="flex flex-wrap gap-3 text-xs font-black uppercase tracking-wide">
          <span className="border-2 border-gray-200 bg-white px-3 py-2 text-gray-600">
            {staff.length} team members
          </span>
          <span className="border-2 border-emerald-200 bg-emerald-50 px-3 py-2 text-emerald-800">
            {staff.filter((member) => member.available).length} available
          </span>
          <span className="border-2 border-gray-200 bg-gray-50 px-3 py-2 text-gray-500">
            {staff.filter((member) => !member.available).length} unavailable
          </span>
        </div>
      )}

      {isLoading ? (
        <div className="p-12 text-center font-mono text-olive-900">LOADING STAFF...</div>
      ) : staff.length === 0 ? (
        <div className="card border-2 border-dashed border-gray-200 p-12 text-center">
          <Users className="mx-auto mb-4 text-olive-600" size={32} />
          <p className="font-bold text-gray-700">No harvest staff registered.</p>
          <p className="mt-1 text-sm text-gray-400">Add staff members before assigning them to harvest plans.</p>
        </div>
      ) : (
        <div className="card overflow-hidden border-2 border-gray-100 p-0">
          <div className="hidden grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,1.2fr)_auto] gap-4 border-b-2 border-gray-100 bg-gray-50 px-5 py-3 text-[10px] font-black uppercase tracking-widest text-gray-400 sm:grid">
            <span>Staff member</span>
            <span>Availability</span>
            <span>Staff ID</span>
            <span className="pr-1">Actions</span>
          </div>
          <div className="divide-y-2 divide-gray-100">
            {staff.map((member) => (
              <div
                key={member.id}
                className="grid gap-4 px-4 py-4 transition-colors hover:bg-olive-50/30 sm:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,1.2fr)_auto] sm:items-center sm:px-5"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center border-2 border-olive-100 bg-olive-50 text-olive-700">
                    <Users size={18} />
                  </div>
                  <div className="min-w-0">
                    <h2 className="truncate font-black text-olive-900">{member.name}</h2>
                    <p className="mt-0.5 text-[10px] font-bold uppercase tracking-wide text-gray-500">
                      {STAFF_CATEGORIES.find((category) => category.value === member.category)?.label || member.category}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 sm:block">
                  <span className="text-[10px] font-bold uppercase text-gray-400 sm:hidden">Availability</span>
                  <span className={`inline-flex border px-2 py-1 text-[10px] font-black uppercase ${
                    member.available
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                      : 'border-gray-200 bg-gray-100 text-gray-500'
                  }`}>
                    {member.available ? 'Available' : 'Unavailable'}
                  </span>
                </div>

                <div className="min-w-0">
                  <span className="mb-1 block text-[10px] font-bold uppercase text-gray-400 sm:hidden">Staff ID</span>
                  <code className="break-all font-mono text-[11px] text-gray-500">{member.id}</code>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => openForm(member)}
                    className="btn-secondary flex items-center justify-center gap-2 px-3 py-2 text-xs"
                    aria-label={`Edit ${member.name}`}
                  >
                    <Pencil size={14} /><span className="sm:hidden">Edit</span>
                  </button>
                  <button
                    onClick={() => deleteStaff(member)}
                    className="flex items-center justify-center border-2 border-red-200 px-3 py-2 text-red-700 transition-colors hover:bg-red-50"
                    aria-label={`Delete ${member.name}`}
                  >
                    <Trash2 size={15} /><span className="ml-2 text-xs sm:hidden">Delete</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="card relative w-full max-w-lg bg-white p-8">
            <button
              onClick={() => { setIsModalOpen(false); setEditingStaff(null); setFormData(EMPTY_FORM); }}
              className="absolute right-4 top-4 text-gray-400 hover:text-black"
              aria-label="Close staff form"
            >
              <X size={22} />
            </button>
            <h2 className="text-2xl font-black text-olive-900">
              {editingStaff ? 'Edit staff member' : 'Add staff member'}
            </h2>
            <p className="mb-6 mt-1 text-sm text-gray-500">Staff do not need a platform login.</p>
            <form onSubmit={saveStaff} className="space-y-5">
              <div>
                <label htmlFor="staff-name" className="mb-1.5 block text-xs font-bold uppercase text-gray-500">Full name</label>
                <input
                  id="staff-name"
                  required
                  maxLength={120}
                  className="input-field w-full"
                  value={formData.name}
                  onChange={(event) => setFormData({ ...formData, name: event.target.value })}
                />
              </div>
              <div>
                <label htmlFor="staff-category" className="mb-1.5 block text-xs font-bold uppercase text-gray-500">Category</label>
                <select
                  id="staff-category"
                  className="input-field w-full bg-white"
                  value={formData.category}
                  onChange={(event) => setFormData({ ...formData, category: event.target.value })}
                >
                  {STAFF_CATEGORIES.map((category) => (
                    <option key={category.value} value={category.value}>{category.label}</option>
                  ))}
                </select>
              </div>
              <label className="flex cursor-pointer items-center gap-3 border-2 border-gray-100 p-3 text-sm font-bold text-olive-900">
                <input
                  type="checkbox"
                  checked={formData.available}
                  onChange={(event) => setFormData({ ...formData, available: event.target.checked })}
                  className="h-4 w-4 accent-[#556B2F]"
                />
                Available for new harvest assignments
              </label>
              <button type="submit" disabled={isSaving} className="btn-primary w-full disabled:opacity-60">
                {isSaving ? 'Saving...' : editingStaff ? 'Save changes' : 'Add staff member'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
