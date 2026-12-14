import { useCallback, useEffect, useState } from 'react';
import { Award, Briefcase, FolderGit2, GraduationCap, Plus, Save, Trash2, Upload, User } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { getSignedDownloadUrl, validateUploadFile } from '@/services/storage';
import { PageHeader, SkeletonCard, StatusBadge } from '@/components/ui';
import type {
  CertificationItem,
  EducationRow,
  InternshipItem,
  ProjectRow,
} from '@/types/database';

export function StudentProfilePage() {
  const { user, profile, studentProfile, refreshProfile } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [bio, setBio] = useState('');
  const [githubUrl, setGithubUrl] = useState('');
  const [linkedinUrl, setLinkedinUrl] = useState('');
  const [portfolioUrl, setPortfolioUrl] = useState('');
  const [skills, setSkills] = useState<string[]>([]);
  const [newSkill, setNewSkill] = useState('');
  const [certs, setCerts] = useState<CertificationItem[]>([]);
  const [internships, setInternships] = useState<InternshipItem[]>([]);
  const [avatarPreviewUrl, setAvatarPreviewUrl] = useState<string | null>(null);

  const [educationList, setEducationList] = useState<EducationRow[]>([]);
  const [projectList, setProjectList] = useState<ProjectRow[]>([]);

  // Quick add forms
  const [eduForm, setEduForm] = useState({ institution: '', degree: '', field_of_study: '', grade: '' });
  const [projForm, setProjForm] = useState({ title: '', description: '', tech_stack: '', repo_url: '' });
  const [certForm, setCertForm] = useState({ name: '', issuer: '', year: '2026' });
  const [internForm, setInternForm] = useState({ company: '', role: '', duration: '' });

  const loadAll = useCallback(async () => {
    if (!user?.id) return;
    setLoading(true);
    setFullName(profile?.full_name || '');
    setPhone(profile?.phone || '');
    setBio(studentProfile?.bio || '');
    setGithubUrl(studentProfile?.github_url || '');
    setLinkedinUrl(studentProfile?.linkedin_url || '');
    setPortfolioUrl(studentProfile?.portfolio_url || '');
    setSkills(studentProfile?.technical_skills || []);
    setCerts(studentProfile?.certifications || []);
    setInternships(studentProfile?.internships || []);

    const [eduRes, projRes] = await Promise.all([
      supabase.from('education').select('*').eq('user_id', user.id).order('end_year', { ascending: false }),
      supabase.from('projects').select('*').eq('user_id', user.id).order('created_at', { ascending: false }),
    ]);
    if (eduRes.data) setEducationList(eduRes.data as EducationRow[]);
    if (projRes.data) setProjectList(projRes.data as ProjectRow[]);

    if (profile?.avatar_url) {
      try {
        const url = await getSignedDownloadUrl('avatar', user.id);
        setAvatarPreviewUrl(url);
      } catch {
        setAvatarPreviewUrl(null);
      }
    }
    setLoading(false);
  }, [user?.id, profile, studentProfile]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleAvatarUpload = async (file: File) => {
    if (!user?.id) return;
    const err = validateUploadFile(file, ['image/png', 'image/jpeg', 'image/webp'], 5 * 1024 * 1024);
    if (err) {
      setFeedback({ type: 'err', text: err });
      return;
    }
    const ext = file.name.split('.').pop() || 'png';
    const path = `${user.id}/avatar_${Date.now()}.${ext}`;
    const { error: upErr } = await supabase.storage.from('avatars').upload(path, file, { upsert: true });
    if (upErr) {
      setFeedback({ type: 'err', text: upErr.message });
      return;
    }
    const { error: dbErr } = await supabase.from('profiles').update({ avatar_url: path }).eq('id', user.id);
    if (dbErr) {
      setFeedback({ type: 'err', text: dbErr.message });
      return;
    }
    await refreshProfile();
    setFeedback({ type: 'ok', text: 'Profile picture updated.' });
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.id) return;
    setSaving(true);
    setFeedback(null);

    const [pRes, spRes] = await Promise.all([
      supabase.from('profiles').update({ full_name: fullName.trim(), phone: phone.trim() || null }).eq('id', user.id),
      supabase
        .from('student_profiles')
        .update({
          bio: bio.trim() || null,
          github_url: githubUrl.trim() || null,
          linkedin_url: linkedinUrl.trim() || null,
          portfolio_url: portfolioUrl.trim() || null,
          technical_skills: skills,
          certifications: certs,
          internships,
        })
        .eq('user_id', user.id),
    ]);

    if (pRes.error || spRes.error) {
      setFeedback({ type: 'err', text: pRes.error?.message || spRes.error?.message || 'Save failed' });
    } else {
      await refreshProfile();
      setFeedback({ type: 'ok', text: 'Profile updated in PostgreSQL.' });
    }
    setSaving(false);
  };

  const addSkill = () => {
    const s = newSkill.trim();
    if (s && !skills.includes(s)) {
      setSkills([...skills, s]);
      setNewSkill('');
    }
  };

  const addEducation = async () => {
    if (!user?.id || !eduForm.institution.trim() || !eduForm.degree.trim()) return;
    const { error } = await supabase.from('education').insert({
      user_id: user.id,
      institution: eduForm.institution.trim(),
      degree: eduForm.degree.trim(),
      field_of_study: eduForm.field_of_study.trim() || null,
      grade: eduForm.grade.trim() || null,
    });
    if (!error) {
      setEduForm({ institution: '', degree: '', field_of_study: '', grade: '' });
      await loadAll();
    }
  };

  const addProject = async () => {
    if (!user?.id || !projForm.title.trim() || !projForm.description.trim()) return;
    const { error } = await supabase.from('projects').insert({
      user_id: user.id,
      title: projForm.title.trim(),
      description: projForm.description.trim(),
      tech_stack: projForm.tech_stack
        .split(',')
        .map((x) => x.trim())
        .filter(Boolean),
      repo_url: projForm.repo_url.trim() || null,
    });
    if (!error) {
      setProjForm({ title: '', description: '', tech_stack: '', repo_url: '' });
      await loadAll();
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <SkeletonCard rows={4} />
        <SkeletonCard rows={4} />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in-up">
      <PageHeader
        tag="STUDENT PROFILE"
        title="My Profile & Portfolio"
        description={`Student ID: ${studentProfile?.student_code || '—'} • CGPA ${Number(
          studentProfile?.cgpa ?? 0
        ).toFixed(2)}`}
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

      <form onSubmit={handleSaveProfile} className="glass-card rounded-2xl p-6 space-y-5">
        <div className="flex flex-wrap items-center gap-4 pb-4 border-b border-[#242424]">
          <div className="h-16 w-16 rounded-2xl bg-[#0B0B0B] border border-[#242424] overflow-hidden flex items-center justify-center">
            {avatarPreviewUrl ? (
              <img src={avatarPreviewUrl} alt="Avatar" className="h-full w-full object-cover" />
            ) : (
              <User className="h-7 w-7 text-[#39FF88]" />
            )}
          </div>
          <div className="space-y-1.5">
            <p className="text-sm font-medium">{profile?.email}</p>
            <label className="btn-secondary py-1.5 px-3 text-xs cursor-pointer">
              <Upload className="h-3.5 w-3.5" /> Upload Profile Picture
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void handleAvatarUpload(f);
                }}
              />
            </label>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1">
            <label className="text-xs text-[#A0A0A0]">Full Name</label>
            <input value={fullName} onChange={(e) => setFullName(e.target.value)} className="input-field" required />
          </div>
          <div className="space-y-1">
            <label className="text-xs text-[#A0A0A0]">Phone</label>
            <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91 ..." className="input-field" />
          </div>
          <div className="space-y-1 sm:col-span-2">
            <label className="text-xs text-[#A0A0A0]">Bio</label>
            <textarea rows={2} value={bio} onChange={(e) => setBio(e.target.value)} className="input-field" />
          </div>
          <div className="space-y-1">
            <label className="text-xs text-[#A0A0A0]">GitHub URL</label>
            <input value={githubUrl} onChange={(e) => setGithubUrl(e.target.value)} placeholder="https://github.com/..." className="input-field" />
          </div>
          <div className="space-y-1">
            <label className="text-xs text-[#A0A0A0]">LinkedIn URL</label>
            <input value={linkedinUrl} onChange={(e) => setLinkedinUrl(e.target.value)} placeholder="https://linkedin.com/in/..." className="input-field" />
          </div>
          <div className="space-y-1 sm:col-span-2">
            <label className="text-xs text-[#A0A0A0]">Portfolio URL</label>
            <input value={portfolioUrl} onChange={(e) => setPortfolioUrl(e.target.value)} placeholder="https://..." className="input-field" />
          </div>
        </div>

        {/* Technical Skills */}
        <div className="space-y-2">
          <label className="text-xs text-[#A0A0A0]">Technical Skills</label>
          <div className="flex gap-2">
            <input
              value={newSkill}
              onChange={(e) => setNewSkill(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addSkill();
                }
              }}
              placeholder="e.g. TypeScript, PostgreSQL, Docker"
              className="input-field"
            />
            <button type="button" onClick={addSkill} className="btn-secondary shrink-0">
              <Plus className="h-4 w-4" /> Add
            </button>
          </div>
          <div className="flex flex-wrap gap-2 pt-1">
            {skills.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setSkills(skills.filter((x) => x !== s))}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#39FF88]/10 border border-[#39FF88]/30 text-xs text-[#39FF88]"
              >
                {s} ×
              </button>
            ))}
          </div>
        </div>

        {/* Certifications & Internships */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
          <div className="rounded-xl bg-[#0B0B0B] border border-[#242424] p-4 space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold">
              <Award className="h-4 w-4 text-[#39FF88]" /> Certifications ({certs.length})
            </div>
            {certs.map((c, idx) => (
              <div key={idx} className="flex items-center justify-between text-xs border-b border-[#1A1A1A] pb-1.5">
                <span>
                  {c.name} — <span className="text-[#A0A0A0]">{c.issuer} ({c.year})</span>
                </span>
                <button
                  type="button"
                  onClick={() => setCerts(certs.filter((_, i) => i !== idx))}
                  className="text-[#FF1744]"
                >
                  ×
                </button>
              </div>
            ))}
            <div className="grid grid-cols-3 gap-2">
              <input
                value={certForm.name}
                onChange={(e) => setCertForm({ ...certForm, name: e.target.value })}
                placeholder="Name"
                className="input-field py-1.5 text-xs"
              />
              <input
                value={certForm.issuer}
                onChange={(e) => setCertForm({ ...certForm, issuer: e.target.value })}
                placeholder="Issuer"
                className="input-field py-1.5 text-xs"
              />
              <button
                type="button"
                onClick={() => {
                  if (!certForm.name.trim()) return;
                  setCerts([...certs, certForm]);
                  setCertForm({ name: '', issuer: '', year: '2026' });
                }}
                className="btn-secondary py-1.5 text-xs"
              >
                Add
              </button>
            </div>
          </div>

          <div className="rounded-xl bg-[#0B0B0B] border border-[#242424] p-4 space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold">
              <Briefcase className="h-4 w-4 text-[#FF1744]" /> Internships ({internships.length})
            </div>
            {internships.map((it, idx) => (
              <div key={idx} className="flex items-center justify-between text-xs border-b border-[#1A1A1A] pb-1.5">
                <span>
                  {it.role} @ {it.company} <span className="text-[#A0A0A0]">({it.duration})</span>
                </span>
                <button
                  type="button"
                  onClick={() => setInternships(internships.filter((_, i) => i !== idx))}
                  className="text-[#FF1744]"
                >
                  ×
                </button>
              </div>
            ))}
            <div className="grid grid-cols-3 gap-2">
              <input
                value={internForm.company}
                onChange={(e) => setInternForm({ ...internForm, company: e.target.value })}
                placeholder="Company"
                className="input-field py-1.5 text-xs"
              />
              <input
                value={internForm.role}
                onChange={(e) => setInternForm({ ...internForm, role: e.target.value })}
                placeholder="Role"
                className="input-field py-1.5 text-xs"
              />
              <button
                type="button"
                onClick={() => {
                  if (!internForm.company.trim()) return;
                  setInternships([...internships, { ...internForm, duration: internForm.duration || '2 mos' }]);
                  setInternForm({ company: '', role: '', duration: '' });
                }}
                className="btn-secondary py-1.5 text-xs"
              >
                Add
              </button>
            </div>
          </div>
        </div>

        <div className="flex justify-end">
          <button type="submit" disabled={saving} className="btn-primary">
            <Save className="h-4 w-4" /> {saving ? 'Saving...' : 'Save Profile'}
          </button>
        </div>
      </form>

      {/* Education & Projects (separate normalized tables) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="glass-card rounded-2xl p-5 space-y-4">
          <div className="flex items-center gap-2">
            <GraduationCap className="h-4 w-4 text-[#39FF88]" />
            <h2 className="text-base font-display font-semibold">Education History</h2>
          </div>
          {educationList.map((ed) => (
            <div key={ed.id} className="p-3 rounded-xl bg-[#0B0B0B] border border-[#242424] flex justify-between text-xs">
              <div>
                <p className="font-semibold">{ed.degree}</p>
                <p className="text-[#A0A0A0]">
                  {ed.institution} {ed.grade ? `• ${ed.grade}` : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={async () => {
                  await supabase.from('education').delete().eq('id', ed.id);
                  await loadAll();
                }}
                className="text-[#FF1744]"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <input
              value={eduForm.institution}
              onChange={(e) => setEduForm({ ...eduForm, institution: e.target.value })}
              placeholder="Institution"
              className="input-field py-1.5 text-xs"
            />
            <input
              value={eduForm.degree}
              onChange={(e) => setEduForm({ ...eduForm, degree: e.target.value })}
              placeholder="Degree"
              className="input-field py-1.5 text-xs"
            />
            <button type="button" onClick={() => void addEducation()} className="btn-secondary py-1.5 text-xs">
              <Plus className="h-3.5 w-3.5" /> Add Education
            </button>
          </div>
        </div>

        <div className="glass-card rounded-2xl p-5 space-y-4">
          <div className="flex items-center gap-2">
            <FolderGit2 className="h-4 w-4 text-[#39FF88]" />
            <h2 className="text-base font-display font-semibold">Projects</h2>
          </div>
          {projectList.map((p) => (
            <div key={p.id} className="p-3 rounded-xl bg-[#0B0B0B] border border-[#242424] flex justify-between gap-2 text-xs">
              <div className="space-y-1">
                <p className="font-semibold">{p.title}</p>
                <p className="text-[#A0A0A0]">{p.description}</p>
                <div className="flex flex-wrap gap-1">
                  {p.tech_stack.map((t) => (
                    <StatusBadge key={t} tone="neutral">
                      {t}
                    </StatusBadge>
                  ))}
                </div>
              </div>
              <button
                type="button"
                onClick={async () => {
                  await supabase.from('projects').delete().eq('id', p.id);
                  await loadAll();
                }}
                className="text-[#FF1744] shrink-0"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
          <div className="space-y-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                value={projForm.title}
                onChange={(e) => setProjForm({ ...projForm, title: e.target.value })}
                placeholder="Project title"
                className="input-field py-1.5 text-xs"
              />
              <input
                value={projForm.tech_stack}
                onChange={(e) => setProjForm({ ...projForm, tech_stack: e.target.value })}
                placeholder="Tech stack (comma separated)"
                className="input-field py-1.5 text-xs"
              />
            </div>
            <div className="flex gap-2">
              <input
                value={projForm.description}
                onChange={(e) => setProjForm({ ...projForm, description: e.target.value })}
                placeholder="Brief summary..."
                className="input-field py-1.5 text-xs"
              />
              <button type="button" onClick={() => void addProject()} className="btn-secondary py-1.5 text-xs shrink-0">
                <Plus className="h-3.5 w-3.5" /> Add
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
