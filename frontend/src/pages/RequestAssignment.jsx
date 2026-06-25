import { useState, useEffect } from 'react';
import { adminService } from '../services/api';
import { 
  ClipboardList, 
  Search, 
  Loader2, 
  AlertCircle, 
  CheckCircle2, 
  History, 
  UserCheck, 
  UserMinus, 
  RefreshCw,
  Clock,
  Eye
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function RequestAssignment() {
  const [requests, setRequests] = useState([]);
  const [reviewers, setReviewers] = useState([]);
  const [recentActivities, setRecentActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Search & Filter state
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [reviewerFilter, setReviewerFilter] = useState('');

  // Bulk Selection state
  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkReviewerId, setBulkReviewerId] = useState('');

  const navigate = useNavigate();

  // Load all requests, reviewers and stats
  const fetchData = async () => {
    setLoading(true);
    setError('');
    try {
      const [requestsRes, statsRes] = await Promise.all([
        adminService.getRequests(),
        adminService.getStats()
      ]);
      setRequests(requestsRes.requests || []);
      setReviewers(requestsRes.reviewers || []);
      
      // Filter recent activities to find only REVIEWER_ASSIGNMENT logs
      const assignmentLogs = (statsRes.recentActivity || []).filter(
        activity => activity.action === 'REVIEWER_ASSIGNMENT'
      );
      setRecentActivities(assignmentLogs);
    } catch (err) {
      console.error(err);
      setError('Failed to load administrative requests and reviewers data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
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

  // Single assign handler
  const handleSingleAssign = async (req, value) => {
    const reviewerId = value === '' ? null : parseInt(value, 10);
    
    let confirmMsg = '';
    if (reviewerId === null) {
      confirmMsg = `Are you sure you want to remove the reviewer assignment for Request #${req.id} (Patient: ${req.patient_name})?`;
    } else {
      const reviewer = reviewers.find(r => r.id === reviewerId);
      const reviewerName = reviewer ? `${reviewer.firstName} ${reviewer.lastName}` : 'selected reviewer';
      confirmMsg = `Assign ${reviewerName} to Request #${req.id} (Patient: ${req.patient_name})?`;
    }

    if (!window.confirm(confirmMsg)) {
      // Re-trigger fetch to reset selection state to DB value
      fetchData();
      return;
    }

    setActionLoading(true);
    try {
      const result = await adminService.assignReviewer(req.id, reviewerId);
      triggerToast('success', result.message || 'Reviewer assignment updated successfully.');
      fetchData();
    } catch (err) {
      console.error(err);
      triggerToast('error', err.response?.data?.error || 'Failed to assign reviewer.');
      fetchData();
    } finally {
      setActionLoading(false);
    }
  };

  // Bulk assign handler
  const handleBulkAssign = async () => {
    if (selectedIds.length === 0) return;
    if (!bulkReviewerId) {
      triggerToast('error', 'Please select a reviewer for bulk assignment.');
      return;
    }

    const reviewerId = parseInt(bulkReviewerId, 10);
    const reviewer = reviewers.find(r => r.id === reviewerId);
    const reviewerName = reviewer ? `${reviewer.firstName} ${reviewer.lastName}` : 'selected reviewer';

    if (!window.confirm(`Assign ${reviewerName} to all ${selectedIds.length} selected requests?`)) {
      return;
    }

    setActionLoading(true);
    try {
      await adminService.bulkAssignReviewers(selectedIds, reviewerId);
      triggerToast('success', `Successfully assigned ${reviewerName} to ${selectedIds.length} requests.`);
      setSelectedIds([]);
      setBulkReviewerId('');
      fetchData();
    } catch (err) {
      console.error(err);
      triggerToast('error', err.response?.data?.error || 'Failed to complete bulk assignment.');
    } finally {
      setActionLoading(false);
    }
  };

  // Bulk unassign handler
  const handleBulkUnassign = async () => {
    if (selectedIds.length === 0) return;

    if (!window.confirm(`Remove reviewer assignments for all ${selectedIds.length} selected requests?`)) {
      return;
    }

    setActionLoading(true);
    try {
      await adminService.bulkAssignReviewers(selectedIds, null);
      triggerToast('success', `Removed reviewer assignments for ${selectedIds.length} requests.`);
      setSelectedIds([]);
      fetchData();
    } catch (err) {
      console.error(err);
      triggerToast('error', err.response?.data?.error || 'Failed to complete bulk unassignment.');
    } finally {
      setActionLoading(false);
    }
  };

  // Checkbox handlers
  const handleSelectAll = (e) => {
    if (e.target.checked) {
      const pageIds = filteredRequests.map(r => r.id);
      setSelectedIds(prev => [...new Set([...prev, ...pageIds])]);
    } else {
      const pageIds = filteredRequests.map(r => r.id);
      setSelectedIds(prev => prev.filter(id => !pageIds.includes(id)));
    }
  };

  const handleSelectOne = (id, checked) => {
    if (checked) {
      setSelectedIds(prev => [...prev, id]);
    } else {
      setSelectedIds(prev => prev.filter(x => x !== id));
    }
  };

  // Filters application
  const filteredRequests = requests.filter((req) => {
    const searchLower = searchTerm.toLowerCase();
    const matchesSearch = 
      req.patient_name.toLowerCase().includes(searchLower) ||
      req.provider_name.toLowerCase().includes(searchLower) ||
      (req.provider_organization && req.provider_organization.toLowerCase().includes(searchLower)) ||
      req.diagnosis_code.toLowerCase().includes(searchLower) ||
      req.treatment_code.toLowerCase().includes(searchLower) ||
      `#${req.id}`.includes(searchLower);

    const matchesStatus = statusFilter === '' || req.status === statusFilter;

    const matchesReviewer = reviewerFilter === '' || 
      (reviewerFilter === 'unassigned' && !req.assigned_reviewer_id) ||
      (reviewerFilter !== 'unassigned' && req.assigned_reviewer_id === parseInt(reviewerFilter, 10));

    return matchesSearch && matchesStatus && matchesReviewer;
  });

  const getStatusBadge = (status) => {
    switch (status) {
      case 'PENDING':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-800 border border-slate-200">
            <Clock className="h-3 w-3" /> Pending
          </span>
        );
      case 'UNDER_REVIEW':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
            <Loader2 className="h-3 w-3 animate-spin" /> Under Review
          </span>
        );
      case 'APPROVED':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-teal-50 text-teal-700 border border-teal-200">
            <CheckCircle2 className="h-3 w-3" /> Approved
          </span>
        );
      case 'REJECTED':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-red-50 text-red-700 border border-red-200">
            <AlertCircle className="h-3 w-3" /> Rejected
          </span>
        );
      default:
        return status;
    }
  };

  const getReviewerNameFromId = (id) => {
    if (!id) return 'Unassigned';
    const rev = reviewers.find(r => r.id === id);
    return rev ? `${rev.firstName} ${rev.lastName}` : `Reviewer #${id}`;
  };

  return (
    <div className="space-y-8 animate-fade-in pb-12">
      {/* Header Panel */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <ClipboardList className="h-8 w-8 text-blue-600" />
            Request Assignments
          </h1>
          <p className="text-slate-500 mt-1">Assign, reassign, or unassign clinical reviewers for incoming prior authorization requests.</p>
        </div>
        <button
          onClick={fetchData}
          disabled={loading || actionLoading}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 border border-slate-300 rounded-lg text-sm text-slate-700 hover:bg-slate-50 font-medium transition-colors cursor-pointer disabled:opacity-50"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* Success banner */}
      {success && (
        <div className="p-4 bg-teal-50 border border-teal-200 text-teal-800 rounded-lg text-sm flex items-start gap-2.5 shadow-xs">
          <CheckCircle2 className="h-5 w-5 shrink-0 text-teal-600 animate-pulse" />
          <span>{success}</span>
        </div>
      )}

      {/* Error banner */}
      {error && (
        <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm flex items-start gap-2.5 shadow-xs">
          <AlertCircle className="h-5 w-5 shrink-0 text-red-600" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-4 gap-8">
        {/* Main Work Area */}
        <div className="xl:col-span-3 space-y-6">
          {/* Filters & Search */}
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs flex flex-col md:flex-row gap-4 items-center justify-between">
            <div className="w-full md:w-80 relative">
              <input
                type="text"
                placeholder="Search by patient, provider, ICD, CPT..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
              />
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            </div>

            <div className="flex flex-wrap gap-3 w-full md:w-auto">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="p-2 border border-slate-300 rounded-lg text-sm text-slate-700 bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-600 cursor-pointer"
              >
                <option value="">All Statuses</option>
                <option value="PENDING">Pending</option>
                <option value="UNDER_REVIEW">Under Review</option>
                <option value="APPROVED">Approved</option>
                <option value="REJECTED">Rejected</option>
              </select>

              <select
                value={reviewerFilter}
                onChange={(e) => setReviewerFilter(e.target.value)}
                className="p-2 border border-slate-300 rounded-lg text-sm text-slate-700 bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-600 cursor-pointer"
              >
                <option value="">All Reviewers</option>
                <option value="unassigned">Unassigned</option>
                {reviewers.map(rev => (
                  <option key={rev.id} value={rev.id}>
                    {rev.firstName} {rev.lastName}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Bulk Action Panel (appears only when items are selected) */}
          {selectedIds.length > 0 && (
            <div className="bg-blue-50 border border-blue-200 p-4 rounded-xl flex flex-col md:flex-row items-center justify-between gap-4 animate-fade-in shadow-xs">
              <div className="flex items-center gap-2">
                <div className="bg-blue-600 text-white rounded-full h-6 w-6 flex items-center justify-center text-xs font-bold">
                  {selectedIds.length}
                </div>
                <span className="text-sm font-semibold text-blue-900">requests selected for bulk assignment</span>
              </div>
              <div className="flex flex-wrap gap-3 items-center w-full md:w-auto">
                <select
                  value={bulkReviewerId}
                  onChange={(e) => setBulkReviewerId(e.target.value)}
                  className="p-2 border border-blue-300 rounded-lg text-sm text-slate-700 bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-600 cursor-pointer"
                >
                  <option value="">Choose reviewer...</option>
                  {reviewers.map(rev => (
                    <option key={rev.id} value={rev.id}>
                      {rev.firstName} {rev.lastName}
                    </option>
                  ))}
                </select>

                <button
                  onClick={handleBulkAssign}
                  disabled={actionLoading || !bulkReviewerId}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg text-sm transition-colors cursor-pointer disabled:opacity-50"
                >
                  <UserCheck className="h-4 w-4" />
                  Assign
                </button>

                <button
                  onClick={handleBulkUnassign}
                  disabled={actionLoading}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-white hover:bg-slate-50 border border-slate-300 text-slate-700 font-semibold rounded-lg text-sm transition-colors cursor-pointer disabled:opacity-50"
                >
                  <UserMinus className="h-4 w-4 text-red-500" />
                  Unassign Selected
                </button>
              </div>
            </div>
          )}

          {/* Requests Datatable */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              {loading ? (
                <div className="flex flex-col items-center justify-center py-20 gap-3">
                  <Loader2 className="h-8 w-8 text-blue-600 animate-spin" />
                  <span className="text-sm text-slate-500">Loading prior auth requests...</span>
                </div>
              ) : filteredRequests.length === 0 ? (
                <div className="text-center py-20">
                  <ClipboardList className="mx-auto h-12 w-12 text-slate-300 mb-4" />
                  <h3 className="text-lg font-semibold text-slate-900">No requests found</h3>
                  <p className="text-sm text-slate-500 mt-1">Adjust search parameters or status filters.</p>
                </div>
              ) : (
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-100 text-slate-500 text-xs font-bold uppercase tracking-wider">
                      <th className="px-6 py-4 w-12">
                        <input
                          type="checkbox"
                          checked={filteredRequests.every(r => selectedIds.includes(r.id))}
                          onChange={handleSelectAll}
                          className="rounded-sm border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer h-4 w-4"
                        />
                      </th>
                      <th className="px-6 py-4">ID</th>
                      <th className="px-6 py-4">Patient Details</th>
                      <th className="px-6 py-4">Submitting Provider</th>
                      <th className="px-6 py-4">Diagnosis & CPT</th>
                      <th className="px-6 py-4">Status</th>
                      <th className="px-6 py-4">Assigned Reviewer</th>
                      <th className="px-6 py-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm text-slate-800">
                    {filteredRequests.map((req) => (
                      <tr 
                        key={req.id} 
                        className="hover:bg-slate-50/50 transition-colors"
                      >
                        <td className="px-6 py-4">
                          <input
                            type="checkbox"
                            checked={selectedIds.includes(req.id)}
                            onChange={(e) => handleSelectOne(req.id, e.target.checked)}
                            className="rounded-sm border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer h-4 w-4"
                          />
                        </td>
                        <td className="px-6 py-4 font-bold text-slate-700">#{req.id}</td>
                        <td className="px-6 py-4">
                          <div className="font-semibold text-slate-900">{req.patient_name}</div>
                          <div className="text-xs text-slate-500">DOB: {new Date(req.patient_dob).toLocaleDateString()}</div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="font-medium text-slate-800">{req.provider_name}</div>
                          <div className="text-xs text-slate-400">{req.provider_organization}</div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex gap-1.5 flex-wrap">
                            <span className="px-2 py-0.5 bg-slate-50 border border-slate-200 rounded text-xs font-semibold text-slate-600 font-mono">
                              ICD: {req.diagnosis_code}
                            </span>
                            <span className="px-2 py-0.5 bg-slate-50 border border-slate-200 rounded text-xs font-semibold text-slate-600 font-mono">
                              CPT: {req.treatment_code}
                            </span>
                          </div>
                        </td>
                        <td className="px-6 py-4">{getStatusBadge(req.status)}</td>
                        <td className="px-6 py-4">
                          <select
                            value={req.assigned_reviewer_id || ''}
                            disabled={actionLoading}
                            onChange={(e) => handleSingleAssign(req, e.target.value)}
                            className="p-1.5 border border-slate-300 rounded-md text-xs text-slate-700 bg-white focus:outline-hidden focus:ring-1 focus:ring-blue-500 focus:border-blue-500 cursor-pointer w-full max-w-[160px]"
                          >
                            <option value="">Unassigned</option>
                            {reviewers.map(rev => (
                              <option key={rev.id} value={rev.id}>
                                {rev.firstName} {rev.lastName}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <button
                            onClick={() => navigate(`/requests/${req.id}`)}
                            className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-xs font-bold text-slate-700 cursor-pointer transition-colors"
                          >
                            <Eye className="h-3.5 w-3.5" /> Details
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>

        {/* Assignment History Sidebar */}
        <div className="xl:col-span-1 space-y-6">
          <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="p-5 border-b border-slate-100 bg-slate-50/50 flex items-center gap-2">
              <History className="h-5 w-5 text-slate-500" />
              <h2 className="font-bold text-slate-800 text-md">Assignment History</h2>
            </div>
            <div className="p-5">
              {loading ? (
                <div className="flex justify-center py-10">
                  <Loader2 className="h-6 w-6 text-slate-400 animate-spin" />
                </div>
              ) : recentActivities.length === 0 ? (
                <div className="text-center py-10 text-slate-400 text-sm">
                  No recent reviewer assignment events logged.
                </div>
              ) : (
                <div className="relative border-l border-slate-200 pl-4 space-y-6">
                  {recentActivities.map((act) => {
                    const newRev = act.details?.newReviewerId 
                      ? getReviewerNameFromId(act.details.newReviewerId)
                      : 'Unassigned';
                    const isUnassign = !act.details?.newReviewerId;

                    return (
                      <div key={act.id} className="relative text-xs text-slate-600">
                        {/* Bullet Icon */}
                        <div className="absolute -left-[25px] top-1 bg-white border-2 border-blue-500 rounded-full h-4 w-4 flex items-center justify-center">
                          <div className="h-1.5 w-1.5 rounded-full bg-blue-500" />
                        </div>
                        <div className="font-semibold text-slate-800">
                          {act.actor_name}
                        </div>
                        <div className="mt-1">
                          {isUnassign ? (
                            <span>Unassigned Request <span className="font-bold">#{act.target_id}</span></span>
                          ) : (
                            <span>Assigned Request <span className="font-bold">#{act.target_id}</span> to <span className="font-semibold text-blue-700">{newRev}</span></span>
                          )}
                        </div>
                        <div className="text-slate-400 text-[10px] mt-1.5 flex items-center gap-1">
                          <Clock className="h-3 w-3 shrink-0" />
                          {new Date(act.created_at).toLocaleString()}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
