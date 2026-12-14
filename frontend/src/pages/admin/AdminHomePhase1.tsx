import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, LogOut, Shield, XCircle, Activity } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import type { AuditLog, FacultyProfile, Profile } from '@/types/database';

interface FacultyRow extends Profile {
  faculty_profiles: FacultyProfile | null;
}

export function AdminHomePhase1() {
  const { profile, signOut } = useAuth();
  const [facultyList, setFacultyList] = useState<FacultyRow[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    const [facRes, logRes] = await Promise.all([
      supabase
        .from('profiles')
        .select('*, faculty_profiles(*)')
        .eq('role', 'faculty')
        .order('created_at', { ascending: false }),
      supabase
        .from('audit_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(20),
    ]);

    if (facRes.data) setFacultyList(facRes.data as unknown as FacultyRow[]);
    if (logRes.data) setAuditLogs(logRes.data as AuditLog[]);
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleFacultyDecision = async (facultyUserId: string, approve: boolean) => {
    setStatusMsg(null);
    const { error } = await supabase.rpc('approve_faculty_account', {
      p_faculty_user_id: facultyUserId,
      p_approve: approve,
      p_note: approve ? 'Approved by admin' : 'Approval revoked by admin',
    });
    if (error) {
      setStatusMsg(`Error: ${error.message}`);
    } else {
      setStatusMsg(approve ? 'Faculty account approved and logged.' : 'Faculty approval revoked.');
      await loadData();
    }
  };

  return (
    <div className="min-h-screen cyber-grid-bg p-6">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="glass-card rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="h-11 w-11 rounded-xl bg-[#FF1744]/10 border border-[#FF1744]/40 flex items-center justify-center">
              <Shield className="h-5 w-5 text-[#FF1744]" />
            </div>
            <div>
              <h1 className="text-xl font-display font-bold">Admin Control — Phase 1 Foundation</h1>
              <p className="text-xs text-[#A0A0A0]">
                {profile?.full_name} ({profile?.email})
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

        {statusMsg && (
          <div className="p-3 rounded-lg bg-[#101010] border border-[#39FF88]/40 text-xs text-[#39FF88]">
            {statusMsg}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="glass-card rounded-2xl p-6 space-y-4">
            <h2 className="text-base font-display font-semibold">Faculty Approval Queue</h2>
            {loading ? (
              <p className="text-xs text-[#A0A0A0]">Loading faculty requests...</p>
            ) : facultyList.length === 0 ? (
              <p className="text-xs text-[#A0A0A0]">No faculty accounts registered yet.</p>
            ) : (
              <div className="space-y-3">
                {facultyList.map((f) => (
                  <div
                    key={f.id}
                    className="p-4 rounded-xl bg-[#0B0B0B] border border-[#242424] flex flex-wrap items-center justify-between gap-3"
                  >
                    <div>
                      <p className="text-sm font-medium">{f.full_name}</p>
                      <p className="text-xs text-[#A0A0A0]">
                        {f.email} • {f.faculty_profiles?.designation || 'Faculty'}
                      </p>
                      <span
                        className={`inline-block mt-1 text-[11px] font-mono px-2 py-0.5 rounded ${
                          f.is_approved
                            ? 'bg-[#39FF88]/10 text-[#39FF88]'
                            : 'bg-[#FF1744]/10 text-[#FF1744]'
                        }`}
                      >
                        {f.is_approved ? 'APPROVED' : 'PENDING'}
                      </span>
                    </div>
                    <div className="flex gap-2">
                      {!f.is_approved ? (
                        <button
                          onClick={() => void handleFacultyDecision(f.id, true)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#39FF88] text-[#050505] text-xs font-semibold"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                        </button>
                      ) : (
                        <button
                          onClick={() => void handleFacultyDecision(f.id, false)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#FF1744]/20 border border-[#FF1744]/40 text-[#FF1744] text-xs font-semibold"
                        >
                          <XCircle className="h-3.5 w-3.5" /> Revoke
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="glass-card rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-[#39FF88]" />
              <h2 className="text-base font-display font-semibold">Recent Security Audit Logs</h2>
            </div>
            {loading ? (
              <p className="text-xs text-[#A0A0A0]">Loading audit logs...</p>
            ) : auditLogs.length === 0 ? (
              <p className="text-xs text-[#A0A0A0]">No audit log entries recorded yet.</p>
            ) : (
              <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
                {auditLogs.map((log) => (
                  <div
                    key={log.id}
                    className="p-3 rounded-lg bg-[#0B0B0B] border border-[#242424] text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between font-mono">
                      <span className="text-[#39FF88]">{log.action}</span>
                      <span className="text-[#A0A0A0]">
                        {new Date(log.created_at).toLocaleString()}
                      </span>
                    </div>
                    <p className="text-[#A0A0A0]">
                      entity: <span className="text-white">{log.entity_type}</span> • role:{' '}
                      <span className="text-white">{log.actor_role}</span>
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
