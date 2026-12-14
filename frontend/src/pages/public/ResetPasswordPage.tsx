import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { KeyRound } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { resetPasswordSchema } from '@/lib/validation';

export function ResetPasswordPage() {
  const navigate = useNavigate();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<{ password: string; confirmPassword: string }>({
    resolver: zodResolver(resetPasswordSchema),
  });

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
    <div className="min-h-screen cyber-grid-bg flex items-center justify-center p-4">
      <div className="w-full max-w-md glass-card rounded-2xl p-6 sm:p-8 space-y-5">
        <div className="flex items-center gap-2">
          <KeyRound className="h-5 w-5 text-[#39FF88]" />
          <h1 className="text-xl font-display font-bold">Set New Password</h1>
        </div>
        {errorMsg && (
          <div className="p-3 rounded-lg bg-[#FF1744]/10 border border-[#FF1744]/40 text-xs text-[#FF1744]">
            {errorMsg}
          </div>
        )}
        {done ? (
          <p className="text-sm text-[#39FF88]">Password updated. Redirecting to login...</p>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-1">
              <label className="text-xs text-[#A0A0A0]">New Password</label>
              <input
                type="password"
                {...register('password')}
                className="w-full px-3 py-2 rounded-lg bg-[#0B0B0B] border border-[#242424] text-sm"
              />
              {errors.password && <p className="text-xs text-[#FF1744]">{errors.password.message}</p>}
            </div>
            <div className="space-y-1">
              <label className="text-xs text-[#A0A0A0]">Confirm Password</label>
              <input
                type="password"
                {...register('confirmPassword')}
                className="w-full px-3 py-2 rounded-lg bg-[#0B0B0B] border border-[#242424] text-sm"
              />
              {errors.confirmPassword && (
                <p className="text-xs text-[#FF1744]">{errors.confirmPassword.message}</p>
              )}
            </div>
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-2.5 rounded-lg bg-[#39FF88] text-[#050505] font-semibold text-sm"
            >
              Update Password
            </button>
          </form>
        )}
        <Link to="/login" className="block text-xs text-[#A0A0A0] hover:text-white">
          Return to login
        </Link>
      </div>
    </div>
  );
}
