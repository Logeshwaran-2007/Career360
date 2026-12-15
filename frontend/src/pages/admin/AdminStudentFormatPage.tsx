import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookMarked,
  GraduationCap,
  Plus,
  RotateCcw,
  Save,
  Sliders,
  Trash2,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import {
  DEFAULT_STUDENT_REGISTRATION_FORMAT,
  fetchAcademicCatalog,
  fetchStudentRegistrationFormat,
} from '@/services/academics';
import { PageHeader, SkeletonCard, StatusBadge } from '@/components/ui';
import type { CustomStudentField, Semester, StudentRegistrationFormat } from '@/types/database';

export function AdminStudentFormatPage() {
  const { user } = useAuth();
  const [format, setFormat] = useState<StudentRegistrationFormat>(DEFAULT_STUDENT_REGISTRATION_FORMAT);
  const [semesters, setSemesters] = useState<Semester[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [newFieldLabel, setNewFieldLabel] = useState('');
  const [newFieldPlaceholder, setNewFieldPlaceholder] = useState('');
  const [newFieldType, setNewFieldType] = useState<'text' | 'select'>('text');
  const [newFieldOptions, setNewFieldOptions] = useState('');
  const [newFieldRequired, setNewFieldRequired] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    const [fmt, cat] = await Promise.all([
      fetchStudentRegistrationFormat(),
      fetchAcademicCatalog(),
    ]);
    setFormat(fmt);
    setSemesters(cat.semesters);
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const toggleAllowedSemester = (semNum: number) => {
    setFormat((prev) => {
      const exists = prev.allowed_semester_numbers.includes(semNum);
      const next = exists
        ? prev.allowed_semester_numbers.filter((n) => n !== semNum)
        : [...prev.allowed_semester_numbers, semNum].sort((a, b) => a - b);
      return { ...prev, allowed_semester_numbers: next };
    });
  };

  const addCustomField = () => {
    const label = newFieldLabel.trim();
    if (!label) return;
    const key = label
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_|_$/g, '');
    if (!key || format.custom_fields.some((f) => f.key === key)) {
      setFeedback({ type: 'err', text: 'Enter a unique custom field label.' });
      return;
    }

    const field: CustomStudentField = {
      key,
      label,
      placeholder: newFieldPlaceholder.trim() || undefined,
      type: newFieldType,
      options:
        newFieldType === 'select'
          ? newFieldOptions
              .split(',')
              .map((o) => o.trim())
              .filter(Boolean)
          : undefined,
      required: newFieldRequired,
    };

    setFormat((prev) => ({
      ...prev,
      custom_fields: [...prev.custom_fields, field],
    }));
    setNewFieldLabel('');
    setNewFieldPlaceholder('');
    setNewFieldOptions('');
    setNewFieldRequired(false);
    setFeedback(null);
  };

  const removeCustomField = (key: string) => {
    setFormat((prev) => ({
      ...prev,
      custom_fields: prev.custom_fields.filter((f) => f.key !== key),
    }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);

    const { error } = await supabase.from('portal_settings').upsert(
      {
        key: 'student_registration_format',
        value: format,
        updated_by: user?.id || null,
      },
      { onConflict: 'key' }
    );

    if (error) {
      setFeedback({ type: 'err', text: error.message });
    } else {
      await supabase.rpc('write_audit_log', {
        p_action: 'student_format_updated',
        p_entity_type: 'portal_settings',
        p_entity_id: 'student_registration_format',
        p_new_values: format,
      });
      setFeedback({
        type: 'ok',
        text: 'Student login & registration format saved! New students immediately see this updated layout.',
      });
    }
    setSaving(false);
  };

  const availableSemNumbers = Array.from(
    new Set([1, 2, 3, 4, 5, 6, 7, 8, ...semesters.map((s) => s.semester_number)])
  ).sort((a, b) => a - b);

  if (loading) return <SkeletonCard rows={6} />;

  return (
    <div className="space-y-6 animate-fade-in-up">
      <PageHeader
        tag="STUDENT PORTAL FORMAT"
        accent="violet"
        title="Customize Student Login & Registration Format"
        description="Configure which fields, semesters, subjects, email domains, labels, and custom inputs appear when students sign up or log in."
        actions={
          <div className="flex flex-wrap gap-2">
            <Link to="/admin/courses" className="btn-secondary text-xs">
              <GraduationCap className="h-3.5 w-3.5" /> Add/Edit Semesters
            </Link>
            <Link to="/admin/subjects" className="btn-secondary text-xs">
              <BookMarked className="h-3.5 w-3.5" /> Add/Edit Subjects
            </Link>
          </div>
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

      <form onSubmit={handleSave} className="space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Branding, Labels & Login Hint */}
          <div className="glass-card rounded-2xl p-5 space-y-4">
            <div className="flex items-center gap-2 text-sm font-display font-semibold">
              <Sliders className="h-4 w-4 text-[#39FF88]" /> Headers, Labels & Email Policy
            </div>

            <div className="space-y-1">
              <label className="text-xs text-[#A0A0A0]">Registration Page Title</label>
              <input
                value={format.portal_title}
                onChange={(e) => setFormat({ ...format, portal_title: e.target.value })}
                className="input-field"
                required
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs text-[#A0A0A0]">Registration Subtitle</label>
              <input
                value={format.portal_subtitle}
                onChange={(e) => setFormat({ ...format, portal_subtitle: e.target.value })}
                className="input-field"
                required
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs text-[#A0A0A0]">Student Login Hint (shown on /login)</label>
              <textarea
                rows={2}
                value={format.login_hint}
                onChange={(e) => setFormat({ ...format, login_hint: e.target.value })}
                className="input-field"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs text-[#A0A0A0]">Student ID Field Label</label>
                <input
                  value={format.student_id_label}
                  onChange={(e) => setFormat({ ...format, student_id_label: e.target.value })}
                  placeholder="Student ID / Roll No"
                  className="input-field"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs text-[#A0A0A0]">Student ID Placeholder</label>
                <input
                  value={format.student_id_placeholder}
                  onChange={(e) => setFormat({ ...format, student_id_placeholder: e.target.value })}
                  placeholder="CSE2026-001"
                  className="input-field font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs text-[#A0A0A0]">Email Placeholder</label>
                <input
                  value={format.email_placeholder}
                  onChange={(e) => setFormat({ ...format, email_placeholder: e.target.value })}
                  placeholder="student@college.edu"
                  className="input-field"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs text-[#A0A0A0]">
                  Restrict Email Domain (optional)
                </label>
                <input
                  value={format.allowed_email_domain}
                  onChange={(e) => setFormat({ ...format, allowed_email_domain: e.target.value })}
                  placeholder="@student.tce.edu (leave blank for any)"
                  className="input-field font-mono"
                />
              </div>
            </div>
          </div>

          {/* Field Toggles & Allowed Semesters */}
          <div className="glass-card rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-display font-semibold">
                Visible Fields & Semester Filter
              </span>
              <StatusBadge tone="green">Live on /register/student</StatusBadge>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              {[
                { key: 'show_student_id', label: 'Show Student ID field' },
                { key: 'require_student_id', label: 'Require Student ID' },
                { key: 'show_year', label: 'Show Academic Year dropdown' },
                { key: 'show_semester', label: 'Show Semester dropdown' },
                { key: 'show_section', label: 'Show Section dropdown' },
                { key: 'show_subjects', label: 'Show Semester Subjects picker' },
                { key: 'require_subjects', label: 'Require at least 1 Subject' },
              ].map((toggle) => (
                <label
                  key={toggle.key}
                  className="flex items-center gap-2 p-2.5 rounded-xl bg-[#0B0B0B] border border-[#242424] cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={Boolean(format[toggle.key as keyof StudentRegistrationFormat])}
                    onChange={(e) =>
                      setFormat({ ...format, [toggle.key]: e.target.checked })
                    }
                    className="accent-[#39FF88]"
                  />
                  <span>{toggle.label}</span>
                </label>
              ))}
            </div>

            <div className="space-y-2 pt-2 border-t border-[#242424]">
              <p className="text-xs text-[#A0A0A0]">
                Filter Specific Semesters Shown on Student Registration (leave all unchecked to allow every semester):
              </p>
              <div className="flex flex-wrap gap-2">
                {availableSemNumbers.map((num) => {
                  const active = format.allowed_semester_numbers.includes(num);
                  return (
                    <button
                      key={num}
                      type="button"
                      onClick={() => toggleAllowedSemester(num)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-mono border transition ${
                        active
                          ? 'bg-[#39FF88]/15 border-[#39FF88] text-[#39FF88]'
                          : 'bg-[#0B0B0B] border-[#242424] text-[#A0A0A0] hover:text-white'
                      }`}
                    >
                      Sem {num}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Custom Fields Builder */}
        <div className="glass-card rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-display font-semibold">Custom Registration Fields</h2>
              <p className="text-xs text-[#A0A0A0]">
                Add any extra text or dropdown fields (e.g., Roll Number, Batch, Mentor, Residence Type) to the student signup form.
              </p>
            </div>
            <StatusBadge tone="neutral">{format.custom_fields.length} custom field(s)</StatusBadge>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 items-end">
            <div className="space-y-1">
              <label className="text-[11px] text-[#A0A0A0]">Field Label</label>
              <input
                value={newFieldLabel}
                onChange={(e) => setNewFieldLabel(e.target.value)}
                placeholder="e.g. Batch / Mentor"
                className="input-field text-xs"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] text-[#A0A0A0]">Type</label>
              <select
                value={newFieldType}
                onChange={(e) => setNewFieldType(e.target.value as 'text' | 'select')}
                className="input-field text-xs"
              >
                <option value="text">Text Input</option>
                <option value="select">Dropdown Select</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-[11px] text-[#A0A0A0]">
                {newFieldType === 'select' ? 'Options (comma-separated)' : 'Placeholder'}
              </label>
              {newFieldType === 'select' ? (
                <input
                  value={newFieldOptions}
                  onChange={(e) => setNewFieldOptions(e.target.value)}
                  placeholder="2023-2027, 2024-2028"
                  className="input-field text-xs"
                />
              ) : (
                <input
                  value={newFieldPlaceholder}
                  onChange={(e) => setNewFieldPlaceholder(e.target.value)}
                  placeholder="Enter value..."
                  className="input-field text-xs"
                />
              )}
            </div>
            <label className="flex items-center gap-2 text-xs p-2.5 rounded-xl bg-[#0B0B0B] border border-[#242424] cursor-pointer">
              <input
                type="checkbox"
                checked={newFieldRequired}
                onChange={(e) => setNewFieldRequired(e.target.checked)}
                className="accent-[#39FF88]"
              />
              Required
            </label>
            <button type="button" onClick={addCustomField} className="btn-secondary text-xs">
              <Plus className="h-3.5 w-3.5" /> Add Field
            </button>
          </div>

          {format.custom_fields.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 pt-2">
              {format.custom_fields.map((cf) => (
                <div
                  key={cf.key}
                  className="p-3 rounded-xl bg-[#0B0B0B] border border-[#242424] flex items-center justify-between text-xs"
                >
                  <div>
                    <p className="font-medium text-white">
                      {cf.label}{' '}
                      <span className="font-mono text-[10px] text-[#39FF88]">
                        ({cf.type}
                        {cf.required ? ' • required' : ''})
                      </span>
                    </p>
                    {cf.options && cf.options.length > 0 && (
                      <p className="text-[11px] text-[#A0A0A0]">Options: {cf.options.join(', ')}</p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => removeCustomField(cf.key)}
                    className="text-[#FF1744] p-1"
                    title="Remove field"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setFormat(DEFAULT_STUDENT_REGISTRATION_FORMAT)}
            className="btn-secondary text-xs"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset to Default Format
          </button>
          <button type="submit" disabled={saving} className="btn-primary">
            <Save className="h-4 w-4" /> {saving ? 'Saving Format...' : 'Save Student Portal Format'}
          </button>
        </div>
      </form>
    </div>
  );
}
