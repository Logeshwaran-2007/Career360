import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Edit3, Power, Users, XCircle } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { fetchAcademicCatalog } from '@/services/academics';
import { EmptyState, FilterBar, Modal, PageHeader, SkeletonTable, StatusBadge } from '@/components/ui';
import type {
  Course,
  Department,
  Profile,
  Section,
  Semester,
  StudentProfile,
  Subject,
  UserRole,
} from '@/types/database';

export function AdminUsersPage() {
  const { user } = useAuth();
  const [users, setUsers] = useState<Profile[]>([]);
  const [studentProfiles, setStudentProfiles] = useState<Record<string, StudentProfile>>({});
  const [departments, setDepartments] = useState<Department[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [semesters, setSemesters] = useState<Semester[]>([]);
  const [sections, setSections] = useState<Section[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);

  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Edit Student Academic Scope modal
  const [editingStudent, setEditingStudent] = useState<Profile | null>(null);
  const [stuCode, setStuCode] = useState('');
  const [stuDeptId, setStuDeptId] = useState('');
  const [stuCourseId, setStuCourseId] = useState('');
  const [stuYear, setStuYear] = useState(1);
  const [stuSemId, setStuSemId] = useState('');
  const [stuSecId, setStuSecId] = useState('');
  const [stuSubjectIds, setStuSubjectIds] = useState<string[]>([]);
  const [savingStu, setSavingStu] = useState(false);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    const [profRes, spRes, cat] = await Promise.all([
      supabase.from('profiles').select('*').order('created_at', { ascending: false }),
      supabase.from('student_profiles').select('*'),
      fetchAcademicCatalog(),
    ]);
    setUsers((profRes.data as Profile[]) || []);
    const map: Record<string, StudentProfile> = {};
    ((spRes.data as StudentProfile[]) || []).forEach((sp) => {
      map[sp.user_id] = sp;
    });
    setStudentProfiles(map);
    setDepartments(cat.departments);
    setCourses(cat.courses);
    setSemesters(cat.semesters);
    setSections(cat.sections);
    setSubjects(cat.subjects);
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  const openEditStudent = (u: Profile) => {
    const sp = studentProfiles[u.id];
    const dId = sp?.department_id || departments[0]?.id || '';
    const cId = sp?.course_id || courses.find((c) => c.department_id === dId)?.id || '';
    const sId = sp?.semester_id || semesters.find((s) => s.course_id === cId)?.id || '';
    const secId = sp?.section_id || sections.find((sec) => sec.semester_id === sId)?.id || '';
    setEditingStudent(u);
    setStuCode(sp?.student_code || '');
    setStuDeptId(dId);
    setStuCourseId(cId);
    setStuYear(sp?.year || 1);
    setStuSemId(sId);
    setStuSecId(secId);
    setStuSubjectIds(sp?.selected_subject_ids || []);
  };

  const saveStudentScope = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStudent) return;
    setSavingStu(true);
    setFeedback(null);
    const { error } = await supabase.rpc('admin_update_student_enrollment', {
      p_student_user_id: editingStudent.id,
      p_student_code: stuCode.trim(),
      p_department_id: stuDeptId || null,
      p_course_id: stuCourseId || null,
      p_year: stuYear,
      p_semester_id: stuSemId || null,
      p_section_id: stuSecId || null,
      p_selected_subject_ids: stuSubjectIds,
    });
    setSavingStu(false);
    if (error) {
      setFeedback({ type: 'err', text: error.message });
      return;
    }
    setEditingStudent(null);
    setFeedback({ type: 'ok', text: `Updated academic enrollment for ${editingStudent.email}.` });
    await loadUsers();
  };

  const toggleActive = async (target: Profile) => {
    setFeedback(null);
    const { error } = await supabase.rpc('admin_set_user_status', {
      p_user_id: target.id,
      p_is_active: !target.is_active,
    });
    if (error) setFeedback({ type: 'err', text: error.message });
    else {
      setFeedback({ type: 'ok', text: `${target.email} ${!target.is_active ? 'activated' : 'deactivated'} (audited).` });
      await loadUsers();
    }
  };

  const changeRole = async (targetId: string, nextRole: UserRole) => {
    setFeedback(null);
    const { error } = await supabase.rpc('admin_set_user_role', {
      p_user_id: targetId,
      p_role: nextRole,
    });
    if (error) setFeedback({ type: 'err', text: error.message });
    else {
      setFeedback({ type: 'ok', text: `Role updated to ${nextRole} (audited).` });
      await loadUsers();
    }
  };

  const toggleFacultyApprove = async (target: Profile) => {
    setFeedback(null);
    const { error } = await supabase.rpc('approve_faculty_account', {
      p_faculty_user_id: target.id,
      p_approve: !target.is_approved,
      p_note: 'Updated via User Management',
    });
    if (error) setFeedback({ type: 'err', text: error.message });
    else {
      setFeedback({ type: 'ok', text: `Faculty approval updated for ${target.email}.` });
      await loadUsers();
    }
  };

  const visible = users.filter((u) => {
    if (roleFilter && u.role !== roleFilter) return false;
    if (search) {
      const q = search.toLowerCase();
      return u.full_name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q);
    }
    return true;
  });

  const stuCourses = courses.filter((c) => c.department_id === stuDeptId);
  const stuSemesters = semesters.filter((s) => s.course_id === stuCourseId);
  const stuSections = sections.filter((sec) => sec.semester_id === stuSemId);
  const stuSubjects = subjects.filter((sub) => sub.semester_id === stuSemId);

  return (
    <div className="space-y-6 animate-fade-in-up">
      <PageHeader
        tag="USER GOVERNANCE"
        accent="violet"
        title="User & Role Management"
        description="Activate/deactivate users, manage roles, approve faculty accounts, and edit student semester/section assignments."
      />

      {feedback && (
        <div
          className={`rounded-xl p-3 border text-xs ${
            feedback.type === 'ok'
              ? 'bg-[#39FF88]/10 border-[#39FF88]/40 text-[#39FF88]'
              : 'bg-[#FF1744]/10 border-[#FF1744]/40 text-[#FF1744]'
          }`}
        >
          {feedback.text}
        </div>
      )}

      <FilterBar search={search} onSearchChange={setSearch} placeholder="Search name or email...">
        <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} className="input-field w-auto">
          <option value="">All Roles</option>
          <option value="student">Student</option>
          <option value="faculty">Faculty</option>
          <option value="placement_officer">Placement Officer</option>
          <option value="admin">Admin</option>
        </select>
      </FilterBar>

      {loading ? (
        <SkeletonTable />
      ) : visible.length === 0 ? (
        <EmptyState icon={Users} title="No users match your filter" description="Registered users appear here." />
      ) : (
        <div className="glass-card rounded-2xl overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#0B0B0B] border-b border-[#242424] font-mono text-[#A0A0A0]">
              <tr>
                <th className="p-3.5">User</th>
                <th className="p-3.5">Role</th>
                <th className="p-3.5">Scope / Approval</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1A1A1A]">
              {visible.map((u) => {
                const sp = studentProfiles[u.id];
                const dept = departments.find((d) => d.id === sp?.department_id);
                const sem = semesters.find((s) => s.id === sp?.semester_id);
                const sec = sections.find((x) => x.id === sp?.section_id);
                return (
                  <tr key={u.id} className="hover:bg-[#141414]/60">
                    <td className="p-3.5">
                      <p className="font-medium text-white">{u.full_name}</p>
                      <p className="text-[11px] text-[#A0A0A0]">{u.email}</p>
                    </td>
                    <td className="p-3.5">
                      <select
                        value={u.role}
                        disabled={u.id === user?.id}
                        onChange={(e) => void changeRole(u.id, e.target.value as UserRole)}
                        className="input-field py-1 px-2 text-xs w-auto"
                      >
                        <option value="student">student</option>
                        <option value="faculty">faculty</option>
                        <option value="placement_officer">placement_officer</option>
                        <option value="admin">admin</option>
                      </select>
                    </td>
                    <td className="p-3.5">
                      {u.role === 'faculty' ? (
                        <button
                          type="button"
                          onClick={() => void toggleFacultyApprove(u)}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-mono border ${
                            u.is_approved
                              ? 'bg-[#39FF88]/10 border-[#39FF88]/40 text-[#39FF88]'
                              : 'bg-[#FF1744]/10 border-[#FF1744]/40 text-[#FF1744]'
                          }`}
                        >
                          {u.is_approved ? <CheckCircle2 className="h-3 w-3" /> : <XCircle className="h-3 w-3" />}
                          {u.is_approved ? 'Approved' : 'Approve Now'}
                        </button>
                      ) : u.role === 'student' ? (
                        <button
                          type="button"
                          onClick={() => openEditStudent(u)}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#0B0B0B] border border-[#242424] text-[11px] text-[#A0A0A0] hover:text-white"
                        >
                          <Edit3 className="h-3 w-3 text-[#39FF88]" />
                          {dept?.code || 'Unassigned'} • {sem?.label || 'No Sem'} • Sec {sec?.name || '—'}
                        </button>
                      ) : (
                        <span className="text-[#A0A0A0]">—</span>
                      )}
                    </td>
                    <td className="p-3.5">
                      <StatusBadge tone={u.is_active ? 'green' : 'red'}>
                        {u.is_active ? 'Active' : 'Inactive'}
                      </StatusBadge>
                    </td>
                    <td className="p-3.5 text-right">
                      <button
                        type="button"
                        disabled={u.id === user?.id}
                        onClick={() => void toggleActive(u)}
                        className={u.is_active ? 'btn-danger py-1 px-2.5 text-xs' : 'btn-primary py-1 px-2.5 text-xs'}
                      >
                        <Power className="h-3.5 w-3.5" /> {u.is_active ? 'Deactivate' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={Boolean(editingStudent)}
        onClose={() => setEditingStudent(null)}
        title={`Edit Student Scope — ${editingStudent?.full_name || ''}`}
        subtitle={editingStudent?.email}
        maxWidthClass="max-w-xl"
      >
        <form onSubmit={saveStudentScope} className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="space-y-1 sm:col-span-2">
            <label className="text-[#A0A0A0]">Student ID</label>
            <input value={stuCode} onChange={(e) => setStuCode(e.target.value)} className="input-field font-mono" required />
          </div>
          <div className="space-y-1">
            <label className="text-[#A0A0A0]">Department</label>
            <select
              value={stuDeptId}
              onChange={(e) => {
                const d = e.target.value;
                setStuDeptId(d);
                const c = courses.find((x) => x.department_id === d);
                setStuCourseId(c?.id || '');
                const sem = c ? semesters.find((x) => x.course_id === c.id) : undefined;
                setStuSemId(sem?.id || '');
                const sec = sem ? sections.find((x) => x.semester_id === sem.id) : undefined;
                setStuSecId(sec?.id || '');
              }}
              className="input-field"
            >
              {departments.map((d) => <option key={d.id} value={d.id}>{d.code} — {d.name}</option>)}
            </select>
          </div>
          <div className="space-y-1">
            <label className="text-[#A0A0A0]">Course</label>
            <select
              value={stuCourseId}
              onChange={(e) => {
                const c = e.target.value;
                setStuCourseId(c);
                const sem = semesters.find((x) => x.course_id === c);
                setStuSemId(sem?.id || '');
                const sec = sem ? sections.find((x) => x.semester_id === sem.id) : undefined;
                setStuSecId(sec?.id || '');
              }}
              className="input-field"
            >
              {stuCourses.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div className="space-y-1">
            <label className="text-[#A0A0A0]">Year</label>
            <select value={stuYear} onChange={(e) => setStuYear(Number(e.target.value))} className="input-field">
              {[1, 2, 3, 4].map((y) => <option key={y} value={y}>Year {y}</option>)}
            </select>
          </div>
          <div className="space-y-1">
            <label className="text-[#A0A0A0]">Semester</label>
            <select
              value={stuSemId}
              onChange={(e) => {
                const sem = e.target.value;
                setStuSemId(sem);
                const sec = sections.find((x) => x.semester_id === sem);
                setStuSecId(sec?.id || '');
              }}
              className="input-field"
            >
              {stuSemesters.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
            </select>
          </div>
          <div className="space-y-1 sm:col-span-2">
            <label className="text-[#A0A0A0]">Section</label>
            <select value={stuSecId} onChange={(e) => setStuSecId(e.target.value)} className="input-field">
              {stuSections.map((sec) => <option key={sec.id} value={sec.id}>Section {sec.name}</option>)}
            </select>
          </div>
          {stuSubjects.length > 0 && (
            <div className="space-y-1.5 sm:col-span-2">
              <label className="text-[#A0A0A0]">Enrolled Subjects</label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-36 overflow-y-auto p-2 rounded-xl bg-[#0B0B0B] border border-[#242424]">
                {stuSubjects.map((sub) => {
                  const checked = stuSubjectIds.includes(sub.id);
                  return (
                    <label key={sub.id} className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setStuSubjectIds((prev) =>
                            prev.includes(sub.id) ? prev.filter((id) => id !== sub.id) : [...prev, sub.id]
                          )
                        }
                        className="accent-[#39FF88]"
                      />
                      <span className="truncate">{sub.code} — {sub.name}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          )}
          <div className="sm:col-span-2 flex justify-end gap-2 pt-3 border-t border-[#242424]">
            <button type="button" onClick={() => setEditingStudent(null)} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={savingStu} className="btn-primary">
              {savingStu ? 'Saving...' : 'Save Student Enrollment'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
