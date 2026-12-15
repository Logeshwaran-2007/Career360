import { useCallback, useEffect, useState } from 'react';
import { BookMarked, Edit3, Plus, Trash2, UserCheck } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { fetchAcademicCatalog } from '@/services/academics';
import { Modal, PageHeader, SkeletonTable, StatusBadge } from '@/components/ui';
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
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [deptId, setDeptId] = useState('');
  const [courseId, setCourseId] = useState('');
  const [semId, setSemId] = useState('');
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [credits, setCredits] = useState(4);
  const [subjectType, setSubjectType] = useState<'theory' | 'lab' | 'elective'>('theory');

  const [assignFacultyId, setAssignFacultyId] = useState('');
  const [assignSubjectId, setAssignSubjectId] = useState('');
  const [assignSectionId, setAssignSectionId] = useState('');

  // Edit subject modal state
  const [editingSubject, setEditingSubject] = useState<Subject | null>(null);
  const [editDeptId, setEditDeptId] = useState('');
  const [editCourseId, setEditCourseId] = useState('');
  const [editSemId, setEditSemId] = useState('');
  const [editCode, setEditCode] = useState('');
  const [editName, setEditName] = useState('');
  const [editCredits, setEditCredits] = useState(4);
  const [editType, setEditType] = useState<'theory' | 'lab' | 'elective'>('theory');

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

    if (!deptId && cat.departments[0]) {
      const firstDept = cat.departments[0].id;
      setDeptId(firstDept);
      const firstCourse = cat.courses.find((c) => c.department_id === firstDept);
      if (firstCourse) {
        setCourseId(firstCourse.id);
        const firstSem = cat.semesters.find((s) => s.course_id === firstCourse.id);
        if (firstSem) setSemId(firstSem.id);
      }
    }
    if (!assignFacultyId && facRes.data?.[0]) setAssignFacultyId(facRes.data[0].id);
    if (!assignSubjectId && cat.subjects[0]) setAssignSubjectId(cat.subjects[0].id);
    if (!assignSectionId && cat.sections[0]) setAssignSectionId(cat.sections[0].id);
    setLoading(false);
  }, [deptId, assignFacultyId, assignSubjectId, assignSectionId]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleDeptSelect = (nextDeptId: string) => {
    setDeptId(nextDeptId);
    const firstCourse = courses.find((c) => c.department_id === nextDeptId);
    setCourseId(firstCourse?.id || '');
    const firstSem = firstCourse ? semesters.find((s) => s.course_id === firstCourse.id) : undefined;
    setSemId(firstSem?.id || '');
  };

  const handleCourseSelect = (nextCourseId: string) => {
    setCourseId(nextCourseId);
    const firstSem = semesters.find((s) => s.course_id === nextCourseId);
    setSemId(firstSem?.id || '');
  };

  const handleAddSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (!deptId || !courseId || !semId) {
      setFeedback({ type: 'err', text: 'Select a valid department, course, and semester.' });
      return;
    }
    const { data, error } = await supabase
      .from('subjects')
      .insert({
        department_id: deptId,
        course_id: courseId,
        semester_id: semId,
        code: code.trim().toUpperCase(),
        name: name.trim(),
        credits,
        subject_type: subjectType,
      })
      .select()
      .single();
    if (error) {
      setFeedback({ type: 'err', text: error.message });
      return;
    }
    if (data) {
      await supabase.rpc('write_audit_log', {
        p_action: 'subject_created',
        p_entity_type: 'subjects',
        p_entity_id: data.id,
      });
    }
    setFeedback({ type: 'ok', text: `Subject "${code.trim().toUpperCase()} — ${name.trim()}" created.` });
    setCode('');
    setName('');
    await loadAll();
  };

  const saveSubjectEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSubject) return;
    setFeedback(null);
    const { error } = await supabase
      .from('subjects')
      .update({
        department_id: editDeptId,
        course_id: editCourseId,
        semester_id: editSemId,
        code: editCode.trim().toUpperCase(),
        name: editName.trim(),
        credits: editCredits,
        subject_type: editType,
      })
      .eq('id', editingSubject.id);
    if (error) {
      setFeedback({ type: 'err', text: error.message });
      return;
    }
    await supabase.rpc('write_audit_log', {
      p_action: 'subject_updated',
      p_entity_type: 'subjects',
      p_entity_id: editingSubject.id,
    });
    setEditingSubject(null);
    setFeedback({ type: 'ok', text: 'Subject updated.' });
    await loadAll();
  };

  const handleAssignFaculty = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (!assignFacultyId || !assignSubjectId || !assignSectionId) return;
    const { data, error } = await supabase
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
    if (error) {
      setFeedback({ type: 'err', text: error.message });
      return;
    }
    if (data) {
      await supabase.rpc('write_audit_log', {
        p_action: 'faculty_assigned_subject',
        p_entity_type: 'faculty_assignments',
        p_entity_id: data.id,
      });
    }
    setFeedback({ type: 'ok', text: 'Faculty assigned to subject & section.' });
    await loadAll();
  };

  const filteredCourses = courses.filter((c) => c.department_id === deptId);
  const filteredSemesters = semesters.filter((s) => s.course_id === courseId);

  const editFilteredCourses = courses.filter((c) => c.department_id === editDeptId);
  const editFilteredSemesters = semesters.filter((s) => s.course_id === editCourseId);

  const selectedAssignSub = subjects.find((s) => s.id === assignSubjectId);
  const filteredAssignSections = selectedAssignSub
    ? sections.filter((sec) => sec.semester_id === selectedAssignSub.semester_id)
    : sections;

  return (
    <div className="space-y-6 animate-fade-in-up">
      <PageHeader
        tag="CURRICULUM & FACULTY"
        accent="violet"
        title="Subjects & Faculty Assignments"
        description="Add or edit curriculum subjects per department/semester and bind approved faculty members to sections."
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

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <form onSubmit={handleAddSubject} className="glass-card rounded-2xl p-5 space-y-3">
          <h2 className="text-sm font-display font-semibold flex items-center gap-2">
            <BookMarked className="h-4 w-4 text-[#39FF88]" /> Create Subject
          </h2>
          <div className="grid grid-cols-3 gap-2">
            <select value={deptId} onChange={(e) => handleDeptSelect(e.target.value)} className="input-field text-xs">
              {departments.map((d) => <option key={d.id} value={d.id}>{d.code}</option>)}
            </select>
            <select value={courseId} onChange={(e) => handleCourseSelect(e.target.value)} className="input-field text-xs">
              {filteredCourses.map((c) => <option key={c.id} value={c.id}>{c.code}</option>)}
            </select>
            <select value={semId} onChange={(e) => setSemId(e.target.value)} className="input-field text-xs">
              {filteredSemesters.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="CS506" className="input-field font-mono text-xs" required />
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Subject Title" className="input-field col-span-2 text-xs" required />
          </div>
          <div className="flex flex-wrap gap-2 items-center justify-between">
            <div className="flex gap-2">
              <input type="number" min={1} max={10} value={credits} onChange={(e) => setCredits(Number(e.target.value))} className="input-field w-20 text-xs" />
              <select value={subjectType} onChange={(e) => setSubjectType(e.target.value as 'theory' | 'lab' | 'elective')} className="input-field w-auto text-xs">
                <option value="theory">Theory</option>
                <option value="lab">Lab</option>
                <option value="elective">Elective</option>
              </select>
            </div>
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
            <select
              value={assignSubjectId}
              onChange={(e) => {
                const subId = e.target.value;
                setAssignSubjectId(subId);
                const sub = subjects.find((x) => x.id === subId);
                const firstSec = sub ? sections.find((sec) => sec.semester_id === sub.semester_id) : undefined;
                if (firstSec) setAssignSectionId(firstSec.id);
              }}
              className="input-field text-xs"
              required
            >
              {subjects.map((sub) => <option key={sub.id} value={sub.id}>{sub.code} — {sub.name}</option>)}
            </select>
            <select value={assignSectionId} onChange={(e) => setAssignSectionId(e.target.value)} className="input-field text-xs" required>
              {(filteredAssignSections.length > 0 ? filteredAssignSections : sections).map((sec) => (
                <option key={sec.id} value={sec.id}>Section {sec.name}</option>
              ))}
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
                  <th className="p-3">Sem</th>
                  <th className="p-3">Credits</th>
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1A1A1A]">
                {subjects.map((s) => {
                  const sem = semesters.find((x) => x.id === s.semester_id);
                  return (
                    <tr key={s.id}>
                      <td className="p-3 font-mono text-[#39FF88]">{s.code}</td>
                      <td className="p-3">{s.name}</td>
                      <td className="p-3 text-[#A0A0A0]">{sem?.label || '—'}</td>
                      <td className="p-3 font-mono">{s.credits}</td>
                      <td className="p-3 text-right space-x-2">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingSubject(s);
                            setEditDeptId(s.department_id);
                            setEditCourseId(s.course_id);
                            setEditSemId(s.semester_id);
                            setEditCode(s.code);
                            setEditName(s.name);
                            setEditCredits(s.credits);
                            setEditType(s.subject_type);
                          }}
                          className="text-[#A0A0A0] hover:text-white"
                          title="Edit subject"
                        >
                          <Edit3 className="h-4 w-4 inline" />
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await supabase.from('subjects').delete().eq('id', s.id);
                            await loadAll();
                          }}
                          className="text-[#FF1744]"
                          title="Delete subject"
                        >
                          <Trash2 className="h-4 w-4 inline" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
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

      <Modal open={Boolean(editingSubject)} onClose={() => setEditingSubject(null)} title="Edit Subject">
        <form onSubmit={saveSubjectEdit} className="space-y-3">
          <div className="grid grid-cols-3 gap-2">
            <select
              value={editDeptId}
              onChange={(e) => {
                const nextDept = e.target.value;
                setEditDeptId(nextDept);
                const c = courses.find((x) => x.department_id === nextDept);
                setEditCourseId(c?.id || '');
                const sem = c ? semesters.find((x) => x.course_id === c.id) : undefined;
                setEditSemId(sem?.id || '');
              }}
              className="input-field text-xs"
            >
              {departments.map((d) => <option key={d.id} value={d.id}>{d.code}</option>)}
            </select>
            <select
              value={editCourseId}
              onChange={(e) => {
                const nextCourse = e.target.value;
                setEditCourseId(nextCourse);
                const sem = semesters.find((x) => x.course_id === nextCourse);
                setEditSemId(sem?.id || '');
              }}
              className="input-field text-xs"
            >
              {editFilteredCourses.map((c) => <option key={c.id} value={c.id}>{c.code}</option>)}
            </select>
            <select value={editSemId} onChange={(e) => setEditSemId(e.target.value)} className="input-field text-xs">
              {editFilteredSemesters.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <input value={editCode} onChange={(e) => setEditCode(e.target.value)} className="input-field font-mono text-xs" required />
            <input value={editName} onChange={(e) => setEditName(e.target.value)} className="input-field col-span-2 text-xs" required />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <input type="number" min={1} max={10} value={editCredits} onChange={(e) => setEditCredits(Number(e.target.value))} className="input-field text-xs" />
            <select value={editType} onChange={(e) => setEditType(e.target.value as 'theory' | 'lab' | 'elective')} className="input-field text-xs">
              <option value="theory">Theory</option>
              <option value="lab">Lab</option>
              <option value="elective">Elective</option>
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setEditingSubject(null)} className="btn-secondary">Cancel</button>
            <button type="submit" className="btn-primary">Save Subject</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
