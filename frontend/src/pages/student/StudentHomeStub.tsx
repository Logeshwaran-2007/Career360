import { LogOut, GraduationCap, ShieldCheck } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';

export function StudentHomeStub() {
  const { profile, studentProfile, signOut } = useAuth();
  return (
    <div className="min-h-screen cyber-grid-bg p-6">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="glass-card rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="h-11 w-11 rounded-xl bg-[#39FF88]/10 border border-[#39FF88]/40 flex items-center justify-center">
              <GraduationCap className="h-5 w-5 text-[#39FF88]" />
            </div>
            <div>
              <h1 className="text-xl font-display font-bold">Student Portal — Phase 1 Verified</h1>
              <p className="text-xs text-[#A0A0A0]">
                Signed in as {profile?.full_name} ({profile?.email})
              </p>
            </div>
          </div>
          <button
            onClick={() => void signOut()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0B0B0B] border border-[#242424] hover:border-[#FF1744] text-sm"
          >
            <LogOut className="h-4 w-4" /> Sign Out
          </button>
        </div>

        <div className="glass-card rounded-2xl p-6 space-y-3">
          <div className="flex items-center gap-2 text-xs font-mono text-[#39FF88]">
            <ShieldCheck className="h-4 w-4" /> ROLE: {profile?.role.toUpperCase()} | STUDENT ID:{' '}
            {studentProfile?.student_code || 'LOADING'}
          </div>
          <p className="text-sm text-[#A0A0A0]">
            Phase 1 foundation verified: server-side role resolution, protected routes, and student
            enrollment/profile records are active. Full portal UI and modules arrive in Phases 2–6.
          </p>
        </div>
      </div>
    </div>
  );
}
