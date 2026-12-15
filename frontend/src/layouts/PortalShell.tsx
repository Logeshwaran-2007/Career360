import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import type { LucideIcon } from 'lucide-react';
import {
  Bell,
  ChevronLeft,
  ChevronRight,
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import { BrandLogo, StatusBadge } from '@/components/ui';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';

export interface NavItem {
  label: string;
  to: string;
  icon: LucideIcon;
  end?: boolean;
}

export interface NavGroup {
  title: string;
  items: NavItem[];
}

export type PortalTone = 'green' | 'blue' | 'violet' | 'amber' | 'neutral';

interface PortalShellProps {
  portalLabel: string;
  portalTone?: PortalTone;
  groups: NavGroup[];
  notificationPath?: string;
}

const ACTIVE_NAV_STYLES: Record<PortalTone, string> = {
  green: 'bg-[#39FF88]/12 text-[#39FF88] border-[#39FF88]/35 shadow-[inset_3px_0_0_#39FF88]',
  blue: 'bg-sky-400/12 text-sky-300 border-sky-400/35 shadow-[inset_3px_0_0_#38BDF8]',
  violet: 'bg-violet-500/15 text-violet-300 border-violet-500/40 shadow-[inset_3px_0_0_#8B5CF6]',
  amber: 'bg-amber-500/12 text-amber-300 border-amber-500/35 shadow-[inset_3px_0_0_#F59E0B]',
  neutral: 'bg-white/10 text-white border-white/25',
};

const AVATAR_STYLES: Record<PortalTone, string> = {
  green: 'text-[#39FF88] border-[#39FF88]/30 bg-[#39FF88]/10',
  blue: 'text-sky-300 border-sky-400/30 bg-sky-400/10',
  violet: 'text-violet-300 border-violet-500/35 bg-violet-500/15',
  amber: 'text-amber-300 border-amber-500/30 bg-amber-500/10',
  neutral: 'text-white border-[#242424] bg-[#101010]',
};

export function PortalShell({
  portalLabel,
  portalTone = 'green',
  groups,
  notificationPath,
}: PortalShellProps) {
  const { profile, user, signOut } = useAuth();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (!user?.id) return;
    let active = true;
    async function loadBadge() {
      if (profile?.role === 'student') {
        await supabase.rpc('generate_due_reminders');
      }
      const { count } = await supabase
        .from('notifications')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', user!.id)
        .eq('is_read', false);
      if (active && typeof count === 'number') setUnreadCount(count);
    }
    void loadBadge();
    return () => {
      active = false;
    };
  }, [user?.id, profile?.role]);

  const renderNavContent = (isMobile = false) => (
    <div className="flex flex-col h-full">
      <div className="h-16 px-4 flex items-center justify-between border-b border-[#242424] shrink-0">
        {!collapsed || isMobile ? (
          <BrandLogo to="/" size="sm" subtitle={portalLabel} />
        ) : (
          <BrandLogo to="/" size="sm" />
        )}
        {!isMobile ? (
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label="Toggle sidebar"
            className="p-1.5 rounded-lg border border-[#242424] bg-[#0B0B0B] text-[#A0A0A0] hover:text-white hover:border-white/20 transition"
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Close drawer"
            className="p-1.5 rounded-lg border border-[#242424] bg-[#0B0B0B] text-[#A0A0A0] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {groups.map((group) => (
          <div key={group.title} className="space-y-1">
            {(!collapsed || isMobile) && (
              <div className="px-2.5 pb-1 text-[10px] font-mono uppercase tracking-widest text-[#A0A0A0]/70">
                {group.title}
              </div>
            )}
            {group.items.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => isMobile && setMobileOpen(false)}
                  title={collapsed && !isMobile ? item.label : undefined}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-2.5 py-2 rounded-lg text-xs font-medium transition border ${
                      isActive
                        ? ACTIVE_NAV_STYLES[portalTone]
                        : 'text-[#A0A0A0] border-transparent hover:text-white hover:bg-[#141418]'
                    }`
                  }
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  {(!collapsed || isMobile) && <span className="truncate">{item.label}</span>}
                </NavLink>
              );
            })}
          </div>
        ))}
      </div>

      <div className="p-3 border-t border-[#242424] shrink-0">
        <button
          type="button"
          onClick={() => void signOut()}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-[#242424] bg-[#0B0B0B] text-xs text-[#A0A0A0] hover:text-white hover:border-white/25 hover:bg-[#141418] transition"
        >
          <LogOut className="h-4 w-4 shrink-0" />
          {(!collapsed || isMobile) && <span>Sign Out</span>}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen cyber-grid-bg flex">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:flex flex-col shrink-0 border-r border-[#242424] bg-[#0B0B0B]/95 backdrop-blur-md transition-all duration-200 ${
          collapsed ? 'w-[72px]' : 'w-64'
        }`}
      >
        {renderNavContent(false)}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-[85vw] bg-[#0B0B0B] border-r border-[#242424] flex flex-col">
            {renderNavContent(true)}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 border-b border-[#242424] bg-[#050505]/85 backdrop-blur-md px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 rounded-lg border border-[#242424] bg-[#101010] text-white"
            >
              <Menu className="h-4 w-4" />
            </button>
            <StatusBadge tone={portalTone}>{portalLabel}</StatusBadge>
            <span className="hidden sm:inline text-xs font-mono text-[#A0A0A0] truncate">
              {profile?.email}
            </span>
          </div>

          <div className="flex items-center gap-3">
            {notificationPath && (
              <Link
                to={notificationPath}
                aria-label="Notifications"
                className="relative p-2 rounded-lg border border-[#242424] bg-[#101010] text-[#A0A0A0] hover:text-white hover:border-white/20 transition"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#FF1744] text-[10px] font-mono font-bold text-white flex items-center justify-center">
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                )}
              </Link>
            )}
            <div className="hidden sm:flex items-center gap-2.5 pl-2 border-l border-[#242424]">
              <div
                className={`h-8 w-8 rounded-lg border flex items-center justify-center text-xs font-mono font-bold ${AVATAR_STYLES[portalTone]}`}
              >
                {(profile?.full_name || 'U').slice(0, 2).toUpperCase()}
              </div>
              <div className="leading-tight">
                <p className="text-xs font-medium text-white truncate max-w-[140px]">
                  {profile?.full_name}
                </p>
                <p className="text-[10px] font-mono uppercase text-[#A0A0A0]">{profile?.role}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => void signOut()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#242424] bg-[#101010] text-xs font-medium text-[#A0A0A0] hover:text-white hover:border-white/25 hover:bg-[#18181B] transition"
              title="Logout"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
