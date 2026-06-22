import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { dashboardService, requestService } from '../services/api';
import { 
  FileText, 
  FilePlus, 
  Search, 
  CheckCircle2, 
  AlertCircle, 
  Loader2, 
  Clock, 
  Eye, 
  TrendingUp, 
  Hospital 
} from 'lucide-react';

export default function ProviderDashboard() {
  const [stats, setStats] = useState({
    total: 0,
    pending: 0,
    underReview: 0,
    approved: 0,
    rejected: 0,
  });
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [error, setError] = useState('');

  const navigate = useNavigate();

  const fetchData = async () => {
    setLoading(true);
    setError('');
    try {
      // Fetch stats and requests lists in parallel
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
      setError('Failed to fetch dashboard data. Please try again later.');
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

  const getStatusBadge = (status) => {
    switch (status) {
      case 'PENDING':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-800 border border-slate-200">
            <Clock className="h-3 w-3" /> Pending
          </span>
        );
      case 'UNDER_REVIEW':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-50 text-amber-700 border border-amber-200">
            <Loader2 className="h-3 w-3 animate-spin" /> Under Review
          </span>
        );
      case 'APPROVED':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-teal-50 text-teal-700 border border-teal-200">
            <CheckCircle2 className="h-3 w-3" /> Approved
          </span>
        );
      case 'REJECTED':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-50 text-red-700 border border-red-200">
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
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <Hospital className="h-8 w-8 text-blue-600" />
            Clinical Portal
          </h1>
          <p className="text-slate-500 mt-1">Submit new prior authorizations and track decision cycles.</p>
        </div>
        <button
          onClick={() => navigate('/provider/create-request')}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg shadow-xs hover:shadow-md transition-all cursor-pointer"
        >
          <FilePlus className="h-5 w-5" />
          Submit Authorization
        </button>
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">
          {error}
        </div>
      )}

      {/* Metrics Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {/* Total Card */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 flex flex-col justify-between shadow-xs">
          <div className="flex justify-between items-start text-slate-400">
            <span className="text-xs font-semibold uppercase tracking-wider">Total Claims</span>
            <FileText className="h-5 w-5 text-blue-500" />
          </div>
          <div className="mt-4">
            <span className="text-3xl font-bold text-slate-900">{stats.total}</span>
          </div>
        </div>

        {/* Pending Card */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 flex flex-col justify-between shadow-xs">
          <div className="flex justify-between items-start text-slate-400">
            <span className="text-xs font-semibold uppercase tracking-wider">Pending</span>
            <Clock className="h-5 w-5 text-slate-500" />
          </div>
          <div className="mt-4">
            <span className="text-3xl font-bold text-slate-700">{stats.pending}</span>
          </div>
        </div>

        {/* Under Review Card */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 flex flex-col justify-between shadow-xs">
          <div className="flex justify-between items-start text-slate-400">
            <span className="text-xs font-semibold uppercase tracking-wider">Under Review</span>
            <Loader2 className="h-5 w-5 text-amber-500" />
          </div>
          <div className="mt-4">
            <span className="text-3xl font-bold text-slate-900 text-amber-600">{stats.underReview}</span>
          </div>
        </div>

        {/* Approved Card */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 flex flex-col justify-between shadow-xs">
          <div className="flex justify-between items-start text-slate-400">
            <span className="text-xs font-semibold uppercase tracking-wider">Approved</span>
            <CheckCircle2 className="h-5 w-5 text-teal-500" />
          </div>
          <div className="mt-4">
            <span className="text-3xl font-bold text-teal-600">{stats.approved}</span>
          </div>
        </div>

        {/* Rejected Card */}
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

      {/* Requests Filter & Table Section */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        {/* Filters Header */}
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

          {/* Filter badges */}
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

        {/* Requests Table */}
        <div className="overflow-x-auto">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-20 gap-3">
              <Loader2 className="h-8 w-8 text-blue-600 animate-spin" />
              <span className="text-sm text-slate-500">Loading prior auth claims...</span>
            </div>
          ) : requests.length === 0 ? (
            <div className="text-center py-20">
              <FileText className="mx-auto h-12 w-12 text-slate-300 mb-4" />
              <h3 className="text-lg font-semibold text-slate-900">No authorization claims found</h3>
              <p className="text-sm text-slate-500 mt-1">Submit a new claim to view its status timeline.</p>
            </div>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100 text-slate-500 text-xs font-bold uppercase tracking-wider">
                  <th className="px-6 py-4">Patient Details</th>
                  <th className="px-6 py-4">Policy Code</th>
                  <th className="px-6 py-4">ICD-10 (Diag)</th>
                  <th className="px-6 py-4">CPT (Treat)</th>
                  <th className="px-6 py-4">Submitted Date</th>
                  <th className="px-6 py-4">Decision Status</th>
                  <th className="px-6 py-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm text-slate-800">
                {requests.map((request) => (
                  <tr 
                    key={request.id} 
                    className="hover:bg-slate-50/70 transition-colors cursor-pointer"
                    onClick={() => navigate(`/requests/${request.id}`)}
                  >
                    <td className="px-6 py-4">
                      <div className="font-semibold text-slate-900">{request.patient_name}</div>
                      <div className="text-xs text-slate-500">
                        DOB: {new Date(request.patient_dob).toLocaleDateString()}
                      </div>
                    </td>
                    <td className="px-6 py-4 font-mono text-xs">{request.patient_policy_number}</td>
                    <td className="px-6 py-4">
                      <span className="px-2 py-1 bg-slate-50 border border-slate-200 rounded text-xs font-semibold text-slate-700">
                        {request.diagnosis_code}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className="px-2 py-1 bg-slate-50 border border-slate-200 rounded text-xs font-semibold text-slate-700">
                        {request.treatment_code}
                      </span>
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
                      <button className="inline-flex items-center justify-center p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-500 hover:text-slate-700 cursor-pointer">
                        <Eye className="h-4 w-4" />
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
