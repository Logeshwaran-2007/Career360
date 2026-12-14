import { useCallback, useEffect, useState } from 'react';
import { BookMarked, Plus, Trash2, UserCheck } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { fetchAcademicCatalog } from '@/services/academics';
import { PageHeader, SkeletonTable, StatusBadge } from '@/components/ui';
import type { Course, Department, Profile, Section, Semester, Subject } from '@/types/database';

interface FacultyAssignRow {
  id: string;
  faculty_id: string;
  subject_id: string;
  section_id: string;
  profiles?: { full_name: string } | null;
  subjects?: { code: string; name: string } | null;
  sections?: { name: string } | null;
}

export function AdminSubjectsPage() {
  const [departments, setDepartments] = useState<Department[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [semesters, setSemesters] = useState<Semester[]>([]);
  const [sections, setSections] = useState<Section[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [facultyList, setFacultyList] = useState<Profile[]>([]);
  const [assignments, setAssignments] = useState<FacultyAssignRow[]>([]);
  const [loading, setLoading] = useState(true);

  const [deptId, setDeptId] = useState('');
  const [courseId, setCourseId] = useState('');
  const [semId, setSemId] = useState('');
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [credits, setCredits] = useState(4);

  const [assignFacultyId, setAssignFacultyId] = useState('');
  const [assignSubjectId, setAssignSubjectId] = useState('');
  const [assignSectionId, setAssignSectionId] = useState('');

  const loadAll = useCallback(async () => {
    setLoading(true);
    const [cat, facRes, faRes] = await Promise.all([
      fetchAcademicCatalog(),
      supabase.from('profiles').select('*').eq('role', 'faculty').eq('is_approved', true).order('full_name'),
      supabase.from('faculty_assignments').select('*, profiles(full_name), subjects(code, name), sections(name)'),
    ]);
    setDepartments(cat.departments);
    setCourses(cat.courses);
    setSemesters(cat.semesters);
    setSections(cat.sections);
    setSubjects(cat.subjects);
    setFacultyList((facRes.data as Profile[]) || []);
    setAssignments((faRes.data as unknown as FacultyAssignRow[]) || []);

    if (!deptId && cat.departments[0]) setDeptId(cat.departments[0].id);
    if (!courseId && cat.courses[0]) setCourseId(cat.courses[0].id);
    if (!semId && cat.semesters[0]) setSemId(cat.semesters[0].id);
    if (!assignFacultyId && facRes.data?.[0]) setAssignFacultyId(facRes.data[0].id);
    if (!assignSubjectId && cat.subjects[0]) setAssignSubjectId(cat.subjects[0].id);
    if (!assignSectionId && cat.sections[0]) setAssignSectionId(cat.sections[0].id);
    setLoading(false);
  }, [deptId, courseId, semId, assignFacultyId, assignSubjectId, assignSectionId]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleAddSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    const { data } = await supabase
      .from('subjects')
      .insert({
        department_id: deptId,
        course_id: courseId,
        semester_id: semId,
        code: code.trim().toUpperCase(),
        name: name.trim(),
        credits,
      })
      .select()
      .single();
    if (data) {
      await supabase.rpc('write_audit_log', {
        p_action: 'subject_created',
        p_entity_type: 'subjects',
        p_entity_id: data.id,
      });
    }
    setCode('');
    setName('');
    await loadAll();
  };

  const handleAssignFaculty = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignFacultyId || !assignSubjectId || !assignSectionId) return;
    const { data } = await supabase
      .from('faculty_assignments')
      .upsert(
        {
          faculty_id: assignFacultyId,
          subject_id: assignSubjectId,
          section_id: assignSectionId,
          is_active: true,
        },
        { onConflict: 'faculty_id,subject_id,section_id,academic_year' }
      )
      .select()
      .single();
    if (data) {
      await supabase.rpc('write_audit_log', {
        p_action: 'faculty_assigned_subject',
        p_entity_type: 'faculty_assignments',
        p_entity_id: data.id,
      });
    }
    await loadAll();
  };

  return (
    <div className="space-y-6 animate-fade-in-up">
      <PageHeader
        tag="CURRICULUM & FACULTY"
        title="Subjects & Faculty Assignments"
        description="Manage curriculum subjects and bind approved faculty members to sections."
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <form onSubmit={handleAddSubject} className="glass-card rounded-2xl p-5 space-y-3">
          <h2 className="text-sm font-display font-semibold flex items-center gap-2">
            <BookMarked className="h-4 w-4 text-[#39FF88]" /> Create Subject
          </h2>
          <div className="grid grid-cols-3 gap-2">
            <select value={deptId} onChange={(e) => setDeptId(e.target.value)} className="input-field text-xs">
              {departments.map((d) => <option key={d.id} value={d.id}>{d.code}</option>)}
            </select>
            <select value={courseId} onChange={(e) => setCourseId(e.target.value)} className="input-field text-xs">
              {courses.map((c) => <option key={c.id} value={c.id}>{c.code}</option>)}
            </select>
            <select value={semId} onChange={(e) => setSemId(e.target.value)} className="input-field text-xs">
              {semesters.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="CS506" className="input-field font-mono text-xs" required />
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Subject Title" className="input-field col-span-2 text-xs" required />
          </div>
          <div className="flex gap-2 items-center justify-between">
            <input type="number" min={1} max={10} value={credits} onChange={(e) => setCredits(Number(e.target.value))} className="input-field w-24 text-xs" />
            <button type="submit" className="btn-primary text-xs">
              <Plus className="h-3.5 w-3.5" /> Add Subject
            </button>
          </div>
        </form>

        <form onSubmit={handleAssignFaculty} className="glass-card rounded-2xl p-5 space-y-3">
          <h2 className="text-sm font-display font-semibold flex items-center gap-2">
            <UserCheck className="h-4 w-4 text-[#39FF88]" /> Assign Faculty to Subject & Section
          </h2>
          <select value={assignFacultyId} onChange={(e) => setAssignFacultyId(e.target.value)} className="input-field text-xs" required>
            <option value="">Select approved faculty</option>
            {facultyList.map((f) => <option key={f.id} value={f.id}>{f.full_name} ({f.email})</option>)}
          </select>
          <div className="grid grid-cols-2 gap-2">
            <select value={assignSubjectId} onChange={(e) => setAssignSubjectId(e.target.value)} className="input-field text-xs" required>
              {subjects.map((sub) => <option key={sub.id} value={sub.id}>{sub.code} — {sub.name}</option>)}
            </select>
            <select value={assignSectionId} onChange={(e) => setAssignSectionId(e.target.value)} className="input-field text-xs" required>
              {sections.map((sec) => <option key={sec.id} value={sec.id}>Section {sec.name}</option>)}
            </select>
          </div>
          <button type="submit" className="btn-secondary text-xs">
            <Plus className="h-3.5 w-3.5" /> Assign Faculty
          </button>
        </form>
      </div>

      {loading ? (
        <SkeletonTable />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="glass-card rounded-2xl overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#0B0B0B] border-b border-[#242424] font-mono text-[#A0A0A0]">
                <tr>
                  <th className="p-3">Code</th>
                  <th className="p-3">Subject</th>
                  <th className="p-3">Credits</th>
                  <th className="p-3 text-right">Del</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1A1A1A]">
                {subjects.map((s) => (
                  <tr key={s.id}>
                    <td className="p-3 font-mono text-[#39FF88]">{s.code}</td>
                    <td className="p-3">{s.name}</td>
                    <td className="p-3 font-mono">{s.credits}</td>
                    <td className="p-3 text-right">
                      <button
                        type="button"
                        onClick={async () => {
                          await supabase.from('subjects').delete().eq('id', s.id);
                          await loadAll();
                        }}
                        className="text-[#FF1744]"
                      >
                        <Trash2 className="h-4 w-4 inline" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="glass-card rounded-2xl overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#0B0B0B] border-b border-[#242424] font-mono text-[#A0A0A0]">
                <tr>
                  <th className="p-3">Faculty</th>
                  <th className="p-3">Subject</th>
                  <th className="p-3">Section</th>
                  <th className="p-3 text-right">Del</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1A1A1A]">
                {assignments.map((a) => (
                  <tr key={a.id}>
                    <td className="p-3">{a.profiles?.full_name}</td>
                    <td className="p-3 font-mono">{a.subjects?.code}</td>
                    <td className="p-3"><StatusBadge tone="neutral">Sec {a.sections?.name}</StatusBadge></td>
                    <td className="p-3 text-right">
                      <button
                        type="button"
                        onClick={async () => {
                          await supabase.from('faculty_assignments').delete().eq('id', a.id);
                          await loadAll();
                        }}
                        className="text-[#FF1744]"
                      >
                        <Trash2 className="h-4 w-4 inline" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
