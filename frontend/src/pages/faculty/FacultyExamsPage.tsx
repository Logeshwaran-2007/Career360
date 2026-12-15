import { useCallback, useEffect, useState } from 'react';
import { Award, ClipboardCheck, Eye, EyeOff, Plus, Trash2 } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { fetchAcademicCatalog } from '@/services/academics';
import { EmptyState, Modal, PageHeader, SkeletonCard, StatusBadge } from '@/components/ui';
import type { ExamQuestionRow, ExamRow, Section, Subject } from '@/types/database';

export function FacultyExamsPage() {
  const { user } = useAuth();
  const [exams, setExams] = useState<ExamRow[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [sections, setSections] = useState<Section[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Create Exam modal
  const [examModalOpen, setExamModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [sectionId, setSectionId] = useState('');
  const [allSections, setAllSections] = useState(false);
  const [durationMinutes, setDurationMinutes] = useState(30);
  const [totalMarks, setTotalMarks] = useState(20);
  const [startsAt, setStartsAt] = useState('');
  const [endsAt, setEndsAt] = useState('');
  const [saving, setSaving] = useState(false);

  // Question Builder modal
  const [activeExam, setActiveExam] = useState<ExamRow | null>(null);
  const [questions, setQuestions] = useState<ExamQuestionRow[]>([]);
  const [qType, setQType] = useState<'mcq' | 'coding'>('mcq');
  const [qPrompt, setQPrompt] = useState('');
  const [optA, setOptA] = useState('');
  const [optB, setOptB] = useState('');
  const [optC, setOptC] = useState('');
  const [optD, setOptD] = useState('');
  const [correctOpt, setCorrectOpt] = useState('');
  const [qMarks, setQMarks] = useState(5);

  const loadAll = useCallback(async () => {
    if (!user?.id) return;
    setLoading(true);
    const [cat, exRes] = await Promise.all([
      fetchAcademicCatalog(),
      supabase
        .from('exams')
        .select('*, subjects(code, name), sections(name)')
        .eq('faculty_id', user.id)
        .order('created_at', { ascending: false }),
    ]);
    setSubjects(cat.subjects);
    setSections(cat.sections);
    if (!subjectId && cat.subjects[0]) setSubjectId(cat.subjects[0].id);
    setExams((exRes.data as unknown as ExamRow[]) || []);
    setLoading(false);
  }, [user?.id, subjectId]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const loadQuestions = async (examId: string) => {
    const { data } = await supabase
      .from('exam_questions')
      .select('*')
      .eq('exam_id', examId)
      .order('order_index');
    setQuestions((data as ExamQuestionRow[]) || []);
  };

  const handleCreateExam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.id) return;
    setFeedback(null);
    if (new Date(endsAt) <= new Date(startsAt)) {
      setFeedback({ type: 'err', text: 'End time must be after start time.' });
      return;
    }
    setSaving(true);
    const { error } = await supabase.from('exams').insert({
      faculty_id: user.id,
      subject_id: subjectId,
      section_id: allSections ? null : sectionId,
      all_sections: allSections,
      title: title.trim(),
      description: description.trim() || null,
      duration_minutes: durationMinutes,
      total_marks: totalMarks,
      starts_at: new Date(startsAt).toISOString(),
      ends_at: new Date(endsAt).toISOString(),
      is_published: false,
      results_published: false,
    });
    setSaving(false);
    if (error) {
      setFeedback({ type: 'err', text: error.message });
    } else {
      setFeedback({ type: 'ok', text: 'Exam created. Add questions and publish when ready.' });
      setExamModalOpen(false);
      setTitle('');
      setDescription('');
      await loadAll();
    }
  };

  const handleAddQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeExam || !qPrompt.trim()) return;
    const opts = qType === 'mcq' ? [optA, optB, optC, optD].map((o) => o.trim()).filter(Boolean) : [];
    if (qType === 'mcq' && (opts.length < 2 || !correctOpt)) {
      setFeedback({ type: 'err', text: 'Provide at least 2 options and select the correct answer.' });
      return;
    }

    const { error } = await supabase.from('exam_questions').insert({
      exam_id: activeExam.id,
      question_type: qType,
      prompt: qPrompt.trim(),
      options: opts,
      correct_option: qType === 'mcq' ? correctOpt : null,
      marks: qMarks,
      order_index: questions.length,
    });
    if (error) {
      setFeedback({ type: 'err', text: error.message });
    } else {
      setQPrompt('');
      setOptA('');
      setOptB('');
      setOptC('');
      setOptD('');
      setCorrectOpt('');
      await loadQuestions(activeExam.id);
    }
  };

  const togglePublish = async (exam: ExamRow) => {
    await supabase.from('exams').update({ is_published: !exam.is_published }).eq('id', exam.id);
    await loadAll();
  };

  const selectedSub = subjects.find((s) => s.id === subjectId);
  const matchingSections = selectedSub
    ? sections.filter((sec) => sec.semester_id === selectedSub.semester_id)
    : sections;

  return (
    <div className="space-y-6 animate-fade-in-up">
      <PageHeader
        tag="FACULTY ASSESSMENTS"
        accent="blue"
        title="Exam Creation & Question Builder"
        description="Build timed MCQ & coding exams, schedule windows, and publish to sections."
        actions={
          <button type="button" onClick={() => setExamModalOpen(true)} className="btn-faculty">
            <Plus className="h-4 w-4" /> Create Exam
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

      {loading ? (
        <SkeletonCard rows={4} />
      ) : exams.length === 0 ? (
        <EmptyState
          icon={ClipboardCheck}
          title="No exams created yet"
          description="Create an online assessment with MCQs and coding questions."
          action={
            <button type="button" onClick={() => setExamModalOpen(true)} className="btn-primary">
              <Plus className="h-4 w-4" /> Create First Exam
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {exams.map((exam) => (
            <div key={exam.id} className="glass-card rounded-2xl p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  <StatusBadge tone="green">
                    {exam.subjects?.code} — {exam.subjects?.name}
                  </StatusBadge>
                  <StatusBadge tone={exam.is_published ? 'green' : 'amber'}>
                    {exam.is_published ? 'Published' : 'Draft'}
                  </StatusBadge>
                </div>
                <StatusBadge tone="neutral">
                  {exam.duration_minutes}m • {exam.total_marks} marks
                </StatusBadge>
              </div>
              <h3 className="text-base font-display font-semibold">{exam.title}</h3>
              <p className="text-xs text-[#A0A0A0]">
                Window: {new Date(exam.starts_at).toLocaleString()} →{' '}
                {new Date(exam.ends_at).toLocaleString()}
              </p>
              <div className="flex flex-wrap justify-end gap-2 pt-2 border-t border-[#242424]">
                <button
                  type="button"
                  onClick={() => {
                    setActiveExam(exam);
                    void loadQuestions(exam.id);
                  }}
                  className="btn-secondary py-1.5 px-3 text-xs"
                >
                  <Award className="h-3.5 w-3.5" /> Questions
                </button>
                <button
                  type="button"
                  onClick={() => void togglePublish(exam)}
                  className="btn-secondary py-1.5 px-3 text-xs"
                >
                  {exam.is_published ? (
                    <>
                      <EyeOff className="h-3.5 w-3.5" /> Unpublish
                    </>
                  ) : (
                    <>
                      <Eye className="h-3.5 w-3.5" /> Publish
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await supabase.from('exams').delete().eq('id', exam.id);
                    await loadAll();
                  }}
                  className="btn-danger py-1.5 px-2.5 text-xs"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create Exam Modal */}
      <Modal open={examModalOpen} onClose={() => setExamModalOpen(false)} title="Create Online Exam" maxWidthClass="max-w-xl">
        <form onSubmit={handleCreateExam} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <select value={subjectId} onChange={(e) => setSubjectId(e.target.value)} className="input-field" required>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.code} — {s.name}
                </option>
              ))}
            </select>
            <select
              value={sectionId}
              onChange={(e) => setSectionId(e.target.value)}
              disabled={allSections}
              className="input-field"
            >
              <option value="">{allSections ? 'All Sections' : 'Select section'}</option>
              {matchingSections.map((sec) => (
                <option key={sec.id} value={sec.id}>
                  Section {sec.name}
                </option>
              ))}
            </select>
          </div>
          <label className="inline-flex items-center gap-2 text-xs text-white">
            <input
              type="checkbox"
              checked={allSections}
              onChange={(e) => setAllSections(e.target.checked)}
              className="accent-[#39FF88]"
            />
            Available to All Sections
          </label>
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Exam Title (e.g. Mid-Term CS501)" className="input-field" required />
          <textarea rows={2} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Exam instructions..." className="input-field" />
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs text-[#A0A0A0]">Duration (minutes)</label>
              <input type="number" min={1} value={durationMinutes} onChange={(e) => setDurationMinutes(Number(e.target.value))} className="input-field" required />
            </div>
            <div className="space-y-1">
              <label className="text-xs text-[#A0A0A0]">Total Marks</label>
              <input type="number" min={1} value={totalMarks} onChange={(e) => setTotalMarks(Number(e.target.value))} className="input-field" required />
            </div>
            <div className="space-y-1">
              <label className="text-xs text-[#A0A0A0]">Starts At</label>
              <input type="datetime-local" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} className="input-field" required />
            </div>
            <div className="space-y-1">
              <label className="text-xs text-[#A0A0A0]">Ends At</label>
              <input type="datetime-local" value={endsAt} onChange={(e) => setEndsAt(e.target.value)} className="input-field" required />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setExamModalOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Creating...' : 'Create Exam'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Question Builder Modal */}
      <Modal
        open={Boolean(activeExam)}
        onClose={() => setActiveExam(null)}
        title={`Questions — ${activeExam?.title || ''}`}
        maxWidthClass="max-w-3xl"
      >
        <div className="space-y-5">
          <div className="space-y-2 max-h-60 overflow-y-auto">
            {questions.map((q, idx) => (
              <div key={q.id} className="p-3 rounded-xl bg-[#0B0B0B] border border-[#242424] flex justify-between gap-3 text-xs">
                <div>
                  <span className="font-mono text-[#39FF88]">
                    Q{idx + 1} [{q.question_type.toUpperCase()} • {q.marks}m]
                  </span>
                  <p className="text-white mt-0.5">{q.prompt}</p>
                  {q.correct_option && (
                    <p className="text-[#39FF88] mt-0.5">Answer: {q.correct_option}</p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await supabase.from('exam_questions').delete().eq('id', q.id);
                    if (activeExam) await loadQuestions(activeExam.id);
                  }}
                  className="text-[#FF1744] shrink-0"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>

          <form onSubmit={handleAddQuestion} className="p-4 rounded-xl bg-[#0B0B0B] border border-[#242424] space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <select value={qType} onChange={(e) => setQType(e.target.value as 'mcq' | 'coding')} className="input-field">
                <option value="mcq">Multiple Choice (MCQ)</option>
                <option value="coding">Coding Question</option>
              </select>
              <input type="number" min={1} value={qMarks} onChange={(e) => setQMarks(Number(e.target.value))} placeholder="Marks" className="input-field" required />
            </div>
            <textarea rows={2} value={qPrompt} onChange={(e) => setQPrompt(e.target.value)} placeholder="Question prompt..." className="input-field" required />
            {qType === 'mcq' && (
              <div className="grid grid-cols-2 gap-2">
                <input value={optA} onChange={(e) => setOptA(e.target.value)} placeholder="Option A" className="input-field text-xs" required />
                <input value={optB} onChange={(e) => setOptB(e.target.value)} placeholder="Option B" className="input-field text-xs" required />
                <input value={optC} onChange={(e) => setOptC(e.target.value)} placeholder="Option C" className="input-field text-xs" />
                <input value={optD} onChange={(e) => setOptD(e.target.value)} placeholder="Option D" className="input-field text-xs" />
                <select value={correctOpt} onChange={(e) => setCorrectOpt(e.target.value)} className="input-field col-span-2 text-xs" required>
                  <option value="">Select exact correct option</option>
                  {[optA, optB, optC, optD].filter(Boolean).map((o, i) => (
                    <option key={i} value={o}>
                      {o}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <button type="submit" className="btn-primary text-xs">
              <Plus className="h-3.5 w-3.5" /> Add Question
            </button>
          </form>
        </div>
      </Modal>
    </div>
  );
}
