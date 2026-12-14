import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Plus, Target, TrendingUp, XCircle } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { computeLivePlacementReadiness, type PlacementReadinessBreakdown } from '@/services/career';
import { EmptyState, PageHeader, SkeletonCard, StatCard, StatusBadge } from '@/components/ui';
import type { SkillRequirementRow } from '@/types/database';

export function StudentSkillGapPage() {
  const { user, studentProfile, refreshProfile } = useAuth();
  const [reqs, setReqs] = useState<SkillRequirementRow[]>([]);
  const [selectedRole, setSelectedRole] = useState('');
  const [readiness, setReadiness] = useState<PlacementReadinessBreakdown | null>(null);
  const [loading, setLoading] = useState(true);
  const [addingSkill, setAddingSkill] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    if (!user?.id) return;
    setLoading(true);
    const [reqRes, liveReadiness] = await Promise.all([
      supabase.from('skill_requirements').select('*, skills(*)').order('role_name'),
      computeLivePlacementReadiness(user.id),
    ]);
    const rows = (reqRes.data as unknown as SkillRequirementRow[]) || [];
    setReqs(rows);
    if (!selectedRole && rows.length > 0) setSelectedRole(rows[0].role_name);
    setReadiness(liveReadiness);
    setLoading(false);
  }, [user?.id, selectedRole]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const roles = Array.from(new Set(reqs.map((r) => r.role_name)));
  const roleReqs = reqs.filter((r) => r.role_name === selectedRole);
  const studentSkills = new Set(
    (studentProfile?.technical_skills || []).map((s) => s.toLowerCase().trim())
  );

  const matched = roleReqs.filter((r) =>
    studentSkills.has((r.skills?.name || '').toLowerCase().trim())
  );
  const missing = roleReqs.filter(
    (r) => !studentSkills.has((r.skills?.name || '').toLowerCase().trim())
  );
  const roleMatchPct =
    roleReqs.length > 0 ? Math.round((matched.length / roleReqs.length) * 100) : 0;

  const handleAddSkillToProfile = async (skillName: string) => {
    if (!user?.id) return;
    setAddingSkill(skillName);
    const nextSkills = Array.from(new Set([...(studentProfile?.technical_skills || []), skillName]));
    await supabase
      .from('student_profiles')
      .update({ technical_skills: nextSkills })
      .eq('user_id', user.id);
    await refreshProfile();
    await loadAll();
    setAddingSkill(null);
  };

  return (
    <div className="space-y-6 animate-fade-in-up">
      <PageHeader
        tag="READINESS & GAPS"
        title="Skill Gap Analyzer & Placement Readiness"
        description="Live readiness score computed from your resume, coding, puzzles, skills, academics, and applications."
        actions={
          <select
            value={selectedRole}
            onChange={(e) => setSelectedRole(e.target.value)}
            className="input-field w-auto min-w-[210px]"
          >
            {roles.map((role) => (
              <option key={role} value={role}>
                Target: {role}
              </option>
            ))}
          </select>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
        <StatCard
          label="Placement Readiness"
          value={`${readiness?.overallScore ?? 0}%`}
          hint="Weighted live score"
          icon={TrendingUp}
          tone={(readiness?.overallScore ?? 0) >= 70 ? 'green' : 'red'}
          loading={loading}
        />
        <StatCard label="Resume Score" value={`${readiness?.resumeScore ?? 0}%`} icon={Target} tone="neutral" loading={loading} />
        <StatCard label="Coding Readiness" value={`${readiness?.codingScore ?? 0}%`} icon={Target} tone="green" loading={loading} />
        <StatCard label="Aptitude / Puzzles" value={`${readiness?.aptitudeScore ?? 0}%`} icon={Target} tone="neutral" loading={loading} />
        <StatCard label="Role Skill Match" value={`${roleMatchPct}%`} icon={Target} tone={roleMatchPct >= 65 ? 'green' : 'red'} loading={loading} />
      </div>

      {loading ? (
        <SkeletonCard rows={5} />
      ) : roleReqs.length === 0 ? (
        <EmptyState
          icon={Target}
          title="No target role requirements defined"
          description="Placement Officers and Admins can configure target role skill matrices."
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="glass-card rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-display font-semibold flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-[#39FF88]" /> Matched Skills ({matched.length})
              </h2>
              <StatusBadge tone="green">{roleMatchPct}% Match</StatusBadge>
            </div>
            {matched.length === 0 ? (
              <p className="text-xs text-[#A0A0A0]">None of your current profile skills match this role yet.</p>
            ) : (
              <div className="space-y-2.5">
                {matched.map((r) => (
                  <div key={r.id} className="p-3 rounded-xl bg-[#0B0B0B] border border-[#39FF88]/30 flex items-center justify-between text-xs">
                    <div>
                      <p className="font-semibold text-white">{r.skills?.name}</p>
                      <p className="text-[#A0A0A0]">{r.skills?.category}</p>
                    </div>
                    <StatusBadge tone="green">{r.priority.replace('_', ' ')}</StatusBadge>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="glass-card rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-display font-semibold flex items-center gap-2">
                <XCircle className="h-4 w-4 text-[#FF1744]" /> Missing Skill Gaps ({missing.length})
              </h2>
              <StatusBadge tone="red">Action Items</StatusBadge>
            </div>
            {missing.length === 0 ? (
              <p className="text-xs text-[#39FF88]">You meet 100% of the listed skills for {selectedRole}.</p>
            ) : (
              <div className="space-y-2.5">
                {missing.map((r) => (
                  <div key={r.id} className="p-3 rounded-xl bg-[#0B0B0B] border border-[#FF1744]/30 flex items-center justify-between gap-3 text-xs">
                    <div>
                      <p className="font-semibold text-white">{r.skills?.name}</p>
                      <p className="text-[#A0A0A0]">{r.skills?.description}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <StatusBadge tone={r.priority === 'must_have' ? 'red' : 'amber'}>
                        {r.priority.replace('_', ' ')}
                      </StatusBadge>
                      <button
                        type="button"
                        disabled={addingSkill === r.skills?.name}
                        onClick={() => r.skills?.name && void handleAddSkillToProfile(r.skills.name)}
                        className="btn-secondary py-1 px-2.5 text-xs"
                        title="Mark skill acquired on profile"
                      >
                        <Plus className="h-3.5 w-3.5" /> Add
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
