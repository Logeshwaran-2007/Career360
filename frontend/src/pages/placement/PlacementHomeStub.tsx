import { Briefcase, LogOut } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';

export function PlacementHomeStub() {
  const { profile, signOut } = useAuth();
  return (
    <div className="min-h-screen cyber-grid-bg p-6">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="glass-card rounded-2xl p-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-11 w-11 rounded-xl bg-[#39FF88]/10 border border-[#39FF88]/40 flex items-center justify-center">
              <Briefcase className="h-5 w-5 text-[#39FF88]" />
            </div>
            <div>
              <h1 className="text-xl font-display font-bold">Placement Officer Portal</h1>
              <p className="text-xs text-[#A0A0A0]">{profile?.email}</p>
            </div>
          </div>
          <button
            onClick={() => void signOut()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0B0B0B] border border-[#242424] hover:border-[#FF1744] text-sm"
          >
            <LogOut className="h-4 w-4" /> Sign Out
          </button>
        </div>
      </div>
    </div>
  );
}
