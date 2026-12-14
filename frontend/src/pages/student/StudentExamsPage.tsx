import { useCallback, useEffect, useState } from 'react';
import Editor from '@monaco-editor/react';
import { Award, CheckCircle2, Clock, Play, Send } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { EmptyState, PageHeader, SkeletonCard, StatusBadge } from '@/components/ui';
import type { ExamAttemptRow, ExamQuestionRow, ExamRow } from '@/types/database';

export function StudentExamsPage() {
  const { user } = useAuth();
  const [exams, setExams] = useState<ExamRow[]>([]);
  const [attempts, setAttempts] = useState<Record<string, ExamAttemptRow>>({});
  const [loading, setLoading] = useState(true);

  // Active exam runner state
  const [runningExam, setRunningExam] = useState<ExamRow | null>(null);
  const [activeAttempt, setActiveAttempt] = useState<ExamAttemptRow | null>(null);
  const [questions, setQuestions] = useState<ExamQuestionRow[]>([]);
  const [answers, setAnswers] = useState<Record<string, { selected_option?: string; submitted_code?: string }>>({});
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadExams = useCallback(async () => {
    if (!user?.id) return;
    setLoading(true);
    const [exRes, attRes] = await Promise.all([
      supabase.from('exams').select('*, subjects(code, name)').order('starts_at', { ascending: true }),
      supabase.from('exam_attempts').select('*').eq('student_id', user.id),
    ]);
    setExams((exRes.data as unknown as ExamRow[]) || []);
    const map: Record<string, ExamAttemptRow> = {};
    ((attRes.data as ExamAttemptRow[]) || []).forEach((a) => {
      map[a.exam_id] = a;
    });
    setAttempts(map);
    setLoading(false);
  }, [user?.id]);

  useEffect(() => {
    void loadExams();
  }, [loadExams]);

  const submitExam = useCallback(
    async (isAuto: boolean) => {
      if (!activeAttempt || submitting) return;
      setSubmitting(true);
      const { data, error } = await supabase.rpc('submit_exam_attempt', {
        p_attempt_id: activeAttempt.id,
        p_is_auto: isAuto,
      });
      if (!error && data) {
        setFeedback(
          isAuto
            ? 'Time expired — your exam was automatically submitted and scored on the server.'
            : 'Exam submitted and scored on the server.'
        );
      }
      setRunningExam(null);
      setActiveAttempt(null);
      setSubmitting(false);
      await loadExams();
    },
    [activeAttempt, submitting, loadExams]
  );

  // Live countdown timer + auto-submit on timeout
  useEffect(() => {
    if (!runningExam || !activeAttempt || activeAttempt.status !== 'in_progress') return;
    const endByDuration =
      new Date(activeAttempt.started_at).getTime() + runningExam.duration_minutes * 60 * 1000;
    const endByWindow = new Date(runningExam.ends_at).getTime();
    const hardDeadline = Math.min(endByDuration, endByWindow);

    const tick = () => {
      const rem = Math.max(0, Math.floor((hardDeadline - Date.now()) / 1000));
      setSecondsLeft(rem);
      if (rem <= 0) {
        void submitExam(true);
      }
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [runningExam, activeAttempt, submitExam]);

  const startOrResumeExam = async (exam: ExamRow) => {
    if (!user?.id) return;
    setFeedback(null);
    let attempt = attempts[exam.id];

    if (!attempt) {
      const { data: inserted, error } = await supabase
        .from('exam_attempts')
        .insert({
          exam_id: exam.id,
          student_id: user.id,
          status: 'in_progress',
          max_score: exam.total_marks,
        })
        .select()
        .single();
      if (error) {
        setFeedback(error.message);
        return;
      }
      attempt = inserted as ExamAttemptRow;
    }

    const { data: qData } = await supabase.rpc('get_exam_questions_for_student', {
      p_exam_id: exam.id,
    });
    const { data: existingAns } = await supabase
      .from('exam_answers')
      .select('*')
      .eq('attempt_id', attempt.id);

    const ansMap: Record<string, { selected_option?: string; submitted_code?: string }> = {};
    (existingAns || []).forEach((a) => {
      ansMap[a.question_id] = {
        selected_option: a.selected_option || undefined,
        submitted_code: a.submitted_code || undefined,
      };
    });

    setQuestions((qData as ExamQuestionRow[]) || []);
    setAnswers(ansMap);
    setActiveAttempt(attempt);
    setRunningExam(exam);
  };

  const saveAnswer = async (
    questionId: string,
    payload: { selected_option?: string; submitted_code?: string }
  ) => {
    if (!activeAttempt) return;
    setAnswers((prev) => ({ ...prev, [questionId]: payload }));
    await supabase.from('exam_answers').upsert(
      {
        attempt_id: activeAttempt.id,
        question_id: questionId,
        selected_option: payload.selected_option ?? null,
        submitted_code: payload.submitted_code ?? null,
        language: payload.submitted_code ? 'python' : null,
      },
      { onConflict: 'attempt_id,question_id' }
    );
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  if (runningExam && activeAttempt) {
    return (
      <div className="space-y-6 animate-fade-in-up">
        <div className="sticky top-16 z-20 glass-card glow-border-red rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-lg font-display font-bold">{runningExam.title}</h1>
            <p className="text-xs text-[#A0A0A0]">
              {runningExam.subjects?.code} • {questions.length} Questions • Auto-submits at 00:00
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="px-3.5 py-2 rounded-xl bg-[#FF1744]/15 border border-[#FF1744]/50 font-mono text-sm font-bold text-[#FF1744] flex items-center gap-2">
              <Clock className="h-4 w-4" /> {formatTimer(secondsLeft)}
            </div>
            <button
              type="button"
              disabled={submitting}
              onClick={() => void submitExam(false)}
              className="btn-primary"
            >
              <Send className="h-4 w-4" /> {submitting ? 'Submitting...' : 'Submit Exam'}
            </button>
          </div>
        </div>

        <div className="space-y-4">
          {questions.map((q, idx) => (
            <div key={q.id} className="glass-card rounded-2xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <StatusBadge tone="green">
                  Question {idx + 1} • {q.question_type.toUpperCase()}
                </StatusBadge>
                <span className="text-xs font-mono text-[#A0A0A0]">{q.marks} marks</span>
              </div>
              <p className="text-sm font-medium">{q.prompt}</p>

              {q.question_type === 'mcq' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {(q.options || []).map((opt) => {
                    const chosen = answers[q.id]?.selected_option === opt;
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => void saveAnswer(q.id, { selected_option: opt })}
                        className={`p-3 rounded-xl border text-left text-xs transition ${
                          chosen
                            ? 'bg-[#39FF88]/15 border-[#39FF88] text-white'
                            : 'bg-[#0B0B0B] border-[#242424] text-[#A0A0A0] hover:text-white'
                        }`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="h-56 rounded-xl overflow-hidden border border-[#242424]">
                  <Editor
                    height="100%"
                    theme="vs-dark"
                    language="python"
                    value={answers[q.id]?.submitted_code || '# Write your answer here\n'}
                    onChange={(val) => void saveAnswer(q.id, { submitted_code: val ?? '' })}
                    options={{ minimap: { enabled: false }, fontSize: 13 }}
                  />
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in-up">
      <PageHeader
        tag="ONLINE ASSESSMENTS"
        title="Exams & Quizzes"
        description="Timed section assessments with automatic submission and server-side scoring."
      />

      {feedback && (
        <div className="rounded-xl p-3 bg-[#39FF88]/10 border border-[#39FF88]/40 text-xs text-[#39FF88]">
          {feedback}
        </div>
      )}

      {loading ? (
        <SkeletonCard rows={4} />
      ) : exams.length === 0 ? (
        <EmptyState
          icon={Award}
          title="No upcoming exams"
          description="Published exams for your semester and section will appear here."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {exams.map((exam) => {
            const att = attempts[exam.id];
            const now = Date.now();
            const isOpen =
              now >= new Date(exam.starts_at).getTime() && now <= new Date(exam.ends_at).getTime();

            return (
              <div key={exam.id} className="glass-card rounded-2xl p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <StatusBadge tone="green">{exam.subjects?.code} — {exam.subjects?.name}</StatusBadge>
                  {att ? (
                    <StatusBadge tone="green">
                      <CheckCircle2 className="h-3 w-3" /> {att.status}
                    </StatusBadge>
                  ) : (
                    <StatusBadge tone={isOpen ? 'green' : 'amber'}>
                      {isOpen ? 'Open Now' : 'Scheduled'}
                    </StatusBadge>
                  )}
                </div>

                <h3 className="text-base font-display font-bold">{exam.title}</h3>
                {exam.description && <p className="text-xs text-[#A0A0A0]">{exam.description}</p>}
                <p className="text-xs font-mono text-[#A0A0A0]">
                  Duration: {exam.duration_minutes} mins • Total: {exam.total_marks} marks
                </p>

                <div className="pt-2 border-t border-[#242424] flex items-center justify-between">
                  {att && att.status !== 'in_progress' ? (
                    exam.results_published ? (
                      <span className="text-xs font-mono text-[#39FF88]">
                        Score: {att.total_score} / {att.max_score}
                      </span>
                    ) : (
                      <span className="text-xs text-[#A0A0A0]">Results awaiting faculty release</span>
                    )
                  ) : (
                    <span className="text-[11px] text-[#A0A0A0]">
                      Ends {new Date(exam.ends_at).toLocaleString()}
                    </span>
                  )}

                  {(!att || att.status === 'in_progress') && isOpen && (
                    <button
                      type="button"
                      onClick={() => void startOrResumeExam(exam)}
                      className="btn-primary py-1.5 px-3 text-xs"
                    >
                      <Play className="h-3.5 w-3.5" /> {att ? 'Resume Exam' : 'Start Exam'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
