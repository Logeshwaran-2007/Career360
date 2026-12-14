import { useCallback, useEffect, useState } from 'react';
import { GraduationCap, Plus, Trash2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { fetchAcademicCatalog } from '@/services/academics';
import { PageHeader, SkeletonCard, StatusBadge } from '@/components/ui';
import type { Course, Department, Section, Semester } from '@/types/database';

export function AdminCoursesPage() {
  const [departments, setDepartments] = useState<Department[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [semesters, setSemesters] = useState<Semester[]>([]);
  const [sections, setSections] = useState<Section[]>([]);
  const [loading, setLoading] = useState(true);

  const [courseDeptId, setCourseDeptId] = useState('');
  const [courseName, setCourseName] = useState('');
  const [courseCode, setCourseCode] = useState('');

  const [semCourseId, setSemCourseId] = useState('');
  const [semNumber, setSemNumber] = useState(1);

  const [secSemId, setSecSemId] = useState('');
  const [secName, setSecName] = useState('A');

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
    const { data } = await supabase
      .from('courses')
      .insert({
        department_id: courseDeptId,
        name: courseName.trim(),
        code: courseCode.trim().toUpperCase(),
      })
      .select()
      .single();
    if (data) {
      await supabase.rpc('write_audit_log', {
        p_action: 'course_created',
        p_entity_type: 'courses',
        p_entity_id: data.id,
      });
    }
    setCourseName('');
    setCourseCode('');
    await loadAll();
  };

  const addSemester = async (e: React.FormEvent) => {
    e.preventDefault();
    await supabase.from('semesters').insert({
      course_id: semCourseId,
      semester_number: semNumber,
      label: `Semester ${semNumber}`,
      is_current: true,
    });
    await loadAll();
  };

  const addSection = async (e: React.FormEvent) => {
    e.preventDefault();
    await supabase.from('sections').insert({
      semester_id: secSemId,
      name: secName.trim().toUpperCase(),
      capacity: 60,
    });
    setSecName('');
    await loadAll();
  };

  if (loading) return <SkeletonCard rows={5} />;

  return (
    <div className="space-y-6 animate-fade-in-up">
      <PageHeader
        tag="PROGRAM STRUCTURE"
        title="Courses, Semesters & Sections"
        description="Configure degree programs, active semesters, and student sections."
      />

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
            return (
              <div key={c.id} className="p-4 rounded-xl bg-[#0B0B0B] border border-[#242424] space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="font-mono text-[#39FF88]">{c.code}</span>
                    <h3 className="text-sm font-semibold text-white">{c.name}</h3>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await supabase.from('courses').delete().eq('id', c.id);
                      await loadAll();
                    }}
                    className="text-[#FF1744]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {cSems.map((s) => {
                    const secs = sections.filter((sec) => sec.semester_id === s.id);
                    return (
                      <StatusBadge key={s.id} tone="neutral">
                        {s.label} ({secs.map((x) => x.name).join(', ') || 'No sections'})
                      </StatusBadge>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
