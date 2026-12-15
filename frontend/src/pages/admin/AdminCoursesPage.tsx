import { useCallback, useEffect, useState } from 'react';
import { Edit3, GraduationCap, Plus, Trash2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { fetchAcademicCatalog } from '@/services/academics';
import { Modal, PageHeader, SkeletonCard, StatusBadge } from '@/components/ui';
import type { Course, Department, Section, Semester } from '@/types/database';

export function AdminCoursesPage() {
  const [departments, setDepartments] = useState<Department[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [semesters, setSemesters] = useState<Semester[]>([]);
  const [sections, setSections] = useState<Section[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [courseDeptId, setCourseDeptId] = useState('');
  const [courseName, setCourseName] = useState('');
  const [courseCode, setCourseCode] = useState('');

  const [semCourseId, setSemCourseId] = useState('');
  const [semNumber, setSemNumber] = useState(1);

  const [secSemId, setSecSemId] = useState('');
  const [secName, setSecName] = useState('A');

  // Edit modals
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  const [editCourseDeptId, setEditCourseDeptId] = useState('');
  const [editCourseCode, setEditCourseCode] = useState('');
  const [editCourseName, setEditCourseName] = useState('');

  const [editingSem, setEditingSem] = useState<Semester | null>(null);
  const [editSemNumber, setEditSemNumber] = useState(1);
  const [editSemLabel, setEditSemLabel] = useState('');
  const [editSemCurrent, setEditSemCurrent] = useState(true);

  const [editingSec, setEditingSec] = useState<Section | null>(null);
  const [editSecName, setEditSecName] = useState('');
  const [editSecCapacity, setEditSecCapacity] = useState(60);

  const loadAll = useCallback(async () => {
    setLoading(true);
    const cat = await fetchAcademicCatalog();
    setDepartments(cat.departments);
    setCourses(cat.courses);
    setSemesters(cat.semesters);
    setSections(cat.sections);
    if (!courseDeptId && cat.departments[0]) setCourseDeptId(cat.departments[0].id);
    if (!semCourseId && cat.courses[0]) setSemCourseId(cat.courses[0].id);
    if (!secSemId && cat.semesters[0]) setSecSemId(cat.semesters[0].id);
    setLoading(false);
  }, [courseDeptId, semCourseId, secSemId]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const addCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    const { data, error } = await supabase
      .from('courses')
      .insert({
        department_id: courseDeptId,
        name: courseName.trim(),
        code: courseCode.trim().toUpperCase(),
      })
      .select()
      .single();
    if (error) {
      setFeedback({ type: 'err', text: error.message });
      return;
    }
    if (data) {
      await supabase.rpc('write_audit_log', {
        p_action: 'course_created',
        p_entity_type: 'courses',
        p_entity_id: data.id,
      });
    }
    setFeedback({ type: 'ok', text: `Course "${courseName.trim()}" added.` });
    setCourseName('');
    setCourseCode('');
    await loadAll();
  };

  const saveCourseEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCourse) return;
    setFeedback(null);
    const { error } = await supabase
      .from('courses')
      .update({
        department_id: editCourseDeptId,
        code: editCourseCode.trim().toUpperCase(),
        name: editCourseName.trim(),
      })
      .eq('id', editingCourse.id);
    if (error) {
      setFeedback({ type: 'err', text: error.message });
      return;
    }
    await supabase.rpc('write_audit_log', {
      p_action: 'course_updated',
      p_entity_type: 'courses',
      p_entity_id: editingCourse.id,
    });
    setEditingCourse(null);
    setFeedback({ type: 'ok', text: 'Course updated.' });
    await loadAll();
  };

  const addSemester = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    const { error } = await supabase.from('semesters').insert({
      course_id: semCourseId,
      semester_number: semNumber,
      label: `Semester ${semNumber}`,
      is_current: true,
    });
    if (error) {
      setFeedback({ type: 'err', text: error.message });
      return;
    }
    setFeedback({ type: 'ok', text: `Semester ${semNumber} added.` });
    await loadAll();
  };

  const saveSemesterEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSem) return;
    setFeedback(null);
    const { error } = await supabase
      .from('semesters')
      .update({
        semester_number: editSemNumber,
        label: editSemLabel.trim() || `Semester ${editSemNumber}`,
        is_current: editSemCurrent,
      })
      .eq('id', editingSem.id);
    if (error) {
      setFeedback({ type: 'err', text: error.message });
      return;
    }
    setEditingSem(null);
    setFeedback({ type: 'ok', text: 'Semester updated.' });
    await loadAll();
  };

  const addSection = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    const { error } = await supabase.from('sections').insert({
      semester_id: secSemId,
      name: secName.trim().toUpperCase(),
      capacity: 60,
    });
    if (error) {
      setFeedback({ type: 'err', text: error.message });
      return;
    }
    setFeedback({ type: 'ok', text: `Section ${secName.trim().toUpperCase()} added.` });
    setSecName('');
    await loadAll();
  };

  const saveSectionEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSec) return;
    setFeedback(null);
    const { error } = await supabase
      .from('sections')
      .update({
        name: editSecName.trim().toUpperCase(),
        capacity: editSecCapacity,
      })
      .eq('id', editingSec.id);
    if (error) {
      setFeedback({ type: 'err', text: error.message });
      return;
    }
    setEditingSec(null);
    setFeedback({ type: 'ok', text: 'Section updated.' });
    await loadAll();
  };

  if (loading) return <SkeletonCard rows={5} />;

  return (
    <div className="space-y-6 animate-fade-in-up">
      <PageHeader
        tag="PROGRAM STRUCTURE"
        accent="violet"
        title="Courses, Semesters & Sections"
        description="Add or edit degree programs, active semesters, and student sections."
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

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <form onSubmit={addCourse} className="glass-card rounded-2xl p-5 space-y-3">
          <h2 className="text-sm font-display font-semibold flex items-center gap-2">
            <GraduationCap className="h-4 w-4 text-[#39FF88]" /> Add Course
          </h2>
          <select value={courseDeptId} onChange={(e) => setCourseDeptId(e.target.value)} className="input-field" required>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>{d.code} — {d.name}</option>
            ))}
          </select>
          <input value={courseCode} onChange={(e) => setCourseCode(e.target.value)} placeholder="Code (e.g. MTECH-AI)" className="input-field font-mono" required />
          <input value={courseName} onChange={(e) => setCourseName(e.target.value)} placeholder="Course Name" className="input-field" required />
          <button type="submit" className="btn-primary w-full text-xs">
            <Plus className="h-3.5 w-3.5" /> Add Course
          </button>
        </form>

        <form onSubmit={addSemester} className="glass-card rounded-2xl p-5 space-y-3">
          <h2 className="text-sm font-display font-semibold">Add Semester</h2>
          <select value={semCourseId} onChange={(e) => setSemCourseId(e.target.value)} className="input-field" required>
            {courses.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
          <input type="number" min={1} max={12} value={semNumber} onChange={(e) => setSemNumber(Number(e.target.value))} className="input-field" required />
          <button type="submit" className="btn-secondary w-full text-xs">
            <Plus className="h-3.5 w-3.5" /> Add Semester
          </button>
        </form>

        <form onSubmit={addSection} className="glass-card rounded-2xl p-5 space-y-3">
          <h2 className="text-sm font-display font-semibold">Add Section</h2>
          <select value={secSemId} onChange={(e) => setSecSemId(e.target.value)} className="input-field" required>
            {semesters.map((s) => {
              const c = courses.find((x) => x.id === s.course_id);
              return (
                <option key={s.id} value={s.id}>
                  {c?.code} — {s.label}
                </option>
              );
            })}
          </select>
          <input value={secName} onChange={(e) => setSecName(e.target.value)} placeholder="Section (e.g. A, B, C)" className="input-field font-mono" required />
          <button type="submit" className="btn-secondary w-full text-xs">
            <Plus className="h-3.5 w-3.5" /> Add Section
          </button>
        </form>
      </div>

      <div className="glass-card rounded-2xl p-5 space-y-3">
        <h2 className="text-sm font-display font-semibold">Active Courses ({courses.length})</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {courses.map((c) => {
            const cSems = semesters.filter((s) => s.course_id === c.id);
            const dept = departments.find((d) => d.id === c.department_id);
            return (
              <div key={c.id} className="p-4 rounded-xl bg-[#0B0B0B] border border-[#242424] space-y-3 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span className="font-mono text-[#39FF88]">
                      {dept?.code} • {c.code}
                    </span>
                    <h3 className="text-sm font-semibold text-white">{c.name}</h3>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingCourse(c);
                        setEditCourseDeptId(c.department_id);
                        setEditCourseCode(c.code);
                        setEditCourseName(c.name);
                      }}
                      className="text-[#A0A0A0] hover:text-white"
                      title="Edit course"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await supabase.from('courses').delete().eq('id', c.id);
                        await loadAll();
                      }}
                      className="text-[#FF1744]"
                      title="Delete course"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  {cSems.map((s) => {
                    const secs = sections.filter((sec) => sec.semester_id === s.id);
                    return (
                      <div key={s.id} className="p-2.5 rounded-lg bg-[#101010] border border-[#1E1E1E] space-y-1.5">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <StatusBadge tone={s.is_current ? 'green' : 'neutral'}>
                              {s.label}
                            </StatusBadge>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingSem(s);
                                setEditSemNumber(s.semester_number);
                                setEditSemLabel(s.label);
                                setEditSemCurrent(s.is_current);
                              }}
                              className="text-[#A0A0A0] hover:text-white"
                              title="Edit semester"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                await supabase.from('semesters').delete().eq('id', s.id);
                                await loadAll();
                              }}
                              className="text-[#FF1744]"
                              title="Delete semester"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-1.5">
                          {secs.length === 0 ? (
                            <span className="text-[11px] text-[#A0A0A0]">No sections yet</span>
                          ) : (
                            secs.map((sec) => (
                              <span
                                key={sec.id}
                                className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-[#0B0B0B] border border-[#242424] text-[11px] text-[#A0A0A0]"
                              >
                                Sec {sec.name}
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingSec(sec);
                                    setEditSecName(sec.name);
                                    setEditSecCapacity(sec.capacity);
                                  }}
                                  className="hover:text-white"
                                  title="Edit section"
                                >
                                  <Edit3 className="h-3 w-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={async () => {
                                    await supabase.from('sections').delete().eq('id', sec.id);
                                    await loadAll();
                                  }}
                                  className="text-[#FF1744]"
                                  title="Delete section"
                                >
                                  <Trash2 className="h-3 w-3" />
                                </button>
                              </span>
                            ))
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Edit Course Modal */}
      <Modal open={Boolean(editingCourse)} onClose={() => setEditingCourse(null)} title="Edit Course">
        <form onSubmit={saveCourseEdit} className="space-y-3">
          <select value={editCourseDeptId} onChange={(e) => setEditCourseDeptId(e.target.value)} className="input-field" required>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>{d.code} — {d.name}</option>
            ))}
          </select>
          <input value={editCourseCode} onChange={(e) => setEditCourseCode(e.target.value)} placeholder="Code" className="input-field font-mono" required />
          <input value={editCourseName} onChange={(e) => setEditCourseName(e.target.value)} placeholder="Course Name" className="input-field" required />
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setEditingCourse(null)} className="btn-secondary">Cancel</button>
            <button type="submit" className="btn-primary">Save Course</button>
          </div>
        </form>
      </Modal>

      {/* Edit Semester Modal */}
      <Modal open={Boolean(editingSem)} onClose={() => setEditingSem(null)} title="Edit Semester">
        <form onSubmit={saveSemesterEdit} className="space-y-3">
          <div className="space-y-1">
            <label className="text-xs text-[#A0A0A0]">Semester Number</label>
            <input type="number" min={1} max={12} value={editSemNumber} onChange={(e) => setEditSemNumber(Number(e.target.value))} className="input-field" required />
          </div>
          <div className="space-y-1">
            <label className="text-xs text-[#A0A0A0]">Semester Label</label>
            <input value={editSemLabel} onChange={(e) => setEditSemLabel(e.target.value)} placeholder="Semester 5" className="input-field" required />
          </div>
          <label className="flex items-center gap-2 text-xs text-white cursor-pointer">
            <input type="checkbox" checked={editSemCurrent} onChange={(e) => setEditSemCurrent(e.target.checked)} className="accent-[#39FF88]" />
            Active / Current Semester
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setEditingSem(null)} className="btn-secondary">Cancel</button>
            <button type="submit" className="btn-primary">Save Semester</button>
          </div>
        </form>
      </Modal>

      {/* Edit Section Modal */}
      <Modal open={Boolean(editingSec)} onClose={() => setEditingSec(null)} title="Edit Section">
        <form onSubmit={saveSectionEdit} className="space-y-3">
          <div className="space-y-1">
            <label className="text-xs text-[#A0A0A0]">Section Name</label>
            <input value={editSecName} onChange={(e) => setEditSecName(e.target.value)} placeholder="A" className="input-field font-mono" required />
          </div>
          <div className="space-y-1">
            <label className="text-xs text-[#A0A0A0]">Capacity</label>
            <input type="number" min={1} max={500} value={editSecCapacity} onChange={(e) => setEditSecCapacity(Number(e.target.value))} className="input-field" required />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setEditingSec(null)} className="btn-secondary">Cancel</button>
            <button type="submit" className="btn-primary">Save Section</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
