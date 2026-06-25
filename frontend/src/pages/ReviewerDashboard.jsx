import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { dashboardService, requestService } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { 
  FileText, 
  Search, 
  CheckCircle2, 
  AlertCircle, 
  Loader2, 
  Clock, 
  Eye, 
  TrendingUp, 
  ShieldAlert, 
  Filter,
  UserCheck
} from 'lucide-react';

export default function ReviewerDashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState({
    total: 0,
    pending: 0,
    underReview: 0,
    approved: 0,
    rejected: 0,
  });
  const [requests, setRequests] = useState([]);
  const [activeTab, setActiveTab] = useState('my-assignments');
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [error, setError] = useState('');

  const navigate = useNavigate();

  const fetchData = async () => {
    setLoading(true);
    setError('');
    try {
      // Fetch stats and review queue in parallel
      const [statsData, requestsData] = await Promise.all([
        dashboardService.getStats(),
        requestService.getAll({ 
          status: statusFilter || undefined, 
          search: searchTerm || undefined 
        })
      ]);
      setStats(statsData);
      setRequests(requestsData);
    } catch (err) {
      console.error(err);
      setError('Failed to fetch reviewer queue data. Please try again later.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [statusFilter]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchData();
  };

  const hasAssignmentSupport = requests.length === 0 || requests.some(r => 'assigned_reviewer_id' in r);

  const displayedRequests = (hasAssignmentSupport && activeTab === 'my-assignments')
    ? requests.filter(r => r.assigned_reviewer_id === user?.id)
    : requests;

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

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Header Panel */}
      <div>
        <h1 className="text-3xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
          <UserCheck className="h-8 w-8 text-blue-600" />
          Reviewer Evaluation Queue
        </h1>
        <p className="text-slate-500 mt-1">Examine and audit prior authorization requests, clinical texts, and AI summaries.</p>
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">
          {error}
        </div>
      )}

      {/* Analytics Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {/* Total Claims */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 flex flex-col justify-between shadow-xs">
          <div className="flex justify-between items-start text-slate-400">
            <span className="text-xs font-semibold uppercase tracking-wider">Claims Queue</span>
            <FileText className="h-5 w-5 text-blue-500" />
          </div>
          <div className="mt-4">
            <span className="text-3xl font-bold text-slate-900">{stats.total}</span>
          </div>
        </div>

        {/* Pending Claims */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 flex flex-col justify-between shadow-xs">
          <div className="flex justify-between items-start text-slate-400">
            <span className="text-xs font-semibold uppercase tracking-wider">Pending Review</span>
            <Clock className="h-5 w-5 text-slate-500" />
          </div>
          <div className="mt-4">
            <span className="text-3xl font-bold text-slate-700">{stats.pending}</span>
          </div>
        </div>

        {/* Under Review Claims */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 flex flex-col justify-between shadow-xs">
          <div className="flex justify-between items-start text-slate-400">
            <span className="text-xs font-semibold uppercase tracking-wider">Under AI Eval</span>
            <Loader2 className="h-5 w-5 text-amber-500" />
          </div>
          <div className="mt-4">
            <span className="text-3xl font-bold text-slate-900 text-amber-600">{stats.underReview}</span>
          </div>
        </div>

        {/* Approved Claims */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 flex flex-col justify-between shadow-xs">
          <div className="flex justify-between items-start text-slate-400">
            <span className="text-xs font-semibold uppercase tracking-wider">Approved</span>
            <CheckCircle2 className="h-5 w-5 text-teal-500" />
          </div>
          <div className="mt-4">
            <span className="text-3xl font-bold text-teal-600">{stats.approved}</span>
          </div>
        </div>

        {/* Rejected Claims */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 flex flex-col justify-between shadow-xs">
          <div className="flex justify-between items-start text-slate-400">
            <span className="text-xs font-semibold uppercase tracking-wider">Rejected</span>
            <AlertCircle className="h-5 w-5 text-red-500" />
          </div>
          <div className="mt-4">
            <span className="text-3xl font-bold text-red-600">{stats.rejected}</span>
          </div>
        </div>
      </div>

      {/* Review Queue List */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        {/* Tabs */}
        {hasAssignmentSupport && (
          <div className="flex border-b border-slate-200 px-6 bg-slate-50/30">
            <button
              onClick={() => setActiveTab('my-assignments')}
              className={`py-4 px-4 font-semibold text-sm border-b-2 transition-all cursor-pointer ${
                activeTab === 'my-assignments'
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-slate-500 hover:text-slate-700'
              }`}
            >
              My Assignments
            </button>
            <button
              onClick={() => setActiveTab('all-requests')}
              className={`py-4 px-4 font-semibold text-sm border-b-2 transition-all cursor-pointer ${
                activeTab === 'all-requests'
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-slate-500 hover:text-slate-700'
              }`}
            >
              All Available Requests
            </button>
          </div>
        )}

        {/* Table Filters Header */}
        <div className="p-6 border-b border-slate-100 flex flex-col md:flex-row gap-4 items-center justify-between">
          <form onSubmit={handleSearchSubmit} className="w-full md:w-80 relative">
            <input
              type="text"
              placeholder="Search by patient name..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
            />
            <button type="submit" className="absolute left-3 top-2.5 text-slate-400 hover:text-slate-600 cursor-pointer">
              <Search className="h-4 w-4" />
            </button>
          </form>

          {/* Quick Filters */}
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setStatusFilter('')}
              className={`px-4 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                statusFilter === '' 
                  ? 'bg-blue-600 text-white shadow-xs' 
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              All Claims
            </button>
            <button
              onClick={() => setStatusFilter('PENDING')}
              className={`px-4 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                statusFilter === 'PENDING' 
                  ? 'bg-slate-800 text-white shadow-xs' 
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              Pending
            </button>
            <button
              onClick={() => setStatusFilter('UNDER_REVIEW')}
              className={`px-4 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                statusFilter === 'UNDER_REVIEW' 
                  ? 'bg-amber-600 text-white shadow-xs' 
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              Under Review
            </button>
            <button
              onClick={() => setStatusFilter('APPROVED')}
              className={`px-4 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                statusFilter === 'APPROVED' 
                  ? 'bg-teal-600 text-white shadow-xs' 
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              Approved
            </button>
            <button
              onClick={() => setStatusFilter('REJECTED')}
              className={`px-4 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                statusFilter === 'REJECTED' 
                  ? 'bg-red-600 text-white shadow-xs' 
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              Rejected
            </button>
          </div>
        </div>

        {/* Review Queue Datatable */}
        <div className="overflow-x-auto">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-20 gap-3">
              <Loader2 className="h-8 w-8 text-blue-600 animate-spin" />
              <span className="text-sm text-slate-500">Loading claims evaluation queue...</span>
            </div>
          ) : displayedRequests.length === 0 ? (
            <div className="text-center py-20">
              <FileText className="mx-auto h-12 w-12 text-slate-300 mb-4" />
              <h3 className="text-lg font-semibold text-slate-900">Review queue is empty</h3>
              <p className="text-sm text-slate-500 mt-1">All submitted prior authorizations have been processed.</p>
            </div>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100 text-slate-500 text-xs font-bold uppercase tracking-wider">
                  <th className="px-6 py-4">Claim ID</th>
                  <th className="px-6 py-4">Patient Details</th>
                  <th className="px-6 py-4">Submitting Provider</th>
                  <th className="px-6 py-4">Diagnosis & Procedure</th>
                  <th className="px-6 py-4">Submitted Date</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm text-slate-800">
                {displayedRequests.map((request) => (
                  <tr 
                    key={request.id} 
                    className="hover:bg-slate-50/70 transition-colors cursor-pointer"
                    onClick={() => navigate(`/requests/${request.id}`)}
                  >
                    <td className="px-6 py-4 font-bold text-slate-700">#{request.id}</td>
                    <td className="px-6 py-4">
                      <div className="font-semibold text-slate-900">{request.patient_name}</div>
                      <div className="text-xs text-slate-500">Policy: {request.patient_policy_number}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="font-medium text-slate-800">{request.provider_name}</div>
                      <div className="text-xs text-slate-400">{request.provider_organization}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex gap-1.5 flex-wrap">
                        <span className="px-2 py-0.5 bg-slate-50 border border-slate-200 rounded text-xs font-semibold text-slate-600 font-mono">
                          ICD: {request.diagnosis_code}
                        </span>
                        <span className="px-2 py-0.5 bg-slate-50 border border-slate-200 rounded text-xs font-semibold text-slate-600 font-mono">
                          CPT: {request.treatment_code}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-slate-500 text-xs">
                      {new Date(request.created_at).toLocaleDateString(undefined, {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric'
                      })}
                    </td>
                    <td className="px-6 py-4">{getStatusBadge(request.status)}</td>
                    <td className="px-6 py-4 text-right">
                      <button className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-xs font-bold text-slate-700 cursor-pointer">
                        <Eye className="h-3.5 w-3.5" /> Evaluate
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
  );
}
