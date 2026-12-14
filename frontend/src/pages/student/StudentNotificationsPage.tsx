import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, CheckCheck, ExternalLink, Trash2 } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { EmptyState, PageHeader, SkeletonCard, StatusBadge } from '@/components/ui';

interface NotificationRow {
  id: string;
  user_id: string;
  category: string;
  title: string;
  message: string;
  link: string | null;
  is_read: boolean;
  created_at: string;
}

const CATEGORIES = [
  'all',
  'notes',
  'assignment',
  'deadline',
  'timetable',
  'exam',
  'job',
  'interview',
  'feedback',
  'puzzle',
  'system',
];

export function StudentNotificationsPage() {
  const { user } = useAuth();
  const [items, setItems] = useState<NotificationRow[]>([]);
  const [category, setCategory] = useState('all');
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadNotifications = useCallback(async () => {
    if (!user?.id) return;
    setLoading(true);
    await supabase.rpc('generate_due_reminders');
    const { data } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(100);
    setItems((data as NotificationRow[]) || []);
    setLoading(false);
  }, [user?.id]);

  useEffect(() => {
    void loadNotifications();
  }, [loadNotifications]);

  const markRead = async (id: string, next: boolean) => {
    setItems((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: next } : n)));
    await supabase.from('notifications').update({ is_read: next }).eq('id', id);
  };

  const markAllRead = async () => {
    if (!user?.id) return;
    setItems((prev) => prev.map((n) => ({ ...n, is_read: true })));
    await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('user_id', user.id)
      .eq('is_read', false);
  };

  const deleteNotification = async (id: string) => {
    setItems((prev) => prev.filter((n) => n.id !== id));
    await supabase.from('notifications').delete().eq('id', id);
  };

  const visible = items.filter((n) => {
    if (category !== 'all' && n.category !== category) return false;
    if (unreadOnly && n.is_read) return false;
    return true;
  });

  const unreadCount = items.filter((n) => !n.is_read).length;

  return (
    <div className="space-y-6 animate-fade-in-up">
      <PageHeader
        tag="NOTIFICATION CENTER"
        title="Unified Notifications"
        description={`${unreadCount} unread notification(s) across academics, deadlines, exams, puzzles, and placements.`}
        actions={
          <>
            <button
              type="button"
              onClick={() => setUnreadOnly((v) => !v)}
              className={unreadOnly ? 'btn-primary' : 'btn-secondary'}
            >
              Unread Only ({unreadCount})
            </button>
            <button
              type="button"
              disabled={unreadCount === 0}
              onClick={() => void markAllRead()}
              className="btn-secondary"
            >
              <CheckCheck className="h-4 w-4" /> Mark All Read
            </button>
          </>
        }
      />

      <div className="flex flex-wrap gap-2">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            className={
              category === cat
                ? 'btn-primary py-1.5 px-3 text-xs capitalize'
                : 'btn-secondary py-1.5 px-3 text-xs capitalize'
            }
          >
            {cat}
          </button>
        ))}
      </div>

      {loading ? (
        <SkeletonCard rows={5} />
      ) : visible.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="No notifications in this view"
          description="You're caught up across notes, assignments, exams, timetables, puzzles, and jobs."
        />
      ) : (
        <div className="space-y-2.5">
          {visible.map((n) => (
            <div
              key={n.id}
              className={`glass-card rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                !n.is_read ? 'glow-border-green' : 'opacity-80'
              }`}
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge
                    tone={
                      ['deadline', 'interview', 'exam'].includes(n.category)
                        ? 'red'
                        : !n.is_read
                        ? 'green'
                        : 'neutral'
                    }
                  >
                    {n.category}
                  </StatusBadge>
                  {!n.is_read && <span className="h-2 w-2 rounded-full bg-[#39FF88]" />}
                  <span className="text-[11px] font-mono text-[#A0A0A0]">
                    {new Date(n.created_at).toLocaleString()}
                  </span>
                </div>
                <h3 className="text-sm font-semibold text-white">{n.title}</h3>
                <p className="text-xs text-[#A0A0A0]">{n.message}</p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {n.link && (
                  <Link
                    to={n.link}
                    onClick={() => !n.is_read && void markRead(n.id, true)}
                    className="btn-secondary py-1.5 px-3 text-xs"
                  >
                    Open <ExternalLink className="h-3.5 w-3.5" />
                  </Link>
                )}
                <button
                  type="button"
                  onClick={() => void markRead(n.id, !n.is_read)}
                  className="btn-secondary py-1.5 px-3 text-xs"
                >
                  {n.is_read ? 'Mark Unread' : 'Mark Read'}
                </button>
                <button
                  type="button"
                  onClick={() => void deleteNotification(n.id)}
                  className="btn-danger py-1.5 px-2.5 text-xs"
                  aria-label="Delete notification"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
