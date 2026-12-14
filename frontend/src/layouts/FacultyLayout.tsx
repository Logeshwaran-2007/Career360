import {
  Award,
  BookOpen,
  Calendar,
  CheckSquare,
  ClipboardCheck,
  FileCheck2,
  LayoutDashboard,
  Megaphone,
  UploadCloud,
  Users,
} from 'lucide-react';
import { PortalShell, type NavGroup } from '@/layouts/PortalShell';

const FACULTY_GROUPS: NavGroup[] = [
  {
    title: 'Faculty Workspace',
    items: [
      { label: 'Dashboard', to: '/faculty', icon: LayoutDashboard, end: true },
      { label: 'Student Management', to: '/faculty/students', icon: Users },
      { label: 'Notes Upload', to: '/faculty/notes', icon: UploadCloud },
      { label: 'Assignment Management', to: '/faculty/assignments', icon: BookOpen },
      { label: 'Submission Review', to: '/faculty/submissions', icon: FileCheck2 },
      { label: 'Attendance Management', to: '/faculty/attendance', icon: CheckSquare },
      { label: 'Faculty Timetable', to: '/faculty/timetable', icon: Calendar },
      { label: 'Exam Creation', to: '/faculty/exams', icon: ClipboardCheck },
      { label: 'Results Management', to: '/faculty/results', icon: Award },
      { label: 'Announcements', to: '/faculty/announcements', icon: Megaphone },
    ],
  },
];

export function FacultyLayout() {
  return <PortalShell portalLabel="Faculty Portal" portalTone="green" groups={FACULTY_GROUPS} />;
}
