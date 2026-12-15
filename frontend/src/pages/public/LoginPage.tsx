import { useEffect, useState } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertTriangle, ArrowRight, KeyRound, Mail, Shield, Terminal } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import {
  DEFAULT_STUDENT_REGISTRATION_FORMAT,
  fetchStudentRegistrationFormat,
} from '@/services/academics';
import { PublicLayout } from '@/layouts/PublicLayout';
import { BrandLogo, PasswordInput, StatusBadge } from '@/components/ui';
import {
  forgotPasswordSchema,
  loginSchema,
  type LoginFormValues,
} from '@/lib/validation';

type PortalTab = 'student' | 'faculty' | 'placement' | 'admin';

const PORTAL_HINTS: Record<PortalTab, { label: string; placeholder: string; note: string }> = {
  student: {
    label: 'Student',
    placeholder: 'student@career360.edu',
    note: 'Access coursework, notes, coding arena, resume builder, and job tracker.',
  },
  faculty: {
    label: 'Faculty',
    placeholder: 'faculty@career360.edu',
    note: 'Approved faculty manage notes, assignments, submissions, attendance, and exams.',
  },
  placement: {
    label: 'Placement',
    placeholder: 'placement@career360.edu',
    note: 'Placement Officers publish verified jobs and manage target role skill matrices.',
  },
  admin: {
    label: 'Admin',
    placeholder: 'admin@career360.edu',
    note: 'Admin accounts are provisioned via protected setup (npm run bootstrap:admin) — default local email: admin@career360.edu.',
  },
};

export function LoginPage() {
  const { user, profile, configured, getHomePathForRole } = useAuth();
  const [searchParams] = useSearchParams();
  const initialPortal = (searchParams.get('portal') as PortalTab) || 'student';
  const [portalTab, setPortalTab] = useState<PortalTab>(
    PORTAL_HINTS[initialPortal] ? initialPortal : 'student'
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [forgotMode, setForgotMode] = useState(false);
  const [studentFormat, setStudentFormat] = useState(DEFAULT_STUDENT_REGISTRATION_FORMAT);

  const {
    register,
    handleSubmit,
    setValue,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
  });

  const forgotForm = useForm<{ email: string }>({
    resolver: zodResolver(forgotPasswordSchema),
  });

  useEffect(() => {
    void fetchStudentRegistrationFormat().then(setStudentFormat);
  }, []);

  useEffect(() => {
    const p = searchParams.get('portal') as PortalTab | null;
    if (p && PORTAL_HINTS[p]) {
      setPortalTab(p);
      if (p === 'admin') setValue('email', 'admin@career360.edu');
      if (p === 'placement') setValue('email', 'placement@career360.edu');
    }
  }, [searchParams, setValue]);

  if (user && profile) {
    return <Navigate to={getHomePathForRole(profile.role)} replace />;
  }

  const onLogin = async (values: LoginFormValues) => {
    setErrorMsg(null);
    setInfoMsg(null);
    const { error } = await supabase.auth.signInWithPassword({
      email: values.email,
      password: values.password,
    });
    if (error) {
      setErrorMsg(error.message);
    }
  };

  const onForgot = async (values: { email: string }) => {
    setErrorMsg(null);
    setInfoMsg(null);
    const targetEmail = values.email.trim();
    const { error } = await supabase.auth.resetPasswordForEmail(targetEmail, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    if (error) {
      setErrorMsg(error.message);
    } else {
      const isLocal =
        window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
      setInfoMsg(
        isLocal
          ? `Password reset email triggered for ${targetEmail}. If external SMTP is configured, check your inbox; in local Docker dev without external SMTP, open Mailpit at http://127.0.0.1:54324 to view the reset link.`
          : `Password reset instructions sent to ${targetEmail} if the account exists.`
      );
    }
  };

  return (
    <PublicLayout>
      <div className="min-h-[calc(100vh-8rem)] flex items-center justify-center p-4 py-12">
        <div className="w-full max-w-md space-y-6 animate-fade-in-up">
          <div className="text-center space-y-3">
            <div className="flex justify-center">
              <BrandLogo to="" size="lg" />
            </div>
            <div className="flex justify-center">
              <StatusBadge
                tone={
                  portalTab === 'admin'
                    ? 'violet'
                    : portalTab === 'placement'
                    ? 'amber'
                    : portalTab === 'faculty'
                    ? 'blue'
                    : 'green'
                }
              >
                <Terminal className="h-3 w-3" /> {PORTAL_HINTS[portalTab].label.toUpperCase()} PORTAL LOGIN
              </StatusBadge>
            </div>
            <p className="text-sm text-[#A0A0A0]">
              Sign in with your institutional credentials. Roles are resolved securely on the server.
            </p>
          </div>

          {!configured && (
            <div className="rounded-xl p-4 bg-[#FF1744]/10 border border-[#FF1744]/40 text-xs text-white flex gap-3 items-start">
              <AlertTriangle className="h-4 w-4 text-[#FF1744] shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-[#FF1744]">Supabase not configured in frontend/.env</p>
                <p className="text-[#A0A0A0] mt-1">
                  Set <code className="text-white">VITE_SUPABASE_URL</code> and{' '}
                  <code className="text-white">VITE_SUPABASE_ANON_KEY</code> to connect live authentication.
                </p>
              </div>
            </div>
          )}

          <div
            className={`glass-card rounded-2xl p-6 sm:p-8 shadow-glass space-y-5 ${
              portalTab === 'admin'
                ? 'glow-border-violet'
                : portalTab === 'placement'
                ? 'glow-border-amber'
                : portalTab === 'faculty'
                ? 'glow-border-blue'
                : 'glow-border-green'
            }`}
          >
            {/* Portal Role Switcher */}
            <div className="grid grid-cols-4 gap-1.5 p-1 rounded-xl bg-[#0B0B0B] border border-[#242424]">
              {(Object.keys(PORTAL_HINTS) as PortalTab[]).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => {
                    setPortalTab(tab);
                    if (tab === 'admin') setValue('email', 'admin@career360.edu');
                    else if (tab === 'placement') setValue('email', 'placement@career360.edu');
                  }}
                  className={`py-1.5 rounded-lg text-xs font-medium transition ${
                    portalTab === tab
                      ? tab === 'admin'
                        ? 'bg-[#8B5CF6] text-white font-semibold'
                        : tab === 'placement'
                        ? 'bg-[#F59E0B] text-[#050505] font-semibold'
                        : tab === 'faculty'
                        ? 'bg-[#38BDF8] text-[#050505] font-semibold'
                        : 'bg-[#39FF88] text-[#050505] font-semibold'
                      : 'text-[#A0A0A0] hover:text-white'
                  }`}
                >
                  {PORTAL_HINTS[tab].label}
                </button>
              ))}
            </div>

            <div className="rounded-xl p-3 bg-[#0B0B0B] border border-[#242424] text-xs text-[#A0A0A0] flex items-start gap-2">
              <Shield
                className={`h-4 w-4 shrink-0 mt-0.5 ${
                  portalTab === 'admin'
                    ? 'text-violet-400'
                    : portalTab === 'placement'
                    ? 'text-amber-400'
                    : portalTab === 'faculty'
                    ? 'text-sky-400'
                    : 'text-[#39FF88]'
                }`}
              />
              <span>
                {portalTab === 'student' ? studentFormat.login_hint : PORTAL_HINTS[portalTab].note}
              </span>
            </div>

            {errorMsg && (
              <div className="rounded-lg p-3 bg-[#FF1744]/10 border border-[#FF1744]/40 text-xs text-[#FF1744]">
                {errorMsg}
              </div>
            )}
            {infoMsg && (
              <div className="rounded-lg p-3 bg-[#39FF88]/10 border border-[#39FF88]/40 text-xs text-[#39FF88]">
                {infoMsg}
              </div>
            )}

            {!forgotMode ? (
              <form onSubmit={handleSubmit(onLogin)} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-[#A0A0A0]">Email Address</label>
                  <div className="relative">
                    <Mail className="h-4 w-4 text-[#A0A0A0] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="email"
                      placeholder={
                        portalTab === 'student'
                          ? studentFormat.email_placeholder || PORTAL_HINTS.student.placeholder
                          : PORTAL_HINTS[portalTab].placeholder
                      }
                      {...register('email')}
                      className="input-field pl-10"
                    />
                  </div>
                  {errors.email && <p className="text-xs text-[#FF1744]">{errors.email.message}</p>}
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-medium text-[#A0A0A0]">Password</label>
                    <button
                      type="button"
                      onClick={() => {
                        const currentEmail = getValues('email');
                        if (currentEmail) forgotForm.setValue('email', currentEmail);
                        setForgotMode(true);
                        setErrorMsg(null);
                        setInfoMsg(null);
                      }}
                      className="text-xs text-[#A0A0A0] hover:text-[#39FF88]"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <PasswordInput
                    showLeftIcon
                    placeholder="••••••••"
                    {...register('password')}
                  />
                  {errors.password && (
                    <p className="text-xs text-[#FF1744]">{errors.password.message}</p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className={`w-full ${
                    portalTab === 'admin'
                      ? 'btn-admin'
                      : portalTab === 'placement'
                      ? 'btn-placement'
                      : portalTab === 'faculty'
                      ? 'btn-faculty'
                      : 'btn-primary'
                  }`}
                >
                  {isSubmitting ? 'Authenticating...' : `Sign In as ${PORTAL_HINTS[portalTab].label}`}
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>
            ) : (
              <form onSubmit={forgotForm.handleSubmit(onForgot)} className="space-y-4">
                <div className="flex items-center gap-2 text-sm font-medium">
                  <KeyRound className="h-4 w-4 text-[#39FF88]" />
                  Reset Password
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-[#A0A0A0]">Account Email</label>
                  <div className="relative">
                    <Mail className="h-4 w-4 text-[#A0A0A0] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="email"
                      placeholder="you@career360.edu"
                      {...forgotForm.register('email')}
                      className="input-field pl-10"
                    />
                  </div>
                  {forgotForm.formState.errors.email && (
                    <p className="text-xs text-[#FF1744]">
                      {forgotForm.formState.errors.email.message}
                    </p>
                  )}
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setForgotMode(false)}
                    className="btn-secondary flex-1"
                  >
                    Back
                  </button>
                  <button
                    type="submit"
                    disabled={forgotForm.formState.isSubmitting}
                    className="btn-primary flex-1"
                  >
                    Send Link
                  </button>
                </div>
              </form>
            )}

            <div className="pt-4 border-t border-[#242424] flex flex-col sm:flex-row gap-2 justify-between text-xs text-[#A0A0A0]">
              <Link to="/register/student" className="hover:text-[#39FF88] transition">
                Register as Student →
              </Link>
              <Link to="/register/faculty" className="hover:text-sky-400 transition">
                Request Faculty Access →
              </Link>
            </div>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
