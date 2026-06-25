import { useState, useEffect } from 'react';
import { adminService } from '../services/api';
import { 
  Users, 
  UserCheck, 
  UserX, 
  Clock, 
  FileText, 
  CheckCircle2, 
  AlertCircle, 
  Loader2, 
  ShieldCheck,
  Building,
  UserCheck2
} from 'lucide-react';

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchStats = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await adminService.getStats();
      setStats(data);
    } catch (err) {
      console.error(err);
      setError('Failed to fetch admin dashboard statistics. Please check server connection.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  const formatReviewTime = (seconds) => {
    if (!seconds || seconds <= 0) return '0m';
    const mins = seconds / 60;
    if (mins < 60) {
      return `${mins.toFixed(0)}m`;
    }
    const hours = mins / 60;
    if (hours < 24) {
      return `${hours.toFixed(1)}h`;
    }
    const days = hours / 24;
    return `${days.toFixed(1)}d`;
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-40 gap-3">
        <Loader2 className="h-10 w-10 text-blue-600 animate-spin" />
        <span className="text-sm text-slate-500">Loading admin metrics...</span>
      </div>
    );
  }

  if (error || !stats) {
    return (
      <div className="p-6 bg-red-50 border border-red-200 text-red-700 rounded-xl max-w-xl mx-auto mt-12 text-center">
        <AlertCircle className="h-12 w-12 text-red-600 mx-auto mb-4" />
        <h3 className="font-bold text-lg">Error Loading Dashboard</h3>
        <p className="text-sm mt-1">{error}</p>
        <button 
          onClick={fetchStats}
          className="mt-4 px-5 py-2 bg-red-600 text-white rounded-lg text-sm font-semibold hover:bg-red-700 transition-colors cursor-pointer"
        >
          Retry Connection
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-fade-in pb-12">
      {/* Header Panel */}
      <div>
        <h1 className="text-3xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
          <ShieldCheck className="h-8 w-8 text-blue-600" />
          Admin Overview Dashboard
        </h1>
        <p className="text-slate-500 mt-1">Real-time compilation of system identities, workloads, and decision cycles.</p>
      </div>

      {/* User Metrics Section */}
      <div>
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-4">Identity Directories</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {/* Total Users */}
          <div className="bg-white p-5 rounded-xl border border-slate-200 flex flex-col justify-between shadow-xs">
            <div className="flex justify-between items-start text-slate-400">
              <span className="text-xs font-semibold uppercase tracking-wider">Total Users</span>
              <Users className="h-5 w-5 text-blue-500" />
            </div>
            <div className="mt-4">
              <span className="text-3xl font-bold text-slate-900">{stats.users.total_users || 0}</span>
            </div>
          </div>

          {/* Active Users */}
          <div className="bg-white p-5 rounded-xl border border-slate-200 flex flex-col justify-between shadow-xs">
            <div className="flex justify-between items-start text-slate-400">
              <span className="text-xs font-semibold uppercase tracking-wider">Active Users</span>
              <UserCheck className="h-5 w-5 text-teal-500" />
            </div>
            <div className="mt-4">
              <span className="text-3xl font-bold text-teal-600">{stats.users.active_users || 0}</span>
            </div>
          </div>

          {/* Disabled Users */}
          <div className="bg-white p-5 rounded-xl border border-slate-200 flex flex-col justify-between shadow-xs">
            <div className="flex justify-between items-start text-slate-400">
              <span className="text-xs font-semibold uppercase tracking-wider">Disabled Users</span>
              <UserX className="h-5 w-5 text-rose-500" />
            </div>
            <div className="mt-4">
              <span className="text-3xl font-bold text-rose-600">{stats.users.disabled_users || 0}</span>
            </div>
          </div>

          {/* Total Providers */}
          <div className="bg-white p-5 rounded-xl border border-slate-200 flex flex-col justify-between shadow-xs">
            <div className="flex justify-between items-start text-slate-400">
              <span className="text-xs font-semibold uppercase tracking-wider">Providers</span>
              <Building className="h-5 w-5 text-indigo-500" />
            </div>
            <div className="mt-4">
              <span className="text-3xl font-bold text-slate-900">{stats.users.total_providers || 0}</span>
            </div>
          </div>

          {/* Total Reviewers */}
          <div className="bg-white p-5 rounded-xl border border-slate-200 flex flex-col justify-between shadow-xs">
            <div className="flex justify-between items-start text-slate-400">
              <span className="text-xs font-semibold uppercase tracking-wider">Reviewers</span>
              <UserCheck2 className="h-5 w-5 text-purple-500" />
            </div>
            <div className="mt-4">
              <span className="text-3xl font-bold text-slate-900">{stats.users.total_reviewers || 0}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Claim Volume Cards */}
      <div>
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-4">Claims Activity</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {/* Total Requests */}
          <div className="bg-white p-5 rounded-xl border border-slate-200 flex flex-col justify-between shadow-xs">
            <div className="flex justify-between items-start text-slate-400">
              <span className="text-xs font-semibold uppercase tracking-wider">Total Claims</span>
              <FileText className="h-5 w-5 text-slate-500" />
            </div>
            <div className="mt-4">
              <span className="text-3xl font-bold text-slate-900">{stats.requests.total_requests || 0}</span>
            </div>
          </div>

          {/* Pending Requests */}
          <div className="bg-white p-5 rounded-xl border border-slate-200 flex flex-col justify-between shadow-xs">
            <div className="flex justify-between items-start text-slate-400">
              <span className="text-xs font-semibold uppercase tracking-wider">Pending</span>
              <Clock className="h-5 w-5 text-slate-500" />
            </div>
            <div className="mt-4">
              <span className="text-3xl font-bold text-slate-700">{stats.requests.pending_requests || 0}</span>
            </div>
          </div>

          {/* Approved Requests */}
          <div className="bg-white p-5 rounded-xl border border-slate-200 flex flex-col justify-between shadow-xs">
            <div className="flex justify-between items-start text-slate-400">
              <span className="text-xs font-semibold uppercase tracking-wider">Approved</span>
              <CheckCircle2 className="h-5 w-5 text-teal-500" />
            </div>
            <div className="mt-4">
              <span className="text-3xl font-bold text-teal-600">{stats.requests.approved_requests || 0}</span>
            </div>
          </div>

          {/* Rejected Requests */}
          <div className="bg-white p-5 rounded-xl border border-slate-200 flex flex-col justify-between shadow-xs">
            <div className="flex justify-between items-start text-slate-400">
              <span className="text-xs font-semibold uppercase tracking-wider">Rejected</span>
              <AlertCircle className="h-5 w-5 text-red-500" />
            </div>
            <div className="mt-4">
              <span className="text-3xl font-bold text-red-600">{stats.requests.rejected_requests || 0}</span>
            </div>
          </div>

          {/* Average Review Time */}
          <div className="bg-white p-5 rounded-xl border border-slate-200 flex flex-col justify-between shadow-xs bg-gradient-to-br from-blue-50/50 to-indigo-50/20">
            <div className="flex justify-between items-start text-slate-400">
              <span className="text-xs font-semibold uppercase tracking-wider">Avg Review Time</span>
              <Clock className="h-5 w-5 text-indigo-500" />
            </div>
            <div className="mt-4">
              <span className="text-3xl font-bold text-indigo-600">{formatReviewTime(stats.avgReviewTimeSeconds)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
