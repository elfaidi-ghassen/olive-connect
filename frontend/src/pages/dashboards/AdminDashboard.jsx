import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { 
  Users, Plus, Trash2, Edit2, Save, X, 
  Shield, Sprout, Factory, ClipboardList 
} from 'lucide-react';

const ROLES = [
  { value: 'admin', label: 'Admin', icon: Shield, color: 'text-red-600 bg-red-50 border-red-200' },
  { value: 'coordinator_general', label: 'Coordinator General', icon: ClipboardList, color: 'text-blue-600 bg-blue-50 border-blue-200' },
  { value: 'coordinator_pressoir', label: 'Coordinator Pressoir', icon: Factory, color: 'text-purple-600 bg-purple-50 border-purple-200' },
  { value: 'farmer', label: 'Farmer', icon: Sprout, color: 'text-olive-600 bg-olive-50 border-olive-200' },
];

export function AdminDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [users, setUsers] = useState([]);
  const [activeTab, setActiveTab] = useState('all');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [formData, setFormData] = useState({ username: '', password: '', role: 'farmer' });

  const getAuthHeaders = () => {
    const token = localStorage.getItem('token');
    if (!token) {
      navigate('/login');
      return null;
    }
    return { 
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    };
  };

  const fetchUsers = async () => {
    const headers = getAuthHeaders();
    if (!headers) return;

    try {
      const res = await fetch('/api/admin/users', { headers });
      if (res.ok) {
        setUsers(await res.json());
      } else if (res.status === 401) {
        toast.error("Session expired. Please log in again.");
        localStorage.clear();
        navigate('/login');
      }
    } catch (err) { 
      toast.error("Failed to load users");
    }
  };

  useEffect(() => { 
    fetchUsers(); 
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const headers = getAuthHeaders();
    if (!headers) return;

    const method = editingUser ? 'PUT' : 'POST';
    const url = editingUser ? `/api/admin/users/${editingUser.id}` : '/api/admin/users';
    
    const body = { ...formData };
    // Don't send password if it's empty during edit
    if (editingUser && !body.password) delete body.password;

    const toastId = toast.loading(editingUser ? "Updating user..." : "Creating account...");

    try {
      const res = await fetch(url, {
        method,
        headers,
        body: JSON.stringify(body),
      });

      const data = await res.json();

      if (res.ok) {
        toast.success(data.message || "Operation successful", { id: toastId });
        setIsModalOpen(false);
        setEditingUser(null);
        setFormData({ username: '', password: '', role: 'farmer' });
        fetchUsers();
      } else {
        toast.error(data.message || "Operation failed", { id: toastId });
      }
    } catch (err) {
      toast.error("Network error occurred", { id: toastId });
    }
  };

  const handleDelete = (id) => {
    const userToDelete = users.find(u => u.id === id);
    
    if (user.username === userToDelete?.username) {
      toast.error("You cannot delete your own account.");
      return;
    }

    toast.custom((t) => (
      <div className="bg-white p-6 border-2 border-gray-200 shadow-xl max-w-sm rounded-none">
        <p className="font-bold text-lg mb-4 text-olive-900">Confirm Deletion</p>
        <p className="text-gray-600 mb-6 text-sm">Are you sure you want to delete <span className="font-bold">{userToDelete?.username}</span>? This action cannot be undone.</p>
        <div className="flex gap-3 justify-end">
          <button 
            onClick={() => toast.dismiss(t)} 
            className="btn-secondary text-xs py-2 px-4"
          >
            Cancel
          </button>
          <button 
            onClick={async () => {
              toast.dismiss(t);
              const headers = getAuthHeaders();
              if (!headers) return;
              
              const deleteToast = toast.loading("Deleting...");
              try {
                const res = await fetch(`/api/admin/users/${id}`, { 
                  method: 'DELETE', 
                  headers 
                });
                
                if (res.ok) {
                  toast.success("User deleted successfully", { id: deleteToast });
                  fetchUsers();
                } else {
                  toast.error("Failed to delete user", { id: deleteToast });
                }
              } catch (err) { 
                toast.error("Error deleting user", { id: deleteToast }); 
              }
            }} 
            className="bg-red-600 text-white hover:bg-red-700 text-xs font-bold py-2 px-4 transition-colors rounded-none"
          >
            Delete User
          </button>
        </div>
      </div>
    ));
  };

  const openEdit = (user) => {
    setEditingUser(user);
    setFormData({ username: user.username, password: '', role: user.role });
    setIsModalOpen(true);
  };

  const filteredUsers = activeTab === 'all' ? users : users.filter(u => u.role === activeTab);

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-black text-olive-900 tracking-tight">User Management</h1>
          <p className="text-gray-500 mt-2">Manage access and roles for the Olive-Connect platform.</p>
        </div>
        <button 
          onClick={() => { 
            setEditingUser(null); 
            setFormData({ username: '', password: '', role: 'farmer' }); 
            setIsModalOpen(true); 
          }}
          className="btn-primary flex items-center gap-2"
        >
          <Plus size={20} /> Add User
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-4 border-b-2 border-gray-100 pb-1 overflow-x-auto">
        {['all', 'admin', 'coordinator_general', 'coordinator_pressoir', 'farmer'].map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`pb-3 px-4 font-bold text-sm uppercase tracking-wider transition-colors whitespace-nowrap ${
              activeTab === tab 
                ? 'text-olive-900 border-b-4 border-olive-900 -mb-1.5' 
                : 'text-gray-400 hover:text-olive-700'
            }`}
          >
            {tab.replace('_', ' ')}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        <table className="w-full text-left">
          <thead className="bg-gray-50 border-b-2 border-gray-100">
            <tr>
              <th className="p-6 font-black text-xs uppercase tracking-widest text-gray-400">Username</th>
              <th className="p-6 font-black text-xs uppercase tracking-widest text-gray-400">Role</th>
              <th className="p-6 font-black text-xs uppercase tracking-widest text-gray-400 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y-2 divide-gray-100">
            {filteredUsers.map(userItem => {
              const RoleIcon = ROLES.find(r => r.value === userItem.role)?.icon || Users;
              const roleStyle = ROLES.find(r => r.value === userItem.role)?.color || '';
              const isCurrentUser = user.username === userItem.username;
              
              return (
                <tr key={userItem.id} className={`hover:bg-olive-50/20 transition-colors ${isCurrentUser ? 'bg-olive-50/50' : ''}`}>
                  <td className="p-6 font-bold text-olive-900">
                    {userItem.username}
                    {isCurrentUser && (
                      <span className="ml-2 text-[10px] bg-olive-200 text-olive-800 px-2 py-0.5 rounded-none font-bold uppercase">
                        You
                      </span>
                    )}
                  </td>
                  <td className="p-6">
                    <span className={`inline-flex items-center gap-2 px-3 py-1 rounded-none text-xs font-bold uppercase border ${roleStyle}`}>
                      <RoleIcon size={14} /> {userItem.role}
                    </span>
                  </td>
                  <td className="p-6 text-right space-x-3">
                    <button 
                      onClick={() => openEdit(userItem)} 
                      className="text-gray-400 hover:text-olive-900 transition-colors p-2 hover:bg-olive-50 rounded-none"
                    >
                      <Edit2 size={18} />
                    </button>
                    <button 
                      onClick={() => handleDelete(userItem.id)} 
                      disabled={isCurrentUser}
                      className={`transition-colors p-2 rounded-none ${
                        isCurrentUser 
                          ? 'text-gray-200 cursor-not-allowed' 
                          : 'text-gray-400 hover:text-red-600 hover:bg-red-50'
                      }`}
                    >
                      <Trash2 size={18} />
                    </button>
                  </td>
                </tr>
              );
            })}
            {filteredUsers.length === 0 && (
              <tr>
                <td colSpan="3" className="p-12 text-center text-gray-400 font-medium">
                  No users found in this category.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white w-full max-w-md p-8 card relative animate-in fade-in zoom-in duration-200">
            <button 
              onClick={() => setIsModalOpen(false)} 
              className="absolute top-4 right-4 text-gray-400 hover:text-black transition-colors"
            >
              <X />
            </button>
            <h2 className="text-2xl font-black mb-6 text-olive-900">
              {editingUser ? 'Edit User' : 'Create New User'}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <label className="block text-xs font-bold text-gray-400 uppercase mb-2">Username</label>
                <input 
                  type="text" 
                  required 
                  value={formData.username} 
                  onChange={e => setFormData({...formData, username: e.target.value})}
                  className="input-field w-full" 
                  placeholder="e.g. john_doe"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-400 uppercase mb-2">
                  Password {editingUser && <span className="text-olive-600 normal-case">(Leave blank to keep current)</span>}
                </label>
                <input 
                  type="password" 
                  value={formData.password} 
                  onChange={e => setFormData({...formData, password: e.target.value})}
                  className="input-field w-full" 
                  placeholder="••••••••"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-400 uppercase mb-2">Role</label>
                <select 
                  value={formData.role} 
                  onChange={e => setFormData({...formData, role: e.target.value})}
                  className="input-field w-full bg-white"
                >
                  {ROLES.map(r => (
                    <option key={r.value} value={r.value}>{r.label}</option>
                  ))}
                </select>
              </div>
              <button type="submit" className="w-full btn-primary flex items-center justify-center gap-2 mt-4">
                <Save size={18} /> {editingUser ? 'Update User' : 'Create Account'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}