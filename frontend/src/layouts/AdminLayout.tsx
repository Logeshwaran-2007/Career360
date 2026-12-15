import {
  Activity,
  BarChart3,
  BookMarked,
  Briefcase,
  Building2,
  Calendar,
  Code2,
  GraduationCap,
  LayoutDashboard,
  ShieldCheck,
  Sliders,
  UserCheck,
  Users,
} from 'lucide-react';
import { PortalShell, type NavGroup } from '@/layouts/PortalShell';
import { useAuth } from '@/contexts/AuthContext';

const ADMIN_GROUPS: NavGroup[] = [
  {
    title: 'Governance',
    items: [
      { label: 'Admin Dashboard', to: '/admin', icon: LayoutDashboard, end: true },
      { label: 'User Management', to: '/admin/users', icon: Users },
      { label: 'Faculty Approval', to: '/admin/faculty-approval', icon: UserCheck },
      { label: 'Audit Logs', to: '/admin/audit-logs', icon: Activity },
    ],
  },
  {
    title: 'Academic Structure',
    items: [
      { label: 'Departments', to: '/admin/departments', icon: Building2 },
      { label: 'Courses', to: '/admin/courses', icon: GraduationCap },
      { label: 'Subjects', to: '/admin/subjects', icon: BookMarked },
      { label: 'Student Format', to: '/admin/student-format', icon: Sliders },
      { label: 'Timetable Mgmt', to: '/admin/timetables', icon: Calendar },
    ],
  },
  {
    title: 'Career & Practice',
    items: [
      { label: 'Job Management', to: '/admin/jobs', icon: Briefcase },
      { label: 'Coding Questions', to: '/admin/coding', icon: Code2 },
      { label: 'Platform Analytics', to: '/admin/analytics', icon: BarChart3 },
    ],
  },
];

const PLACEMENT_GROUPS: NavGroup[] = [
  {
    title: 'Placement Control',
    items: [
      { label: 'Placement Dashboard', to: '/placement', icon: LayoutDashboard, end: true },
      { label: 'Job Management', to: '/placement/jobs', icon: Briefcase },
      { label: 'Placement Analytics', to: '/placement/analytics', icon: BarChart3 },
      { label: 'Skill Requirements', to: '/placement/skills', icon: ShieldCheck },
    ],
  },
];

export function AdminLayout() {
  const { profile } = useAuth();
  const isPlacement = profile?.role === 'placement_officer';

  return (
    <PortalShell
      portalLabel={isPlacement ? 'Placement Portal' : 'Admin Control'}
      portalTone={isPlacement ? 'amber' : 'violet'}
      groups={isPlacement ? PLACEMENT_GROUPS : ADMIN_GROUPS}
    />
  );
}
