import { useCallback, useEffect, useState } from 'react';
import {
  Download,
  Edit3,
  Eye,
  EyeOff,
  FileText,
  Plus,
  RefreshCw,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { fetchAcademicCatalog } from '@/services/academics';
import {
  ALLOWED_NOTE_MIME_TYPES,
  formatBytes,
  getSignedDownloadUrl,
  inferMimeType,
  validateUploadFile,
} from '@/services/storage';
import {
  EmptyState,
  FilterBar,
  Modal,
  PageHeader,
  SkeletonCard,
  StatusBadge,
} from '@/components/ui';
import type { Course, Department, NoteRow, Section, Semester, Subject } from '@/types/database';

export function FacultyNotesPage() {
  const { user, facultyProfile } = useAuth();
  const [notes, setNotes] = useState<NoteRow[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [semesters, setSemesters] = useState<Semester[]>([]);
  const [sections, setSections] = useState<Section[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);

  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);

  // Upload / Edit Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingNote, setEditingNote] = useState<NoteRow | null>(null);
  const [departmentId, setDepartmentId] = useState('');
  const [courseId, setCourseId] = useState('');
  const [semesterId, setSemesterId] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [sectionId, setSectionId] = useState('');
  const [allSections, setAllSections] = useState(false);
  const [topic, setTopic] = useState('');
  const [description, setDescription] = useState('');
  const [isPublished, setIsPublished] = useState(true);
  const [file, setFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const loadAll = useCallback(async () => {
    if (!user?.id) return;
    setLoading(true);
    const [catalog, notesRes] = await Promise.all([
      fetchAcademicCatalog(),
      supabase
        .from('notes')
        .select('*, subjects(code, name), semesters(label, semester_number), sections(name), profiles(full_name)')
        .eq('faculty_id', user.id)
        .order('created_at', { ascending: false }),
    ]);

    setDepartments(catalog.departments);
    setCourses(catalog.courses);
    setSemesters(catalog.semesters);
    setSections(catalog.sections);
    setSubjects(catalog.subjects);
    if (notesRes.error) {
      setFeedback({ type: 'err', text: notesRes.error.message });
    } else if (notesRes.data) {
      setNotes(notesRes.data as unknown as NoteRow[]);
    }
    setLoading(false);
  }, [user?.id]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const openCreateModal = () => {
    setEditingNote(null);
    setModalError(null);
    setDepartmentId(facultyProfile?.department_id || departments[0]?.id || '');
    setCourseId('');
    setSemesterId('');
    setSubjectId('');
    setSectionId('');
    setAllSections(false);
    setTopic('');
    setDescription('');
    setIsPublished(true);
    setFile(null);
    setModalOpen(true);
  };

  const openEditModal = (n: NoteRow) => {
    setEditingNote(n);
    setModalError(null);
    setDepartmentId(n.department_id);
    setCourseId(n.course_id);
    setSemesterId(n.semester_id);
    setSubjectId(n.subject_id);
    setSectionId(n.section_id || '');
    setAllSections(n.all_sections);
    setTopic(n.topic);
    setDescription(n.description || '');
    setIsPublished(n.is_published);
    setFile(null);
    setModalOpen(true);
  };

  const filteredCourses = courses.filter((c) => c.department_id === departmentId);
  const filteredSemesters = semesters.filter((s) => s.course_id === courseId);
  const filteredSubjects = subjects.filter((sub) => sub.semester_id === semesterId);
  const filteredSections = sections.filter((sec) => sec.semester_id === semesterId);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.id) return;
    setFeedback(null);
    setModalError(null);

    if (!departmentId || !courseId || !semesterId || !subjectId || !topic.trim()) {
      setModalError('Department, course, semester, subject, and topic are required.');
      return;
    }
    if (!allSections && !sectionId) {
      setModalError('Select a specific section or enable "Make available to All Sections".');
      return;
    }
    if (!editingNote && !file) {
      setModalError('Please attach a file to publish notes.');
      return;
    }

    setSubmitting(true);
    try {
      let filePath = editingNote?.file_path || '';
      let fileName = editingNote?.file_name || '';
      let fileSize = editingNote?.file_size || 0;
      let mimeType = editingNote?.mime_type || '';

      if (file) {
        const validationErr = validateUploadFile(file, ALLOWED_NOTE_MIME_TYPES);
        if (validationErr) {
          setModalError(validationErr);
          setSubmitting(false);
          return;
        }
        const detectedMime = inferMimeType(file);
        const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
        const newPath = `${user.id}/notes/${Date.now()}_${safeName}`;
        const { error: uploadErr } = await supabase.storage.from('notes').upload(newPath, file, {
          contentType: detectedMime,
          upsert: false,
        });
        if (uploadErr) throw uploadErr;

        if (editingNote?.file_path) {
          await supabase.storage.from('notes').remove([editingNote.file_path]);
        }

        filePath = newPath;
        fileName = file.name;
        fileSize = file.size;
        mimeType = detectedMime;
      }

      const payload = {
        faculty_id: user.id,
        department_id: departmentId,
        course_id: courseId,
        semester_id: semesterId,
        subject_id: subjectId,
        section_id: allSections ? null : sectionId,
        all_sections: allSections,
        topic: topic.trim(),
        description: description.trim() || null,
        file_path: filePath,
        file_name: fileName,
        file_size: fileSize,
        mime_type: mimeType,
        is_published: isPublished,
      };

      if (editingNote) {
        const { error } = await supabase.from('notes').update(payload).eq('id', editingNote.id);
        if (error) throw error;
        setFeedback({
          type: 'ok',
          text: isPublished ? 'Notes updated and published to eligible students.' : 'Notes updated (saved as draft).',
        });
      } else {
        const { error } = await supabase.from('notes').insert(payload);
        if (error) throw error;
        setFeedback({
          type: 'ok',
          text: isPublished ? 'Notes uploaded and published to eligible students.' : 'Notes uploaded as unpublished draft.',
        });
      }

      setModalOpen(false);
      await loadAll();
    } catch (err) {
      setModalError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const togglePublish = async (note: NoteRow) => {
    const nextState = !note.is_published;
    const { error } = await supabase
      .from('notes')
      .update({ is_published: nextState })
      .eq('id', note.id);
    if (error) {
      setFeedback({ type: 'err', text: error.message });
    } else {
      setFeedback({
        type: 'ok',
        text: nextState ? `"${note.topic}" published to eligible students.` : `"${note.topic}" unpublished.`,
      });
      await loadAll();
    }
  };

  const handleDelete = async (note: NoteRow) => {
    const { error } = await supabase.from('notes').delete().eq('id', note.id);
    if (error) {
      setFeedback({ type: 'err', text: error.message });
      return;
    }
    await supabase.storage.from('notes').remove([note.file_path]);
    setFeedback({ type: 'ok', text: `Deleted "${note.topic}".` });
    await loadAll();
  };

  const handleDownload = async (note: NoteRow) => {
    try {
      const url = await getSignedDownloadUrl('note', note.id);
      window.open(url, '_blank', 'noopener,noreferrer');
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'Download failed' });
    }
  };

  const visibleNotes = notes.filter((n) => {
    const q = search.toLowerCase();
    return (
      n.topic.toLowerCase().includes(q) ||
      n.file_name.toLowerCase().includes(q) ||
      (n.subjects?.name || '').toLowerCase().includes(q) ||
      (n.subjects?.code || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6 animate-fade-in-up">
      <PageHeader
        tag="FACULTY NOTES"
        accent="blue"
        title="Notes Upload & Management"
        description="Upload study materials scoped by department, course, semester, and section (or All Sections)."
        actions={
          <button type="button" onClick={openCreateModal} className="btn-faculty">
            <Plus className="h-4 w-4" /> Upload Notes
          </button>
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

      <FilterBar
        search={search}
        onSearchChange={setSearch}
        placeholder="Search by topic, file name, or subject..."
      />

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : visibleNotes.length === 0 ? (
        <EmptyState
          icon={UploadCloud}
          title="No notes uploaded yet"
          description="Upload PDFs, slides, spreadsheets, documents, or images for your assigned students."
          action={
            <button type="button" onClick={openCreateModal} className="btn-primary">
              <Plus className="h-4 w-4" /> Upload First Note
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {visibleNotes.map((note) => (
            <div key={note.id} className="glass-card rounded-2xl p-5 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <StatusBadge tone="green">
                      {note.subjects?.code || 'SUB'} — {note.subjects?.name}
                    </StatusBadge>
                    <StatusBadge tone={note.all_sections ? 'neutral' : 'amber'}>
                      {note.all_sections ? 'All Sections' : `Section ${note.sections?.name || '—'}`}
                    </StatusBadge>
                    <StatusBadge tone={note.is_published ? 'green' : 'red'}>
                      {note.is_published ? 'Published' : 'Unpublished'}
                    </StatusBadge>
                  </div>
                  <h3 className="text-base font-display font-semibold text-white truncate">
                    {note.topic}
                  </h3>
                  {note.description && (
                    <p className="text-xs text-[#A0A0A0] mt-1 line-clamp-2">{note.description}</p>
                  )}
                </div>
              </div>

              <div className="rounded-xl bg-[#0B0B0B] border border-[#242424] p-3 flex items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2 min-w-0">
                  <FileText className="h-4 w-4 text-[#39FF88] shrink-0" />
                  <div className="min-w-0">
                    <p className="text-white truncate">{note.file_name}</p>
                    <p className="text-[11px] text-[#A0A0A0]">
                      {formatBytes(note.file_size)} • {new Date(note.created_at).toLocaleDateString()} •{' '}
                      {note.profiles?.full_name}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void handleDownload(note)}
                  className="btn-secondary py-1.5 px-2.5 text-xs shrink-0"
                >
                  <Download className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => void togglePublish(note)}
                  className="btn-secondary py-1.5 px-3 text-xs"
                >
                  {note.is_published ? (
                    <>
                      <EyeOff className="h-3.5 w-3.5" /> Unpublish
                    </>
                  ) : (
                    <>
                      <Eye className="h-3.5 w-3.5" /> Publish
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => openEditModal(note)}
                  className="btn-secondary py-1.5 px-3 text-xs"
                >
                  <Edit3 className="h-3.5 w-3.5" /> Edit / Replace
                </button>
                <button
                  type="button"
                  onClick={() => void handleDelete(note)}
                  className="btn-danger py-1.5 px-3 text-xs"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingNote ? 'Edit or Replace Notes' : 'Upload Course Notes'}
        subtitle="Supported: PDF, DOC/DOCX, PPT/PPTX, XLS/XLSX, Images, ZIP (max 25 MB)"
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
                setSubjectId('');
                setSectionId('');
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
                setSubjectId('');
                setSectionId('');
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
                setSubjectId('');
                setSectionId('');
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
            <label className="text-xs text-[#A0A0A0]">Section</label>
            <select
              value={sectionId}
              onChange={(e) => setSectionId(e.target.value)}
              disabled={allSections}
              className="input-field"
            >
              <option value="">{allSections ? 'All Sections selected' : 'Select section'}</option>
              {filteredSections.map((sec) => (
                <option key={sec.id} value={sec.id}>
                  Section {sec.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-end pb-2">
            <label className="inline-flex items-center gap-2 text-xs text-white cursor-pointer">
              <input
                type="checkbox"
                checked={allSections}
                onChange={(e) => {
                  setAllSections(e.target.checked);
                  if (e.target.checked) setSectionId('');
                }}
                className="accent-[#39FF88]"
              />
              Make available to All Sections
            </label>
          </div>

          <div className="space-y-1 sm:col-span-2">
            <label className="text-xs text-[#A0A0A0]">Topic Name</label>
            <input
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="Unit 2: B+ Trees & Query Optimization"
              className="input-field"
              required
            />
          </div>

          <div className="space-y-1 sm:col-span-2">
            <label className="text-xs text-[#A0A0A0]">Description</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Summary of covered concepts..."
              className="input-field"
            />
          </div>

          <div className="space-y-1 sm:col-span-2">
            <label className="text-xs text-[#A0A0A0]">
              {editingNote ? 'Replace File (optional)' : 'Upload File'}
            </label>
            <input
              type="file"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className="input-field file:mr-3 file:rounded-md file:border-0 file:bg-[#39FF88]/15 file:px-3 file:py-1 file:text-xs file:font-semibold file:text-[#39FF88]"
            />
          </div>

          {modalError && (
            <div className="sm:col-span-2 rounded-xl p-3 bg-[#FF1744]/10 border border-[#FF1744]/40 text-xs text-[#FF1744]">
              {modalError}
            </div>
          )}

          <div className="sm:col-span-2 flex items-center justify-between pt-2 border-t border-[#242424]">
            <label className="inline-flex items-center gap-2 text-xs text-white cursor-pointer">
              <input
                type="checkbox"
                checked={isPublished}
                onChange={(e) => setIsPublished(e.target.checked)}
                className="accent-[#39FF88]"
              />
              Publish immediately to eligible students
            </label>
            <div className="flex gap-2">
              <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">
                Cancel
              </button>
              <button type="submit" disabled={submitting} className="btn-primary">
                {submitting ? (
                  <>
                    <RefreshCw className="h-4 w-4 animate-spin" /> Saving...
                  </>
                ) : editingNote ? (
                  'Save Changes'
                ) : (
                  'Publish Notes'
                )}
              </button>
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
}
