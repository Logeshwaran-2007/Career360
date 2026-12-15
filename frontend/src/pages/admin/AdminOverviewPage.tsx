import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Activity, Building2, CheckCircle2, Shield, UserCheck, Users, XCircle } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { PageHeader, StatCard, StatusBadge } from '@/components/ui';
import type { AuditLog, FacultyProfile, Profile } from '@/types/database';

interface FacultyRow extends Profile {
  faculty_profiles: FacultyProfile | null;
}

export function AdminOverviewPage() {
  const [loading, setLoading] = useState(true);
  const [counts, setCounts] = useState({
    students: 0,
    faculty: 0,
    pendingFaculty: 0,
    departments: 0,
  });
  const [facultyList, setFacultyList] = useState<FacultyRow[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    const [stuRes, facCountRes, deptRes, facRes, logRes] = await Promise.all([
      supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'student'),
      supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'faculty'),
      supabase.from('departments').select('id', { count: 'exact', head: true }),
      supabase
        .from('profiles')
        .select('*, faculty_profiles(*)')
        .eq('role', 'faculty')
        .order('created_at', { ascending: false }),
      supabase
        .from('audit_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(12),
    ]);

    const facRows = (facRes.data as unknown as FacultyRow[]) || [];
    setFacultyList(facRows);
    setAuditLogs((logRes.data as AuditLog[]) || []);
    setCounts({
      students: stuRes.count ?? 0,
      faculty: facCountRes.count ?? 0,
      pendingFaculty: facRows.filter((f) => !f.is_approved).length,
      departments: deptRes.count ?? 0,
    });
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
    <div className="space-y-6 animate-fade-in-up">
      <PageHeader
        tag="SUPER ADMIN CONTROL"
        accent="violet"
        title="Platform Command Center"
        description="Server-audited governance for users, faculty approvals, academic catalog, and analytics."
        actions={
          <>
            <Link to="/admin/faculty-approval" className="btn-secondary">
              <UserCheck className="h-4 w-4" /> Approvals
            </Link>
            <Link to="/admin/audit-logs" className="btn-admin">
              <Activity className="h-4 w-4" /> Full Audit Logs
            </Link>
          </>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard label="Students" value={counts.students} icon={Users} tone="green" loading={loading} />
        <StatCard label="Faculty Members" value={counts.faculty} icon={Shield} tone="blue" loading={loading} />
        <StatCard
          label="Pending Approvals"
          value={counts.pendingFaculty}
          icon={UserCheck}
          tone={counts.pendingFaculty > 0 ? 'amber' : 'violet'}
          loading={loading}
        />
        <StatCard label="Departments" value={counts.departments} icon={Building2} tone="violet" loading={loading} />
      </div>

      {statusMsg && (
        <div className="p-3 rounded-lg bg-[#101010] border border-[#39FF88]/40 text-xs text-[#39FF88]">
          {statusMsg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="glass-card rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-display font-semibold">Faculty Approval Queue</h2>
            <StatusBadge tone={counts.pendingFaculty > 0 ? 'amber' : 'green'}>
              {counts.pendingFaculty} Pending
            </StatusBadge>
          </div>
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
                    <div className="mt-1.5">
                      <StatusBadge tone={f.is_approved ? 'green' : 'amber'}>
                        {f.is_approved ? 'APPROVED' : 'PENDING'}
                      </StatusBadge>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    {!f.is_approved ? (
                      <button
                        type="button"
                        onClick={() => void handleFacultyDecision(f.id, true)}
                        className="btn-primary py-1.5 px-3 text-xs"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => void handleFacultyDecision(f.id, false)}
                        className="btn-danger py-1.5 px-3 text-xs"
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
            <Activity className="h-4 w-4 text-violet-400" />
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
                    <span className="text-violet-300">{log.action}</span>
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
  );
}
