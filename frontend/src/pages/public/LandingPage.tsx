import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Briefcase,
  Calendar,
  Code2,
  Lock,
  Puzzle,
  Shield,
  ShieldCheck,
  Sparkles,
  Terminal,
  TrendingUp,
} from 'lucide-react';
import { PublicLayout } from '@/layouts/PublicLayout';
import { StatusBadge } from '@/components/ui';

const ECOSYSTEM_PILLARS = [
  {
    icon: BookOpen,
    title: 'Academic Command',
    desc: 'Section-scoped lecture notes, smart conflict-free timetables, assignments, and audited attendance.',
    tone: 'green' as const,
  },
  {
    icon: Code2,
    title: 'Course Coding & SQL Sandbox',
    desc: 'Practice DSA, OOPS, DBMS SQL, OS & CN with split-pane Monaco workspace and isolated execution.',
    tone: 'green' as const,
  },
  {
    icon: Briefcase,
    title: 'Career & Placement OS',
    desc: '4-template PDF Resume Builder, Kanban Job Tracker, Skill Gap Analyzer, and Placement Readiness.',
    tone: 'red' as const,
  },
  {
    icon: Puzzle,
    title: 'Daily Brain Challenges',
    desc: '8 technical & aptitude puzzle categories with server-scored streaks, badges, and leaderboards.',
    tone: 'red' as const,
  },
];

const REPLACES_TOOLS = [
  'Google Classroom',
  'Moodle LMS',
  'LeetCode',
  'HackerRank',
  'Canva Resume',
  'Job Trackers',
  'College ERP',
  'Timetable Spreadsheets',
];

export function LandingPage() {
  return (
    <PublicLayout>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-16 pb-20 lg:pt-24 lg:pb-28">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#242424] bg-[#101010] px-3.5 py-1.5 text-xs font-mono text-[#39FF88]">
                <Sparkles className="h-3.5 w-3.5" /> NEXT-GEN CAMPUS & CAREER OPERATING SYSTEM
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-display font-bold tracking-tight leading-[1.08]">
                One Unified OS for{' '}
                <span className="text-[#39FF88]">Academics</span>,{' '}
                <span className="text-[#FF1744]">Coding</span> &{' '}
                <span className="text-white">Placements.</span>
              </h1>

              <p className="text-base sm:text-lg text-[#A0A0A0] max-w-2xl leading-relaxed">
                CAREER360 eliminates fragmented portals by uniting coursework, section-verified notes,
                smart conflict-free scheduling, timed assessments, coding labs, daily puzzles, and
                placement readiness inside one role-secured platform.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link to="/register/student" className="btn-primary px-6 py-3">
                  Launch Student Account <ArrowRight className="h-4 w-4" />
                </Link>
                <Link to="/register/faculty" className="btn-secondary px-6 py-3">
                  Request Faculty Access
                </Link>
                <Link to="/login" className="btn-secondary px-5 py-3">
                  Portal Login
                </Link>
                <Link to="/admin/login" className="btn-danger px-5 py-3">
                  <Shield className="h-4 w-4" /> Admin Login
                </Link>
              </div>

              <div className="pt-4 flex flex-wrap items-center gap-2">
                <span className="text-xs font-mono text-[#A0A0A0] mr-1">UNIFIES:</span>
                {REPLACES_TOOLS.map((tool) => (
                  <span
                    key={tool}
                    className="text-[11px] font-mono px-2.5 py-1 rounded-md bg-[#101010] border border-[#242424] text-[#A0A0A0]"
                  >
                    {tool}
                  </span>
                ))}
              </div>
            </div>

            {/* Right Interactive Preview Card */}
            <div className="lg:col-span-5">
              <div className="glass-card glow-border-green rounded-2xl p-6 space-y-5 shadow-glass">
                <div className="flex items-center justify-between border-b border-[#242424] pb-3">
                  <div className="flex items-center gap-2 font-mono text-xs text-[#39FF88]">
                    <Terminal className="h-4 w-4" /> SYSTEM_ARCHITECTURE // LIVE
                  </div>
                  <StatusBadge tone="green">RLS ENFORCED</StatusBadge>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl bg-[#0B0B0B] border border-[#242424] p-3.5 space-y-1">
                    <span className="text-[11px] font-mono text-[#A0A0A0]">DATABASE</span>
                    <p className="text-lg font-display font-bold text-white">36 Tables</p>
                    <p className="text-[11px] text-[#39FF88]">Row-Level Security</p>
                  </div>
                  <div className="rounded-xl bg-[#0B0B0B] border border-[#242424] p-3.5 space-y-1">
                    <span className="text-[11px] font-mono text-[#A0A0A0]">PORTALS</span>
                    <p className="text-lg font-display font-bold text-white">4 Roles</p>
                    <p className="text-[11px] text-[#FF1744]">Server-Verified</p>
                  </div>
                  <div className="rounded-xl bg-[#0B0B0B] border border-[#242424] p-3.5 space-y-1">
                    <span className="text-[11px] font-mono text-[#A0A0A0]">STORAGE</span>
                    <p className="text-lg font-display font-bold text-white">Signed URLs</p>
                    <p className="text-[11px] text-[#A0A0A0]">Private Buckets</p>
                  </div>
                  <div className="rounded-xl bg-[#0B0B0B] border border-[#242424] p-3.5 space-y-1">
                    <span className="text-[11px] font-mono text-[#A0A0A0]">EXECUTION</span>
                    <p className="text-lg font-display font-bold text-white">Isolated</p>
                    <p className="text-[11px] text-[#A0A0A0]">Judge0 + SQL Sandbox</p>
                  </div>
                </div>

                <div className="rounded-xl bg-[#0B0B0B] border border-[#242424] p-4 space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#A0A0A0] flex items-center gap-1.5">
                      <Lock className="h-3.5 w-3.5 text-[#39FF88]" /> Faculty Approval Gate
                    </span>
                    <span className="font-mono text-[#39FF88]">ACTIVE</span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#A0A0A0] flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5 text-[#39FF88]" /> Timetable Conflict Guard
                    </span>
                    <span className="font-mono text-[#39FF88]">SERVER-SIDE</span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#A0A0A0] flex items-center gap-1.5">
                      <ShieldCheck className="h-3.5 w-3.5 text-[#FF1744]" /> Audit Trail Logging
                    </span>
                    <span className="font-mono text-[#FF1744]">IMMUTABLE</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Four Pillars */}
      <section className="border-t border-[#242424] bg-[#0B0B0B]/60 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-2">
              <span className="text-xs font-mono uppercase tracking-widest text-[#39FF88]">
                Core Modules
              </span>
              <h2 className="text-2xl sm:text-3xl font-display font-bold">
                Built for Real Campus & Placement Operations
              </h2>
            </div>
            <Link to="/features" className="text-sm text-[#39FF88] hover:underline inline-flex items-center gap-1">
              Explore all 46 portal views <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {ECOSYSTEM_PILLARS.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="glass-card rounded-2xl p-6 space-y-3">
                  <div
                    className={`h-10 w-10 rounded-xl border flex items-center justify-center ${
                      item.tone === 'green'
                        ? 'bg-[#39FF88]/10 border-[#39FF88]/30 text-[#39FF88]'
                        : 'bg-[#FF1744]/10 border-[#FF1744]/30 text-[#FF1744]'
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-base font-display font-semibold">{item.title}</h3>
                  <p className="text-xs text-[#A0A0A0] leading-relaxed">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Role Portals CTA */}
      <section className="py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="glass-card rounded-2xl p-6 space-y-4">
            <StatusBadge tone="green">Student Portal</StatusBadge>
            <h3 className="text-lg font-display font-bold">Learn, Code & Get Placed</h3>
            <p className="text-xs text-[#A0A0A0] leading-relaxed">
              Access section-authorized notes, track attendance, submit assignments, build 4-template
              resumes, solve 40+ coding problems & 30+ daily puzzles, and track applications.
            </p>
            <Link to="/register/student" className="btn-primary w-full">
              Register as Student
            </Link>
          </div>

          <div className="glass-card rounded-2xl p-6 space-y-4">
            <StatusBadge tone="red">Faculty Portal</StatusBadge>
            <h3 className="text-lg font-display font-bold">Teach & Evaluate Seamlessly</h3>
            <p className="text-xs text-[#A0A0A0] leading-relaxed">
              Upload department/section notes, publish assignments, grade submissions, mark audited
              attendance, create timed MCQ/coding exams, and post class announcements.
            </p>
            <Link to="/register/faculty" className="btn-danger w-full">
              Request Faculty Access
            </Link>
          </div>

          <div className="glass-card rounded-2xl p-6 space-y-4">
            <StatusBadge tone="neutral">Placement & Admin</StatusBadge>
            <h3 className="text-lg font-display font-bold">Govern & Analyze Campus-Wide</h3>
            <p className="text-xs text-[#A0A0A0] leading-relaxed">
              Approve faculty accounts, manage departments/courses/subjects, validate conflict-free
              timetables, publish verified jobs, and inspect live analytics & audit logs.
            </p>
            <Link to="/admin/login" className="btn-danger w-full">
              <Shield className="h-4 w-4" /> Go to Admin Login
            </Link>
          </div>
        </div>
      </section>

      {/* Bottom Banner */}
      <section className="pb-16 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto glass-card glow-border-green rounded-2xl p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-mono text-[#39FF88]">
              <TrendingUp className="h-4 w-4" /> READY TO LAUNCH
            </div>
            <h2 className="text-2xl font-display font-bold">
              Experience Unified Campus Intelligence
            </h2>
            <p className="text-sm text-[#A0A0A0]">
              Every metric, note, submission, puzzle score, and job tracker card persists securely in PostgreSQL.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link to="/login" className="btn-primary">
              Enter CAREER360 <ArrowRight className="h-4 w-4" />
            </Link>
            <Link to="/about" className="btn-secondary">
              Architecture & Vision
            </Link>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
