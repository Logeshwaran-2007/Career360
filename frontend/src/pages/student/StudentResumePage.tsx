import { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Download,
  FileText,
  Plus,
  Save,
  Sparkles,
  Star,
  Trash2,
  Wand2,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import {
  computeResumeCompleteness,
  createEmptyResumeData,
  exportResumeToPdf,
  requestResumeAiSuggestions,
} from '@/services/career';
import { PageHeader, SkeletonCard, StatusBadge } from '@/components/ui';
import type { ResumeData, ResumeRow, ResumeTemplateKey } from '@/types/database';

const TEMPLATES: Array<{ key: ResumeTemplateKey; label: string; desc: string }> = [
  { key: 'cyber-minimal', label: 'Cyber Minimal', desc: 'Clean neon-green accent & sharp hierarchy' },
  { key: 'executive-dark', label: 'Executive Slate', desc: 'Classic structured single-column layout' },
  { key: 'modern-split', label: 'Modern Split', desc: 'Two-column sidebar skills & main experience' },
  { key: 'technical-grid', label: 'Technical Grid', desc: 'Engineer-focused projects & dense metrics' },
];

export function StudentResumePage() {
  const { user, profile, studentProfile } = useAuth();
  const [resumes, setResumes] = useState<ResumeRow[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [title, setTitle] = useState('Software Engineer Resume');
  const [templateKey, setTemplateKey] = useState<ResumeTemplateKey>('cyber-minimal');
  const [data, setData] = useState<ResumeData>(() => createEmptyResumeData());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // AI suggestion state
  const [aiLoading, setAiLoading] = useState(false);
  const [aiConfigured, setAiConfigured] = useState<boolean | null>(null);
  const [aiReason, setAiReason] = useState<string | null>(null);
  const [aiSuggestions, setAiSuggestions] = useState<string[]>([]);

  // Temp inputs for quick adding
  const [skillInput, setSkillInput] = useState('');
  const [achInput, setAchInput] = useState('');
  const [langInput, setLangInput] = useState('');

  const loadResumes = useCallback(async () => {
    if (!user?.id) return;
    setLoading(true);
    const { data: rows } = await supabase
      .from('resumes')
      .select('*')
      .eq('user_id', user.id)
      .order('is_default', { ascending: false })
      .order('updated_at', { ascending: false });

    const list = (rows as ResumeRow[]) || [];
    setResumes(list);

    if (list.length > 0) {
      const first = list[0];
      setActiveId(first.id);
      setTitle(first.title);
      setTemplateKey(first.template_key);
      setData(createEmptyResumeData(first.data));
    } else {
      setActiveId(null);
      setTitle('Primary Resume');
      setData(
        createEmptyResumeData({
          fullName: profile?.full_name || '',
          email: profile?.email || '',
          phone: profile?.phone || '',
          githubUrl: studentProfile?.github_url || '',
          linkedinUrl: studentProfile?.linkedin_url || '',
          technicalSkills: studentProfile?.technical_skills || [],
        })
      );
    }
    setLoading(false);
  }, [user?.id, profile, studentProfile]);

  useEffect(() => {
    void loadResumes();
  }, [loadResumes]);

  const selectResume = (r: ResumeRow) => {
    setActiveId(r.id);
    setTitle(r.title);
    setTemplateKey(r.template_key);
    setData(createEmptyResumeData(r.data));
    setFeedback(null);
  };

  const handleNewResume = () => {
    setActiveId(null);
    setTitle(`Resume Draft ${resumes.length + 1}`);
    setTemplateKey('cyber-minimal');
    setData(
      createEmptyResumeData({
        fullName: profile?.full_name || '',
        email: profile?.email || '',
        phone: profile?.phone || '',
        githubUrl: studentProfile?.github_url || '',
        linkedinUrl: studentProfile?.linkedin_url || '',
        technicalSkills: studentProfile?.technical_skills || [],
      })
    );
  };

  const handleAutoFillFromProfile = async () => {
    if (!user?.id) return;
    const [eduRes, projRes] = await Promise.all([
      supabase.from('education').select('*').eq('user_id', user.id),
      supabase.from('projects').select('*').eq('user_id', user.id),
    ]);

    setData((prev) => ({
      ...prev,
      fullName: profile?.full_name || prev.fullName,
      email: profile?.email || prev.email,
      phone: profile?.phone || prev.phone,
      githubUrl: studentProfile?.github_url || prev.githubUrl,
      linkedinUrl: studentProfile?.linkedin_url || prev.linkedinUrl,
      summary: studentProfile?.bio || prev.summary,
      technicalSkills: Array.from(
        new Set([...(prev.technicalSkills || []), ...(studentProfile?.technical_skills || [])])
      ),
      education:
        eduRes.data && eduRes.data.length > 0
          ? eduRes.data.map((e) => ({
              institution: e.institution,
              degree: `${e.degree}${e.field_of_study ? ` in ${e.field_of_study}` : ''}`,
              period: `${e.start_year || ''} – ${e.is_current ? 'Present' : e.end_year || ''}`,
              grade: e.grade || '',
            }))
          : prev.education,
      projects:
        projRes.data && projRes.data.length > 0
          ? projRes.data.map((p) => ({
              title: p.title,
              tech: (p.tech_stack || []).join(', '),
              description: p.description,
              link: p.repo_url || p.live_url || '',
            }))
          : prev.projects,
      internships:
        studentProfile?.internships && studentProfile.internships.length > 0
          ? studentProfile.internships.map((i) => ({
              company: i.company,
              role: i.role,
              period: i.duration,
              summary: i.description || '',
            }))
          : prev.internships,
      certifications:
        studentProfile?.certifications && studentProfile.certifications.length > 0
          ? studentProfile.certifications.map((c) => ({
              name: c.name,
              issuer: c.issuer,
              year: c.year,
            }))
          : prev.certifications,
    }));
    setFeedback({ type: 'ok', text: 'Synced fields from your student profile, education, and projects.' });
  };

  const completeness = computeResumeCompleteness(data);

  const handleSave = async () => {
    if (!user?.id || !title.trim()) return;
    setSaving(true);
    setFeedback(null);

    const payload = {
      user_id: user.id,
      title: title.trim(),
      template_key: templateKey,
      data,
      completeness_score: completeness,
      is_default: resumes.length === 0 ? true : undefined,
    };

    if (activeId) {
      const { error } = await supabase.from('resumes').update(payload).eq('id', activeId);
      if (error) setFeedback({ type: 'err', text: error.message });
      else {
        setFeedback({ type: 'ok', text: 'Resume saved.' });
        await loadResumes();
      }
    } else {
      const { data: inserted, error } = await supabase
        .from('resumes')
        .insert(payload)
        .select()
        .single();
      if (error) setFeedback({ type: 'err', text: error.message });
      else {
        setFeedback({ type: 'ok', text: 'New resume created.' });
        await loadResumes();
        if (inserted) setActiveId((inserted as ResumeRow).id);
      }
    }
    setSaving(false);
  };

  const handleSetDefault = async (id: string) => {
    if (!user?.id) return;
    await supabase.from('resumes').update({ is_default: false }).eq('user_id', user.id);
    await supabase.from('resumes').update({ is_default: true }).eq('id', id);
    await loadResumes();
  };

  const handleDelete = async (id: string) => {
    await supabase.from('resumes').delete().eq('id', id);
    setFeedback({ type: 'ok', text: 'Resume deleted.' });
    await loadResumes();
  };

  const handleAiSuggest = async () => {
    setAiLoading(true);
    const res = await requestResumeAiSuggestions(data);
    setAiConfigured(res.configured);
    setAiReason(res.reason || null);
    setAiSuggestions(res.suggestions || []);
    setAiLoading(false);
  };

  if (loading) return <SkeletonCard rows={6} />;

  return (
    <div className="space-y-6 animate-fade-in-up">
      <PageHeader
        tag="RESUME ENGINE"
        title="Resume Builder & PDF Studio"
        description="Build multiple tailored resumes with 4 templates, live preview, completeness scoring, and PDF export."
        actions={
          <>
            <button type="button" onClick={() => void handleAutoFillFromProfile()} className="btn-secondary">
              <Wand2 className="h-4 w-4 text-[#39FF88]" /> Sync Profile
            </button>
            <button
              type="button"
              onClick={() => exportResumeToPdf(data, templateKey, title)}
              className="btn-secondary"
            >
              <Download className="h-4 w-4" /> Download PDF
            </button>
            <button type="button" onClick={() => void handleSave()} disabled={saving} className="btn-primary">
              <Save className="h-4 w-4" /> {saving ? 'Saving...' : 'Save Resume'}
            </button>
          </>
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

      {/* Saved Resumes Strip & Completeness */}
      <div className="glass-card rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          {resumes.map((r) => (
            <div
              key={r.id}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs transition ${
                activeId === r.id
                  ? 'bg-[#39FF88]/15 border-[#39FF88] text-[#39FF88]'
                  : 'bg-[#0B0B0B] border-[#242424] text-[#A0A0A0]'
              }`}
            >
              <button type="button" onClick={() => selectResume(r)} className="font-medium">
                <FileText className="h-3.5 w-3.5 inline mr-1" />
                {r.title}
              </button>
              <button
                type="button"
                onClick={() => void handleSetDefault(r.id)}
                title={r.is_default ? 'Default resume' : 'Set as default'}
                className={r.is_default ? 'text-[#39FF88]' : 'text-[#A0A0A0] hover:text-white'}
              >
                <Star className="h-3 w-3" fill={r.is_default ? 'currentColor' : 'none'} />
              </button>
              <button
                type="button"
                onClick={() => void handleDelete(r.id)}
                title="Delete resume"
                className="text-[#A0A0A0] hover:text-[#FF1744]"
              >
                <Trash2 className="h-3 w-3" />
              </button>
            </div>
          ))}
          <button type="button" onClick={handleNewResume} className="btn-secondary py-1.5 px-3 text-xs">
            <Plus className="h-3.5 w-3.5" /> New Resume
          </button>
        </div>

        <div className="flex items-center gap-3 min-w-[220px]">
          <div className="flex-1">
            <div className="flex justify-between text-[11px] font-mono mb-1">
              <span className="text-[#A0A0A0]">COMPLETENESS</span>
              <span className={completeness >= 75 ? 'text-[#39FF88]' : 'text-[#FF1744]'}>
                {completeness}%
              </span>
            </div>
            <div className="h-2 rounded-full bg-[#0B0B0B] border border-[#242424] overflow-hidden">
              <div
                className={`h-full transition-all ${completeness >= 75 ? 'bg-[#39FF88]' : 'bg-[#FF1744]'}`}
                style={{ width: `${completeness}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Template Selector + AI Suggestions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-8 glass-card rounded-2xl p-4 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {TEMPLATES.map((tpl) => (
            <button
              key={tpl.key}
              type="button"
              onClick={() => setTemplateKey(tpl.key)}
              className={`p-3 rounded-xl border text-left transition ${
                templateKey === tpl.key
                  ? 'bg-[#39FF88]/10 border-[#39FF88] text-white'
                  : 'bg-[#0B0B0B] border-[#242424] text-[#A0A0A0] hover:text-white'
              }`}
            >
              <p className="text-xs font-semibold">{tpl.label}</p>
              <p className="text-[10px] text-[#A0A0A0] mt-0.5 line-clamp-2">{tpl.desc}</p>
            </button>
          ))}
        </div>

        <div className="lg:col-span-4 glass-card rounded-2xl p-4 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold flex items-center gap-1.5">
              <Sparkles className="h-4 w-4 text-[#39FF88]" /> AI Resume Review
            </span>
            <button
              type="button"
              disabled={aiLoading || aiConfigured === false}
              onClick={() => void handleAiSuggest()}
              className="btn-secondary py-1.5 px-3 text-xs"
            >
              {aiLoading ? 'Checking...' : aiConfigured === false ? 'AI Disabled' : 'Get Suggestions'}
            </button>
          </div>
          {aiConfigured === false && aiReason && (
            <p className="text-[11px] text-[#FF1744]">{aiReason}</p>
          )}
          {aiConfigured === true && aiSuggestions.length > 0 && (
            <ul className="text-[11px] text-[#39FF88] space-y-1 list-disc pl-4">
              {aiSuggestions.map((s, i) => (
                <li key={i}>{s}</li>
              ))}
            </ul>
          )}
          {aiConfigured === null && (
            <p className="text-[11px] text-[#A0A0A0]">
              Runs via secure backend Edge Function when an AI key is configured.
            </p>
          )}
        </div>
      </div>

      {/* Split Editor + Live Preview */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left Editor */}
        <div className="xl:col-span-6 space-y-4">
          <div className="glass-card rounded-2xl p-5 space-y-4">
            <h2 className="text-sm font-display font-semibold">1. Resume Title & Personal Info</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Resume Title" className="input-field sm:col-span-2" />
              <input value={data.fullName} onChange={(e) => setData({ ...data, fullName: e.target.value })} placeholder="Full Name" className="input-field" />
              <input value={data.headline} onChange={(e) => setData({ ...data, headline: e.target.value })} placeholder="Target Role / Headline" className="input-field" />
              <input value={data.email} onChange={(e) => setData({ ...data, email: e.target.value })} placeholder="Email" className="input-field" />
              <input value={data.phone} onChange={(e) => setData({ ...data, phone: e.target.value })} placeholder="Phone" className="input-field" />
              <input value={data.location} onChange={(e) => setData({ ...data, location: e.target.value })} placeholder="City, Country" className="input-field" />
              <input value={data.githubUrl} onChange={(e) => setData({ ...data, githubUrl: e.target.value })} placeholder="GitHub URL" className="input-field" />
              <input value={data.linkedinUrl} onChange={(e) => setData({ ...data, linkedinUrl: e.target.value })} placeholder="LinkedIn URL" className="input-field sm:col-span-2" />
              <textarea rows={3} value={data.summary} onChange={(e) => setData({ ...data, summary: e.target.value })} placeholder="Professional summary..." className="input-field sm:col-span-2" />
            </div>
          </div>

          <div className="glass-card rounded-2xl p-5 space-y-3">
            <h2 className="text-sm font-display font-semibold">2. Technical Skills & Languages</h2>
            <div className="flex gap-2">
              <input
                value={skillInput}
                onChange={(e) => setSkillInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    if (skillInput.trim()) {
                      setData({ ...data, technicalSkills: [...data.technicalSkills, skillInput.trim()] });
                      setSkillInput('');
                    }
                  }
                }}
                placeholder="Add skill (e.g. React, PostgreSQL)"
                className="input-field"
              />
              <button
                type="button"
                onClick={() => {
                  if (!skillInput.trim()) return;
                  setData({ ...data, technicalSkills: [...data.technicalSkills, skillInput.trim()] });
                  setSkillInput('');
                }}
                className="btn-secondary shrink-0"
              >
                Add
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {data.technicalSkills.map((s, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() =>
                    setData({ ...data, technicalSkills: data.technicalSkills.filter((_, i) => i !== idx) })
                  }
                  className="px-2 py-1 rounded bg-[#39FF88]/10 border border-[#39FF88]/30 text-xs text-[#39FF88]"
                >
                  {s} ×
                </button>
              ))}
            </div>

            <div className="flex gap-2 pt-2">
              <input
                value={langInput}
                onChange={(e) => setLangInput(e.target.value)}
                placeholder="Add spoken language (e.g. English, Hindi)"
                className="input-field"
              />
              <button
                type="button"
                onClick={() => {
                  if (!langInput.trim()) return;
                  setData({ ...data, languages: [...data.languages, langInput.trim()] });
                  setLangInput('');
                }}
                className="btn-secondary shrink-0"
              >
                Add
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {data.languages.map((l, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setData({ ...data, languages: data.languages.filter((_, i) => i !== idx) })}
                  className="px-2 py-1 rounded bg-[#0B0B0B] border border-[#242424] text-xs text-[#A0A0A0]"
                >
                  {l} ×
                </button>
              ))}
            </div>
          </div>

          <div className="glass-card rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-display font-semibold">3. Education</h2>
              <button
                type="button"
                onClick={() =>
                  setData({
                    ...data,
                    education: [...data.education, { institution: '', degree: '', period: '', grade: '' }],
                  })
                }
                className="btn-secondary py-1 px-2.5 text-xs"
              >
                <Plus className="h-3.5 w-3.5" /> Add
              </button>
            </div>
            {data.education.map((ed, idx) => (
              <div key={idx} className="p-3 rounded-xl bg-[#0B0B0B] border border-[#242424] grid grid-cols-2 gap-2">
                <input
                  value={ed.institution}
                  onChange={(e) => {
                    const next = [...data.education];
                    next[idx] = { ...ed, institution: e.target.value };
                    setData({ ...data, education: next });
                  }}
                  placeholder="Institution"
                  className="input-field py-1.5 text-xs"
                />
                <input
                  value={ed.degree}
                  onChange={(e) => {
                    const next = [...data.education];
                    next[idx] = { ...ed, degree: e.target.value };
                    setData({ ...data, education: next });
                  }}
                  placeholder="Degree"
                  className="input-field py-1.5 text-xs"
                />
                <input
                  value={ed.period}
                  onChange={(e) => {
                    const next = [...data.education];
                    next[idx] = { ...ed, period: e.target.value };
                    setData({ ...data, education: next });
                  }}
                  placeholder="2023 – 2027"
                  className="input-field py-1.5 text-xs"
                />
                <div className="flex gap-2">
                  <input
                    value={ed.grade}
                    onChange={(e) => {
                      const next = [...data.education];
                      next[idx] = { ...ed, grade: e.target.value };
                      setData({ ...data, education: next });
                    }}
                    placeholder="CGPA / %"
                    className="input-field py-1.5 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => setData({ ...data, education: data.education.filter((_, i) => i !== idx) })}
                    className="text-[#FF1744] px-2"
                  >
                    ×
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="glass-card rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-display font-semibold">4. Projects</h2>
              <button
                type="button"
                onClick={() =>
                  setData({
                    ...data,
                    projects: [...data.projects, { title: '', tech: '', description: '', link: '' }],
                  })
                }
                className="btn-secondary py-1 px-2.5 text-xs"
              >
                <Plus className="h-3.5 w-3.5" /> Add
              </button>
            </div>
            {data.projects.map((p, idx) => (
              <div key={idx} className="p-3 rounded-xl bg-[#0B0B0B] border border-[#242424] space-y-2">
                <div className="grid grid-cols-2 gap-2">
                  <input
                    value={p.title}
                    onChange={(e) => {
                      const next = [...data.projects];
                      next[idx] = { ...p, title: e.target.value };
                      setData({ ...data, projects: next });
                    }}
                    placeholder="Project Title"
                    className="input-field py-1.5 text-xs"
                  />
                  <input
                    value={p.tech}
                    onChange={(e) => {
                      const next = [...data.projects];
                      next[idx] = { ...p, tech: e.target.value };
                      setData({ ...data, projects: next });
                    }}
                    placeholder="React, Postgres"
                    className="input-field py-1.5 text-xs"
                  />
                </div>
                <div className="flex gap-2">
                  <textarea
                    rows={2}
                    value={p.description}
                    onChange={(e) => {
                      const next = [...data.projects];
                      next[idx] = { ...p, description: e.target.value };
                      setData({ ...data, projects: next });
                    }}
                    placeholder="Impact & key engineering highlights..."
                    className="input-field py-1.5 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => setData({ ...data, projects: data.projects.filter((_, i) => i !== idx) })}
                    className="text-[#FF1744] px-2"
                  >
                    ×
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="glass-card rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-display font-semibold">5. Internships, Experience, Certs & Achievements</h2>
              <button
                type="button"
                onClick={() =>
                  setData({
                    ...data,
                    internships: [...data.internships, { company: '', role: '', period: '', summary: '' }],
                  })
                }
                className="btn-secondary py-1 px-2.5 text-xs"
              >
                <Plus className="h-3.5 w-3.5" /> Add Experience
              </button>
            </div>
            {data.internships.map((exp, idx) => (
              <div key={idx} className="p-3 rounded-xl bg-[#0B0B0B] border border-[#242424] space-y-2">
                <div className="grid grid-cols-3 gap-2">
                  <input
                    value={exp.company}
                    onChange={(e) => {
                      const next = [...data.internships];
                      next[idx] = { ...exp, company: e.target.value };
                      setData({ ...data, internships: next });
                    }}
                    placeholder="Company"
                    className="input-field py-1.5 text-xs"
                  />
                  <input
                    value={exp.role}
                    onChange={(e) => {
                      const next = [...data.internships];
                      next[idx] = { ...exp, role: e.target.value };
                      setData({ ...data, internships: next });
                    }}
                    placeholder="Role"
                    className="input-field py-1.5 text-xs"
                  />
                  <input
                    value={exp.period}
                    onChange={(e) => {
                      const next = [...data.internships];
                      next[idx] = { ...exp, period: e.target.value };
                      setData({ ...data, internships: next });
                    }}
                    placeholder="May–Jul 2026"
                    className="input-field py-1.5 text-xs"
                  />
                </div>
                <div className="flex gap-2">
                  <input
                    value={exp.summary}
                    onChange={(e) => {
                      const next = [...data.internships];
                      next[idx] = { ...exp, summary: e.target.value };
                      setData({ ...data, internships: next });
                    }}
                    placeholder="Deliverables & outcomes"
                    className="input-field py-1.5 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => setData({ ...data, internships: data.internships.filter((_, i) => i !== idx) })}
                    className="text-[#FF1744] px-2"
                  >
                    ×
                  </button>
                </div>
              </div>
            ))}

            <div className="flex gap-2">
              <input
                value={achInput}
                onChange={(e) => setAchInput(e.target.value)}
                placeholder="Add achievement (e.g. Smart India Hackathon Finalist)"
                className="input-field py-1.5 text-xs"
              />
              <button
                type="button"
                onClick={() => {
                  if (!achInput.trim()) return;
                  setData({ ...data, achievements: [...data.achievements, achInput.trim()] });
                  setAchInput('');
                }}
                className="btn-secondary py-1.5 px-3 text-xs shrink-0"
              >
                Add
              </button>
            </div>
            <div className="space-y-1">
              {data.achievements.map((a, idx) => (
                <div key={idx} className="flex items-center justify-between text-xs text-[#A0A0A0] px-2">
                  <span>• {a}</span>
                  <button
                    type="button"
                    onClick={() => setData({ ...data, achievements: data.achievements.filter((_, i) => i !== idx) })}
                    className="text-[#FF1744]"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Live Preview */}
        <div className="xl:col-span-6 sticky top-20">
          <div className="rounded-2xl border border-[#242424] bg-white text-slate-900 p-7 shadow-glass min-h-[720px] space-y-5">
            {/* Template-aware Header */}
            <div
              className={`pb-4 border-b-2 ${
                templateKey === 'cyber-minimal'
                  ? 'border-emerald-500'
                  : templateKey === 'executive-dark'
                  ? 'border-slate-800 bg-slate-900 text-white -m-7 mb-4 p-7 rounded-t-2xl'
                  : templateKey === 'modern-split'
                  ? 'border-blue-600'
                  : 'border-rose-600'
              }`}
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-2xl font-bold tracking-tight">
                    {data.fullName || 'Your Name'}
                  </h2>
                  <p
                    className={`text-sm font-medium mt-0.5 ${
                      templateKey === 'executive-dark'
                        ? 'text-emerald-400'
                        : templateKey === 'modern-split'
                        ? 'text-blue-600'
                        : templateKey === 'technical-grid'
                        ? 'text-rose-600'
                        : 'text-emerald-700'
                    }`}
                  >
                    {data.headline}
                  </p>
                </div>
                <StatusBadge tone="neutral">{templateKey}</StatusBadge>
              </div>
              <p
                className={`text-[11px] mt-2 flex flex-wrap gap-x-3 gap-y-1 ${
                  templateKey === 'executive-dark' ? 'text-slate-300' : 'text-slate-600'
                }`}
              >
                {[data.email, data.phone, data.location, data.githubUrl, data.linkedinUrl]
                  .filter(Boolean)
                  .join(' • ')}
              </p>
            </div>

            <div className={templateKey === 'modern-split' ? 'grid grid-cols-12 gap-5' : 'space-y-4'}>
              <div className={templateKey === 'modern-split' ? 'col-span-4 space-y-4 border-r border-slate-200 pr-4' : 'space-y-4'}>
                {data.technicalSkills.length > 0 && (
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                      Technical Skills
                    </h3>
                    <div className="flex flex-wrap gap-1.5">
                      {data.technicalSkills.map((s, i) => (
                        <span
                          key={i}
                          className="px-2 py-0.5 rounded bg-slate-100 text-slate-800 text-[11px] font-medium"
                        >
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {data.education.length > 0 && (
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                      Education
                    </h3>
                    <div className="space-y-1.5">
                      {data.education.map((ed, i) => (
                        <div key={i} className="text-xs">
                          <p className="font-semibold text-slate-900">{ed.degree}</p>
                          <p className="text-slate-600">
                            {ed.institution} {ed.period ? `(${ed.period})` : ''} {ed.grade ? `• ${ed.grade}` : ''}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {data.languages.length > 0 && (
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                      Languages
                    </h3>
                    <p className="text-xs text-slate-700">{data.languages.join(', ')}</p>
                  </div>
                )}
              </div>

              <div className={templateKey === 'modern-split' ? 'col-span-8 space-y-4' : 'space-y-4'}>
                {data.summary && (
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                      Professional Summary
                    </h3>
                    <p className="text-xs text-slate-700 leading-relaxed">{data.summary}</p>
                  </div>
                )}

                {data.projects.length > 0 && (
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                      Projects
                    </h3>
                    <div className={templateKey === 'technical-grid' ? 'grid grid-cols-2 gap-2.5' : 'space-y-2'}>
                      {data.projects.map((p, i) => (
                        <div key={i} className="text-xs">
                          <p className="font-semibold text-slate-900">
                            {p.title} {p.tech ? <span className="text-slate-500 font-normal">[{p.tech}]</span> : null}
                          </p>
                          <p className="text-slate-700">{p.description}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {data.internships.length > 0 && (
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                      Internships & Experience
                    </h3>
                    <div className="space-y-2">
                      {data.internships.map((exp, i) => (
                        <div key={i} className="text-xs">
                          <p className="font-semibold text-slate-900">
                            {exp.role} — {exp.company}{' '}
                            <span className="text-slate-500 font-normal">({exp.period})</span>
                          </p>
                          {exp.summary && <p className="text-slate-700">{exp.summary}</p>}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {data.achievements.length > 0 && (
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                      Achievements
                    </h3>
                    <ul className="text-xs text-slate-700 space-y-0.5">
                      {data.achievements.map((a, i) => (
                        <li key={i} className="flex items-start gap-1.5">
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0 mt-0.5" />
                          <span>{a}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
