import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from '@/contexts/AuthContext';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { LandingPage } from '@/pages/public/LandingPage';
import { AboutPage } from '@/pages/public/AboutPage';
import { FeaturesPage } from '@/pages/public/FeaturesPage';
import { LoginPage } from '@/pages/public/LoginPage';
import { StudentRegisterPage } from '@/pages/public/StudentRegisterPage';
import { FacultyRegisterPage } from '@/pages/public/FacultyRegisterPage';
import { ResetPasswordPage } from '@/pages/public/ResetPasswordPage';
import { StudentLayout } from '@/layouts/StudentLayout';
import { FacultyLayout } from '@/layouts/FacultyLayout';
import { AdminLayout } from '@/layouts/AdminLayout';
import { StudentOverviewPage } from '@/pages/student/StudentOverviewPage';
import { StudentProfilePage } from '@/pages/student/StudentProfilePage';
import { StudentAcademicsPage } from '@/pages/student/StudentAcademicsPage';
import { StudentNotesPage } from '@/pages/student/StudentNotesPage';
import { StudentTimetablePage } from '@/pages/student/StudentTimetablePage';
import { StudentAssignmentsPage } from '@/pages/student/StudentAssignmentsPage';
import { StudentAttendancePage } from '@/pages/student/StudentAttendancePage';
import { StudentSettingsPage } from '@/pages/student/StudentSettingsPage';
import { StudentResumePage } from '@/pages/student/StudentResumePage';
import { StudentJobsPage } from '@/pages/student/StudentJobsPage';
import { StudentTrackerPage } from '@/pages/student/StudentTrackerPage';
import { StudentInterviewPrepPage } from '@/pages/student/StudentInterviewPrepPage';
import { StudentSkillGapPage } from '@/pages/student/StudentSkillGapPage';
import { StudentCodingPage } from '@/pages/student/StudentCodingPage';
import { StudentPuzzlesPage } from '@/pages/student/StudentPuzzlesPage';
import { StudentLeaderboardPage } from '@/pages/student/StudentLeaderboardPage';
import { StudentExamsPage } from '@/pages/student/StudentExamsPage';
import { StudentNotificationsPage } from '@/pages/student/StudentNotificationsPage';
import { FacultyOverviewPage } from '@/pages/faculty/FacultyOverviewPage';
import { FacultyStudentsPage } from '@/pages/faculty/FacultyStudentsPage';
import { FacultyNotesPage } from '@/pages/faculty/FacultyNotesPage';
import { FacultyAssignmentsPage } from '@/pages/faculty/FacultyAssignmentsPage';
import { FacultySubmissionsPage } from '@/pages/faculty/FacultySubmissionsPage';
import { FacultyAttendancePage } from '@/pages/faculty/FacultyAttendancePage';
import { FacultyTimetablePage } from '@/pages/faculty/FacultyTimetablePage';
import { FacultyAnnouncementsPage } from '@/pages/faculty/FacultyAnnouncementsPage';
import { FacultyExamsPage } from '@/pages/faculty/FacultyExamsPage';
import { FacultyResultsPage } from '@/pages/faculty/FacultyResultsPage';
import { AdminOverviewPage } from '@/pages/admin/AdminOverviewPage';
import { AdminLoginPage } from '@/pages/admin/AdminLoginPage';
import { AdminUsersPage } from '@/pages/admin/AdminUsersPage';
import { AdminDepartmentsPage } from '@/pages/admin/AdminDepartmentsPage';
import { AdminCoursesPage } from '@/pages/admin/AdminCoursesPage';
import { AdminSubjectsPage } from '@/pages/admin/AdminSubjectsPage';
import { AdminTimetablesPage } from '@/pages/admin/AdminTimetablesPage';
import { AdminPuzzlesPage } from '@/pages/admin/AdminPuzzlesPage';
import { AdminCodingPage } from '@/pages/admin/AdminCodingPage';
import { AdminAnalyticsPage } from '@/pages/admin/AdminAnalyticsPage';
import { AdminAuditLogsPage } from '@/pages/admin/AdminAuditLogsPage';
import { PlacementOverviewPage } from '@/pages/placement/PlacementOverviewPage';
import { JobManagementPage } from '@/pages/placement/JobManagementPage';
import { PlacementSkillsPage } from '@/pages/placement/PlacementSkillsPage';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public Pages */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/features" element={<FeaturesPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register/student" element={<StudentRegisterPage />} />
          <Route path="/register/faculty" element={<FacultyRegisterPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />

          {/* Student Portal (18 pages) */}
          <Route element={<ProtectedRoute allowedRoles={['student']} />}>
            <Route path="/student" element={<StudentLayout />}>
              <Route index element={<StudentOverviewPage />} />
              <Route path="profile" element={<StudentProfilePage />} />
              <Route path="academics" element={<StudentAcademicsPage />} />
              <Route path="notes" element={<StudentNotesPage />} />
              <Route path="timetable" element={<StudentTimetablePage />} />
              <Route path="assignments" element={<StudentAssignmentsPage />} />
              <Route path="attendance" element={<StudentAttendancePage />} />
              <Route path="exams" element={<StudentExamsPage />} />
              <Route path="resume" element={<StudentResumePage />} />
              <Route path="jobs" element={<StudentJobsPage />} />
              <Route path="tracker" element={<StudentTrackerPage />} />
              <Route path="interview-prep" element={<StudentInterviewPrepPage />} />
              <Route path="skill-gap" element={<StudentSkillGapPage />} />
              <Route path="coding" element={<StudentCodingPage />} />
              <Route path="puzzles" element={<StudentPuzzlesPage />} />
              <Route path="leaderboard" element={<StudentLeaderboardPage />} />
              <Route path="notifications" element={<StudentNotificationsPage />} />
              <Route path="settings" element={<StudentSettingsPage />} />
            </Route>
          </Route>

          {/* Faculty Portal (10 pages) */}
          <Route element={<ProtectedRoute allowedRoles={['faculty']} />}>
            <Route path="/faculty" element={<FacultyLayout />}>
              <Route index element={<FacultyOverviewPage />} />
              <Route path="students" element={<FacultyStudentsPage />} />
              <Route path="notes" element={<FacultyNotesPage />} />
              <Route path="assignments" element={<FacultyAssignmentsPage />} />
              <Route path="submissions" element={<FacultySubmissionsPage />} />
              <Route path="attendance" element={<FacultyAttendancePage />} />
              <Route path="timetable" element={<FacultyTimetablePage />} />
              <Route path="exams" element={<FacultyExamsPage />} />
              <Route path="results" element={<FacultyResultsPage />} />
              <Route path="announcements" element={<FacultyAnnouncementsPage />} />
            </Route>
          </Route>

          {/* Placement Officer Portal */}
          <Route element={<ProtectedRoute allowedRoles={['placement_officer', 'admin']} />}>
            <Route path="/placement" element={<AdminLayout />}>
              <Route index element={<PlacementOverviewPage />} />
              <Route path="jobs" element={<JobManagementPage />} />
              <Route path="analytics" element={<AdminAnalyticsPage />} />
              <Route path="skills" element={<PlacementSkillsPage />} />
            </Route>
          </Route>

          {/* Super Admin Portal (12 pages + dedicated /admin login when unauthenticated) */}
          <Route path="/admin/login" element={<AdminLoginPage />} />
          <Route
            element={
              <ProtectedRoute
                allowedRoles={['admin']}
                unauthenticatedElement={<AdminLoginPage />}
              />
            }
          >
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<AdminOverviewPage />} />
              <Route path="users" element={<AdminUsersPage />} />
              <Route path="faculty-approval" element={<AdminOverviewPage />} />
              <Route path="departments" element={<AdminDepartmentsPage />} />
              <Route path="courses" element={<AdminCoursesPage />} />
              <Route path="subjects" element={<AdminSubjectsPage />} />
              <Route path="timetables" element={<AdminTimetablesPage />} />
              <Route path="jobs" element={<JobManagementPage />} />
              <Route path="puzzles" element={<AdminPuzzlesPage />} />
              <Route path="coding" element={<AdminCodingPage />} />
              <Route path="analytics" element={<AdminAnalyticsPage />} />
              <Route path="audit-logs" element={<AdminAuditLogsPage />} />
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
