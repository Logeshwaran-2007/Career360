import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Power, Users, XCircle } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { EmptyState, FilterBar, PageHeader, SkeletonTable, StatusBadge } from '@/components/ui';
import type { Profile, UserRole } from '@/types/database';

export function AdminUsersPage() {
  const { user } = useAuth();
  const [users, setUsers] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase.from('profiles').select('*').order('created_at', { ascending: false });
    setUsers((data as Profile[]) || []);
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  const toggleActive = async (target: Profile) => {
    setFeedback(null);
    const { error } = await supabase.rpc('admin_set_user_status', {
      p_user_id: target.id,
      p_is_active: !target.is_active,
    });
    if (error) setFeedback({ type: 'err', text: error.message });
    else {
      setFeedback({ type: 'ok', text: `${target.email} ${!target.is_active ? 'activated' : 'deactivated'} (audited).` });
      await loadUsers();
    }
  };

  const changeRole = async (targetId: string, nextRole: UserRole) => {
    setFeedback(null);
    const { error } = await supabase.rpc('admin_set_user_role', {
      p_user_id: targetId,
      p_role: nextRole,
    });
    if (error) setFeedback({ type: 'err', text: error.message });
    else {
      setFeedback({ type: 'ok', text: `Role updated to ${nextRole} (audited).` });
      await loadUsers();
    }
  };

  const toggleFacultyApprove = async (target: Profile) => {
    setFeedback(null);
    const { error } = await supabase.rpc('approve_faculty_account', {
      p_faculty_user_id: target.id,
      p_approve: !target.is_approved,
      p_note: 'Updated via User Management',
    });
    if (error) setFeedback({ type: 'err', text: error.message });
    else {
      setFeedback({ type: 'ok', text: `Faculty approval updated for ${target.email}.` });
      await loadUsers();
    }
  };

  const visible = users.filter((u) => {
    if (roleFilter && u.role !== roleFilter) return false;
    if (search) {
      const q = search.toLowerCase();
      return u.full_name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q);
    }
    return true;
  });

  return (
    <div className="space-y-6 animate-fade-in-up">
      <PageHeader
        tag="USER GOVERNANCE"
        title="User & Role Management"
        description="Activate/deactivate users, manage roles, and approve faculty accounts. All changes are audit-logged."
      />

      {feedback && (
        <div
          className={`rounded-xl p-3 border text-xs ${
            feedback.type === 'ok'
              ? 'bg-[#39FF88]/10 border-[#39FF88]/40 text-[#39FF88]'
              : 'bg-[#FF1744]/10 border-[#FF1744]/40 text-[#FF1744]'
          }`}
        >
          {feedback.text}
        </div>
      )}

      <FilterBar search={search} onSearchChange={setSearch} placeholder="Search name or email...">
        <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} className="input-field w-auto">
          <option value="">All Roles</option>
          <option value="student">Student</option>
          <option value="faculty">Faculty</option>
          <option value="placement_officer">Placement Officer</option>
          <option value="admin">Admin</option>
        </select>
      </FilterBar>

      {loading ? (
        <SkeletonTable />
      ) : visible.length === 0 ? (
        <EmptyState icon={Users} title="No users match your filter" description="Registered users appear here." />
      ) : (
        <div className="glass-card rounded-2xl overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#0B0B0B] border-b border-[#242424] font-mono text-[#A0A0A0]">
              <tr>
                <th className="p-3.5">User</th>
                <th className="p-3.5">Role</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5">Faculty Approval</th>
                <th className="p-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1A1A1A]">
              {visible.map((u) => (
                <tr key={u.id} className="hover:bg-[#141414]/60">
                  <td className="p-3.5">
                    <p className="font-medium text-white">{u.full_name}</p>
                    <p className="text-[11px] text-[#A0A0A0]">{u.email}</p>
                  </td>
                  <td className="p-3.5">
                    <select
                      value={u.role}
                      disabled={u.id === user?.id}
                      onChange={(e) => void changeRole(u.id, e.target.value as UserRole)}
                      className="input-field py-1 px-2 text-xs w-auto"
                    >
                      <option value="student">student</option>
                      <option value="faculty">faculty</option>
                      <option value="placement_officer">placement_officer</option>
                      <option value="admin">admin</option>
                    </select>
                  </td>
                  <td className="p-3.5">
                    <StatusBadge tone={u.is_active ? 'green' : 'red'}>
                      {u.is_active ? 'Active' : 'Inactive'}
                    </StatusBadge>
                  </td>
                  <td className="p-3.5">
                    {u.role === 'faculty' ? (
                      <button
                        type="button"
                        onClick={() => void toggleFacultyApprove(u)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-mono border ${
                          u.is_approved
                            ? 'bg-[#39FF88]/10 border-[#39FF88]/40 text-[#39FF88]'
                            : 'bg-[#FF1744]/10 border-[#FF1744]/40 text-[#FF1744]'
                        }`}
                      >
                        {u.is_approved ? <CheckCircle2 className="h-3 w-3" /> : <XCircle className="h-3 w-3" />}
                        {u.is_approved ? 'Approved' : 'Approve Now'}
                      </button>
                    ) : (
                      <span className="text-[#A0A0A0]">—</span>
                    )}
                  </td>
                  <td className="p-3.5 text-right">
                    <button
                      type="button"
                      disabled={u.id === user?.id}
                      onClick={() => void toggleActive(u)}
                      className={u.is_active ? 'btn-danger py-1 px-2.5 text-xs' : 'btn-primary py-1 px-2.5 text-xs'}
                    >
                      <Power className="h-3.5 w-3.5" /> {u.is_active ? 'Deactivate' : 'Activate'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
