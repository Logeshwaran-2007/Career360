import { Link } from 'react-router-dom';
import { Database, Lock, Server, ShieldCheck, Layers, ArrowRight } from 'lucide-react';
import { PublicLayout } from '@/layouts/PublicLayout';
import { StatusBadge } from '@/components/ui';

const ARCHITECTURE_LAYERS = [
  {
    icon: ShieldCheck,
    title: 'Server-Authoritative Role Security',
    desc: 'Roles (student, faculty, placement_officer, admin) are stored in public.profiles and enforced via SECURITY DEFINER helpers and triggers—never read from client-editable metadata.',
  },
  {
    icon: Lock,
    title: 'Row-Level Security Across 36 Tables',
    desc: 'Every single table enforces Postgres RLS policies. Students only see their own private academic records and notes matching their department, course, semester, and section.',
  },
  {
    icon: Database,
    title: 'Private Storage & Signed Downloads',
    desc: 'Uploaded notes, submissions, and avatars reside in private storage buckets. Downloads pass through permission verification before generating short-lived signed URLs.',
  },
  {
    icon: Server,
    title: 'Isolated Sensitive Execution',
    desc: 'Exam grading, puzzle scoring, timetable conflict detection, Judge0 code execution, AI suggestions, and read-only SQL practice execute server-side in isolated contexts.',
  },
];

export function AboutPage() {
  return (
    <PublicLayout>
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-16 space-y-12">
        <div className="space-y-4">
          <StatusBadge tone="green">ABOUT CAREER360</StatusBadge>
          <h1 className="text-3xl sm:text-4xl font-display font-bold tracking-tight">
            One Platform Replacing Ten Disconnected Campus Tools
          </h1>
          <p className="text-base text-[#A0A0A0] leading-relaxed">
            Students and faculty routinely juggle separate apps for notes, attendance, assignments,
            timetables, coding practice, aptitude prep, resume building, and placement tracking.
            CAREER360 unifies the entire academic-to-career lifecycle on a single, audited PostgreSQL
            backbone.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {ARCHITECTURE_LAYERS.map((layer) => {
            const Icon = layer.icon;
            return (
              <div key={layer.title} className="glass-card rounded-2xl p-6 space-y-3">
                <div className="h-10 w-10 rounded-xl bg-[#39FF88]/10 border border-[#39FF88]/30 flex items-center justify-center text-[#39FF88]">
                  <Icon className="h-5 w-5" />
                </div>
                <h2 className="text-lg font-display font-semibold">{layer.title}</h2>
                <p className="text-sm text-[#A0A0A0] leading-relaxed">{layer.desc}</p>
              </div>
            );
          })}
        </div>

        <div className="glass-card rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-[#242424]">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-mono text-[#FF1744]">
              <Layers className="h-4 w-4" /> FOUR DEDICATED PORTALS
            </div>
            <h3 className="text-xl font-display font-bold">
              Student • Faculty • Placement Officer • Super Admin
            </h3>
            <p className="text-xs text-[#A0A0A0]">
              Admin accounts are provisioned exclusively through protected backend setup scripts.
            </p>
          </div>
          <Link to="/features" className="btn-primary shrink-0">
            Explore Modules <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </PublicLayout>
  );
}
