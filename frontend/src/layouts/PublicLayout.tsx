import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Menu, X, ArrowRight, LayoutDashboard } from 'lucide-react';
import { BrandLogo } from '@/components/ui';
import { useAuth } from '@/contexts/AuthContext';

export function PublicLayout({ children }: { children: React.ReactNode }) {
  const { user, profile, getHomePathForRole } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `text-sm transition ${
      isActive ? 'text-[#39FF88] font-medium' : 'text-[#A0A0A0] hover:text-white'
    }`;

  return (
    <div className="min-h-screen cyber-grid-bg flex flex-col">
      <header className="sticky top-0 z-40 border-b border-[#242424] bg-[#050505]/85 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <BrandLogo to="/" subtitle="Campus & Career OS" />

          <nav className="hidden md:flex items-center gap-7">
            <NavLink to="/" end className={navLinkClass}>
              Home
            </NavLink>
            <NavLink to="/features" className={navLinkClass}>
              Features
            </NavLink>
            <NavLink to="/about" className={navLinkClass}>
              About
            </NavLink>
            <NavLink to="/register/student" className={navLinkClass}>
              Student Signup
            </NavLink>
            <NavLink to="/register/faculty" className={navLinkClass}>
              Faculty Access
            </NavLink>
            <NavLink to="/admin/login" className={navLinkClass}>
              Admin
            </NavLink>
          </nav>

          <div className="hidden md:flex items-center gap-3">
            {user && profile ? (
              <Link to={getHomePathForRole(profile.role)} className="btn-primary">
                <LayoutDashboard className="h-4 w-4" /> Open Portal
              </Link>
            ) : (
              <>
                <Link to="/login" className="btn-secondary">
                  Sign In
                </Link>
                <Link to="/register/student" className="btn-primary">
                  Get Started <ArrowRight className="h-4 w-4" />
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle navigation menu"
            className="md:hidden p-2 rounded-lg border border-[#242424] bg-[#101010] text-white"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileOpen && (
          <div className="md:hidden border-t border-[#242424] bg-[#0B0B0B] px-4 py-4 space-y-3">
            <div className="flex flex-col space-y-2.5">
              <NavLink to="/" end className={navLinkClass} onClick={() => setMobileOpen(false)}>
                Home
              </NavLink>
              <NavLink to="/features" className={navLinkClass} onClick={() => setMobileOpen(false)}>
                Features
              </NavLink>
              <NavLink to="/about" className={navLinkClass} onClick={() => setMobileOpen(false)}>
                About
              </NavLink>
              <NavLink
                to="/register/student"
                className={navLinkClass}
                onClick={() => setMobileOpen(false)}
              >
                Student Registration
              </NavLink>
              <NavLink
                to="/register/faculty"
                className={navLinkClass}
                onClick={() => setMobileOpen(false)}
              >
                Faculty Access Request
              </NavLink>
              <NavLink
                to="/admin/login"
                className={navLinkClass}
                onClick={() => setMobileOpen(false)}
              >
                Admin Login
              </NavLink>
            </div>
            <div className="pt-3 border-t border-[#242424] flex flex-col gap-2">
              {user && profile ? (
                <Link
                  to={getHomePathForRole(profile.role)}
                  className="btn-primary w-full"
                  onClick={() => setMobileOpen(false)}
                >
                  Open Portal
                </Link>
              ) : (
                <>
                  <Link
                    to="/login"
                    className="btn-secondary w-full"
                    onClick={() => setMobileOpen(false)}
                  >
                    Sign In
                  </Link>
                  <Link
                    to="/register/student"
                    className="btn-primary w-full"
                    onClick={() => setMobileOpen(false)}
                  >
                    Student Register
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-[#242424] bg-[#0B0B0B]/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <BrandLogo to="/" size="sm" />
            <p className="text-xs text-[#A0A0A0]">
              Unified Student, Faculty, Placement & Administration Platform.
            </p>
          </div>
          <div className="flex flex-wrap gap-5 text-xs text-[#A0A0A0]">
            <Link to="/about" className="hover:text-white">
              About
            </Link>
            <Link to="/features" className="hover:text-white">
              Features
            </Link>
            <Link to="/login" className="hover:text-white">
              Portal Login
            </Link>
            <Link to="/admin" className="hover:text-[#FF1744]">
              Admin Login
            </Link>
            <Link to="/register/student" className="hover:text-white">
              Student Signup
            </Link>
            <Link to="/register/faculty" className="hover:text-white">
              Faculty Request
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
