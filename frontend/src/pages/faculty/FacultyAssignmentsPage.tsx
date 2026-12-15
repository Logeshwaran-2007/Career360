import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Calendar, FileCheck2, Plus, Trash2 } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { fetchAcademicCatalog } from '@/services/academics';
import { ALLOWED_NOTE_MIME_TYPES, validateUploadFile } from '@/services/storage';
import { EmptyState, Modal, PageHeader, SkeletonCard, StatusBadge } from '@/components/ui';
import type { AssignmentRow, Section, Subject } from '@/types/database';

export function FacultyAssignmentsPage() {
  const { user } = useAuth();
  const [assignments, setAssignments] = useState<AssignmentRow[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [sections, setSections] = useState<Section[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [subjectId, setSubjectId] = useState('');
  const [sectionId, setSectionId] = useState('');
  const [allSections, setAllSections] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [maxMarks, setMaxMarks] = useState(100);
  const [dueAt, setDueAt] = useState('');
  const [isPublished, setIsPublished] = useState(true);
  const [refFile, setRefFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const loadAll = useCallback(async () => {
    if (!user?.id) return;
    setLoading(true);
    const [catalog, assignRes] = await Promise.all([
      fetchAcademicCatalog(),
      supabase
        .from('assignments')
        .select('*, subjects(code, name), sections(name)')
        .eq('faculty_id', user.id)
        .order('due_at', { ascending: true }),
    ]);
    setSubjects(catalog.subjects);
    setSections(catalog.sections);
    if (assignRes.data) setAssignments(assignRes.data as unknown as AssignmentRow[]);
    setLoading(false);
  }, [user?.id]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.id) return;
    setFeedback(null);

    if (!subjectId || !title.trim() || !description.trim() || !dueAt) {
      setFeedback({ type: 'err', text: 'Subject, title, description, and deadline are required.' });
      return;
    }
    if (!allSections && !sectionId) {
      setFeedback({ type: 'err', text: 'Select a section or enable All Sections.' });
      return;
    }

    setSubmitting(true);
    try {
      let refPath: string | null = null;
      let refName: string | null = null;

      if (refFile) {
        const err = validateUploadFile(refFile, ALLOWED_NOTE_MIME_TYPES);
        if (err) {
          setFeedback({ type: 'err', text: err });
          setSubmitting(false);
          return;
        }
        const safeName = refFile.name.replace(/[^a-zA-Z0-9._-]/g, '_');
        const path = `${user.id}/assignment-refs/${Date.now()}_${safeName}`;
        const { error: upErr } = await supabase.storage.from('notes').upload(path, refFile);
        if (upErr) throw upErr;
        refPath = path;
        refName = refFile.name;
      }

      const { error } = await supabase.from('assignments').insert({
        faculty_id: user.id,
        subject_id: subjectId,
        section_id: allSections ? null : sectionId,
        all_sections: allSections,
        title: title.trim(),
        description: description.trim(),
        reference_file_path: refPath,
        reference_file_name: refName,
        max_marks: maxMarks,
        due_at: new Date(dueAt).toISOString(),
        is_published: isPublished,
      });

      if (error) throw error;
      setFeedback({ type: 'ok', text: 'Assignment published.' });
      setModalOpen(false);
      setTitle('');
      setDescription('');
      setRefFile(null);
      await loadAll();
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'Failed to create assignment' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    const { error } = await supabase.from('assignments').delete().eq('id', id);
    if (error) setFeedback({ type: 'err', text: error.message });
    else await loadAll();
  };

  const selectedSubject = subjects.find((s) => s.id === subjectId);
  const matchingSections = selectedSubject
    ? sections.filter((sec) => sec.semester_id === selectedSubject.semester_id)
    : sections;

  return (
    <div className="space-y-6 animate-fade-in-up">
      <PageHeader
        tag="FACULTY ASSIGNMENTS"
        accent="blue"
        title="Assignment Management"
        description="Create coursework tasks, attach reference briefs, and manage deadlines."
        actions={
          <>
            <Link to="/faculty/submissions" className="btn-secondary">
              <FileCheck2 className="h-4 w-4" /> Review Submissions
            </Link>
            <button type="button" onClick={() => setModalOpen(true)} className="btn-faculty">
              <Plus className="h-4 w-4" /> Create Assignment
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
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : assignments.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="No assignments created yet"
          description="Publish your first assignment with a deadline and optional reference attachment."
          action={
            <button type="button" onClick={() => setModalOpen(true)} className="btn-primary">
              <Plus className="h-4 w-4" /> Create Assignment
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {assignments.map((a) => {
            const overdue = new Date(a.due_at).getTime() < Date.now();
            return (
              <div key={a.id} className="glass-card rounded-2xl p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-1.5">
                    <StatusBadge tone="green">
                      {a.subjects?.code} — {a.subjects?.name}
                    </StatusBadge>
                    <StatusBadge tone="neutral">
                      {a.all_sections ? 'All Sections' : `Section ${a.sections?.name}`}
                    </StatusBadge>
                  </div>
                  <StatusBadge tone={overdue ? 'red' : 'amber'}>
                    Due {new Date(a.due_at).toLocaleDateString()}
                  </StatusBadge>
                </div>

                <div>
                  <h3 className="text-base font-display font-semibold">{a.title}</h3>
                  <p className="text-xs text-[#A0A0A0] mt-1 line-clamp-2">{a.description}</p>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-[#242424] text-xs">
                  <span className="font-mono text-[#A0A0A0] flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-[#39FF88]" /> Max Marks: {a.max_marks}
                  </span>
                  <div className="flex gap-2">
                    <Link
                      to={`/faculty/submissions?assignment=${a.id}`}
                      className="btn-secondary py-1.5 px-3 text-xs"
                    >
                      Submissions
                    </Link>
                    <button
                      type="button"
                      onClick={() => void handleDelete(a.id)}
                      className="btn-danger py-1.5 px-2.5 text-xs"
                      aria-label="Delete assignment"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Create Assignment"
        subtitle="Students in matching subject and section will be able to submit work"
        maxWidthClass="max-w-xl"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-xs text-[#A0A0A0]">Subject</label>
              <select
                value={subjectId}
                onChange={(e) => {
                  setSubjectId(e.target.value);
                  setSectionId('');
                }}
                className="input-field"
                required
              >
                <option value="">Select subject</option>
                {subjects.map((sub) => (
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
                <option value="">{allSections ? 'All Sections' : 'Select section'}</option>
                {matchingSections.map((sec) => (
                  <option key={sec.id} value={sec.id}>
                    Section {sec.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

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
            Assign to All Sections
          </label>

          <div className="space-y-1">
            <label className="text-xs text-[#A0A0A0]">Assignment Title</label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Lab 3: Implement Dijkstra & Bellman-Ford"
              className="input-field"
              required
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs text-[#A0A0A0]">Instructions</label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Include complexity analysis and test outputs in PDF..."
              className="input-field"
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-xs text-[#A0A0A0]">Max Marks</label>
              <input
                type="number"
                min={1}
                value={maxMarks}
                onChange={(e) => setMaxMarks(Number(e.target.value))}
                className="input-field"
                required
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs text-[#A0A0A0]">Deadline</label>
              <input
                type="datetime-local"
                value={dueAt}
                onChange={(e) => setDueAt(e.target.value)}
                className="input-field"
                required
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs text-[#A0A0A0]">Reference File (optional)</label>
            <input
              type="file"
              onChange={(e) => setRefFile(e.target.files?.[0] || null)}
              className="input-field file:mr-3 file:rounded-md file:border-0 file:bg-[#39FF88]/15 file:px-3 file:py-1 file:text-xs file:font-semibold file:text-[#39FF88]"
            />
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-[#242424]">
            <label className="inline-flex items-center gap-2 text-xs text-white cursor-pointer">
              <input
                type="checkbox"
                checked={isPublished}
                onChange={(e) => setIsPublished(e.target.checked)}
                className="accent-[#39FF88]"
              />
              Publish immediately
            </label>
            <div className="flex gap-2">
              <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">
                Cancel
              </button>
              <button type="submit" disabled={submitting} className="btn-primary">
                {submitting ? 'Publishing...' : 'Create Assignment'}
              </button>
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
}
