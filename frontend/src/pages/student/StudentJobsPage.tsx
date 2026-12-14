import { useCallback, useEffect, useState } from 'react';
import { Bookmark, Briefcase, CheckCircle2, ExternalLink, MapPin, Send } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { EmptyState, FilterBar, Modal, PageHeader, SkeletonCard, StatusBadge } from '@/components/ui';
import type { JobRow, ResumeRow } from '@/types/database';

export function StudentJobsPage() {
  const { user } = useAuth();
  const [jobs, setJobs] = useState<JobRow[]>([]);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [appliedJobIds, setAppliedJobIds] = useState<string[]>([]);
  const [resumes, setResumes] = useState<ResumeRow[]>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [onlySaved, setOnlySaved] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [applyTarget, setApplyTarget] = useState<JobRow | null>(null);
  const [selectedResumeId, setSelectedResumeId] = useState('');
  const [applyNotes, setApplyNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadAll = useCallback(async () => {
    if (!user?.id) return;
    setLoading(true);
    const [jobsRes, savedRes, appsRes, resRes] = await Promise.all([
      supabase.from('jobs').select('*').eq('is_active', true).order('deadline', { ascending: true }),
      supabase.from('saved_jobs').select('job_id').eq('student_id', user.id),
      supabase.from('job_applications').select('job_id').eq('student_id', user.id).not('job_id', 'is', null),
      supabase.from('resumes').select('*').eq('user_id', user.id).order('is_default', { ascending: false }),
    ]);

    setJobs((jobsRes.data as JobRow[]) || []);
    setSavedIds((savedRes.data || []).map((r) => r.job_id));
    setAppliedJobIds((appsRes.data || []).map((r) => r.job_id as string));
    const resList = (resRes.data as ResumeRow[]) || [];
    setResumes(resList);
    if (resList[0]) setSelectedResumeId(resList[0].id);
    setLoading(false);
  }, [user?.id]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const toggleSave = async (jobId: string) => {
    if (!user?.id) return;
    if (savedIds.includes(jobId)) {
      await supabase.from('saved_jobs').delete().eq('student_id', user.id).eq('job_id', jobId);
    } else {
      await supabase.from('saved_jobs').insert({ student_id: user.id, job_id: jobId });
    }
    await loadAll();
  };

  const handleApplyAndTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.id || !applyTarget) return;
    setSubmitting(true);
    setFeedback(null);

    const { error } = await supabase.from('job_applications').insert({
      student_id: user.id,
      job_id: applyTarget.id,
      resume_id: selectedResumeId || null,
      company_name: applyTarget.company_name,
      role_title: applyTarget.role_title,
      location: applyTarget.location,
      salary_package: applyTarget.package_ctc,
      job_link: applyTarget.external_url,
      job_description: applyTarget.description,
      status: 'Applied',
      notes: applyNotes.trim() || null,
    });

    if (error) {
      setFeedback({ type: 'err', text: error.message });
    } else {
      setFeedback({
        type: 'ok',
        text: `Tracked application for ${applyTarget.role_title} at ${applyTarget.company_name}.`,
      });
      if (applyTarget.external_url) {
        window.open(applyTarget.external_url, '_blank', 'noopener,noreferrer');
      }
      setApplyTarget(null);
      setApplyNotes('');
      await loadAll();
    }
    setSubmitting(false);
  };

  const visible = jobs.filter((j) => {
    if (typeFilter && j.job_type !== typeFilter) return false;
    if (onlySaved && !savedIds.includes(j.id)) return false;
    if (search) {
      const q = search.toLowerCase();
      return (
        j.company_name.toLowerCase().includes(q) ||
        j.role_title.toLowerCase().includes(q) ||
        j.location.toLowerCase().includes(q) ||
        j.required_skills.some((s) => s.toLowerCase().includes(q))
      );
    }
    return true;
  });

  return (
    <div className="space-y-6 animate-fade-in-up">
      <PageHeader
        tag="VERIFIED PLACEMENT PORTAL"
        title="Job Discovery"
        description="Official campus placement drives and verified roles published by Placement Officers & Admins."
        actions={
          <button
            type="button"
            onClick={() => setOnlySaved((v) => !v)}
            className={onlySaved ? 'btn-primary' : 'btn-secondary'}
          >
            <Bookmark className="h-4 w-4" /> Saved ({savedIds.length})
          </button>
        }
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

      <FilterBar search={search} onSearchChange={setSearch} placeholder="Search by company, role, location, or skill...">
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="input-field w-auto min-w-[140px]"
        >
          <option value="">All Job Types</option>
          <option value="full_time">Full-Time</option>
          <option value="internship">Internship</option>
        </select>
      </FilterBar>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : visible.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title="No verified job listings match your filter"
          description="Opportunities published by your Placement Cell will appear here."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {visible.map((job) => {
            const isSaved = savedIds.includes(job.id);
            const isApplied = appliedJobIds.includes(job.id);
            return (
              <div key={job.id} className="glass-card rounded-2xl p-5 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap gap-1.5 mb-1">
                      <StatusBadge tone="green">{job.package_ctc}</StatusBadge>
                      <StatusBadge tone="neutral">{job.job_type.replace('_', ' ')}</StatusBadge>
                      <StatusBadge tone="amber">
                        Deadline {new Date(job.deadline).toLocaleDateString()}
                      </StatusBadge>
                    </div>
                    <h3 className="text-base font-display font-bold">{job.role_title}</h3>
                    <p className="text-xs text-[#39FF88] flex items-center gap-1.5 mt-0.5">
                      {job.company_name} • <MapPin className="h-3 w-3" /> {job.location}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void toggleSave(job.id)}
                    className={`p-2 rounded-lg border ${
                      isSaved
                        ? 'bg-[#39FF88]/15 border-[#39FF88]/40 text-[#39FF88]'
                        : 'bg-[#0B0B0B] border-[#242424] text-[#A0A0A0]'
                    }`}
                  >
                    <Bookmark className="h-4 w-4" fill={isSaved ? 'currentColor' : 'none'} />
                  </button>
                </div>

                <p className="text-xs text-[#A0A0A0] line-clamp-3">{job.description}</p>
                {job.eligibility && (
                  <p className="text-[11px] font-mono text-[#A0A0A0]">Eligibility: {job.eligibility}</p>
                )}

                <div className="flex flex-wrap gap-1.5">
                  {job.required_skills.map((s) => (
                    <span
                      key={s}
                      className="px-2 py-0.5 rounded bg-[#0B0B0B] border border-[#242424] text-[11px] font-mono text-white"
                    >
                      {s}
                    </span>
                  ))}
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-[#242424]">
                  {job.external_url ? (
                    <a
                      href={job.external_url}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs text-[#A0A0A0] hover:text-white inline-flex items-center gap-1"
                    >
                      Portal Link <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  ) : (
                    <span className="text-[11px] font-mono text-[#A0A0A0]">Campus Drive</span>
                  )}

                  {isApplied ? (
                    <StatusBadge tone="green">
                      <CheckCircle2 className="h-3 w-3" /> Tracked
                    </StatusBadge>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setApplyTarget(job)}
                      className="btn-primary py-1.5 px-3 text-xs"
                    >
                      <Send className="h-3.5 w-3.5" /> Apply & Track
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        open={Boolean(applyTarget)}
        onClose={() => setApplyTarget(null)}
        title={`Apply — ${applyTarget?.role_title || ''}`}
        subtitle={applyTarget?.company_name}
      >
        <form onSubmit={handleApplyAndTrack} className="space-y-4">
          <div className="space-y-1">
            <label className="text-xs text-[#A0A0A0]">Attach Resume</label>
            <select
              value={selectedResumeId}
              onChange={(e) => setSelectedResumeId(e.target.value)}
              className="input-field"
            >
              <option value="">No specific resume attached</option>
              {resumes.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.title} ({r.completeness_score}%)
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1">
            <label className="text-xs text-[#A0A0A0]">Application Notes</label>
            <textarea
              rows={2}
              value={applyNotes}
              onChange={(e) => setApplyNotes(e.target.value)}
              placeholder="Referral or cover notes..."
              className="input-field"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setApplyTarget(null)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="btn-primary">
              {submitting ? 'Submitting...' : 'Confirm & Track'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
