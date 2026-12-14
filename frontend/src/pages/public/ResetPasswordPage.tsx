import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertTriangle, CheckCircle2, KeyRound, Lock } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { PublicLayout } from '@/layouts/PublicLayout';
import { resetPasswordSchema } from '@/lib/validation';

export function ResetPasswordPage() {
  const navigate = useNavigate();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [checkingSession, setCheckingSession] = useState(true);
  const [hasRecoverySession, setHasRecoverySession] = useState(false);
  const [done, setDone] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<{ password: string; confirmPassword: string }>({
    resolver: zodResolver(resetPasswordSchema),
  });

  useEffect(() => {
    let mounted = true;

    const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    const searchParams = new URLSearchParams(window.location.search);
    const urlError =
      hashParams.get('error_description') ||
      searchParams.get('error_description') ||
      hashParams.get('error') ||
      searchParams.get('error');

    if (urlError) {
      setErrorMsg(decodeURIComponent(urlError.replace(/\+/g, ' ')));
      setCheckingSession(false);
      return;
    }

    const { data: authSub } = supabase.auth.onAuthStateChange((event, session) => {
      if (!mounted) return;
      if (event === 'PASSWORD_RECOVERY' || (event === 'SIGNED_IN' && session)) {
        setHasRecoverySession(true);
        setCheckingSession(false);
      }
    });

    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      if (data.session) {
        setHasRecoverySession(true);
      }
      setCheckingSession(false);
    });

    return () => {
      mounted = false;
      authSub.subscription.unsubscribe();
    };
  }, []);

  const onSubmit = async (values: { password: string; confirmPassword: string }) => {
    setErrorMsg(null);
    const { error } = await supabase.auth.updateUser({ password: values.password });
    if (error) {
      setErrorMsg(error.message);
      return;
    }
    setDone(true);
    setTimeout(() => navigate('/login'), 1500);
  };

  return (
    <PublicLayout>
      <div className="min-h-[calc(100vh-8rem)] flex items-center justify-center p-4 py-12">
        <div className="w-full max-w-md glass-card glow-border-green rounded-2xl p-6 sm:p-8 space-y-5">
          <div className="flex items-center gap-2">
            <KeyRound className="h-5 w-5 text-[#39FF88]" />
            <h1 className="text-xl font-display font-bold">Set New Password</h1>
          </div>

          {errorMsg && (
            <div className="p-3 rounded-lg bg-[#FF1744]/10 border border-[#FF1744]/40 text-xs text-[#FF1744] flex items-start gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {done ? (
            <div className="p-4 rounded-xl bg-[#39FF88]/10 border border-[#39FF88]/40 text-xs text-[#39FF88] flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>Password updated successfully. Redirecting to login...</span>
            </div>
          ) : checkingSession ? (
            <p className="text-xs font-mono text-[#A0A0A0]">VERIFYING RECOVERY SESSION...</p>
          ) : !hasRecoverySession ? (
            <div className="space-y-4 text-xs text-[#A0A0A0]">
              <p>
                No active password recovery token was detected. Request a new password reset link
                from the login page and open the link sent to your email.
              </p>
              <Link to="/login" className="btn-primary w-full">
                Back to Login
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[#A0A0A0]">New Password</label>
                <div className="relative">
                  <Lock className="h-4 w-4 text-[#A0A0A0] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="password"
                    placeholder="Minimum 8 characters"
                    {...register('password')}
                    className="input-field pl-10"
                  />
                </div>
                {errors.password && (
                  <p className="text-xs text-[#FF1744]">{errors.password.message}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[#A0A0A0]">Confirm Password</label>
                <div className="relative">
                  <Lock className="h-4 w-4 text-[#A0A0A0] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="password"
                    placeholder="Re-enter new password"
                    {...register('confirmPassword')}
                    className="input-field pl-10"
                  />
                </div>
                {errors.confirmPassword && (
                  <p className="text-xs text-[#FF1744]">{errors.confirmPassword.message}</p>
                )}
              </div>

              <button type="submit" disabled={isSubmitting} className="btn-primary w-full">
                {isSubmitting ? 'Updating Password...' : 'Update Password'}
              </button>
            </form>
          )}

          <Link to="/login" className="block text-xs text-[#A0A0A0] hover:text-white">
            Return to login →
          </Link>
        </div>
      </div>
    </PublicLayout>
  );
}
