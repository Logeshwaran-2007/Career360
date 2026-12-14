import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertTriangle, ArrowRight, Lock, Mail, Shield } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { PublicLayout } from '@/layouts/PublicLayout';
import { BrandLogo, StatusBadge } from '@/components/ui';
import { loginSchema, type LoginFormValues } from '@/lib/validation';

export function AdminLoginPage() {
  const { user, profile, configured, signOut, getHomePathForRole } = useAuth();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: 'admin@career360.edu' },
  });

  if (user && profile?.role === 'admin') {
    return <Navigate to="/admin" replace />;
  }

  const onAdminLogin = async (values: LoginFormValues) => {
    setErrorMsg(null);
    const { data, error } = await supabase.auth.signInWithPassword({
      email: values.email,
      password: values.password,
    });
    if (error) {
      setErrorMsg(error.message);
      return;
    }

    if (data.user) {
      const { data: prof } = await supabase
        .from('profiles')
        .select('role, is_active')
        .eq('id', data.user.id)
        .maybeSingle();

      if (!prof || prof.role !== 'admin') {
        await supabase.auth.signOut();
        setErrorMsg('Access denied: this account does not have Administrator privileges.');
        return;
      }
      if (!prof.is_active) {
        await supabase.auth.signOut();
        setErrorMsg('This administrator account is currently deactivated.');
      }
    }
  };

  return (
    <PublicLayout>
      <div className="min-h-[calc(100vh-8rem)] flex items-center justify-center p-4 py-12">
        <div className="w-full max-w-md space-y-6 animate-fade-in-up">
          <div className="text-center space-y-3">
            <div className="flex justify-center">
              <BrandLogo to="/" size="lg" />
            </div>
            <div className="flex justify-center">
              <StatusBadge tone="red">
                <Shield className="h-3 w-3" /> ADMINISTRATOR LOGIN
              </StatusBadge>
            </div>
            <h1 className="text-2xl font-display font-bold">Admin Control Access</h1>
            <p className="text-xs text-[#A0A0A0]">
              Sign in as an Administrator to approve faculty requests, manage departments, timetables,
              users, and inspect security audit logs.
            </p>
          </div>

          {!configured && (
            <div className="rounded-xl p-4 bg-[#FF1744]/10 border border-[#FF1744]/40 text-xs text-white flex gap-3 items-start">
              <AlertTriangle className="h-4 w-4 text-[#FF1744] shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-[#FF1744]">Supabase not configured</p>
                <p className="text-[#A0A0A0] mt-1">
                  Configure <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> in{' '}
                  <code>frontend/.env</code>.
                </p>
              </div>
            </div>
          )}

          {user && profile && profile.role !== 'admin' && (
            <div className="glass-card glow-border-red rounded-2xl p-5 space-y-3 text-xs">
              <p className="text-[#FF1744] font-semibold">
                Currently signed in as {profile.full_name} ({profile.role})
              </p>
              <p className="text-[#A0A0A0]">
                Sign out of your current session to sign in with an Administrator account, or return
                to your own portal.
              </p>
              <div className="flex gap-2">
                <Link to={getHomePathForRole(profile.role)} className="btn-secondary flex-1 text-xs">
                  Go to My Portal
                </Link>
                <button
                  type="button"
                  onClick={() => void signOut()}
                  className="btn-danger flex-1 text-xs"
                >
                  Sign Out
                </button>
              </div>
            </div>
          )}

          <div className="glass-card glow-border-red rounded-2xl p-6 sm:p-8 shadow-glass space-y-5">
            {errorMsg && (
              <div className="rounded-lg p-3 bg-[#FF1744]/10 border border-[#FF1744]/40 text-xs text-[#FF1744]">
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleSubmit(onAdminLogin)} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[#A0A0A0]">Admin Email</label>
                <div className="relative">
                  <Mail className="h-4 w-4 text-[#A0A0A0] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="email"
                    placeholder="admin@career360.edu"
                    {...register('email')}
                    className="input-field pl-10"
                  />
                </div>
                {errors.email && <p className="text-xs text-[#FF1744]">{errors.email.message}</p>}
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[#A0A0A0]">Admin Password</label>
                <div className="relative">
                  <Lock className="h-4 w-4 text-[#A0A0A0] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="password"
                    placeholder="••••••••"
                    {...register('password')}
                    className="input-field pl-10"
                  />
                </div>
                {errors.password && (
                  <p className="text-xs text-[#FF1744]">{errors.password.message}</p>
                )}
              </div>

              <button type="submit" disabled={isSubmitting} className="btn-danger w-full">
                {isSubmitting ? 'Verifying Admin...' : 'Sign In to Admin Panel'}
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            <div className="pt-4 border-t border-[#242424] flex items-center justify-between text-xs text-[#A0A0A0]">
              <Link to="/login" className="hover:text-white">
                ← Student / Faculty Login
              </Link>
              <span className="font-mono text-[11px]">Protected Bootstrap Only</span>
            </div>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
