import { useAuth } from '../context/AuthContext';
import { Shield } from 'lucide-react';

export default function Navbar() {
  const { user } = useAuth();

  return (
    <header className="h-16 border-b border-slate-200 bg-white flex items-center justify-between px-8 sticky top-0 z-10 shadow-xs">
      <div className="flex items-center gap-3">
        <span className="text-sm font-semibold text-slate-500 bg-slate-100 px-3 py-1 rounded-full">
          {user?.organization || 'Hospital Portal'}
        </span>
      </div>

      <div className="flex items-center gap-4">
        {/* NPI identifier display */}
        {user?.npiNumber && (
          <span className="text-xs text-slate-500 font-mono bg-slate-50 px-2 py-1 rounded border border-slate-100">
            NPI: {user.npiNumber}
          </span>
        )}

        {/* User Role Badge */}
        <div className="flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-100">
          <Shield className="h-3.5 w-3.5" />
          <span className="capitalize">{user?.role?.toLowerCase()} Mode</span>
        </div>
      </div>
    </header>
  );
}
