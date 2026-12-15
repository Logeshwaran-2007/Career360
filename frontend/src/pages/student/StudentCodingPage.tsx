import { useCallback, useEffect, useMemo, useState } from 'react';
import Editor from '@monaco-editor/react';
import {
  AlertTriangle,
  CheckCircle2,
  Code2,
  Database,
  Flame,
  Lightbulb,
  Play,
  RotateCcw,
  Send,
  Target,
  Terminal,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import {
  ALL_CODING_LANGUAGES,
  getStarterTemplate,
  LANGUAGE_LABELS,
  MONACO_LANG_MAP,
} from '@/lib/codingLanguages';
import { EmptyState, FilterBar, PageHeader, SkeletonCard, StatCard, StatusBadge } from '@/components/ui';
import type {
  CodingCategory,
  CodingProblemRow,
  CodingSubmissionRow,
} from '@/types/database';

const CATEGORIES: CodingCategory[] = ['DSA', 'OOPS', 'DBMS', 'OS', 'CN', 'Languages'];

interface ExecResult {
  status: string;
  executionMode: 'judge0' | 'sql_sandbox' | 'demo';
  demoBanner?: string | null;
  passedCases: number;
  totalCases: number;
  runtimeMs: number;
  stdout: string;
  stderr: string;
  results: Array<{ input: string; expected: string; actual: string; passed: boolean }>;
}

export function StudentCodingPage() {
  const { user } = useAuth();
  const [problems, setProblems] = useState<CodingProblemRow[]>([]);
  const [submissions, setSubmissions] = useState<CodingSubmissionRow[]>([]);
  const [streak, setStreak] = useState(0);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [difficultyFilter, setDifficultyFilter] = useState('');
  const [topicFilter, setTopicFilter] = useState('');

  const [activeProblem, setActiveProblem] = useState<CodingProblemRow | null>(null);
  const [language, setLanguage] = useState('python');
  const [code, setCode] = useState('');
  const [customStdin, setCustomStdin] = useState('');
  const [showHint, setShowHint] = useState(false);
  const [bottomTab, setBottomTab] = useState<'cases' | 'history'>('cases');
  const [running, setRunning] = useState(false);
  const [execResult, setExecResult] = useState<ExecResult | null>(null);

  const loadData = useCallback(async () => {
    if (!user?.id) return;
    setLoading(true);
    const [probRes, subRes, lbRes] = await Promise.all([
      supabase.from('coding_problems').select('*').eq('is_published', true).order('subject_category').order('difficulty'),
      supabase.from('coding_submissions').select('*').eq('user_id', user.id).order('created_at', { ascending: false }),
      supabase.from('leaderboards').select('current_streak').eq('user_id', user.id).maybeSingle(),
    ]);
    const list = (probRes.data as CodingProblemRow[]) || [];
    setProblems(list);
    setSubmissions((subRes.data as CodingSubmissionRow[]) || []);
    setStreak(lbRes.data?.current_streak ?? 0);

    if (list.length > 0) {
      const first = list[0];
      setActiveProblem((prev) => {
        if (prev) return prev;
        const firstLang = first.is_sql ? 'sql' : first.supported_languages[0] || 'python';
        setLanguage(firstLang);
        setCode(getStarterTemplate(firstLang, first.title, first.starter_code));
        return first;
      });
    }
    setLoading(false);
  }, [user?.id]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const availableLanguages = useMemo(() => {
    if (!activeProblem) return [...ALL_CODING_LANGUAGES];
    if (activeProblem.is_sql) return ['sql'];
    return Array.from(new Set([...(activeProblem.supported_languages || []), ...ALL_CODING_LANGUAGES]));
  }, [activeProblem]);

  const selectProblem = (p: CodingProblemRow) => {
    setActiveProblem(p);
    const lang = p.is_sql ? 'sql' : p.supported_languages[0] || 'python';
    setLanguage(lang);
    setCode(
      p.is_sql
        ? p.starter_code['sql'] || 'SELECT * FROM employees LIMIT 10;'
        : getStarterTemplate(lang, p.title, p.starter_code)
    );
    setCustomStdin('');
    setShowHint(false);
    setExecResult(null);
  };

  const handleLanguageChange = (nextLang: string) => {
    setLanguage(nextLang);
    if (activeProblem) {
      setCode(getStarterTemplate(nextLang, activeProblem.title, activeProblem.starter_code));
    }
  };

  const resetStarterCode = () => {
    if (!activeProblem) return;
    setCode(
      activeProblem.is_sql
        ? activeProblem.starter_code['sql'] || 'SELECT * FROM employees LIMIT 10;'
        : getStarterTemplate(language, activeProblem.title, activeProblem.starter_code)
    );
  };

  const runOrSubmit = async (mode: 'run' | 'submit', freeRun = false) => {
    if (!activeProblem) return;
    setRunning(true);
    setBottomTab('cases');
    const { data, error } = await supabase.functions.invoke<ExecResult>('execute-code', {
      body: {
        problemId: activeProblem.id,
        language,
        sourceCode: code,
        mode,
        freeRun,
        customStdin: mode === 'run' && (freeRun || customStdin.trim()) ? customStdin : undefined,
      },
    });

    if (error) {
      let detail = error.message;
      const errCtx = (error as { context?: Response }).context;
      if (errCtx) {
        try {
          const text = await errCtx.text();
          if (text) detail = `${detail} (${errCtx.status}: ${text.slice(0, 220)})`;
        } catch {
          // keep error.message
        }
      }
      setExecResult({
        status: 'Runtime Error',
        executionMode: activeProblem.is_sql ? 'sql_sandbox' : 'demo',
        passedCases: 0,
        totalCases: 1,
        runtimeMs: 0,
        stdout: '',
        stderr: detail,
        results: [],
      });
    } else if (data) {
      setExecResult(data);
      if (mode === 'submit' && user?.id) {
        const [subRes, lbRes] = await Promise.all([
          supabase
            .from('coding_submissions')
            .select('*')
            .eq('user_id', user.id)
            .order('created_at', { ascending: false }),
          supabase.from('leaderboards').select('current_streak').eq('user_id', user.id).maybeSingle(),
        ]);
        if (subRes.data) setSubmissions(subRes.data as CodingSubmissionRow[]);
        if (lbRes.data) setStreak(lbRes.data.current_streak ?? 0);
      }
    }
    setRunning(false);
  };

  // Coding progress stats computed from real submissions
  const solvedProblemIds = useMemo(() => {
    const ids = new Set<string>();
    submissions.forEach((s) => {
      if (s.status === 'Accepted' || s.status === 'Demo Passed') ids.add(s.problem_id);
    });
    return ids;
  }, [submissions]);

  const solvedProblems = problems.filter((p) => solvedProblemIds.has(p.id));
  const easySolved = solvedProblems.filter((p) => p.difficulty === 'Easy').length;
  const medSolved = solvedProblems.filter((p) => p.difficulty === 'Medium').length;
  const hardSolved = solvedProblems.filter((p) => p.difficulty === 'Hard').length;
  const accuracy =
    submissions.length > 0
      ? Math.round(
          (submissions.filter((s) => s.status === 'Accepted' || s.status === 'Demo Passed').length /
            submissions.length) *
            100
        )
      : 0;

  const topics = Array.from(
    new Set(
      problems
        .filter((p) => !categoryFilter || p.subject_category === categoryFilter)
        .map((p) => p.topic)
    )
  ).sort();

  const filteredProblems = problems.filter((p) => {
    if (categoryFilter && p.subject_category !== categoryFilter) return false;
    if (difficultyFilter && p.difficulty !== difficultyFilter) return false;
    if (topicFilter && p.topic !== topicFilter) return false;
    if (search) {
      const q = search.toLowerCase();
      return (
        p.title.toLowerCase().includes(q) ||
        p.topic.toLowerCase().includes(q) ||
        p.subject_category.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const activeProblemHistory = submissions.filter((s) => s.problem_id === activeProblem?.id);

  if (loading) return <SkeletonCard rows={6} />;

  return (
    <div className="space-y-5 animate-fade-in-up">
      <PageHeader
        tag="CODING ARENA"
        title="Course-Based Coding & SQL Practice"
        description={`${problems.length} curated problems across DSA, OOPS, DBMS (SQL Sandbox), OS, CN & Languages.`}
      />

      {/* Coding Progress Dashboard */}
      <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-6 gap-3">
        <StatCard label="Solved" value={`${solvedProblemIds.size}/${problems.length}`} icon={Code2} tone="green" />
        <StatCard label="Easy" value={easySolved} icon={CheckCircle2} tone="green" />
        <StatCard label="Medium" value={medSolved} icon={Target} tone="neutral" />
        <StatCard label="Hard" value={hardSolved} icon={Target} tone="red" />
        <StatCard label="Accuracy" value={`${accuracy}%`} icon={Terminal} tone="green" />
        <StatCard label="Current Streak" value={`${streak}d`} icon={Flame} tone="red" />
      </div>

      {/* Filter Bar */}
      <FilterBar search={search} onSearchChange={setSearch} placeholder="Search problem title or topic...">
        <select
          value={categoryFilter}
          onChange={(e) => {
            setCategoryFilter(e.target.value);
            setTopicFilter('');
          }}
          className="input-field w-auto min-w-[130px]"
        >
          <option value="">All Subjects</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        <select
          value={difficultyFilter}
          onChange={(e) => setDifficultyFilter(e.target.value)}
          className="input-field w-auto min-w-[120px]"
        >
          <option value="">All Levels</option>
          <option value="Easy">Easy</option>
          <option value="Medium">Medium</option>
          <option value="Hard">Hard</option>
        </select>

        <select
          value={topicFilter}
          onChange={(e) => setTopicFilter(e.target.value)}
          className="input-field w-auto min-w-[140px]"
        >
          <option value="">All Topics</option>
          {topics.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
      </FilterBar>

      {/* Problem Selector Strip */}
      <div className="glass-card rounded-2xl p-3 flex gap-2 overflow-x-auto">
        {filteredProblems.length === 0 ? (
          <span className="text-xs text-[#A0A0A0] px-2">No problems match your filters.</span>
        ) : (
          filteredProblems.map((p) => {
            const solved = solvedProblemIds.has(p.id);
            const active = activeProblem?.id === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => selectProblem(p)}
                className={`shrink-0 px-3 py-2 rounded-xl border text-left text-xs transition flex items-center gap-2 ${
                  active
                    ? 'bg-[#39FF88]/15 border-[#39FF88] text-white'
                    : 'bg-[#0B0B0B] border-[#242424] text-[#A0A0A0] hover:text-white'
                }`}
              >
                {solved && <CheckCircle2 className="h-3.5 w-3.5 text-[#39FF88] shrink-0" />}
                <span className="font-medium max-w-[180px] truncate">{p.title}</span>
                <span
                  className={`text-[10px] font-mono ${
                    p.difficulty === 'Hard'
                      ? 'text-[#FF1744]'
                      : p.difficulty === 'Medium'
                      ? 'text-amber-300'
                      : 'text-[#39FF88]'
                  }`}
                >
                  {p.subject_category}
                </span>
              </button>
            );
          })
        )}
      </div>

      {!activeProblem ? (
        <EmptyState
          icon={Code2}
          title="Select a problem to begin"
          description="Choose a coding or SQL challenge from the bar above."
        />
      ) : (
        <div className="space-y-4">
          {execResult?.demoBanner && (
            <div className="rounded-xl p-3 bg-amber-500/10 border border-amber-500/40 text-xs text-amber-200 flex items-center gap-2.5">
              <AlertTriangle className="h-4 w-4 text-amber-300 shrink-0" />
              <span>{execResult.demoBanner}</span>
            </div>
          )}

          {/* Split-Pane Workspace */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* LEFT PANEL: Statement, Formats, Constraints, Examples, Hints */}
            <div className="lg:col-span-5 glass-card rounded-2xl p-5 space-y-4 max-h-[600px] overflow-y-auto">
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge tone="green">{activeProblem.subject_category}</StatusBadge>
                <StatusBadge tone="neutral">{activeProblem.topic}</StatusBadge>
                <StatusBadge
                  tone={
                    activeProblem.difficulty === 'Hard'
                      ? 'red'
                      : activeProblem.difficulty === 'Medium'
                      ? 'amber'
                      : 'green'
                  }
                >
                  {activeProblem.difficulty}
                </StatusBadge>
              </div>

              <h2 className="text-lg font-display font-bold">{activeProblem.title}</h2>
              <p className="text-xs text-[#A0A0A0] leading-relaxed">{activeProblem.description}</p>

              {activeProblem.input_format && (
                <div className="text-xs space-y-1">
                  <span className="font-mono text-white">Input Format:</span>
                  <p className="text-[#A0A0A0]">{activeProblem.input_format}</p>
                </div>
              )}
              {activeProblem.output_format && (
                <div className="text-xs space-y-1">
                  <span className="font-mono text-white">Output Format:</span>
                  <p className="text-[#A0A0A0]">{activeProblem.output_format}</p>
                </div>
              )}
              {activeProblem.constraints && (
                <div className="text-xs space-y-1">
                  <span className="font-mono text-white">Constraints:</span>
                  <p className="font-mono text-[#39FF88]">{activeProblem.constraints}</p>
                </div>
              )}

              {activeProblem.examples.length > 0 && (
                <div className="space-y-2">
                  <span className="text-xs font-mono text-white">Examples:</span>
                  {activeProblem.examples.map((ex, i) => (
                    <div key={i} className="rounded-xl bg-[#0B0B0B] border border-[#242424] p-3 text-xs font-mono space-y-1">
                      <p className="text-[#A0A0A0]">
                        <span className="text-white">Input:</span> {ex.input}
                      </p>
                      <p className="text-[#39FF88]">
                        <span className="text-white">Output:</span> {ex.output}
                      </p>
                      {ex.explanation && <p className="text-[#A0A0A0] font-sans">{ex.explanation}</p>}
                    </div>
                  ))}
                </div>
              )}

              {activeProblem.is_sql && (
                <div className="rounded-xl bg-[#0B0B0B] border border-[#39FF88]/30 p-3 text-[11px] space-y-1">
                  <div className="flex items-center gap-1.5 font-mono text-[#39FF88]">
                    <Database className="h-3.5 w-3.5" /> ISOLATED SQL_SANDBOX SCHEMA
                  </div>
                  <p className="text-[#A0A0A0]">
                    Tables: <code className="text-white">departments(dept_id, dept_name, location)</code>,{' '}
                    <code className="text-white">employees(emp_id, full_name, dept_id, job_title, salary, hire_date, manager_id)</code>,{' '}
                    <code className="text-white">customers(customer_id, name, city)</code>,{' '}
                    <code className="text-white">orders(order_id, customer_id, amount, order_date, status)</code>.
                  </p>
                </div>
              )}

              {activeProblem.hints.length > 0 && (
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => setShowHint((v) => !v)}
                    className="btn-secondary py-1.5 px-3 text-xs"
                  >
                    <Lightbulb className="h-3.5 w-3.5 text-amber-300" /> {showHint ? 'Hide Hint' : 'Show Hint'}
                  </button>
                  {showHint && (
                    <ul className="mt-2 p-3 rounded-xl bg-[#0B0B0B] border border-[#242424] text-xs text-[#A0A0A0] space-y-1">
                      {activeProblem.hints.map((h, i) => (
                        <li key={i}>• {h}</li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>

            {/* RIGHT PANEL: Monaco Editor + Run/Submit */}
            <div className="lg:col-span-7 glass-card rounded-2xl overflow-hidden flex flex-col">
              <div className="px-4 py-3 bg-[#0B0B0B] border-b border-[#242424] flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <select
                    value={language}
                    onChange={(e) => handleLanguageChange(e.target.value)}
                    disabled={activeProblem.is_sql}
                    className="input-field py-1.5 px-2.5 text-xs w-auto"
                  >
                    {availableLanguages.map((l) => (
                      <option key={l} value={l}>
                        {LANGUAGE_LABELS[l] || l.toUpperCase()}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={resetStarterCode}
                    title="Reset starter code"
                    className="btn-secondary py-1.5 px-2.5 text-xs"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                  </button>
                  <StatusBadge
                    tone={
                      activeProblem.is_sql || execResult?.executionMode === 'judge0'
                        ? 'green'
                        : execResult?.executionMode === 'demo'
                        ? 'amber'
                        : 'neutral'
                    }
                  >
                    {activeProblem.is_sql
                      ? 'SQL Sandbox'
                      : execResult?.executionMode === 'judge0'
                      ? 'Judge0 Live'
                      : execResult?.executionMode === 'demo'
                      ? 'Demo Mode'
                      : 'Judge0 Compiler'}
                  </StatusBadge>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {!activeProblem.is_sql && (
                    <button
                      type="button"
                      disabled={running}
                      onClick={() => void runOrSubmit('run', true)}
                      title="Compile and run your code with Custom Stdin without test-case assertions"
                      className="btn-secondary py-1.5 px-3 text-xs"
                    >
                      <Terminal className="h-3.5 w-3.5" /> Compile &amp; Run
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={running}
                    onClick={() => void runOrSubmit('run', false)}
                    className="btn-secondary py-1.5 px-3 text-xs"
                  >
                    <Play className="h-3.5 w-3.5" /> Run Cases
                  </button>
                  <button
                    type="button"
                    disabled={running}
                    onClick={() => void runOrSubmit('submit', false)}
                    className="btn-primary py-1.5 px-3 text-xs"
                  >
                    <Send className="h-3.5 w-3.5" /> {running ? 'Running...' : 'Submit'}
                  </button>
                </div>
              </div>

              <div className="h-[480px] bg-[#0B0B0B]">
                <Editor
                  height="100%"
                  theme="vs-dark"
                  language={MONACO_LANG_MAP[language] || 'python'}
                  value={code}
                  onChange={(v) => setCode(v ?? '')}
                  options={{
                    minimap: { enabled: false },
                    fontSize: 13,
                    fontFamily: 'JetBrains Mono, monospace',
                    scrollBeyondLastLine: false,
                    automaticLayout: true,
                  }}
                />
              </div>
            </div>
          </div>

          {/* BOTTOM PANEL: Test Cases, Output & Submission History */}
          <div className="glass-card rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-[#242424] pb-3">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setBottomTab('cases')}
                  className={bottomTab === 'cases' ? 'btn-primary py-1.5 px-3 text-xs' : 'btn-secondary py-1.5 px-3 text-xs'}
                >
                  Test Cases & Output
                </button>
                <button
                  type="button"
                  onClick={() => setBottomTab('history')}
                  className={bottomTab === 'history' ? 'btn-primary py-1.5 px-3 text-xs' : 'btn-secondary py-1.5 px-3 text-xs'}
                >
                  Submission History ({activeProblemHistory.length})
                </button>
              </div>
              {execResult && (
                <div className="flex items-center gap-2 text-xs font-mono">
                  <StatusBadge
                    tone={
                      execResult.status === 'Accepted' || execResult.status === 'Demo Passed'
                        ? 'green'
                        : 'red'
                    }
                  >
                    {execResult.status}
                  </StatusBadge>
                  <span className="text-[#A0A0A0]">
                    {execResult.passedCases}/{execResult.totalCases} passed • {execResult.runtimeMs} ms
                  </span>
                </div>
              )}
            </div>

            {bottomTab === 'cases' ? (
              <div className="space-y-3">
                {!activeProblem.is_sql && (
                  <div className="space-y-1">
                    <label className="text-[11px] font-mono text-[#A0A0A0]">
                      Custom Stdin (used by Compile &amp; Run, or overrides Run Cases input — read stdin &amp; print stdout for live compilation)
                    </label>
                    <textarea
                      rows={2}
                      value={customStdin}
                      onChange={(e) => setCustomStdin(e.target.value)}
                      placeholder="Optional stdin input (e.g. 192.168.1.1)..."
                      className="input-field font-mono text-xs"
                    />
                  </div>
                )}
                {!execResult ? (
                  <p className="text-xs text-[#A0A0A0]">
                    Click <strong>Run</strong> to test against sample cases or <strong>Submit</strong> to record your submission.
                  </p>
                ) : (
                <div className="space-y-3">
                  {execResult.stderr && (
                    <pre className="p-3 rounded-xl bg-[#FF1744]/10 border border-[#FF1744]/30 text-xs font-mono text-[#FF1744] overflow-x-auto">
                      {execResult.stderr}
                    </pre>
                  )}
                  {execResult.stdout && (
                    <pre className="p-3 rounded-xl bg-[#0B0B0B] border border-[#242424] text-xs font-mono text-[#39FF88] overflow-x-auto max-h-56">
                      {execResult.stdout}
                    </pre>
                  )}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {execResult.results.map((r, i) => (
                      <div
                        key={i}
                        className={`p-3 rounded-xl border text-xs font-mono space-y-1 ${
                          r.passed
                            ? 'bg-[#39FF88]/5 border-[#39FF88]/30'
                            : 'bg-[#FF1744]/5 border-[#FF1744]/30'
                        }`}
                      >
                        <div className="flex justify-between">
                          <span className="text-white">Case #{i + 1}</span>
                          <span className={r.passed ? 'text-[#39FF88]' : 'text-[#FF1744]'}>
                            {r.passed ? 'PASS' : 'FAIL'}
                          </span>
                        </div>
                        <p className="text-[#A0A0A0]">Expected: {r.expected}</p>
                        <p className="text-white">Actual: {r.actual}</p>
                      </div>
                    ))}
                  </div>
                </div>
                )}
              </div>
            ) : activeProblemHistory.length === 0 ? (
              <p className="text-xs text-[#A0A0A0]">No submissions recorded for this problem yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="text-[#A0A0A0] font-mono border-b border-[#242424]">
                    <tr>
                      <th className="py-2 pr-3">Status</th>
                      <th className="py-2 pr-3">Mode</th>
                      <th className="py-2 pr-3">Language</th>
                      <th className="py-2 pr-3">Cases</th>
                      <th className="py-2 pr-3">Runtime</th>
                      <th className="py-2">Submitted At</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1A1A1A]">
                    {activeProblemHistory.map((s) => (
                      <tr key={s.id}>
                        <td className="py-2 pr-3">
                          <StatusBadge
                            tone={
                              s.status === 'Accepted' || s.status === 'Demo Passed' ? 'green' : 'red'
                            }
                          >
                            {s.status}
                          </StatusBadge>
                        </td>
                        <td className="py-2 pr-3 font-mono text-[#A0A0A0]">{s.execution_mode}</td>
                        <td className="py-2 pr-3 font-mono">{s.language}</td>
                        <td className="py-2 pr-3 font-mono">
                          {s.passed_cases}/{s.total_cases}
                        </td>
                        <td className="py-2 pr-3 font-mono">{s.runtime_ms ?? 0} ms</td>
                        <td className="py-2 text-[#A0A0A0]">
                          {new Date(s.created_at).toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
