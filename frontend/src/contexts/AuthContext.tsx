import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import type { FacultyProfile, Profile, StudentProfile, UserRole } from '@/types/database';

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  studentProfile: StudentProfile | null;
  facultyProfile: FacultyProfile | null;
  loading: boolean;
  configured: boolean;
  refreshProfile: () => Promise<void>;
  signOut: () => Promise<void>;
  getHomePathForRole: (role?: UserRole | null) => string;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function getHomePathForRole(role?: UserRole | null): string {
  switch (role) {
    case 'student':
      return '/student';
    case 'faculty':
      return '/faculty';
    case 'placement_officer':
      return '/placement';
    case 'admin':
      return '/admin';
    default:
      return '/login';
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [studentProfile, setStudentProfile] = useState<StudentProfile | null>(null);
  const [facultyProfile, setFacultyProfile] = useState<FacultyProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const loadProfiles = useCallback(async (uid: string) => {
    const { data: profData, error: profErr } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', uid)
      .maybeSingle();

    if (profErr || !profData) {
      setProfile(null);
      setStudentProfile(null);
      setFacultyProfile(null);
      return;
    }

    const typedProfile = profData as Profile;
    setProfile(typedProfile);

    if (typedProfile.role === 'student') {
      const { data: sp } = await supabase
        .from('student_profiles')
        .select('*')
        .eq('user_id', uid)
        .maybeSingle();
      setStudentProfile((sp as StudentProfile) ?? null);
      setFacultyProfile(null);
    } else if (typedProfile.role === 'faculty') {
      const { data: fp } = await supabase
        .from('faculty_profiles')
        .select('*')
        .eq('user_id', uid)
        .maybeSingle();
      setFacultyProfile((fp as FacultyProfile) ?? null);
      setStudentProfile(null);
    } else {
      setStudentProfile(null);
      setFacultyProfile(null);
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    if (user?.id) {
      await loadProfiles(user.id);
    }
  }, [user?.id, loadProfiles]);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }

    let mounted = true;

    supabase.auth.getSession().then(async ({ data }) => {
      if (!mounted) return;
      setSession(data.session);
      setUser(data.session?.user ?? null);
      if (data.session?.user) {
        await loadProfiles(data.session.user.id);
      }
      if (mounted) setLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(async (_event, newSession) => {
      if (!mounted) return;
      setSession(newSession);
      setUser(newSession?.user ?? null);
      if (newSession?.user) {
        setLoading(true);
        await loadProfiles(newSession.user.id);
        if (mounted) setLoading(false);
      } else {
        setProfile(null);
        setStudentProfile(null);
        setFacultyProfile(null);
        setLoading(false);
      }
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, [loadProfiles]);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    setSession(null);
    setUser(null);
    setProfile(null);
    setStudentProfile(null);
    setFacultyProfile(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        session,
        user,
        profile,
        studentProfile,
        facultyProfile,
        loading,
        configured: isSupabaseConfigured,
        refreshProfile,
        signOut,
        getHomePathForRole,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
