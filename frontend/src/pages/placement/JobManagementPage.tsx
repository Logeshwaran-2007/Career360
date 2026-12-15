import { useCallback, useEffect, useState } from 'react';
import { Briefcase, Edit3, ExternalLink, Plus, Power, Trash2 } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { EmptyState, FilterBar, Modal, PageHeader, SkeletonCard, StatusBadge } from '@/components/ui';
import type { JobRow } from '@/types/database';

export function JobManagementPage() {
  const { user } = useAuth();
  const [jobs, setJobs] = useState<JobRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<JobRow | null>(null);
  const [companyName, setCompanyName] = useState('');
  const [roleTitle, setRoleTitle] = useState('');
  const [description, setDescription] = useState('');
  const [requiredSkills, setRequiredSkills] = useState('');
  const [eligibility, setEligibility] = useState('CGPA >= 7.0, No active backlogs');
  const [location, setLocation] = useState('');
  const [packageCtc, setPackageCtc] = useState('');
  const [jobType, setJobType] = useState<'full_time' | 'internship'>('full_time');
  const [deadline, setDeadline] = useState('');
  const [externalUrl, setExternalUrl] = useState('');
  const [saving, setSaving] = useState(false);

  const loadJobs = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase.from('jobs').select('*').order('created_at', { ascending: false });
    setJobs((data as JobRow[]) || []);
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadJobs();
  }, [loadJobs]);

  const openCreate = () => {
    setEditing(null);
    setCompanyName('');
    setRoleTitle('');
    setDescription('');
    setRequiredSkills('');
    setEligibility('CGPA >= 7.0, Final / Pre-final year');
    setLocation('Bengaluru');
    setPackageCtc('12 LPA');
    setJobType('full_time');
    setDeadline('');
    setExternalUrl('');
    setModalOpen(true);
  };

  const openEdit = (j: JobRow) => {
    setEditing(j);
    setCompanyName(j.company_name);
    setRoleTitle(j.role_title);
    setDescription(j.description);
    setRequiredSkills((j.required_skills || []).join(', '));
    setEligibility(j.eligibility || '');
    setLocation(j.location);
    setPackageCtc(j.package_ctc);
    setJobType(j.job_type);
    setDeadline(j.deadline.slice(0, 16));
    setExternalUrl(j.external_url || '');
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.id) return;
    setSaving(true);
    setFeedback(null);

    const payload = {
      posted_by: user.id,
      company_name: companyName.trim(),
      role_title: roleTitle.trim(),
      description: description.trim(),
      required_skills: requiredSkills
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      eligibility: eligibility.trim() || null,
      location: location.trim(),
      package_ctc: packageCtc.trim(),
      job_type: jobType,
      deadline: new Date(deadline).toISOString(),
      external_url: externalUrl.trim() || null,
      is_active: true,
    };

    const res = editing
      ? await supabase.from('jobs').update(payload).eq('id', editing.id)
      : await supabase.from('jobs').insert(payload);

    if (res.error) {
      setFeedback({ type: 'err', text: res.error.message });
    } else {
      setFeedback({ type: 'ok', text: editing ? 'Job listing updated.' : 'Verified job listing published.' });
      setModalOpen(false);
      await loadJobs();
    }
    setSaving(false);
  };

  const toggleActive = async (j: JobRow) => {
    await supabase.from('jobs').update({ is_active: !j.is_active }).eq('id', j.id);
    await loadJobs();
  };

  const handleDelete = async (id: string) => {
    await supabase.from('jobs').delete().eq('id', id);
    await loadJobs();
  };

  const visible = jobs.filter((j) => {
    const q = search.toLowerCase();
    return (
      j.company_name.toLowerCase().includes(q) ||
      j.role_title.toLowerCase().includes(q) ||
      j.location.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6 animate-fade-in-up">
      <PageHeader
        tag="VERIFIED PLACEMENTS"
        accent="amber"
        title="Job Opportunity Management"
        description="Publish verified campus placement drives and internship opportunities for students."
        actions={
          <button type="button" onClick={openCreate} className="btn-placement">
            <Plus className="h-4 w-4" /> Publish Job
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

      <FilterBar search={search} onSearchChange={setSearch} placeholder="Search company, role, or location..." />

      {loading ? (
        <SkeletonCard rows={4} />
      ) : visible.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title="No verified job listings yet"
          description="Publish verified campus jobs so students can discover and track applications."
          action={
            <button type="button" onClick={openCreate} className="btn-primary">
              <Plus className="h-4 w-4" /> Publish First Job
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {visible.map((job) => (
            <div key={job.id} className="glass-card rounded-2xl p-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap gap-1.5 mb-1">
                    <StatusBadge tone={job.is_active ? 'green' : 'red'}>
                      {job.is_active ? 'Active' : 'Closed'}
                    </StatusBadge>
                    <StatusBadge tone="neutral">{job.job_type.replace('_', ' ')}</StatusBadge>
                    <StatusBadge tone="amber">{job.package_ctc}</StatusBadge>
                  </div>
                  <h3 className="text-base font-display font-bold">{job.role_title}</h3>
                  <p className="text-xs text-[#39FF88] font-medium">
                    {job.company_name} • {job.location}
                  </p>
                </div>
                {job.external_url && (
                  <a
                    href={job.external_url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[#A0A0A0] hover:text-white"
                    aria-label="External job link"
                  >
                    <ExternalLink className="h-4 w-4" />
                  </a>
                )}
              </div>

              <p className="text-xs text-[#A0A0A0] line-clamp-2">{job.description}</p>

              <div className="flex flex-wrap gap-1.5">
                {job.required_skills.map((s) => (
                  <span key={s} className="px-2 py-0.5 rounded bg-[#0B0B0B] border border-[#242424] text-[11px] font-mono">
                    {s}
                  </span>
                ))}
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-[#242424] text-xs">
                <span className="text-[#A0A0A0] font-mono">
                  Deadline: {new Date(job.deadline).toLocaleDateString()}
                </span>
                <div className="flex gap-2">
                  <button type="button" onClick={() => void toggleActive(job)} className="btn-secondary py-1.5 px-2.5 text-xs">
                    <Power className="h-3.5 w-3.5" />
                  </button>
                  <button type="button" onClick={() => openEdit(job)} className="btn-secondary py-1.5 px-2.5 text-xs">
                    <Edit3 className="h-3.5 w-3.5" />
                  </button>
                  <button type="button" onClick={() => void handleDelete(job.id)} className="btn-danger py-1.5 px-2.5 text-xs">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Job Listing' : 'Publish Verified Job'}
        maxWidthClass="max-w-2xl"
      >
        <form onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <input value={companyName} onChange={(e) => setCompanyName(e.target.value)} placeholder="Company Name" className="input-field" required />
          <input value={roleTitle} onChange={(e) => setRoleTitle(e.target.value)} placeholder="Job Role (e.g. Software Engineer)" className="input-field" required />
          <input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Location (e.g. Bengaluru / Remote)" className="input-field" required />
          <input value={packageCtc} onChange={(e) => setPackageCtc(e.target.value)} placeholder="Package / Stipend (e.g. 14 LPA)" className="input-field" required />
          <select value={jobType} onChange={(e) => setJobType(e.target.value as 'full_time' | 'internship')} className="input-field">
            <option value="full_time">Full-Time</option>
            <option value="internship">Internship</option>
          </select>
          <input type="datetime-local" value={deadline} onChange={(e) => setDeadline(e.target.value)} className="input-field" required />
          <input value={requiredSkills} onChange={(e) => setRequiredSkills(e.target.value)} placeholder="Required Skills (comma separated)" className="input-field sm:col-span-2" />
          <input value={eligibility} onChange={(e) => setEligibility(e.target.value)} placeholder="Eligibility Criteria" className="input-field sm:col-span-2" />
          <input value={externalUrl} onChange={(e) => setExternalUrl(e.target.value)} placeholder="External Application URL (optional)" className="input-field sm:col-span-2" />
          <textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Role description, responsibilities, hiring process..." className="input-field sm:col-span-2" required />

          <div className="sm:col-span-2 flex justify-end gap-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Saving...' : editing ? 'Update Job' : 'Publish Job'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
