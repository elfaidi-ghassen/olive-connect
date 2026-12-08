import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext'; // Import useAuth
import { useNavigate } from 'react-router-dom';
import { Users, Plus, Trash2, Edit2, Save, X, Shield, Sprout, Factory, ClipboardList, AlertCircle } from 'lucide-react';

const ROLES = [
  { value: 'admin', label: 'Admin', icon: Shield, color: 'text-red-600 bg-red-50 border-red-200' },
  { value: 'coordinator_general', label: 'Coordinator General', icon: ClipboardList, color: 'text-blue-600 bg-blue-50 border-blue-200' },
  { value: 'coordinator_pressoir', label: 'Coordinator Pressoir', icon: Factory, color: 'text-purple-600 bg-purple-50 border-purple-200' },
  { value: 'farmer', label: 'Farmer', icon: Sprout, color: 'text-olive-600 bg-olive-50 border-olive-200' },
];

export function AdminDashboard() {
  const { user } = useAuth(); // Get current user
  const navigate = useNavigate();
  const [users, setUsers] = useState([]);
  const [activeTab, setActiveTab] = useState('all');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [formData, setFormData] = useState({ username: '', password: '', role: 'farmer' });
  const [error, setError] = useState('');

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
        localStorage.clear();
        navigate('/login');
      }
    } catch (err) { console.error(err); }
  };

  useEffect(() => { fetchUsers(); }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const headers = getAuthHeaders();
    if (!headers) return;

    const method = editingUser ? 'PUT' : 'POST';
    const url = editingUser ? `/api/admin/users/${editingUser.id}` : '/api/admin/users';
    
    const body = { ...formData };
    // If editing and password is empty, don't send it so backend keeps old one
    if (editingUser && !body.password) delete body.password;

    try {
      const res = await fetch(url, {
        method,
        headers,
        body: JSON.stringify(body),
      });

      const data = await res.json();

      if (res.ok) {
        setIsModalOpen(false);
        setEditingUser(null);
        setFormData({ username: '', password: '', role: 'farmer' });
        fetchUsers(); // Refresh list to show changes
      } else {
        setError(data.message || "Operation failed");
      }
    } catch (err) {
      setError("An error occurred");
    }
  };

  const handleDelete = async (id) => {
    const userToDelete = users.find(u => u.id === id);
    
    // FIX 1: Prevent deleting the currently logged-in admin
    if (userToDelete && user.username === userToDelete.username) {
      alert("You cannot delete your own account while logged in.");
      return;
    }

    if (!window.confirm('Are you sure? This action cannot be undone.')) return;
    
    const headers = getAuthHeaders();
    if (!headers) return;

    try {
      const res = await fetch(`/api/admin/users/${id}`, {
        method: 'DELETE',
        headers
      });
      if (res.ok) {
        fetchUsers();
      } else {
        alert("Failed to delete user. You might not have permission or the user is protected.");
      }
    } catch (err) { console.error(err); }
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
          onClick={() => { setEditingUser(null); setFormData({ username: '', password: '', role: 'farmer' }); setError(''); setIsModalOpen(true); }}
          className="btn-primary flex items-center gap-2"
        >
          <Plus size={20} /> Add User
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-4 border-b-2 border-gray-100 pb-1">
        {['all', 'admin', 'coordinator_general', 'coordinator_pressoir', 'farmer'].map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`pb-3 px-4 font-bold text-sm uppercase tracking-wider transition-colors ${
              activeTab === tab ? 'text-olive-900 border-b-4 border-olive-900 -mb-1.5' : 'text-gray-400 hover:text-olive-700'
            }`}
          >
            {tab.replace('_', ' ')}
          </button>
        ))}
      </div>

      {error && (
        <div className="p-4 bg-red-50 border-l-4 border-red-500 text-red-800 flex items-center gap-2">
          <AlertCircle size={20} /> {error}
        </div>
      )}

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
                    {isCurrentUser && <span className="ml-2 text-[10px] bg-olive-200 text-olive-800 px-2 py-0.5 rounded-none font-bold uppercase">You</span>}
                  </td>
                  <td className="p-6">
                    <span className={`inline-flex items-center gap-2 px-3 py-1 rounded-none text-xs font-bold uppercase border ${roleStyle}`}>
                      <RoleIcon size={14} /> {userItem.role}
                    </span>
                  </td>
                  <td className="p-6 text-right space-x-3">
                    <button onClick={() => openEdit(userItem)} className="text-gray-400 hover:text-olive-900 transition-colors"><Edit2 size={18} /></button>
                    
                    {/* FIX 1: Disable delete button for current user */}
                    <button 
                      onClick={() => handleDelete(userItem.id)} 
                      disabled={isCurrentUser}
                      className={`transition-colors ${isCurrentUser ? 'text-gray-200 cursor-not-allowed' : 'text-gray-400 hover:text-red-600'}`}
                    >
                      <Trash2 size={18} />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-md p-8 card relative">
            <button onClick={() => setIsModalOpen(false)} className="absolute top-4 right-4 text-gray-400 hover:text-black"><X /></button>
            <h2 className="text-2xl font-black mb-6">{editingUser ? 'Edit User' : 'Create New User'}</h2>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <label className="block text-xs font-bold text-gray-400 uppercase mb-2">Username</label>
                <input 
                  type="text" 
                  required 
                  value={formData.username} 
                  onChange={e => setFormData({...formData, username: e.target.value})}
                  className="input-field w-full" 
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-400 uppercase mb-2">Password {editingUser && '(Leave blank to keep current)'}</label>
                <input 
                  type="password" 
                  value={formData.password} 
                  onChange={e => setFormData({...formData, password: e.target.value})}
                  className="input-field w-full" 
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-400 uppercase mb-2">Role</label>
                <select 
                  value={formData.role} 
                  onChange={e => setFormData({...formData, role: e.target.value})}
                  className="input-field w-full"
                >
                  {ROLES.map(r => <option key={r.value} value={r.value}>{r.label}</option>)}
                </select>
              </div>
              <button type="submit" className="w-full btn-primary flex items-center justify-center gap-2">
                <Save size={18} /> {editingUser ? 'Update User' : 'Create Account'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}