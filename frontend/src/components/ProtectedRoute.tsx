import React from 'react';
import { Navigate, Outlet, useNavigate } from 'react-router-dom';
import { ShieldAlert, Clock, LogOut, Shield } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import type { UserRole } from '@/types/database';

interface ProtectedRouteProps {
  allowedRoles?: UserRole[];
  children?: React.ReactNode;
  unauthenticatedElement?: React.ReactNode;
}

export function ProtectedRoute({
  allowedRoles,
  children,
  unauthenticatedElement,
}: ProtectedRouteProps) {
  const { user, profile, loading, signOut, getHomePathForRole } = useAuth();
  const navigate = useNavigate();

  if (loading) {
    return (
      <div className="min-h-screen cyber-grid-bg flex items-center justify-center">
        <div className="glass-card rounded-xl p-6 flex items-center gap-3 border-[#242424]">
          <span className="h-3 w-3 rounded-full bg-[#39FF88] animate-pulse" />
          <span className="text-sm font-mono text-[#A0A0A0]">VERIFYING SESSION & ROLE...</span>
        </div>
      </div>
    );
  }

  if (!user || !profile) {
    if (unauthenticatedElement) {
      return <>{unauthenticatedElement}</>;
    }
    return <Navigate to="/login" replace />;
  }

  if (!profile.is_active) {
    return (
      <div className="min-h-screen cyber-grid-bg flex items-center justify-center p-4">
        <div className="glass-card max-w-md w-full rounded-2xl p-8 border-[#FF1744]/40 text-center space-y-4">
          <div className="mx-auto h-12 w-12 rounded-full bg-[#FF1744]/10 border border-[#FF1744]/40 flex items-center justify-center">
            <ShieldAlert className="h-6 w-6 text-[#FF1744]" />
          </div>
          <h1 className="text-xl font-display font-bold">Account Deactivated</h1>
          <p className="text-sm text-[#A0A0A0]">
            Your account ({profile.email}) is currently inactive. Contact a CAREER360 administrator to restore access.
          </p>
          <button
            onClick={() => void signOut()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#101010] border border-[#242424] hover:border-[#FF1744] text-sm text-white"
          >
            <LogOut className="h-4 w-4" /> Sign Out
          </button>
        </div>
      </div>
    );
  }

  // Faculty pending approval gate
  if (profile.role === 'faculty' && !profile.is_approved) {
    return (
      <div className="min-h-screen cyber-grid-bg flex items-center justify-center p-4">
        <div className="glass-card glow-border-amber max-w-lg w-full rounded-2xl p-8 space-y-5">
          <div className="flex items-center gap-3">
            <div className="h-11 w-11 rounded-xl bg-amber-500/10 border border-amber-500/40 flex items-center justify-center">
              <Clock className="h-5 w-5 text-amber-300" />
            </div>
            <div>
              <h1 className="text-xl font-display font-bold">Faculty Approval Pending</h1>
              <p className="text-xs font-mono text-[#A0A0A0]">{profile.email}</p>
            </div>
          </div>
          <p className="text-sm text-[#A0A0A0] leading-relaxed">
            Your faculty access request has been logged and is awaiting administrator verification.
            Faculty management tools remain locked until an admin approves your profile.
          </p>
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#242424]">
            <span className="text-xs font-mono text-amber-300">STATUS: PENDING_ADMIN_APPROVAL</span>
            <div className="flex items-center gap-2">
              <button
                onClick={async () => {
                  await signOut();
                  navigate('/admin');
                }}
                className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-violet-500/15 border border-violet-500/40 hover:bg-violet-500/25 text-xs text-violet-300 transition"
              >
                <Shield className="h-3.5 w-3.5" /> Admin Login
              </button>
              <button
                onClick={() => void signOut()}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0B0B0B] border border-[#242424] hover:border-white/30 text-sm text-white"
              >
                <LogOut className="h-4 w-4" /> Sign Out
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (allowedRoles && !allowedRoles.includes(profile.role)) {
    return <Navigate to={getHomePathForRole(profile.role)} replace />;
  }

  return children ? <>{children}</> : <Outlet />;
}
