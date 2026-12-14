import { useCallback, useEffect, useState } from 'react';
import { Bookmark, BookOpen, Download, Eye, FileText, RefreshCw } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { formatBytes, getSignedDownloadUrl } from '@/services/storage';
import {
  EmptyState,
  FilterBar,
  Modal,
  PageHeader,
  SkeletonCard,
  StatusBadge,
} from '@/components/ui';
import type { Course, Department, NoteRow, Section, Semester, Subject } from '@/types/database';

export function StudentNotesPage() {
  const { studentProfile, refreshProfile } = useAuth();
  const [notes, setNotes] = useState<NoteRow[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [semesters, setSemesters] = useState<Semester[]>([]);
  const [scopeLabels, setScopeLabels] = useState<{
    department?: string;
    course?: string;
    semester?: string;
    section?: string;
  }>({});
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('');
  const [semesterFilter, setSemesterFilter] = useState('');
  const [onlyBookmarked, setOnlyBookmarked] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [previewNote, setPreviewNote] = useState<NoteRow | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);

  const loadNotes = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    const [notesRes, subRes, semRes, deptRes, courseRes, secRes] = await Promise.all([
      supabase
        .from('notes')
        .select('*, subjects(code, name), semesters(label, semester_number), sections(name), profiles(full_name)')
        .order('created_at', { ascending: false }),
      supabase.from('subjects').select('*').order('code'),
      supabase.from('semesters').select('*').order('semester_number'),
      supabase.from('departments').select('id, name, code'),
      supabase.from('courses').select('id, name'),
      supabase.from('sections').select('id, name'),
    ]);

    if (notesRes.error) {
      setErrorMsg(notesRes.error.message);
    } else {
      setNotes((notesRes.data as unknown as NoteRow[]) || []);
    }
    if (subRes.data) setSubjects(subRes.data as Subject[]);
    if (semRes.data) setSemesters(semRes.data as Semester[]);

    const deptList = (deptRes.data as Department[]) || [];
    const courseList = (courseRes.data as Course[]) || [];
    const semList = (semRes.data as Semester[]) || [];
    const secList = (secRes.data as Section[]) || [];

    if (studentProfile) {
      setScopeLabels({
        department: deptList.find((d) => d.id === studentProfile.department_id)?.code,
        course: courseList.find((c) => c.id === studentProfile.course_id)?.name,
        semester: semList.find((s) => s.id === studentProfile.semester_id)?.label,
        section: secList.find((sec) => sec.id === studentProfile.section_id)?.name,
      });
    }
    setLoading(false);
  }, [
    studentProfile?.department_id,
    studentProfile?.course_id,
    studentProfile?.semester_id,
    studentProfile?.section_id,
  ]);

  useEffect(() => {
    void loadNotes();
  }, [loadNotes]);

  const bookmarkedIds = studentProfile?.bookmarked_note_ids || [];

  const handleBookmark = async (noteId: string) => {
    setErrorMsg(null);
    const { error } = await supabase.rpc('toggle_note_bookmark', { p_note_id: noteId });
    if (error) {
      setErrorMsg(error.message);
      return;
    }
    await refreshProfile();
  };

  const handleDownload = async (note: NoteRow) => {
    setErrorMsg(null);
    try {
      const url = await getSignedDownloadUrl('note', note.id);
      window.open(url, '_blank', 'noopener,noreferrer');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Download failed');
    }
  };

  const handlePreview = async (note: NoteRow) => {
    setErrorMsg(null);
    setPreviewNote(note);
    setPreviewUrl(null);
    setPreviewLoading(true);
    try {
      const url = await getSignedDownloadUrl('note', note.id);
      setPreviewUrl(url);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Preview unavailable');
      setPreviewNote(null);
    } finally {
      setPreviewLoading(false);
    }
  };

  const visible = notes.filter((n) => {
    if (subjectFilter && n.subject_id !== subjectFilter) return false;
    if (semesterFilter && n.semester_id !== semesterFilter) return false;
    if (onlyBookmarked && !bookmarkedIds.includes(n.id)) return false;
    if (search) {
      const q = search.toLowerCase();
      return (
        n.topic.toLowerCase().includes(q) ||
        n.file_name.toLowerCase().includes(q) ||
        (n.description || '').toLowerCase().includes(q) ||
        (n.subjects?.name || '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  const isPreviewable = (mime: string) =>
    mime.includes('pdf') || mime.startsWith('image/');

  return (
    <div className="space-y-6 animate-fade-in-up">
      <PageHeader
        tag="NOTES LIBRARY"
        title="Authorized Course Notes"
        description={
          scopeLabels.department
            ? `Showing published notes for ${scopeLabels.department} • ${scopeLabels.course || '—'} • ${scopeLabels.semester || '—'} • Section ${scopeLabels.section || '—'} (plus All-Sections releases).`
            : 'Notes scoped to your department, course, semester, and section (plus All-Sections releases).'
        }
        actions={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void loadNotes()}
              className="btn-secondary"
              disabled={loading}
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /> Refresh
            </button>
            <button
              type="button"
              onClick={() => setOnlyBookmarked((v) => !v)}
              className={onlyBookmarked ? 'btn-primary' : 'btn-secondary'}
            >
              <Bookmark className="h-4 w-4" /> Bookmarked ({bookmarkedIds.length})
            </button>
          </div>
        }
      />

      {studentProfile &&
        (!studentProfile.department_id ||
          !studentProfile.course_id ||
          !studentProfile.semester_id ||
          !studentProfile.section_id) && (
          <div className="rounded-xl p-3 bg-[#FF1744]/10 border border-[#FF1744]/40 text-xs text-[#FF1744]">
            Your student profile is missing Department, Course, Semester, or Section assignment. Ask an administrator to assign your section in User Management so scoped notes appear.
          </div>
        )}

      {errorMsg && (
        <div className="rounded-xl p-3 bg-[#FF1744]/10 border border-[#FF1744]/40 text-xs text-[#FF1744]">
          {errorMsg}
        </div>
      )}

      <FilterBar
        search={search}
        onSearchChange={setSearch}
        placeholder="Search topics, filenames, or subjects..."
      >
        <select
          value={subjectFilter}
          onChange={(e) => setSubjectFilter(e.target.value)}
          className="input-field w-auto min-w-[160px]"
        >
          <option value="">All Subjects</option>
          {subjects.map((sub) => (
            <option key={sub.id} value={sub.id}>
              {sub.code} — {sub.name}
            </option>
          ))}
        </select>

        <select
          value={semesterFilter}
          onChange={(e) => setSemesterFilter(e.target.value)}
          className="input-field w-auto min-w-[140px]"
        >
          <option value="">All Semesters</option>
          {semesters.map((sem) => (
            <option key={sem.id} value={sem.id}>
              {sem.label}
            </option>
          ))}
        </select>
      </FilterBar>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : visible.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="No matching notes found"
          description="Notes published for your department, course, semester, and section will appear here."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {visible.map((note) => {
            const isSaved = bookmarkedIds.includes(note.id);
            return (
              <div key={note.id} className="glass-card rounded-2xl p-5 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap gap-1.5">
                      <StatusBadge tone="green">
                        {note.subjects?.code} — {note.subjects?.name}
                      </StatusBadge>
                      <StatusBadge tone="neutral">
                        {note.semesters?.label}
                      </StatusBadge>
                      <StatusBadge tone={note.all_sections ? 'neutral' : 'amber'}>
                        {note.all_sections ? 'All Sections' : `Section ${note.sections?.name || '—'}`}
                      </StatusBadge>
                    </div>
                    <h3 className="text-base font-display font-semibold text-white">
                      {note.topic}
                    </h3>
                    {note.description && (
                      <p className="text-xs text-[#A0A0A0] line-clamp-2">{note.description}</p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => void handleBookmark(note.id)}
                    aria-label="Bookmark note"
                    className={`p-2 rounded-lg border transition ${
                      isSaved
                        ? 'bg-[#39FF88]/15 border-[#39FF88]/40 text-[#39FF88]'
                        : 'bg-[#0B0B0B] border-[#242424] text-[#A0A0A0] hover:text-white'
                    }`}
                  >
                    <Bookmark className="h-4 w-4" fill={isSaved ? 'currentColor' : 'none'} />
                  </button>
                </div>

                <div className="rounded-xl bg-[#0B0B0B] border border-[#242424] p-3 flex items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <FileText className="h-4 w-4 text-[#39FF88] shrink-0" />
                    <div className="min-w-0">
                      <p className="text-white truncate">{note.file_name}</p>
                      <p className="text-[11px] text-[#A0A0A0]">
                        {formatBytes(note.file_size)} • {note.profiles?.full_name || 'Faculty'} •{' '}
                        {new Date(note.created_at).toLocaleDateString()}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {isPreviewable(note.mime_type) && (
                      <button
                        type="button"
                        onClick={() => void handlePreview(note)}
                        className="btn-secondary py-1.5 px-2.5 text-xs"
                        title="Preview file"
                      >
                        <Eye className="h-3.5 w-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => void handleDownload(note)}
                      className="btn-primary py-1.5 px-3 text-xs"
                    >
                      <Download className="h-3.5 w-3.5" /> Download
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        open={Boolean(previewNote)}
        onClose={() => {
          setPreviewNote(null);
          setPreviewUrl(null);
        }}
        title={previewNote?.topic || 'Document Preview'}
        subtitle={previewNote?.file_name}
        maxWidthClass="max-w-4xl"
      >
        {previewLoading ? (
          <div className="h-96 flex items-center justify-center text-xs font-mono text-[#A0A0A0]">
            GENERATING SIGNED PREVIEW URL...
          </div>
        ) : previewUrl && previewNote ? (
          previewNote.mime_type.includes('pdf') ? (
            <iframe
              src={previewUrl}
              title={previewNote.file_name}
              className="w-full h-[70vh] rounded-lg border border-[#242424] bg-black"
            />
          ) : (
            <img
              src={previewUrl}
              alt={previewNote.file_name}
              className="max-h-[70vh] mx-auto rounded-lg border border-[#242424]"
            />
          )
        ) : null}
      </Modal>
    </div>
  );
}
