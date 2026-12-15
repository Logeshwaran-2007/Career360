import { useCallback, useEffect, useState } from 'react';
import { Plus, ShieldCheck, Trash2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { EmptyState, PageHeader, SkeletonCard, StatusBadge } from '@/components/ui';
import type { SkillRequirementRow, SkillRow } from '@/types/database';

export function PlacementSkillsPage() {
  const [skills, setSkills] = useState<SkillRow[]>([]);
  const [reqs, setReqs] = useState<SkillRequirementRow[]>([]);
  const [loading, setLoading] = useState(true);

  const [newSkillName, setNewSkillName] = useState('');
  const [newSkillCat, setNewSkillCat] = useState('Programming');
  const [roleName, setRoleName] = useState('Full-Stack Engineer');
  const [skillId, setSkillId] = useState('');
  const [priority, setPriority] = useState<'must_have' | 'good_to_have'>('must_have');

  const loadAll = useCallback(async () => {
    setLoading(true);
    const [skRes, rqRes] = await Promise.all([
      supabase.from('skills').select('*').order('name'),
      supabase.from('skill_requirements').select('*, skills(*)').order('role_name'),
    ]);
    const sList = (skRes.data as SkillRow[]) || [];
    setSkills(sList);
    if (!skillId && sList[0]) setSkillId(sList[0].id);
    setReqs((rqRes.data as unknown as SkillRequirementRow[]) || []);
    setLoading(false);
  }, [skillId]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleAddSkill = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSkillName.trim()) return;
    await supabase.from('skills').insert({ name: newSkillName.trim(), category: newSkillCat });
    setNewSkillName('');
    await loadAll();
  };

  const handleAddRequirement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!roleName.trim() || !skillId) return;
    await supabase.from('skill_requirements').upsert(
      { role_name: roleName.trim(), skill_id: skillId, required_level: 4, priority },
      { onConflict: 'role_name,skill_id' }
    );
    await loadAll();
  };

  return (
    <div className="space-y-6 animate-fade-in-up">
      <PageHeader
        tag="SKILL MATRIX"
        accent="amber"
        title="Target Role Skill Requirements"
        description="Configure industry skill requirements used by the student Skill Gap Analyzer."
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form onSubmit={handleAddSkill} className="glass-card rounded-2xl p-5 space-y-3">
          <h2 className="text-sm font-display font-semibold">Add Skill to Catalog</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <input
              value={newSkillName}
              onChange={(e) => setNewSkillName(e.target.value)}
              placeholder="Skill name (e.g. Kubernetes)"
              className="input-field sm:col-span-2"
              required
            />
            <input
              value={newSkillCat}
              onChange={(e) => setNewSkillCat(e.target.value)}
              placeholder="Category"
              className="input-field"
              required
            />
          </div>
          <button type="submit" className="btn-secondary text-xs">
            <Plus className="h-3.5 w-3.5" /> Add Catalog Skill
          </button>
        </form>

        <form onSubmit={handleAddRequirement} className="glass-card rounded-2xl p-5 space-y-3">
          <h2 className="text-sm font-display font-semibold">Map Skill to Target Role</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <input
              value={roleName}
              onChange={(e) => setRoleName(e.target.value)}
              placeholder="Role name"
              className="input-field"
              required
            />
            <select value={skillId} onChange={(e) => setSkillId(e.target.value)} className="input-field">
              {skills.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as 'must_have' | 'good_to_have')}
              className="input-field"
            >
              <option value="must_have">Must Have</option>
              <option value="good_to_have">Good To Have</option>
            </select>
          </div>
          <button type="submit" className="btn-primary text-xs">
            <Plus className="h-3.5 w-3.5" /> Map Requirement
          </button>
        </form>
      </div>

      {loading ? (
        <SkeletonCard rows={4} />
      ) : reqs.length === 0 ? (
        <EmptyState icon={ShieldCheck} title="No role requirements configured" description="Add target role mappings above." />
      ) : (
        <div className="glass-card rounded-2xl overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#0B0B0B] border-b border-[#242424] font-mono text-[#A0A0A0]">
              <tr>
                <th className="p-3.5">Role</th>
                <th className="p-3.5">Skill</th>
                <th className="p-3.5">Category</th>
                <th className="p-3.5">Priority</th>
                <th className="p-3.5 text-right">Remove</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1A1A1A]">
              {reqs.map((r) => (
                <tr key={r.id} className="hover:bg-[#141414]/60">
                  <td className="p-3.5 font-semibold">{r.role_name}</td>
                  <td className="p-3.5 text-[#39FF88]">{r.skills?.name}</td>
                  <td className="p-3.5 text-[#A0A0A0]">{r.skills?.category}</td>
                  <td className="p-3.5">
                    <StatusBadge tone={r.priority === 'must_have' ? 'red' : 'amber'}>
                      {r.priority.replace('_', ' ')}
                    </StatusBadge>
                  </td>
                  <td className="p-3.5 text-right">
                    <button
                      type="button"
                      onClick={async () => {
                        await supabase.from('skill_requirements').delete().eq('id', r.id);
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
    </div>
  );
}
