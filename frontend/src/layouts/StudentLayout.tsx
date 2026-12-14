import {
  Award,
  Bell,
  BookOpen,
  Briefcase,
  Calendar,
  ClipboardCheck,
  Code2,
  FileSpreadsheet,
  FileText,
  GraduationCap,
  Kanban,
  LayoutDashboard,
  MessageSquare,
  Puzzle,
  Settings,
  Target,
  Trophy,
  User,
} from 'lucide-react';
import { PortalShell, type NavGroup } from '@/layouts/PortalShell';

const STUDENT_GROUPS: NavGroup[] = [
  {
    title: 'Overview & Academics',
    items: [
      { label: 'Dashboard', to: '/student', icon: LayoutDashboard, end: true },
      { label: 'My Profile', to: '/student/profile', icon: User },
      { label: 'Academic Records', to: '/student/academics', icon: GraduationCap },
      { label: 'Notes Library', to: '/student/notes', icon: BookOpen },
      { label: 'Timetable', to: '/student/timetable', icon: Calendar },
      { label: 'Assignments', to: '/student/assignments', icon: ClipboardCheck },
      { label: 'Attendance', to: '/student/attendance', icon: FileSpreadsheet },
      { label: 'Exams', to: '/student/exams', icon: Award },
    ],
  },
  {
    title: 'Career & Placement',
    items: [
      { label: 'Resume Builder', to: '/student/resume', icon: FileText },
      { label: 'Job Discovery', to: '/student/jobs', icon: Briefcase },
      { label: 'Job Tracker', to: '/student/tracker', icon: Kanban },
      { label: 'Interview Prep', to: '/student/interview-prep', icon: MessageSquare },
      { label: 'Skill Gap Analyzer', to: '/student/skill-gap', icon: Target },
    ],
  },
  {
    title: 'Practice & System',
    items: [
      { label: 'Coding Platform', to: '/student/coding', icon: Code2 },
      { label: 'Daily Puzzles', to: '/student/puzzles', icon: Puzzle },
      { label: 'Leaderboard', to: '/student/leaderboard', icon: Trophy },
      { label: 'Notifications', to: '/student/notifications', icon: Bell },
      { label: 'Settings', to: '/student/settings', icon: Settings },
    ],
  },
];

export function StudentLayout() {
  return (
    <PortalShell
      portalLabel="Student Portal"
      portalTone="green"
      groups={STUDENT_GROUPS}
      notificationPath="/student/notifications"
    />
  );
}
