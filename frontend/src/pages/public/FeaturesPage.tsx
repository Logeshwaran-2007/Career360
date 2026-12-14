import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  Briefcase,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Code2,
  FileText,
  Puzzle,
  Shield,
  Target,
  TrendingUp,
  Users,
} from 'lucide-react';
import { PublicLayout } from '@/layouts/PublicLayout';
import { StatusBadge } from '@/components/ui';

type RoleTab = 'all' | 'student' | 'faculty' | 'admin';

const FEATURES = [
  {
    role: 'student' as const,
    icon: BookOpen,
    title: 'Section-Scoped Notes Library',
    desc: 'Browse, search, filter by subject/semester, bookmark, preview PDFs/images, and securely download course notes.',
    tag: 'Academics',
  },
  {
    role: 'student' as const,
    icon: Code2,
    title: 'Course-Based Coding & SQL Arena',
    desc: '40+ seeded problems across DSA, OOPS, DBMS, OS, CN, and C/C++/Java/Python/JS with Monaco Editor and isolated SQL sandbox.',
    tag: 'Coding',
  },
  {
    role: 'student' as const,
    icon: Puzzle,
    title: 'Daily Brain Challenges & Streaks',
    desc: '30+ daily puzzles across 8 categories with timer, hints, explanations, no-repeat server scoring, badges, and leaderboards.',
    tag: 'Gamification',
  },
  {
    role: 'student' as const,
    icon: FileText,
    title: '4-Template PDF Resume Builder',
    desc: 'Create multiple resumes with live preview, completeness meter, PDF export, and optional server-side AI suggestions.',
    tag: 'Career',
  },
  {
    role: 'student' as const,
    icon: Briefcase,
    title: 'Job Discovery & Kanban Tracker',
    desc: 'Filter placement-verified listings and track applications across 7 pipeline stages with interview reminders.',
    tag: 'Placement',
  },
  {
    role: 'student' as const,
    icon: Target,
    title: 'Skill Gap & Interview Prep',
    desc: 'Compare your current skill profile against target role requirements and track placement readiness dynamically.',
    tag: 'Career',
  },
  {
    role: 'faculty' as const,
    icon: ClipboardCheck,
    title: 'Assignments, Grading & Attendance',
    desc: 'Publish assignments with reference files, download student submissions, grade with feedback, and mark audited attendance.',
    tag: 'Faculty',
  },
  {
    role: 'faculty' as const,
    icon: Calendar,
    title: 'Timed MCQ & Coding Exams',
    desc: 'Build exams with MCQs and coding questions, enforce durations with auto-submit, and compute server-side scores.',
    tag: 'Assessments',
  },
  {
    role: 'faculty' as const,
    icon: Users,
    title: 'Student Roster & Announcements',
    desc: 'Manage assigned sections, review student activity, and broadcast targeted academic announcements.',
    tag: 'Faculty',
  },
  {
    role: 'admin' as const,
    icon: Shield,
    title: 'Faculty Approval & User Governance',
    desc: 'Approve pending faculty requests, activate/deactivate accounts, manage roles, and inspect immutable audit logs.',
    tag: 'Admin',
  },
  {
    role: 'admin' as const,
    icon: Calendar,
    title: 'Conflict-Free Timetable Engine',
    desc: 'Create schedules while automatically preventing faculty, classroom, duplicate slot, and student section conflicts.',
    tag: 'Scheduling',
  },
  {
    role: 'admin' as const,
    icon: TrendingUp,
    title: 'Live Campus & Placement Analytics',
    desc: 'Real-time charts for enrollment, attendance averages, assignment completion, coding activity, and placements.',
    tag: 'Analytics',
  },
];

export function FeaturesPage() {
  const [tab, setTab] = useState<RoleTab>('all');

  const visible = FEATURES.filter((f) => tab === 'all' || f.role === tab);

  return (
    <PublicLayout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 space-y-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <StatusBadge tone="green">PLATFORM CAPABILITIES</StatusBadge>
            <h1 className="text-3xl sm:text-4xl font-display font-bold tracking-tight">
              Every Module Engineered for End-to-End Persistence
            </h1>
            <p className="text-sm text-[#A0A0A0]">
              Filter by portal role to inspect what students, faculty, placement officers, and
              administrators can execute inside CAREER360.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: 'all', label: 'All Modules' },
                { id: 'student', label: 'Student (18 pages)' },
                { id: 'faculty', label: 'Faculty (10 pages)' },
                { id: 'admin', label: 'Admin & Placement (12 pages)' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`px-3.5 py-2 rounded-lg text-xs font-medium border transition ${
                  tab === item.id
                    ? 'bg-[#39FF88]/15 border-[#39FF88]/50 text-[#39FF88]'
                    : 'bg-[#101010] border-[#242424] text-[#A0A0A0] hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {visible.map((feat) => {
            const Icon = feat.icon;
            return (
              <div key={feat.title} className="glass-card rounded-2xl p-6 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="h-10 w-10 rounded-xl bg-[#0B0B0B] border border-[#242424] flex items-center justify-center text-[#39FF88]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <StatusBadge tone={feat.role === 'admin' ? 'red' : 'neutral'}>
                    {feat.tag}
                  </StatusBadge>
                </div>
                <h3 className="text-base font-display font-semibold">{feat.title}</h3>
                <p className="text-xs text-[#A0A0A0] leading-relaxed">{feat.desc}</p>
                <div className="pt-1 flex items-center gap-1.5 text-[11px] font-mono text-[#39FF88]">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Role-protected & DB-backed
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex flex-wrap gap-3 pt-4">
          <Link to="/register/student" className="btn-primary">
            Create Student Account
          </Link>
          <Link to="/register/faculty" className="btn-secondary">
            Request Faculty Access
          </Link>
        </div>
      </div>
    </PublicLayout>
  );
}
