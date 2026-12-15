import { useCallback, useEffect, useState } from 'react';
import { CheckSquare, Download, Save } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { fetchAcademicCatalog } from '@/services/academics';
import { EmptyState, PageHeader, SkeletonTable, StatusBadge } from '@/components/ui';
import type { AttendanceRow, Section, Subject } from '@/types/database';

interface SectionStudent {
  user_id: string;
  student_code: string;
  profiles: { full_name: string; email: string } | null;
}

type AttStatus = 'present' | 'absent' | 'late' | 'excused';

export function FacultyAttendancePage() {
  const { user } = useAuth();
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [sections, setSections] = useState<Section[]>([]);
  const [subjectId, setSubjectId] = useState('');
  const [sectionId, setSectionId] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));

  const [students, setStudents] = useState<SectionStudent[]>([]);
  const [marks, setMarks] = useState<Record<string, { status: AttStatus; remarks: string }>>({});
  const [summaryRows, setSummaryRows] = useState<AttendanceRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    fetchAcademicCatalog().then((cat) => {
      setSubjects(cat.subjects);
      setSections(cat.sections);
      if (cat.subjects[0]) setSubjectId(cat.subjects[0].id);
      if (cat.sections[0]) setSectionId(cat.sections[0].id);
      setLoading(false);
    });
  }, []);

  const loadRosterAndRecords = useCallback(async () => {
    if (!subjectId || !sectionId) return;
    setLoading(true);
    const [stuRes, attDayRes, attAllRes] = await Promise.all([
      supabase
        .from('student_profiles')
        .select('user_id, student_code, profiles!student_profiles_user_id_fkey(full_name, email)')
        .eq('section_id', sectionId)
        .order('student_code'),
      supabase
        .from('attendance')
        .select('*')
        .eq('subject_id', subjectId)
        .eq('section_id', sectionId)
        .eq('attendance_date', date),
      supabase
        .from('attendance')
        .select('*, profiles!attendance_student_id_fkey(full_name, email)')
        .eq('subject_id', subjectId)
        .eq('section_id', sectionId),
    ]);

    const stuList = (stuRes.data as unknown as SectionStudent[]) || [];
    setStudents(stuList);

    const existingMap: Record<string, { status: AttStatus; remarks: string }> = {};
    stuList.forEach((s) => {
      existingMap[s.user_id] = { status: 'present', remarks: '' };
    });
    ((attDayRes.data as AttendanceRow[]) || []).forEach((row) => {
      existingMap[row.student_id] = {
        status: row.status,
        remarks: row.remarks || '',
      };
    });
    setMarks(existingMap);
    setSummaryRows((attAllRes.data as unknown as AttendanceRow[]) || []);
    setLoading(false);
  }, [subjectId, sectionId, date]);

  useEffect(() => {
    if (subjectId && sectionId) {
      void loadRosterAndRecords();
    }
  }, [subjectId, sectionId, date, loadRosterAndRecords]);

  const handleSave = async () => {
    if (!user?.id || students.length === 0) return;
    setSaving(true);
    setFeedback(null);

    const payload = students.map((s) => ({
      student_id: s.user_id,
      subject_id: subjectId,
      section_id: sectionId,
      faculty_id: user.id,
      attendance_date: date,
      status: marks[s.user_id]?.status || 'present',
      remarks: marks[s.user_id]?.remarks.trim() || null,
    }));

    const { error } = await supabase
      .from('attendance')
      .upsert(payload, { onConflict: 'student_id,subject_id,attendance_date' });

    if (error) {
      setFeedback({ type: 'err', text: error.message });
    } else {
      setFeedback({
        type: 'ok',
        text: 'Attendance saved. Any modifications to existing entries are recorded in audit_logs.',
      });
      await loadRosterAndRecords();
    }
    setSaving(false);
  };

  const exportCsv = () => {
    const headers = ['Student ID', 'Name', 'Total Classes', 'Present/Late', 'Percentage'];
    const lines = students.map((s) => {
      const records = summaryRows.filter((r) => r.student_id === s.user_id);
      const present = records.filter((r) => r.status === 'present' || r.status === 'late').length;
      const pct = records.length > 0 ? Math.round((present / records.length) * 100) : 0;
      return [s.student_code, s.profiles?.full_name || '', records.length, present, `${pct}%`].join(',');
    });
    const blob = new Blob([[headers.join(','), ...lines].join('\n')], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `attendance_report_${date}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 animate-fade-in-up">
      <PageHeader
        tag="ATTENDANCE & AUDIT"
        accent="blue"
        title="Attendance Management"
        description="Mark or update class attendance with automatic backend audit trail logging."
        actions={
          <button
            type="button"
            onClick={exportCsv}
            disabled={students.length === 0}
            className="btn-secondary"
          >
            <Download className="h-4 w-4" /> Export Report CSV
          </button>
        }
      />

      <div className="glass-card rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="space-y-1">
          <label className="text-xs text-[#A0A0A0]">Subject</label>
          <select value={subjectId} onChange={(e) => setSubjectId(e.target.value)} className="input-field">
            {subjects.map((sub) => (
              <option key={sub.id} value={sub.id}>
                {sub.code} — {sub.name}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1">
          <label className="text-xs text-[#A0A0A0]">Section</label>
          <select value={sectionId} onChange={(e) => setSectionId(e.target.value)} className="input-field">
            {sections.map((sec) => (
              <option key={sec.id} value={sec.id}>
                Section {sec.name}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1">
          <label className="text-xs text-[#A0A0A0]">Date</label>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="input-field"
          />
        </div>
      </div>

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
        <SkeletonTable />
      ) : students.length === 0 ? (
        <EmptyState
          icon={CheckSquare}
          title="No enrolled students in this section"
          description="Students registered in this section (and assigned to your faculty scope) will appear here."
        />
      ) : (
        <div className="space-y-4">
          <div className="glass-card rounded-2xl overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#0B0B0B] border-b border-[#242424] font-mono text-[#A0A0A0]">
                <tr>
                  <th className="p-3.5">Student ID</th>
                  <th className="p-3.5">Name</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5">Remarks</th>
                  <th className="p-3.5 text-right">Term %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1A1A1A]">
                {students.map((s) => {
                  const current = marks[s.user_id] || { status: 'present' as AttStatus, remarks: '' };
                  const allForStu = summaryRows.filter((r) => r.student_id === s.user_id);
                  const pres = allForStu.filter((r) => r.status === 'present' || r.status === 'late').length;
                  const pct = allForStu.length > 0 ? Math.round((pres / allForStu.length) * 100) : 100;

                  return (
                    <tr key={s.user_id} className="hover:bg-[#141414]/60">
                      <td className="p-3.5 font-mono text-[#39FF88]">{s.student_code}</td>
                      <td className="p-3.5 font-medium">{s.profiles?.full_name}</td>
                      <td className="p-3.5">
                        <div className="flex flex-wrap gap-1.5">
                          {(['present', 'absent', 'late', 'excused'] as const).map((st) => (
                            <button
                              key={st}
                              type="button"
                              onClick={() =>
                                setMarks((prev) => ({
                                  ...prev,
                                  [s.user_id]: { ...current, status: st },
                                }))
                              }
                              className={`px-2.5 py-1 rounded-md font-mono uppercase text-[10px] border transition ${
                                current.status === st
                                  ? st === 'absent'
                                    ? 'bg-[#FF1744]/20 border-[#FF1744] text-[#FF1744]'
                                    : 'bg-[#39FF88]/20 border-[#39FF88] text-[#39FF88]'
                                  : 'bg-[#0B0B0B] border-[#242424] text-[#A0A0A0]'
                              }`}
                            >
                              {st}
                            </button>
                          ))}
                        </div>
                      </td>
                      <td className="p-3.5">
                        <input
                          value={current.remarks}
                          onChange={(e) =>
                            setMarks((prev) => ({
                              ...prev,
                              [s.user_id]: { ...current, remarks: e.target.value },
                            }))
                          }
                          placeholder="Optional remark"
                          className="input-field py-1.5 text-xs"
                        />
                      </td>
                      <td className="p-3.5 text-right">
                        <StatusBadge tone={pct < 75 ? 'red' : 'green'}>{pct}%</StatusBadge>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="flex justify-end">
            <button type="button" onClick={() => void handleSave()} disabled={saving} className="btn-primary">
              <Save className="h-4 w-4" /> {saving ? 'Saving...' : 'Save Attendance'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
