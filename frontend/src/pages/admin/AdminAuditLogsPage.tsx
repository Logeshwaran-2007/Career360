import { useCallback, useEffect, useState } from 'react';
import { Activity } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { EmptyState, FilterBar, PageHeader, SkeletonTable, StatusBadge } from '@/components/ui';
import type { AuditLog } from '@/types/database';

export function AdminAuditLogsPage() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [entityFilter, setEntityFilter] = useState('');

  const loadLogs = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase
      .from('audit_logs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(200);
    setLogs((data as AuditLog[]) || []);
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadLogs();
  }, [loadLogs]);

  const entities = Array.from(new Set(logs.map((l) => l.entity_type))).sort();
  const visible = logs.filter((l) => {
    if (entityFilter && l.entity_type !== entityFilter) return false;
    if (search) {
      const q = search.toLowerCase();
      return (
        l.action.toLowerCase().includes(q) ||
        l.entity_type.toLowerCase().includes(q) ||
        (l.actor_role || '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="space-y-6 animate-fade-in-up">
      <PageHeader
        tag="SECURITY AUDIT"
        accent="violet"
        title="Immutable Audit Logs"
        description="Tamper-resistant audit trail for admin governance, role changes, faculty approvals, and attendance edits."
      />

      <FilterBar search={search} onSearchChange={setSearch} placeholder="Search action, entity, or role...">
        <select value={entityFilter} onChange={(e) => setEntityFilter(e.target.value)} className="input-field w-auto">
          <option value="">All Entities</option>
          {entities.map((ent) => (
            <option key={ent} value={ent}>{ent}</option>
          ))}
        </select>
      </FilterBar>

      {loading ? (
        <SkeletonTable />
      ) : visible.length === 0 ? (
        <EmptyState icon={Activity} title="No audit logs found" description="Sensitive operations appear here." />
      ) : (
        <div className="glass-card rounded-2xl overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#0B0B0B] border-b border-[#242424] font-mono text-[#A0A0A0]">
              <tr>
                <th className="p-3.5">Timestamp</th>
                <th className="p-3.5">Action</th>
                <th className="p-3.5">Entity</th>
                <th className="p-3.5">Actor Role</th>
                <th className="p-3.5">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1A1A1A]">
              {visible.map((l) => (
                <tr key={l.id} className="hover:bg-[#141414]/60">
                  <td className="p-3.5 font-mono text-[#A0A0A0] whitespace-nowrap">
                    {new Date(l.created_at).toLocaleString()}
                  </td>
                  <td className="p-3.5 font-mono text-[#39FF88]">{l.action}</td>
                  <td className="p-3.5">{l.entity_type}</td>
                  <td className="p-3.5">
                    <StatusBadge tone={l.actor_role === 'admin' ? 'red' : 'neutral'}>
                      {l.actor_role || 'system'}
                    </StatusBadge>
                  </td>
                  <td className="p-3.5 font-mono text-[11px] text-[#A0A0A0] max-w-md truncate">
                    {JSON.stringify(l.new_values || l.old_values || {})}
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
