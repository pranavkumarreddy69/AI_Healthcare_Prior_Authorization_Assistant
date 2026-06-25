import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { 
  LayoutDashboard, 
  FilePlus, 
  LogOut, 
  FileText, 
  Activity,
  Users,
  ClipboardList
} from 'lucide-react';

export default function Sidebar() {
  const { user, logout } = useAuth();

  const activeClass = "flex items-center gap-3 px-4 py-3 rounded-lg text-blue-700 bg-blue-50 font-medium transition-colors";
  const inactiveClass = "flex items-center gap-3 px-4 py-3 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition-colors";

  return (
    <aside className="w-64 bg-white border-r border-slate-200 flex flex-col h-screen sticky top-0">
      {/* Brand Header */}
      <div className="p-6 border-b border-slate-100 flex items-center gap-2">
        <Activity className="h-6 w-6 text-blue-600" />
        <span className="font-bold text-lg text-slate-800 tracking-tight">Antigravity Auth</span>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 p-4 space-y-1">
        {user?.role === 'ADMIN' && (
          <>
            <NavLink 
              to="/admin/dashboard" 
              className={({ isActive }) => isActive ? activeClass : inactiveClass}
            >
              <LayoutDashboard className="h-5 w-5" />
              Dashboard
            </NavLink>
            <NavLink 
              to="/admin/users" 
              className={({ isActive }) => isActive ? activeClass : inactiveClass}
            >
              <Users className="h-5 w-5" />
              User Management
            </NavLink>
            <NavLink 
              to="/admin/requests" 
              className={({ isActive }) => isActive ? activeClass : inactiveClass}
            >
              <ClipboardList className="h-5 w-5" />
              Request Assignment
            </NavLink>
          </>
        )}

        {user?.role === 'PROVIDER' && (
          <>
            <NavLink 
              to="/provider/dashboard" 
              className={({ isActive }) => isActive ? activeClass : inactiveClass}
            >
              <LayoutDashboard className="h-5 w-5" />
              Dashboard
            </NavLink>
            
            <NavLink 
              to="/provider/create-request" 
              className={({ isActive }) => isActive ? activeClass : inactiveClass}
            >
              <FilePlus className="h-5 w-5" />
              New Authorization
            </NavLink>
          </>
        )}

        {user?.role === 'REVIEWER' && (
          <NavLink 
            to="/reviewer/dashboard" 
            className={({ isActive }) => isActive ? activeClass : inactiveClass}
          >
            <LayoutDashboard className="h-5 w-5" />
            Review Queue
          </NavLink>
        )}
      </nav>

      {/* User Session profile info and logout */}
      <div className="p-4 border-t border-slate-100 bg-slate-50/50">
        <div className="flex items-center gap-3 mb-4 px-2">
          <div className="h-9 w-9 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold text-sm">
            {user?.firstName?.[0] || user?.email?.[0]?.toUpperCase()}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-slate-800 truncate">
              {user?.firstName} {user?.lastName}
            </p>
            <p className="text-xs text-slate-500 capitalize truncate">
              {user?.role?.toLowerCase()}
            </p>
          </div>
        </div>
        
        <button
          onClick={logout}
          className="w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-red-600 hover:text-red-700 hover:bg-red-50 font-medium transition-colors cursor-pointer"
        >
          <LogOut className="h-5 w-5" />
          Sign Out
        </button>
      </div>
    </aside>
  );
}
