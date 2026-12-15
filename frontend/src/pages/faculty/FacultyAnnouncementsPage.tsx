import { useCallback, useEffect, useState } from 'react';
import { Megaphone, Pin, Plus, Trash2 } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { EmptyState, Modal, PageHeader, SkeletonCard, StatusBadge } from '@/components/ui';
import type { AnnouncementRow, Section } from '@/types/database';

export function FacultyAnnouncementsPage() {
  const { user } = useAuth();
  const [items, setItems] = useState<AnnouncementRow[]>([]);
  const [sections, setSections] = useState<Section[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [priority, setPriority] = useState<'normal' | 'important' | 'urgent'>('normal');
  const [sectionId, setSectionId] = useState('');
  const [isPinned, setIsPinned] = useState(false);
  const [saving, setSaving] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    const [annRes, secRes] = await Promise.all([
      supabase
        .from('announcements')
        .select('*, profiles(full_name, role), sections(name)')
        .order('is_pinned', { ascending: false })
        .order('created_at', { ascending: false }),
      supabase.from('sections').select('*').order('name'),
    ]);
    setItems((annRes.data as unknown as AnnouncementRow[]) || []);
    setSections((secRes.data as Section[]) || []);
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.id || !title.trim() || !content.trim()) return;
    setSaving(true);
    await supabase.from('announcements').insert({
      author_id: user.id,
      section_id: sectionId || null,
      target_role: 'student',
      title: title.trim(),
      content: content.trim(),
      priority,
      is_pinned: isPinned,
    });
    setSaving(false);
    setModalOpen(false);
    setTitle('');
    setContent('');
    await loadAll();
  };

  return (
    <div className="space-y-6 animate-fade-in-up">
      <PageHeader
        tag="ANNOUNCEMENTS"
        accent="blue"
        title="Class & Campus Announcements"
        description="Broadcast important reminders, lab notices, and schedule updates to students."
        actions={
          <button type="button" onClick={() => setModalOpen(true)} className="btn-faculty">
            <Plus className="h-4 w-4" /> New Announcement
          </button>
        }
      />

      {loading ? (
        <SkeletonCard rows={4} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={Megaphone}
          title="No announcements published"
          description="Create your first announcement for students."
        />
      ) : (
        <div className="space-y-3">
          {items.map((ann) => (
            <div
              key={ann.id}
              className={`glass-card rounded-2xl p-5 space-y-2 ${
                ann.priority === 'urgent' ? 'glow-border-red' : ''
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge tone={ann.priority === 'urgent' ? 'red' : ann.priority === 'important' ? 'amber' : 'green'}>
                    {ann.priority}
                  </StatusBadge>
                  {ann.is_pinned && (
                    <StatusBadge tone="neutral">
                      <Pin className="h-3 w-3" /> Pinned
                    </StatusBadge>
                  )}
                  {ann.sections?.name && <StatusBadge tone="neutral">Section {ann.sections.name}</StatusBadge>}
                </div>
                {ann.author_id === user?.id && (
                  <button
                    type="button"
                    onClick={async () => {
                      await supabase.from('announcements').delete().eq('id', ann.id);
                      await loadAll();
                    }}
                    className="text-xs text-[#FF1744] inline-flex items-center gap-1"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Delete
                  </button>
                )}
              </div>
              <h3 className="text-base font-display font-semibold">{ann.title}</h3>
              <p className="text-xs text-[#A0A0A0] leading-relaxed">{ann.content}</p>
              <p className="text-[11px] font-mono text-[#A0A0A0]">
                By {ann.profiles?.full_name} • {new Date(ann.created_at).toLocaleString()}
              </p>
            </div>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Publish Announcement">
        <form onSubmit={handlePublish} className="space-y-4">
          <div className="space-y-1">
            <label className="text-xs text-[#A0A0A0]">Title</label>
            <input value={title} onChange={(e) => setTitle(e.target.value)} className="input-field" required />
          </div>
          <div className="space-y-1">
            <label className="text-xs text-[#A0A0A0]">Message</label>
            <textarea rows={3} value={content} onChange={(e) => setContent(e.target.value)} className="input-field" required />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs text-[#A0A0A0]">Priority</label>
              <select value={priority} onChange={(e) => setPriority(e.target.value as 'normal' | 'important' | 'urgent')} className="input-field">
                <option value="normal">Normal</option>
                <option value="important">Important</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-xs text-[#A0A0A0]">Target Section (optional)</label>
              <select value={sectionId} onChange={(e) => setSectionId(e.target.value)} className="input-field">
                <option value="">All Students</option>
                {sections.map((s) => (
                  <option key={s.id} value={s.id}>
                    Section {s.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <label className="inline-flex items-center gap-2 text-xs text-white cursor-pointer">
            <input type="checkbox" checked={isPinned} onChange={(e) => setIsPinned(e.target.checked)} className="accent-[#39FF88]" />
            Pin to top
          </label>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Publishing...' : 'Publish'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
