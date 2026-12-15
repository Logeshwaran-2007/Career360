import { useCallback, useEffect, useState } from 'react';
import { Building2, Edit3, Plus, Trash2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { EmptyState, Modal, PageHeader, SkeletonTable } from '@/components/ui';
import type { Department } from '@/types/database';

export function AdminDepartmentsPage() {
  const [items, setItems] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Department | null>(null);
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [description, setDescription] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase.from('departments').select('*').order('name');
    setItems((data as Department[]) || []);
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    const payload = { name: name.trim(), code: code.trim().toUpperCase(), description: description.trim() || null };
    const res = editing
      ? await supabase.from('departments').update(payload).eq('id', editing.id).select().single()
      : await supabase.from('departments').insert(payload).select().single();
    if (res.error) {
      setFeedback(res.error.message);
      return;
    }
    await supabase.rpc('write_audit_log', {
      p_action: editing ? 'department_updated' : 'department_created',
      p_entity_type: 'departments',
      p_entity_id: res.data.id,
      p_new_values: payload,
    });
    setModalOpen(false);
    await loadAll();
  };

  return (
    <div className="space-y-6 animate-fade-in-up">
      <PageHeader
        tag="ACADEMIC CATALOG"
        accent="violet"
        title="Department Management"
        description="Manage institutional departments."
        actions={
          <button
            type="button"
            onClick={() => {
              setEditing(null);
              setName('');
              setCode('');
              setDescription('');
              setModalOpen(true);
            }}
            className="btn-admin"
          >
            <Plus className="h-4 w-4" /> Add Department
          </button>
        }
      />

      {feedback && (
        <div className="p-3 rounded-xl bg-[#FF1744]/10 border border-[#FF1744]/40 text-xs text-[#FF1744]">
          {feedback}
        </div>
      )}

      {loading ? (
        <SkeletonTable />
      ) : items.length === 0 ? (
        <EmptyState icon={Building2} title="No departments" description="Add your first department." />
      ) : (
        <div className="glass-card rounded-2xl overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#0B0B0B] border-b border-[#242424] font-mono text-[#A0A0A0]">
              <tr>
                <th className="p-3.5">Code</th>
                <th className="p-3.5">Name</th>
                <th className="p-3.5">Description</th>
                <th className="p-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1A1A1A]">
              {items.map((d) => (
                <tr key={d.id} className="hover:bg-[#141414]/60">
                  <td className="p-3.5 font-mono text-[#39FF88]">{d.code}</td>
                  <td className="p-3.5 font-medium">{d.name}</td>
                  <td className="p-3.5 text-[#A0A0A0]">{d.description || '—'}</td>
                  <td className="p-3.5 text-right space-x-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEditing(d);
                        setName(d.name);
                        setCode(d.code);
                        setDescription(d.description || '');
                        setModalOpen(true);
                      }}
                      className="text-[#A0A0A0] hover:text-white"
                    >
                      <Edit3 className="h-4 w-4 inline" />
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await supabase.from('departments').delete().eq('id', d.id);
                        await supabase.rpc('write_audit_log', {
                          p_action: 'department_deleted',
                          p_entity_type: 'departments',
                          p_entity_id: d.id,
                        });
                        await loadAll();
                      }}
                      className="text-[#FF1744]"
                    >
                      <Trash2 className="h-4 w-4 inline" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Department' : 'New Department'}>
        <form onSubmit={handleSave} className="space-y-3">
          <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="Code (e.g. CSE)" className="input-field font-mono" required />
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Department Name" className="input-field" required />
          <textarea rows={2} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Description" className="input-field" />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" className="btn-primary">Save</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
