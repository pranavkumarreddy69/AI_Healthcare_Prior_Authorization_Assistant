import { useState, useEffect } from 'react';
import { adminService } from '../services/api';
import { 
  Users, 
  UserPlus, 
  Edit, 
  KeyRound, 
  ToggleLeft, 
  ToggleRight, 
  Search, 
  Loader2, 
  AlertCircle, 
  CheckCircle2,
  X,
  ChevronLeft,
  ChevronRight,
  ArrowUpDown,
  UserCheck,
  UserX
} from 'lucide-react';

export default function UserManagement() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Search, Filter, Sort & Pagination state
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [sortField, setSortField] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState('desc');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 6;

  // Modal controls
  const [activeModal, setActiveModal] = useState(null); // 'create' | 'edit' | 'password' | null
  const [selectedUser, setSelectedUser] = useState(null);

  // Form states and field errors
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    role: 'PROVIDER',
    firstName: '',
    lastName: '',
    npiNumber: '',
    organization: ''
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [modalError, setModalError] = useState('');
  const [modalLoading, setModalLoading] = useState(false);

  const fetchUsers = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await adminService.getAllUsers();
      setUsers(data);
    } catch (err) {
      console.error(err);
      setError('Failed to fetch users directory list.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const triggerToast = (type, message) => {
    if (type === 'success') {
      setSuccess(message);
      setTimeout(() => setSuccess(''), 4000);
    } else {
      setError(message);
      setTimeout(() => setError(''), 4000);
    }
  };

  // Sort handler
  const handleSort = (field) => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder('asc');
    }
  };

  // Validate form fields
  const validateForm = () => {
    const errors = {};
    if (activeModal === 'create') {
      if (!formData.email || !formData.email.includes('@')) {
        errors.email = 'A valid email address is required.';
      }
      if (!formData.password || formData.password.length < 6) {
        errors.password = 'Password must be at least 6 characters long.';
      }
    }

    if (activeModal === 'create' || activeModal === 'edit') {
      if (!formData.firstName || !formData.firstName.trim()) {
        errors.firstName = 'First name is required.';
      }
      if (!formData.lastName || !formData.lastName.trim()) {
        errors.lastName = 'Last name is required.';
      }
      if (!formData.organization || !formData.organization.trim()) {
        errors.organization = 'Organization name is required.';
      }
      if (formData.role === 'PROVIDER') {
        if (!formData.npiNumber || !/^\d{10}$/.test(formData.npiNumber)) {
          errors.npiNumber = 'NPI must be exactly a 10-digit number.';
        }
      }
    }

    if (activeModal === 'password') {
      if (!formData.password || formData.password.length < 6) {
        errors.password = 'Password must be at least 6 characters long.';
      }
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleOpenCreateModal = () => {
    setFormData({
      email: '',
      password: '',
      role: 'PROVIDER',
      firstName: '',
      lastName: '',
      npiNumber: '',
      organization: ''
    });
    setFieldErrors({});
    setModalError('');
    setActiveModal('create');
  };

  const handleOpenEditModal = (user) => {
    setSelectedUser(user);
    setFormData({
      email: user.email,
      password: '',
      role: user.role,
      firstName: user.firstName,
      lastName: user.lastName,
      npiNumber: user.npiNumber || '',
      organization: user.organization || ''
    });
    setFieldErrors({});
    setModalError('');
    setActiveModal('edit');
  };

  const handleOpenPasswordModal = (user) => {
    setSelectedUser(user);
    setFormData({
      ...formData,
      password: ''
    });
    setFieldErrors({});
    setModalError('');
    setActiveModal('password');
  };

  const handleCloseModal = () => {
    setActiveModal(null);
    setSelectedUser(null);
    setFieldErrors({});
    setModalError('');
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setModalError('');
    
    if (!validateForm()) return;

    setModalLoading(true);
    try {
      if (activeModal === 'create') {
        await adminService.createUser({
          email: formData.email,
          password: formData.password,
          role: formData.role,
          firstName: formData.firstName,
          lastName: formData.lastName,
          npiNumber: formData.role === 'PROVIDER' ? formData.npiNumber : undefined,
          organization: formData.organization
        });
        triggerToast('success', `User account ${formData.email} registered successfully.`);
      } else if (activeModal === 'edit') {
        await adminService.editUser(selectedUser.id, {
          firstName: formData.firstName,
          lastName: formData.lastName,
          npiNumber: formData.role === 'PROVIDER' ? formData.npiNumber : undefined,
          organization: formData.organization
        });
        triggerToast('success', `User details for ${formData.firstName} updated successfully.`);
      } else if (activeModal === 'password') {
        await adminService.resetPassword(selectedUser.id, formData.password);
        triggerToast('success', `Password for ${selectedUser.firstName} has been reset successfully.`);
      }
      
      handleCloseModal();
      fetchUsers();
    } catch (err) {
      console.error(err);
      setModalError(err.response?.data?.error || 'An error occurred during submission.');
    } finally {
      setModalLoading(false);
    }
  };

  const handleToggleEnabled = async (user) => {
    const actionText = user.isEnabled ? 'disable' : 'enable';
    const confirmPrompt = `Are you sure you want to ${actionText} the account for ${user.firstName} ${user.lastName} (${user.email})?`;
    
    if (!window.confirm(confirmPrompt)) return;

    try {
      const result = await adminService.toggleUserEnabled(user.id);
      triggerToast('success', result.message);
      fetchUsers();
    } catch (err) {
      console.error(err);
      triggerToast('error', err.response?.data?.error || 'Failed to update account status.');
    }
  };

  // Filter, sort, and paginate users list
  const filteredUsers = users.filter((user) => {
    const nameMatch = `${user.firstName} ${user.lastName}`.toLowerCase().includes(searchTerm.toLowerCase()) || 
                      user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
                      (user.organization && user.organization.toLowerCase().includes(searchTerm.toLowerCase()));
    
    const roleMatch = roleFilter === '' || user.role === roleFilter;
    
    const statusMatch = statusFilter === '' || 
                        (statusFilter === 'active' && user.isEnabled) ||
                        (statusFilter === 'disabled' && !user.isEnabled);

    return nameMatch && roleMatch && statusMatch;
  });

  const sortedUsers = [...filteredUsers].sort((a, b) => {
    let valA = a[sortField];
    let valB = b[sortField];

    if (sortField === 'name') {
      valA = `${a.firstName} ${a.lastName}`.toLowerCase();
      valB = `${b.firstName} ${b.lastName}`.toLowerCase();
    } else if (typeof valA === 'string') {
      valA = valA.toLowerCase();
      valB = valB.toLowerCase();
    }

    if (valA < valB) return sortOrder === 'asc' ? -1 : 1;
    if (valA > valB) return sortOrder === 'asc' ? 1 : -1;
    return 0;
  });

  // Paginated Slicing
  const totalPages = Math.ceil(sortedUsers.length / itemsPerPage) || 1;
  const paginatedUsers = sortedUsers.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  // Reset page to 1 when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, roleFilter, statusFilter]);

  return (
    <div className="space-y-8 animate-fade-in pb-12">
      {/* Header Panel */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <Users className="h-8 w-8 text-blue-600" />
            User Directories
          </h1>
          <p className="text-slate-500 mt-1">Create Provider or Reviewer profiles, toggle statuses, and reset passwords.</p>
        </div>
        <button
          onClick={handleOpenCreateModal}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg shadow-xs hover:shadow-md transition-all cursor-pointer text-sm"
        >
          <UserPlus className="h-4 w-4" />
          Add Platform User
        </button>
      </div>

      {/* Success alert banner */}
      {success && (
        <div className="p-4 bg-teal-50 border border-teal-200 text-teal-800 rounded-lg text-sm flex items-start gap-2.5 shadow-xs">
          <CheckCircle2 className="h-5 w-5 shrink-0 text-teal-600 animate-pulse" />
          <span>{success}</span>
        </div>
      )}

      {/* Error alert banner */}
      {error && (
        <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm flex items-start gap-2.5 shadow-xs">
          <AlertCircle className="h-5 w-5 shrink-0 text-red-600" />
          <span>{error}</span>
        </div>
      )}

      {/* Search & Filter Options */}
      <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs flex flex-col lg:flex-row gap-4 items-center justify-between">
        <div className="w-full lg:w-96 relative">
          <input
            type="text"
            placeholder="Search by name, email, or organization..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
          />
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
        </div>

        <div className="flex flex-col sm:flex-row gap-3 w-full lg:w-auto">
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="p-2 border border-slate-300 rounded-lg text-sm text-slate-700 bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-600"
          >
            <option value="">All Roles</option>
            <option value="PROVIDER">Providers</option>
            <option value="REVIEWER">Reviewers</option>
            <option value="ADMIN">Administrators</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="p-2 border border-slate-300 rounded-lg text-sm text-slate-700 bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-600"
          >
            <option value="">All Statuses</option>
            <option value="active">Active Only</option>
            <option value="disabled">Disabled Only</option>
          </select>
        </div>
      </div>

      {/* Users directory table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-20 gap-3">
              <Loader2 className="h-8 w-8 text-blue-600 animate-spin" />
              <span className="text-sm text-slate-500">Loading directory list...</span>
            </div>
          ) : paginatedUsers.length === 0 ? (
            <div className="text-center py-20">
              <Users className="mx-auto h-12 w-12 text-slate-300 mb-4" />
              <h3 className="text-lg font-semibold text-slate-900">No users found</h3>
              <p className="text-sm text-slate-500 mt-1">Refine your search parameters or register a new user.</p>
            </div>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100 text-slate-500 text-xs font-bold uppercase tracking-wider">
                  <th 
                    className="px-6 py-4 cursor-pointer select-none hover:text-slate-800 transition-colors"
                    onClick={() => handleSort('name')}
                  >
                    <div className="flex items-center gap-1.5">
                      Name & Email <ArrowUpDown className="h-3 w-3" />
                    </div>
                  </th>
                  <th 
                    className="px-6 py-4 cursor-pointer select-none hover:text-slate-800 transition-colors"
                    onClick={() => handleSort('role')}
                  >
                    <div className="flex items-center gap-1.5">
                      Role <ArrowUpDown className="h-3 w-3" />
                    </div>
                  </th>
                  <th className="px-6 py-4">Organization</th>
                  <th className="px-6 py-4">NPI (Providers)</th>
                  <th 
                    className="px-6 py-4 cursor-pointer select-none hover:text-slate-800 transition-colors"
                    onClick={() => handleSort('createdAt')}
                  >
                    <div className="flex items-center gap-1.5">
                      Registered Date <ArrowUpDown className="h-3 w-3" />
                    </div>
                  </th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm text-slate-800">
                {paginatedUsers.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="px-6 py-4">
                      <div className="font-semibold text-slate-900">{item.firstName} {item.lastName}</div>
                      <div className="text-xs text-slate-500 font-mono">{item.email}</div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                        item.role === 'ADMIN' 
                          ? 'bg-rose-50 text-rose-700 border border-rose-100'
                          : item.role === 'REVIEWER'
                            ? 'bg-purple-50 text-purple-700 border border-purple-100'
                            : 'bg-blue-50 text-blue-700 border border-blue-100'
                      }`}>
                        {item.role}
                      </span>
                    </td>
                    <td className="px-6 py-4 font-medium text-slate-700">{item.organization || '—'}</td>
                    <td className="px-6 py-4 font-mono text-xs text-slate-500">{item.npiNumber || '—'}</td>
                    <td className="px-6 py-4 text-xs text-slate-400">
                      {new Date(item.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4">
                      {item.isEnabled ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-100">
                          <UserCheck className="h-3 w-3" /> Active
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-rose-50 text-rose-700 border border-rose-100">
                          <UserX className="h-3 w-3" /> Disabled
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => handleOpenEditModal(item)}
                          title="Edit User Details"
                          className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-500 hover:text-slate-700 cursor-pointer"
                        >
                          <Edit className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleOpenPasswordModal(item)}
                          title="Reset Password"
                          className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-500 hover:text-slate-700 cursor-pointer"
                        >
                          <KeyRound className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleToggleEnabled(item)}
                          disabled={item.id === users.find(u => u.role === 'ADMIN')?.id} // Block admin disabling first admin
                          title={item.isEnabled ? 'Disable Account' : 'Enable Account'}
                          className={`p-1.5 rounded-lg border cursor-pointer ${
                            item.isEnabled 
                              ? 'border-slate-200 hover:bg-rose-50 hover:text-rose-600 text-slate-500' 
                              : 'border-teal-200 bg-teal-50 hover:bg-teal-100 text-teal-600'
                          }`}
                        >
                          {item.isEnabled ? <ToggleRight className="h-4 w-4" /> : <ToggleLeft className="h-4 w-4" />}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Pagination controls footer */}
        {!loading && sortedUsers.length > 0 && (
          <div className="px-6 py-4 border-t border-slate-100 flex items-center justify-between bg-slate-50/50">
            <span className="text-xs text-slate-500 font-semibold">
              Showing {Math.min(sortedUsers.length, (currentPage - 1) * itemsPerPage + 1)} to {Math.min(sortedUsers.length, currentPage * itemsPerPage)} of {sortedUsers.length} users
            </span>
            <div className="flex items-center gap-2">
              <button
                disabled={currentPage === 1}
                onClick={() => setCurrentPage(currentPage - 1)}
                className="inline-flex items-center justify-center p-1.5 border border-slate-300 rounded-lg bg-white hover:bg-slate-50 disabled:opacity-50 text-slate-600 cursor-pointer transition-colors shadow-2xs"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="text-xs text-slate-600 font-bold px-2">Page {currentPage} of {totalPages}</span>
              <button
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage(currentPage + 1)}
                className="inline-flex items-center justify-center p-1.5 border border-slate-300 rounded-lg bg-white hover:bg-slate-50 disabled:opacity-50 text-slate-600 cursor-pointer transition-colors shadow-2xs"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* CREATE / EDIT / PASSWORD DIALOGS */}
      {activeModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-lg border border-slate-200 max-w-md w-full overflow-hidden animate-zoom-in">
            {/* Modal Header */}
            <div className="px-6 py-4 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-bold text-slate-800">
                {activeModal === 'create' && 'Register New User'}
                {activeModal === 'edit' && `Edit details for ${selectedUser?.firstName}`}
                {activeModal === 'password' && `Reset password for ${selectedUser?.firstName}`}
              </h3>
              <button 
                onClick={handleCloseModal}
                className="p-1 rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleFormSubmit}>
              <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
                {modalError && (
                  <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-lg flex items-start gap-1.5">
                    <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
                    <span>{modalError}</span>
                  </div>
                )}

                {activeModal === 'create' && (
                  <>
                    <div>
                      <label htmlFor="roleSelect" className="block text-xs font-bold text-slate-400 uppercase mb-1">User Role</label>
                      <select
                        id="roleSelect"
                        value={formData.role}
                        onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                        className="w-full p-2.5 border border-slate-300 rounded-lg text-sm text-slate-800 bg-white"
                      >
                        <option value="PROVIDER">Provider (Doctor/Practice)</option>
                        <option value="REVIEWER">Reviewer (Insurance Claims Evaluator)</option>
                        <option value="ADMIN">Administrator</option>
                      </select>
                    </div>

                    <div>
                      <label htmlFor="emailInput" className="block text-xs font-bold text-slate-400 uppercase mb-1">Email Address</label>
                      <input
                        id="emailInput"
                        type="email"
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        className={`w-full p-2.5 border rounded-lg text-sm text-slate-900 ${
                          fieldErrors.email ? 'border-red-400 ring-1 ring-red-400' : 'border-slate-300'
                        }`}
                        placeholder="user@hospital.com"
                      />
                      {fieldErrors.email && (
                        <p className="text-red-600 text-[10px] mt-1 font-semibold">{fieldErrors.email}</p>
                      )}
                    </div>

                    <div>
                      <label htmlFor="passwordInput" className="block text-xs font-bold text-slate-400 uppercase mb-1">Initial Password</label>
                      <input
                        id="passwordInput"
                        type="password"
                        value={formData.password}
                        onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                        className={`w-full p-2.5 border rounded-lg text-sm text-slate-900 ${
                          fieldErrors.password ? 'border-red-400 ring-1 ring-red-400' : 'border-slate-300'
                        }`}
                        placeholder="••••••"
                      />
                      {fieldErrors.password && (
                        <p className="text-red-600 text-[10px] mt-1 font-semibold">{fieldErrors.password}</p>
                      )}
                    </div>
                  </>
                )}

                {(activeModal === 'create' || activeModal === 'edit') && (
                  <>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label htmlFor="firstNameInput" className="block text-xs font-bold text-slate-400 uppercase mb-1">First Name</label>
                        <input
                          id="firstNameInput"
                          type="text"
                          value={formData.firstName}
                          onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                          className={`w-full p-2.5 border rounded-lg text-sm text-slate-900 ${
                            fieldErrors.firstName ? 'border-red-400 ring-1 ring-red-400' : 'border-slate-300'
                          }`}
                          placeholder="Jane"
                        />
                        {fieldErrors.firstName && (
                          <p className="text-red-600 text-[10px] mt-1 font-semibold">{fieldErrors.firstName}</p>
                        )}
                      </div>
                      <div>
                        <label htmlFor="lastNameInput" className="block text-xs font-bold text-slate-400 uppercase mb-1">Last Name</label>
                        <input
                          id="lastNameInput"
                          type="text"
                          value={formData.lastName}
                          onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                          className={`w-full p-2.5 border rounded-lg text-sm text-slate-900 ${
                            fieldErrors.lastName ? 'border-red-400 ring-1 ring-red-400' : 'border-slate-300'
                          }`}
                          placeholder="Doe"
                        />
                        {fieldErrors.lastName && (
                          <p className="text-red-600 text-[10px] mt-1 font-semibold">{fieldErrors.lastName}</p>
                        )}
                      </div>
                    </div>

                    <div>
                      <label htmlFor="orgInput" className="block text-xs font-bold text-slate-400 uppercase mb-1">Organization Name</label>
                      <input
                        id="orgInput"
                        type="text"
                        value={formData.organization}
                        onChange={(e) => setFormData({ ...formData, organization: e.target.value })}
                        className={`w-full p-2.5 border rounded-lg text-sm text-slate-900 ${
                          fieldErrors.organization ? 'border-red-400 ring-1 ring-red-400' : 'border-slate-300'
                        }`}
                        placeholder="Saint Mary Hospital"
                      />
                      {fieldErrors.organization && (
                        <p className="text-red-600 text-[10px] mt-1 font-semibold">{fieldErrors.organization}</p>
                      )}
                    </div>

                    {formData.role === 'PROVIDER' && (
                      <div>
                        <label htmlFor="npiInput" className="block text-xs font-bold text-slate-400 uppercase mb-1">NPI Number (10 digits)</label>
                        <input
                          id="npiInput"
                          type="text"
                          value={formData.npiNumber}
                          onChange={(e) => setFormData({ ...formData, npiNumber: e.target.value })}
                          className={`w-full p-2.5 border rounded-lg text-sm text-slate-900 font-mono ${
                            fieldErrors.npiNumber ? 'border-red-400 ring-1 ring-red-400' : 'border-slate-300'
                          }`}
                          placeholder="1234567890"
                          maxLength={10}
                        />
                        {fieldErrors.npiNumber && (
                          <p className="text-red-600 text-[10px] mt-1 font-semibold">{fieldErrors.npiNumber}</p>
                        )}
                      </div>
                    )}
                  </>
                )}

                {activeModal === 'password' && (
                  <div>
                    <label htmlFor="resetPasswordInput" className="block text-xs font-bold text-slate-400 uppercase mb-1">New Reset Password</label>
                    <input
                      id="resetPasswordInput"
                      type="password"
                      value={formData.password}
                      onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                      className={`w-full p-2.5 border rounded-lg text-sm text-slate-900 ${
                        fieldErrors.password ? 'border-red-400 ring-1 ring-red-400' : 'border-slate-300'
                      }`}
                      placeholder="••••••"
                    />
                    {fieldErrors.password && (
                      <p className="text-red-600 text-[10px] mt-1 font-semibold">{fieldErrors.password}</p>
                    )}
                  </div>
                )}
              </div>

              {/* Modal Footer Controls */}
              <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={handleCloseModal}
                  className="px-4 py-2 border border-slate-300 rounded-lg text-sm font-semibold text-slate-700 bg-white hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={modalLoading}
                  className="inline-flex items-center justify-center gap-1.5 px-5 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-semibold rounded-lg shadow-xs transition-colors cursor-pointer"
                >
                  {modalLoading && <Loader2 className="h-4 w-4 animate-spin" />}
                  Confirm Actions
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
