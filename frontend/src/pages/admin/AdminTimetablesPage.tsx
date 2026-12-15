import { useCallback, useEffect, useState } from 'react';
import { Calendar, Edit3, Plus, Trash2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { DAYS_OF_WEEK, fetchAcademicCatalog, getSubjectColor } from '@/services/academics';
import { EmptyState, Modal, PageHeader, SkeletonCard, StatusBadge } from '@/components/ui';
import type { Course, Department, Profile, Section, Semester, Subject, TimetableRow } from '@/types/database';

export function AdminTimetablesPage() {
  const [slots, setSlots] = useState<TimetableRow[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [semesters, setSemesters] = useState<Semester[]>([]);
  const [sections, setSections] = useState<Section[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [facultyList, setFacultyList] = useState<Profile[]>([]);

  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'weekly' | 'list'>('weekly');
  const [sectionFilter, setSectionFilter] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingSlot, setEditingSlot] = useState<TimetableRow | null>(null);
  const [departmentId, setDepartmentId] = useState('');
  const [courseId, setCourseId] = useState('');
  const [semesterId, setSemesterId] = useState('');
  const [sectionId, setSectionId] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [facultyId, setFacultyId] = useState('');
  const [dayOfWeek, setDayOfWeek] = useState(1);
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('10:00');
  const [classroom, setClassroom] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    const [catalog, facRes, ttRes] = await Promise.all([
      fetchAcademicCatalog(),
      supabase
        .from('profiles')
        .select('*')
        .eq('role', 'faculty')
        .eq('is_approved', true)
        .eq('is_active', true)
        .order('full_name'),
      supabase
        .from('timetables')
        .select('*, subjects(code, name), sections(name), profiles(full_name)')
        .order('day_of_week')
        .order('start_time'),
    ]);

    setDepartments(catalog.departments);
    setCourses(catalog.courses);
    setSemesters(catalog.semesters);
    setSections(catalog.sections);
    setSubjects(catalog.subjects);
    if (facRes.data) setFacultyList(facRes.data as Profile[]);
    if (ttRes.data) setSlots(ttRes.data as unknown as TimetableRow[]);
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const openCreate = () => {
    setEditingSlot(null);
    setDepartmentId(departments[0]?.id || '');
    setCourseId('');
    setSemesterId('');
    setSectionId('');
    setSubjectId('');
    setFacultyId(facultyList[0]?.id || '');
    setDayOfWeek(1);
    setStartTime('09:00');
    setEndTime('10:00');
    setClassroom('');
    setModalOpen(true);
  };

  const openEdit = (slot: TimetableRow) => {
    setEditingSlot(slot);
    setDepartmentId(slot.department_id);
    setCourseId(slot.course_id);
    setSemesterId(slot.semester_id);
    setSectionId(slot.section_id);
    setSubjectId(slot.subject_id);
    setFacultyId(slot.faculty_id);
    setDayOfWeek(slot.day_of_week);
    setStartTime(slot.start_time.slice(0, 5));
    setEndTime(slot.end_time.slice(0, 5));
    setClassroom(slot.classroom);
    setModalOpen(true);
  };

  const notifyTimetableChange = async (secId: string, facId: string, summary: string) => {
    const { data: students } = await supabase
      .from('student_profiles')
      .select('user_id')
      .eq('section_id', secId);

    const recipients = new Set<string>([facId, ...(students || []).map((s) => s.user_id)]);
    const rows = Array.from(recipients).map((uid) => ({
      user_id: uid,
      category: 'timetable',
      title: 'Timetable Schedule Updated',
      message: summary,
      link: uid === facId ? '/faculty/timetable' : '/student/timetable',
    }));
    if (rows.length > 0) {
      await supabase.from('notifications').insert(rows);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (endTime <= startTime) {
      setFeedback({ type: 'err', text: 'End time must be after start time.' });
      return;
    }

    setSubmitting(true);
    const payload = {
      department_id: departmentId,
      course_id: courseId,
      semester_id: semesterId,
      section_id: sectionId,
      subject_id: subjectId,
      faculty_id: facultyId,
      day_of_week: dayOfWeek,
      start_time: startTime,
      end_time: endTime,
      classroom: classroom.trim(),
      is_active: true,
    };

    const res = editingSlot
      ? await supabase.from('timetables').update(payload).eq('id', editingSlot.id)
      : await supabase.from('timetables').insert(payload);

    if (res.error) {
      // Surfaces server-side conflict trigger errors directly
      setFeedback({ type: 'err', text: res.error.message });
      setSubmitting(false);
      return;
    }

    const dayLabel = DAYS_OF_WEEK.find((d) => d.value === dayOfWeek)?.label || 'Day';
    await notifyTimetableChange(
      sectionId,
      facultyId,
      `${dayLabel} ${startTime}–${endTime} in Room ${classroom.trim()}`
    );

    setFeedback({
      type: 'ok',
      text: editingSlot ? 'Timetable slot updated.' : 'Timetable slot created (conflict-free).',
    });
    setModalOpen(false);
    setSubmitting(false);
    await loadAll();
  };

  const handleDelete = async (slot: TimetableRow) => {
    const { error } = await supabase.from('timetables').delete().eq('id', slot.id);
    if (error) {
      setFeedback({ type: 'err', text: error.message });
    } else {
      setFeedback({ type: 'ok', text: 'Timetable slot deleted.' });
      await loadAll();
    }
  };

  const filteredCourses = courses.filter((c) => c.department_id === departmentId);
  const filteredSemesters = semesters.filter((s) => s.course_id === courseId);
  const filteredSubjects = subjects.filter((sub) => sub.semester_id === semesterId);
  const filteredSections = sections.filter((sec) => sec.semester_id === semesterId);

  const visibleSlots = slots.filter((s) => !sectionFilter || s.section_id === sectionFilter);

  return (
    <div className="space-y-6 animate-fade-in-up">
      <PageHeader
        tag="TIMETABLE ENGINE"
        accent="violet"
        title="Administrator Timetable Management"
        description="Server-enforced conflict prevention across faculty, classrooms, and student sections."
        actions={
          <>
            <select
              value={sectionFilter}
              onChange={(e) => setSectionFilter(e.target.value)}
              className="input-field w-auto min-w-[150px]"
            >
              <option value="">All Sections</option>
              {sections.map((sec) => (
                <option key={sec.id} value={sec.id}>
                  Section {sec.name}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => setViewMode(viewMode === 'weekly' ? 'list' : 'weekly')}
              className="btn-secondary"
            >
              {viewMode === 'weekly' ? 'List View' : 'Weekly Grid'}
            </button>
            <button type="button" onClick={openCreate} className="btn-primary">
              <Plus className="h-4 w-4" /> Add Class Slot
            </button>
          </>
        }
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

      {loading ? (
        <SkeletonCard rows={5} />
      ) : visibleSlots.length === 0 ? (
        <EmptyState
          icon={Calendar}
          title="No timetable slots configured"
          description="Create class schedules; Postgres triggers will automatically reject faculty, classroom, or section overlaps."
          action={
            <button type="button" onClick={openCreate} className="btn-primary">
              <Plus className="h-4 w-4" /> Create First Slot
            </button>
          }
        />
      ) : viewMode === 'weekly' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {DAYS_OF_WEEK.map((day) => {
            const daySlots = visibleSlots.filter((s) => s.day_of_week === day.value);
            return (
              <div key={day.value} className="glass-card rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between border-b border-[#242424] pb-2">
                  <h3 className="text-sm font-display font-semibold">{day.label}</h3>
                  <StatusBadge tone="neutral">{daySlots.length} slots</StatusBadge>
                </div>
                {daySlots.length === 0 ? (
                  <p className="text-xs text-[#A0A0A0] py-4 text-center">No classes scheduled</p>
                ) : (
                  <div className="space-y-2.5">
                    {daySlots.map((slot) => (
                      <div
                        key={slot.id}
                        className={`rounded-xl border p-3 text-xs space-y-1.5 ${getSubjectColor(
                          slot.subject_id
                        )}`}
                      >
                        <div className="flex items-center justify-between font-mono">
                          <span>
                            {slot.start_time.slice(0, 5)} – {slot.end_time.slice(0, 5)}
                          </span>
                          <span>Room {slot.classroom}</span>
                        </div>
                        <p className="font-semibold text-white">
                          {slot.subjects?.code} — {slot.subjects?.name}
                        </p>
                        <div className="flex items-center justify-between text-[#A0A0A0]">
                          <span>
                            {slot.profiles?.full_name} • Sec {slot.sections?.name}
                          </span>
                          <div className="flex gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEdit(slot)}
                              className="hover:text-white"
                              aria-label="Edit slot"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleDelete(slot)}
                              className="hover:text-[#FF1744]"
                              aria-label="Delete slot"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="glass-card rounded-2xl overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#0B0B0B] border-b border-[#242424] text-[#A0A0A0] font-mono">
              <tr>
                <th className="p-3.5">Day</th>
                <th className="p-3.5">Time</th>
                <th className="p-3.5">Subject</th>
                <th className="p-3.5">Faculty</th>
                <th className="p-3.5">Section</th>
                <th className="p-3.5">Room</th>
                <th className="p-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1A1A1A]">
              {visibleSlots.map((slot) => (
                <tr key={slot.id} className="hover:bg-[#141414]/60">
                  <td className="p-3.5 font-medium">
                    {DAYS_OF_WEEK.find((d) => d.value === slot.day_of_week)?.label}
                  </td>
                  <td className="p-3.5 font-mono text-[#39FF88]">
                    {slot.start_time.slice(0, 5)} – {slot.end_time.slice(0, 5)}
                  </td>
                  <td className="p-3.5">
                    {slot.subjects?.code} — {slot.subjects?.name}
                  </td>
                  <td className="p-3.5 text-[#A0A0A0]">{slot.profiles?.full_name}</td>
                  <td className="p-3.5">Sec {slot.sections?.name}</td>
                  <td className="p-3.5 font-mono">{slot.classroom}</td>
                  <td className="p-3.5 text-right space-x-2">
                    <button type="button" onClick={() => openEdit(slot)} className="text-[#A0A0A0] hover:text-white">
                      Edit
                    </button>
                    <button type="button" onClick={() => void handleDelete(slot)} className="text-[#FF1744]">
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingSlot ? 'Edit Timetable Slot' : 'Create Timetable Slot'}
        subtitle="Conflicts on faculty, classroom, or section are blocked automatically"
        maxWidthClass="max-w-2xl"
      >
        <form onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1">
            <label className="text-xs text-[#A0A0A0]">Department</label>
            <select
              value={departmentId}
              onChange={(e) => {
                setDepartmentId(e.target.value);
                setCourseId('');
                setSemesterId('');
                setSectionId('');
                setSubjectId('');
              }}
              className="input-field"
              required
            >
              <option value="">Select department</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-xs text-[#A0A0A0]">Course</label>
            <select
              value={courseId}
              onChange={(e) => {
                setCourseId(e.target.value);
                setSemesterId('');
                setSectionId('');
                setSubjectId('');
              }}
              className="input-field"
              required
            >
              <option value="">Select course</option>
              {filteredCourses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-xs text-[#A0A0A0]">Semester</label>
            <select
              value={semesterId}
              onChange={(e) => {
                setSemesterId(e.target.value);
                setSectionId('');
                setSubjectId('');
              }}
              className="input-field"
              required
            >
              <option value="">Select semester</option>
              {filteredSemesters.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-xs text-[#A0A0A0]">Section</label>
            <select
              value={sectionId}
              onChange={(e) => setSectionId(e.target.value)}
              className="input-field"
              required
            >
              <option value="">Select section</option>
              {filteredSections.map((sec) => (
                <option key={sec.id} value={sec.id}>
                  Section {sec.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-xs text-[#A0A0A0]">Subject</label>
            <select
              value={subjectId}
              onChange={(e) => setSubjectId(e.target.value)}
              className="input-field"
              required
            >
              <option value="">Select subject</option>
              {filteredSubjects.map((sub) => (
                <option key={sub.id} value={sub.id}>
                  {sub.code} — {sub.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-xs text-[#A0A0A0]">Faculty Member</label>
            <select
              value={facultyId}
              onChange={(e) => setFacultyId(e.target.value)}
              className="input-field"
              required
            >
              <option value="">Select approved faculty</option>
              {facultyList.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.full_name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-xs text-[#A0A0A0]">Day of Week</label>
            <select
              value={dayOfWeek}
              onChange={(e) => setDayOfWeek(Number(e.target.value))}
              className="input-field"
            >
              {DAYS_OF_WEEK.map((d) => (
                <option key={d.value} value={d.value}>
                  {d.label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-xs text-[#A0A0A0]">Classroom</label>
            <input
              value={classroom}
              onChange={(e) => setClassroom(e.target.value)}
              placeholder="CS-301"
              className="input-field font-mono"
              required
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs text-[#A0A0A0]">Start Time</label>
            <input
              type="time"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              className="input-field"
              required
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs text-[#A0A0A0]">End Time</label>
            <input
              type="time"
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              className="input-field"
              required
            />
          </div>

          <div className="sm:col-span-2 flex justify-end gap-2 pt-3 border-t border-[#242424]">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="btn-primary">
              {submitting ? 'Validating...' : editingSlot ? 'Update Slot' : 'Save Slot'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
