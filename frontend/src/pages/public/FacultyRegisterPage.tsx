import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertTriangle, ArrowRight, ShieldCheck } from 'lucide-react';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { PublicLayout } from '@/layouts/PublicLayout';
import { facultyRegisterSchema, type FacultyRegisterFormValues } from '@/lib/validation';
import type { Department } from '@/types/database';

export function FacultyRegisterPage() {
  const navigate = useNavigate();
  const [departments, setDepartments] = useState<Department[]>([]);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FacultyRegisterFormValues>({
    resolver: zodResolver(facultyRegisterSchema),
  });

  const loadDepartments = async () => {
    if (!isSupabaseConfigured) {
      setCatalogError(
        'Supabase is not configured in frontend/.env. Connect local Supabase (Docker + supabase start) or a Supabase Cloud project to load departments.'
      );
      setCatalogLoading(false);
      return;
    }

    setCatalogLoading(true);
    setCatalogError(null);
    const { data, error } = await supabase.from('departments').select('*').order('name');
    if (error) {
      setCatalogError(
        `Cannot reach Supabase (${error.message}). Make sure Docker Desktop is running and local Supabase is started (npx supabase start).`
      );
    } else {
      setDepartments((data as Department[]) || []);
    }
    setCatalogLoading(false);
  };

  useEffect(() => {
    void loadDepartments();
  }, []);

  const onSubmit = async (values: FacultyRegisterFormValues) => {
    setErrorMsg(null);
    setSuccessMsg(null);
    const subjectList = values.assignedSubjects
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const { data, error } = await supabase.auth.signUp({
      email: values.email,
      password: values.password,
      options: {
        data: {
          registration_type: 'faculty',
          full_name: values.fullName,
          faculty_code: values.facultyCode,
          department_id: values.departmentId,
          designation: values.designation,
          requested_subjects: subjectList,
        },
      },
    });

    if (error) {
      setErrorMsg(error.message);
      return;
    }

    if (data.session) {
      navigate('/faculty');
    } else {
      setSuccessMsg(
        'Faculty access request submitted. An administrator must approve your account before portal access is enabled.'
      );
    }
  };

  return (
    <PublicLayout>
      <div className="min-h-[calc(100vh-8rem)] flex items-center justify-center p-4 py-10">
        <div className="w-full max-w-2xl glass-card glow-border-red rounded-2xl p-6 sm:p-8 shadow-glass space-y-6 animate-fade-in-up">
          <div className="flex items-center justify-between border-b border-[#242424] pb-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-[#FF1744]/10 border border-[#FF1744]/40 flex items-center justify-center">
                <ShieldCheck className="h-5 w-5 text-[#FF1744]" />
              </div>
              <div>
                <h1 className="text-xl font-display font-bold">Faculty Access Request</h1>
                <p className="text-xs text-[#A0A0A0]">
                  Requires administrator approval before faculty tools unlock
                </p>
              </div>
            </div>
            <Link to="/login" className="text-xs text-[#A0A0A0] hover:text-white">
              Back to Login
            </Link>
          </div>

          {catalogError && (
            <div className="rounded-xl p-3.5 bg-[#FF1744]/10 border border-[#FF1744]/40 text-xs text-white flex gap-2.5 items-start justify-between">
              <div className="flex gap-2.5 items-start">
                <AlertTriangle className="h-4 w-4 text-[#FF1744] shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="font-semibold text-[#FF1744]">Departments Unavailable</p>
                  <p className="text-[#A0A0A0] leading-relaxed">{catalogError}</p>
                </div>
              </div>
              <button type="button" onClick={() => void loadDepartments()} className="btn-secondary py-1 px-2.5 text-xs shrink-0">
                Retry
              </button>
            </div>
          )}

          {errorMsg && (
            <div className="rounded-lg p-3 bg-[#FF1744]/10 border border-[#FF1744]/40 text-xs text-[#FF1744]">
              {errorMsg}
            </div>
          )}
          {successMsg && (
            <div className="rounded-lg p-3 bg-[#39FF88]/10 border border-[#39FF88]/40 text-xs text-[#39FF88]">
              {successMsg}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-xs text-[#A0A0A0]">Full Name</label>
              <input
                {...register('fullName')}
                placeholder="Dr. Meera Krishnan"
                className="input-field"
              />
              {errors.fullName && <p className="text-xs text-[#FF1744]">{errors.fullName.message}</p>}
            </div>

            <div className="space-y-1">
              <label className="text-xs text-[#A0A0A0]">Faculty ID</label>
              <input
                {...register('facultyCode')}
                placeholder="FAC-CSE-104"
                className="input-field font-mono"
              />
              {errors.facultyCode && (
                <p className="text-xs text-[#FF1744]">{errors.facultyCode.message}</p>
              )}
            </div>

            <div className="space-y-1">
              <label className="text-xs text-[#A0A0A0]">Official Email</label>
              <input
                type="email"
                {...register('email')}
                placeholder="meera.k@career360.edu"
                className="input-field"
              />
              {errors.email && <p className="text-xs text-[#FF1744]">{errors.email.message}</p>}
            </div>

            <div className="space-y-1">
              <label className="text-xs text-[#A0A0A0]">Password</label>
              <input
                type="password"
                {...register('password')}
                placeholder="Minimum 8 characters"
                className="input-field"
              />
              {errors.password && <p className="text-xs text-[#FF1744]">{errors.password.message}</p>}
            </div>

            <div className="space-y-1">
              <label className="text-xs text-[#A0A0A0]">Department</label>
              <select
                {...register('departmentId')}
                disabled={catalogLoading || departments.length === 0}
                className="input-field"
              >
                <option value="">
                  {catalogLoading
                    ? 'Loading departments...'
                    : departments.length === 0
                    ? 'Connect Supabase to load departments'
                    : 'Select department'}
                </option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} ({d.code})
                  </option>
                ))}
              </select>
              {errors.departmentId && (
                <p className="text-xs text-[#FF1744]">{errors.departmentId.message}</p>
              )}
            </div>

            <div className="space-y-1">
              <label className="text-xs text-[#A0A0A0]">Designation</label>
              <input
                {...register('designation')}
                placeholder="Associate Professor"
                className="input-field"
              />
              {errors.designation && (
                <p className="text-xs text-[#FF1744]">{errors.designation.message}</p>
              )}
            </div>

            <div className="space-y-1 sm:col-span-2">
              <label className="text-xs text-[#A0A0A0]">
                Assigned / Requested Subjects (comma-separated)
              </label>
              <input
                {...register('assignedSubjects')}
                placeholder="CS501 Data Structures, CS502 DBMS"
                className="input-field"
              />
              {errors.assignedSubjects && (
                <p className="text-xs text-[#FF1744]">{errors.assignedSubjects.message}</p>
              )}
            </div>

            <div className="sm:col-span-2 pt-2">
              <button type="submit" disabled={isSubmitting} className="btn-danger w-full">
                {isSubmitting ? 'Submitting Request...' : 'Submit Faculty Request'}
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </form>
        </div>
      </div>
    </PublicLayout>
  );
}
