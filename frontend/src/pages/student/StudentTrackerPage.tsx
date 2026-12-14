import { useCallback, useEffect, useState } from 'react';
import {
  BellRing,
  Briefcase,
  Calendar,
  CheckCircle2,
  Edit3,
  Kanban,
  List,
  Plus,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import {
  EmptyState,
  FilterBar,
  Modal,
  PageHeader,
  SkeletonCard,
  StatCard,
  StatusBadge,
} from '@/components/ui';
import type { ApplicationStatus, JobApplicationRow, ResumeRow } from '@/types/database';

const STATUSES: ApplicationStatus[] = [
  'Applied',
  'Under Review',
  'Shortlisted',
  'Assessment',
  'Interview',
  'Selected',
  'Rejected',
];

export function StudentTrackerPage() {
  const { user } = useAuth();
  const [apps, setApps] = useState<JobApplicationRow[]>([]);
  const [resumes, setResumes] = useState<ResumeRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'kanban' | 'list'>('kanban');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [draggedId, setDraggedId] = useState<string | null>(null);

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<JobApplicationRow | null>(null);
  const [companyName, setCompanyName] = useState('');
  const [roleTitle, setRoleTitle] = useState('');
  const [location, setLocation] = useState('');
  const [salaryPackage, setSalaryPackage] = useState('');
  const [appliedDate, setAppliedDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [jobLink, setJobLink] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [resumeId, setResumeId] = useState('');
  const [interviewDate, setInterviewDate] = useState('');
  const [status, setStatus] = useState<ApplicationStatus>('Applied');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const loadAll = useCallback(async () => {
    if (!user?.id) return;
    setLoading(true);
    const [appRes, resRes] = await Promise.all([
      supabase
        .from('job_applications')
        .select('*, resumes(title)')
        .eq('student_id', user.id)
        .order('updated_at', { ascending: false }),
      supabase.from('resumes').select('*').eq('user_id', user.id),
    ]);
    setApps((appRes.data as unknown as JobApplicationRow[]) || []);
    setResumes((resRes.data as ResumeRow[]) || []);
    setLoading(false);
  }, [user?.id]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const openCreate = () => {
    setEditing(null);
    setCompanyName('');
    setRoleTitle('');
    setLocation('');
    setSalaryPackage('');
    setAppliedDate(new Date().toISOString().slice(0, 10));
    setJobLink('');
    setJobDescription('');
    setResumeId(resumes[0]?.id || '');
    setInterviewDate('');
    setStatus('Applied');
    setNotes('');
    setModalOpen(true);
  };

  const openEdit = (a: JobApplicationRow) => {
    setEditing(a);
    setCompanyName(a.company_name);
    setRoleTitle(a.role_title);
    setLocation(a.location || '');
    setSalaryPackage(a.salary_package || '');
    setAppliedDate(a.applied_date);
    setJobLink(a.job_link || '');
    setJobDescription(a.job_description || '');
    setResumeId(a.resume_id || '');
    setInterviewDate(a.interview_date ? a.interview_date.slice(0, 16) : '');
    setStatus(a.status);
    setNotes(a.notes || '');
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.id) return;
    setSaving(true);
    const payload = {
      student_id: user.id,
      company_name: companyName.trim(),
      role_title: roleTitle.trim(),
      location: location.trim() || null,
      salary_package: salaryPackage.trim() || null,
      applied_date: appliedDate,
      job_link: jobLink.trim() || null,
      job_description: jobDescription.trim() || null,
      resume_id: resumeId || null,
      interview_date: interviewDate ? new Date(interviewDate).toISOString() : null,
      status,
      notes: notes.trim() || null,
    };

    if (editing) {
      await supabase.from('job_applications').update(payload).eq('id', editing.id);
    } else {
      await supabase.from('job_applications').insert(payload);
    }
    setSaving(false);
    setModalOpen(false);
    await loadAll();
  };

  const updateStatus = async (id: string, nextStatus: ApplicationStatus) => {
    setApps((prev) => prev.map((a) => (a.id === id ? { ...a, status: nextStatus } : a)));
    await supabase.from('job_applications').update({ status: nextStatus }).eq('id', id);
  };

  const handleDelete = async (id: string) => {
    await supabase.from('job_applications').delete().eq('id', id);
    await loadAll();
  };

  const visibleApps = apps.filter((a) => {
    if (statusFilter && a.status !== statusFilter) return false;
    if (search) {
      const q = search.toLowerCase();
      return (
        a.company_name.toLowerCase().includes(q) ||
        a.role_title.toLowerCase().includes(q) ||
        (a.location || '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  const upcomingInterviews = apps.filter((a) => {
    if (!a.interview_date) return false;
    const diff = new Date(a.interview_date).getTime() - Date.now();
    return diff >= 0 && diff <= 7 * 24 * 60 * 60 * 1000;
  });

  const shortlistedCount = apps.filter((a) =>
    ['Shortlisted', 'Assessment', 'Interview', 'Selected'].includes(a.status)
  ).length;

  return (
    <div className="space-y-6 animate-fade-in-up">
      <PageHeader
        tag="CAREER PIPELINE"
        title="Job Application Tracker"
        description="Organize external and campus applications across Kanban stages with interview reminders."
        actions={
          <>
            <button
              type="button"
              onClick={() => setViewMode(viewMode === 'kanban' ? 'list' : 'kanban')}
              className="btn-secondary"
            >
              {viewMode === 'kanban' ? (
                <>
                  <List className="h-4 w-4" /> List View
                </>
              ) : (
                <>
                  <Kanban className="h-4 w-4" /> Kanban Board
                </>
              )}
            </button>
            <button type="button" onClick={openCreate} className="btn-primary">
              <Plus className="h-4 w-4" /> Add Application
            </button>
          </>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard label="Total Applications" value={apps.length} icon={Briefcase} tone="neutral" loading={loading} />
        <StatCard label="Shortlisted / Active" value={shortlistedCount} icon={TrendingUp} tone="green" loading={loading} />
        <StatCard label="Upcoming Interviews" value={upcomingInterviews.length} icon={Calendar} tone="red" loading={loading} />
        <StatCard
          label="Selected Offers"
          value={apps.filter((a) => a.status === 'Selected').length}
          icon={CheckCircle2}
          tone="green"
          loading={loading}
        />
      </div>

      {upcomingInterviews.length > 0 && (
        <div className="glass-card glow-border-red rounded-2xl p-4 flex items-start gap-3 text-xs">
          <BellRing className="h-4 w-4 text-[#FF1744] shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-semibold text-[#FF1744]">Interview Reminders (Next 7 Days)</p>
            <div className="flex flex-wrap gap-3 text-[#A0A0A0]">
              {upcomingInterviews.map((u) => (
                <span key={u.id}>
                  <strong className="text-white">{u.company_name}</strong> ({u.role_title}) —{' '}
                  {new Date(u.interview_date!).toLocaleString()}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      <FilterBar search={search} onSearchChange={setSearch} placeholder="Search company, role, or location...">
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="input-field w-auto min-w-[150px]"
        >
          <option value="">All Statuses</option>
          {STATUSES.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>
      </FilterBar>

      {loading ? (
        <SkeletonCard rows={5} />
      ) : visibleApps.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title="No applications tracked yet"
          description="Add applications manually or apply directly from Job Discovery."
          action={
            <button type="button" onClick={openCreate} className="btn-primary">
              <Plus className="h-4 w-4" /> Track First Application
            </button>
          }
        />
      ) : viewMode === 'kanban' ? (
        <div className="flex gap-4 overflow-x-auto pb-4">
          {STATUSES.map((colStatus) => {
            const colApps = visibleApps.filter((a) => a.status === colStatus);
            return (
              <div
                key={colStatus}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  if (draggedId) {
                    void updateStatus(draggedId, colStatus);
                    setDraggedId(null);
                  }
                }}
                className="w-72 shrink-0 glass-card rounded-2xl p-3.5 space-y-3"
              >
                <div className="flex items-center justify-between border-b border-[#242424] pb-2">
                  <span className="text-xs font-display font-semibold">{colStatus}</span>
                  <StatusBadge
                    tone={
                      colStatus === 'Selected'
                        ? 'green'
                        : colStatus === 'Rejected'
                        ? 'red'
                        : 'neutral'
                    }
                  >
                    {colApps.length}
                  </StatusBadge>
                </div>

                <div className="space-y-2.5 min-h-[120px]">
                  {colApps.map((app) => (
                    <div
                      key={app.id}
                      draggable
                      onDragStart={() => setDraggedId(app.id)}
                      className="rounded-xl bg-[#0B0B0B] border border-[#242424] hover:border-white/20 p-3 space-y-2 cursor-grab text-xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-semibold text-white">{app.company_name}</p>
                          <p className="text-[#39FF88]">{app.role_title}</p>
                        </div>
                        <div className="flex gap-1.5">
                          <button type="button" onClick={() => openEdit(app)} className="text-[#A0A0A0] hover:text-white">
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          <button type="button" onClick={() => void handleDelete(app.id)} className="text-[#A0A0A0] hover:text-[#FF1744]">
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                      {app.salary_package && <p className="text-[11px] font-mono text-[#A0A0A0]">{app.salary_package}</p>}
                      {app.interview_date && (
                        <p className="text-[11px] text-[#FF1744] font-mono">
                          Interview: {new Date(app.interview_date).toLocaleDateString()}
                        </p>
                      )}
                      <select
                        value={app.status}
                        onChange={(e) => void updateStatus(app.id, e.target.value as ApplicationStatus)}
                        className="input-field py-1 text-[11px]"
                      >
                        {STATUSES.map((s) => (
                          <option key={s} value={s}>
                            Move → {s}
                          </option>
                        ))}
                      </select>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="glass-card rounded-2xl overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#0B0B0B] border-b border-[#242424] font-mono text-[#A0A0A0]">
              <tr>
                <th className="p-3.5">Company</th>
                <th className="p-3.5">Role</th>
                <th className="p-3.5">Package</th>
                <th className="p-3.5">Applied</th>
                <th className="p-3.5">Resume</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1A1A1A]">
              {visibleApps.map((a) => (
                <tr key={a.id} className="hover:bg-[#141414]/60">
                  <td className="p-3.5 font-semibold">{a.company_name}</td>
                  <td className="p-3.5 text-[#39FF88]">{a.role_title}</td>
                  <td className="p-3.5 font-mono">{a.salary_package || '—'}</td>
                  <td className="p-3.5 font-mono text-[#A0A0A0]">{a.applied_date}</td>
                  <td className="p-3.5 text-[#A0A0A0]">{a.resumes?.title || '—'}</td>
                  <td className="p-3.5">
                    <select
                      value={a.status}
                      onChange={(e) => void updateStatus(a.id, e.target.value as ApplicationStatus)}
                      className="input-field py-1 px-2 text-xs w-auto"
                    >
                      {STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="p-3.5 text-right space-x-2">
                    <button type="button" onClick={() => openEdit(a)} className="text-[#A0A0A0] hover:text-white">
                      Edit
                    </button>
                    <button type="button" onClick={() => void handleDelete(a.id)} className="text-[#FF1744]">
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Update Job Application' : 'Track New Application'}
        maxWidthClass="max-w-2xl"
      >
        <form onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <input value={companyName} onChange={(e) => setCompanyName(e.target.value)} placeholder="Company Name" className="input-field" required />
          <input value={roleTitle} onChange={(e) => setRoleTitle(e.target.value)} placeholder="Job Role" className="input-field" required />
          <input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Location" className="input-field" />
          <input value={salaryPackage} onChange={(e) => setSalaryPackage(e.target.value)} placeholder="Salary Package" className="input-field" />
          <div className="space-y-1">
            <label className="text-xs text-[#A0A0A0]">Application Date</label>
            <input type="date" value={appliedDate} onChange={(e) => setAppliedDate(e.target.value)} className="input-field" required />
          </div>
          <div className="space-y-1">
            <label className="text-xs text-[#A0A0A0]">Interview Date (optional)</label>
            <input type="datetime-local" value={interviewDate} onChange={(e) => setInterviewDate(e.target.value)} className="input-field" />
          </div>
          <div className="space-y-1">
            <label className="text-xs text-[#A0A0A0]">Resume Used</label>
            <select value={resumeId} onChange={(e) => setResumeId(e.target.value)} className="input-field">
              <option value="">None attached</option>
              {resumes.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.title}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1">
            <label className="text-xs text-[#A0A0A0]">Status</label>
            <select value={status} onChange={(e) => setStatus(e.target.value as ApplicationStatus)} className="input-field">
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <input value={jobLink} onChange={(e) => setJobLink(e.target.value)} placeholder="Job Link URL" className="input-field sm:col-span-2" />
          <textarea rows={2} value={jobDescription} onChange={(e) => setJobDescription(e.target.value)} placeholder="Job description / requirements..." className="input-field sm:col-span-2" />
          <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Interview notes or follow-ups..." className="input-field sm:col-span-2" />
          <div className="sm:col-span-2 flex justify-end gap-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Saving...' : editing ? 'Save Changes' : 'Add Application'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
