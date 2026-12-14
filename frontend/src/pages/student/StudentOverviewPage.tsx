import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  BookOpen,
  Briefcase,
  Calendar,
  ClipboardCheck,
  Code2,
  FileText,
  Megaphone,
  Puzzle,
  TrendingUp,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { computeLivePlacementReadiness } from '@/services/career';
import { EmptyState, PageHeader, StatCard, StatusBadge } from '@/components/ui';
import type { AnnouncementRow, AssignmentRow, NoteRow, TimetableRow } from '@/types/database';

export function StudentOverviewPage() {
  const { profile, studentProfile, user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [todayClasses, setTodayClasses] = useState<TimetableRow[]>([]);
  const [deadlines, setDeadlines] = useState<AssignmentRow[]>([]);
  const [recentNotes, setRecentNotes] = useState<NoteRow[]>([]);
  const [announcements, setAnnouncements] = useState<AnnouncementRow[]>([]);
  const [stats, setStats] = useState({
    attendancePct: '0%',
    notesCount: 0,
    applicationsCount: 0,
    problemsSolved: 0,
    streak: 0,
    readinessScore: 0,
  });

  useEffect(() => {
    if (!user?.id) return;
    const todayDay = new Date().getDay() || 7;

    async function load() {
      setLoading(true);
      const [attRes, notesRes, appRes, lbRes, ttRes, assignRes, recentNotesRes, annRes, readiness] =
        await Promise.all([
          supabase.from('attendance').select('status').eq('student_id', user!.id),
          supabase.from('notes').select('id', { count: 'exact', head: true }),
          supabase
            .from('job_applications')
            .select('id', { count: 'exact', head: true })
            .eq('student_id', user!.id),
          supabase
            .from('leaderboards')
            .select('problems_solved, current_streak')
            .eq('user_id', user!.id)
            .maybeSingle(),
          supabase
            .from('timetables')
            .select('*, subjects(code, name), profiles(full_name)')
            .eq('day_of_week', todayDay)
            .eq('is_active', true)
            .order('start_time'),
          supabase
            .from('assignments')
            .select('*, subjects(code, name)')
            .gte('due_at', new Date().toISOString())
            .order('due_at', { ascending: true })
            .limit(4),
          supabase
            .from('notes')
            .select('*, subjects(code, name)')
            .order('created_at', { ascending: false })
            .limit(4),
          supabase
            .from('announcements')
            .select('*')
            .order('is_pinned', { ascending: false })
            .order('created_at', { ascending: false })
            .limit(3),
          computeLivePlacementReadiness(user!.id),
        ]);

      const attRows = attRes.data || [];
      const present = attRows.filter((r) => r.status === 'present' || r.status === 'late').length;
      const pct = attRows.length > 0 ? `${Math.round((present / attRows.length) * 100)}%` : '0%';

      setStats({
        attendancePct: pct,
        notesCount: notesRes.count ?? 0,
        applicationsCount: appRes.count ?? 0,
        problemsSolved: lbRes.data?.problems_solved ?? 0,
        streak: lbRes.data?.current_streak ?? 0,
        readinessScore: readiness.overallScore,
      });
      setTodayClasses((ttRes.data as unknown as TimetableRow[]) || []);
      setDeadlines((assignRes.data as unknown as AssignmentRow[]) || []);
      setRecentNotes((recentNotesRes.data as unknown as NoteRow[]) || []);
      setAnnouncements((annRes.data as AnnouncementRow[]) || []);
      setLoading(false);
    }
    void load();
  }, [user]);

  return (
    <div className="space-y-6 animate-fade-in-up">
      <PageHeader
        tag="STUDENT WORKSPACE"
        title={`Welcome back, ${profile?.full_name || 'Student'}`}
        description={`Student ID: ${studentProfile?.student_code || '—'} • Year ${studentProfile?.year || 1}`}
        actions={
          <>
            <Link to="/student/notes" className="btn-secondary">
              <BookOpen className="h-4 w-4" /> Notes Library
            </Link>
            <Link to="/student/coding" className="btn-primary">
              <Code2 className="h-4 w-4" /> Practice Coding
            </Link>
          </>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          label="Attendance"
          value={stats.attendancePct}
          hint="Computed from attendance records"
          icon={Calendar}
          tone="green"
          loading={loading}
        />
        <StatCard
          label="Current CGPA"
          value={Number(studentProfile?.cgpa ?? 0).toFixed(2)}
          hint="From academic profile"
          icon={Award}
          tone="neutral"
          loading={loading}
        />
        <StatCard
          label="Coding Problems Solved"
          value={stats.problemsSolved}
          hint={`Puzzle streak: ${stats.streak} day(s)`}
          icon={Code2}
          tone="green"
          loading={loading}
        />
        <StatCard
          label="Placement Readiness"
          value={`${stats.readinessScore}%`}
          hint={`${stats.applicationsCount} applications • ${stats.notesCount} notes`}
          icon={Briefcase}
          tone={stats.readinessScore >= 60 ? 'green' : 'red'}
          loading={loading}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Today's Timetable */}
        <div className="glass-card rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-display font-semibold flex items-center gap-2">
              <Calendar className="h-4 w-4 text-[#39FF88]" /> Today&apos;s Classes
            </h2>
            <Link to="/student/timetable" className="text-xs text-[#39FF88] hover:underline">
              Full week →
            </Link>
          </div>
          {todayClasses.length === 0 ? (
            <p className="text-xs text-[#A0A0A0] py-4">No classes scheduled today.</p>
          ) : (
            <div className="space-y-2">
              {todayClasses.map((c) => (
                <div key={c.id} className="p-3 rounded-xl bg-[#0B0B0B] border border-[#242424] text-xs space-y-1">
                  <div className="flex justify-between font-mono text-[#39FF88]">
                    <span>
                      {c.start_time.slice(0, 5)} – {c.end_time.slice(0, 5)}
                    </span>
                    <span>Room {c.classroom}</span>
                  </div>
                  <p className="font-medium text-white">
                    {c.subjects?.code} — {c.subjects?.name}
                  </p>
                  <p className="text-[#A0A0A0]">{c.profiles?.full_name}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Upcoming Assignment Deadlines */}
        <div className="glass-card rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-display font-semibold flex items-center gap-2">
              <ClipboardCheck className="h-4 w-4 text-[#FF1744]" /> Upcoming Deadlines
            </h2>
            <Link to="/student/assignments" className="text-xs text-[#39FF88] hover:underline">
              View all →
            </Link>
          </div>
          {deadlines.length === 0 ? (
            <p className="text-xs text-[#A0A0A0] py-4">No upcoming assignment deadlines.</p>
          ) : (
            <div className="space-y-2">
              {deadlines.map((a) => (
                <div key={a.id} className="p-3 rounded-xl bg-[#0B0B0B] border border-[#242424] text-xs space-y-1">
                  <div className="flex justify-between">
                    <span className="font-medium text-white truncate">{a.title}</span>
                    <StatusBadge tone="red">{new Date(a.due_at).toLocaleDateString()}</StatusBadge>
                  </div>
                  <p className="text-[#A0A0A0]">
                    {a.subjects?.code} — Max {a.max_marks} marks
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recently Uploaded Notes */}
        <div className="glass-card rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-display font-semibold flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-[#39FF88]" /> Recent Notes
            </h2>
            <Link to="/student/notes" className="text-xs text-[#39FF88] hover:underline">
              Browse →
            </Link>
          </div>
          {recentNotes.length === 0 ? (
            <p className="text-xs text-[#A0A0A0] py-4">No notes published for your section yet.</p>
          ) : (
            <div className="space-y-2">
              {recentNotes.map((n) => (
                <div key={n.id} className="p-3 rounded-xl bg-[#0B0B0B] border border-[#242424] text-xs space-y-0.5">
                  <p className="font-medium text-white truncate">{n.topic}</p>
                  <p className="text-[#A0A0A0] truncate">
                    {n.subjects?.code} • {n.file_name}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Announcements & Quick Links */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="glass-card rounded-2xl p-5 space-y-3">
          <h2 className="text-sm font-display font-semibold">Quick Actions</h2>
          <div className="grid grid-cols-2 gap-2.5">
            <Link to="/student/resume" className="btn-secondary justify-start text-xs">
              <FileText className="h-3.5 w-3.5 text-[#39FF88]" /> Resume Builder
            </Link>
            <Link to="/student/puzzles" className="btn-secondary justify-start text-xs">
              <Puzzle className="h-3.5 w-3.5 text-[#FF1744]" /> Daily Puzzle
            </Link>
            <Link to="/student/tracker" className="btn-secondary justify-start text-xs">
              <TrendingUp className="h-3.5 w-3.5 text-[#39FF88]" /> Job Tracker
            </Link>
            <Link to="/student/academics" className="btn-secondary justify-start text-xs">
              <Award className="h-3.5 w-3.5 text-[#A0A0A0]" /> Academics
            </Link>
          </div>
        </div>

        <div className="lg:col-span-2 glass-card rounded-2xl p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-display font-semibold">
            <Megaphone className="h-4 w-4 text-[#FF1744]" /> Campus & Class Announcements
          </div>
          {announcements.length === 0 ? (
            <EmptyState
              icon={Megaphone}
              title="No active announcements"
              description="Faculty and admin notices for your classes will appear here."
            />
          ) : (
            <div className="space-y-2.5">
              {announcements.map((a) => (
                <div key={a.id} className="p-3 rounded-xl bg-[#0B0B0B] border border-[#242424] text-xs space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-white">{a.title}</span>
                    <StatusBadge tone={a.priority === 'urgent' ? 'red' : 'green'}>
                      {a.priority}
                    </StatusBadge>
                  </div>
                  <p className="text-[#A0A0A0]">{a.content}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
