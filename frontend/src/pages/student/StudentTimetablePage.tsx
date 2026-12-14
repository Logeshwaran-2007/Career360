import { useEffect, useState } from 'react';
import { Calendar, Clock, MapPin, User } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { DAYS_OF_WEEK, getSubjectColor } from '@/services/academics';
import { EmptyState, PageHeader, SkeletonCard, StatusBadge } from '@/components/ui';
import type { TimetableRow } from '@/types/database';

export function StudentTimetablePage() {
  const { studentProfile } = useAuth();
  const [slots, setSlots] = useState<TimetableRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<'weekly' | 'daily'>('weekly');
  const todayDay = new Date().getDay() || 7;
  const [selectedDay, setSelectedDay] = useState(todayDay > 6 ? 1 : todayDay);

  useEffect(() => {
    async function load() {
      setLoading(true);
      const { data } = await supabase
        .from('timetables')
        .select('*, subjects(code, name), sections(name), profiles(full_name)')
        .eq('is_active', true)
        .order('day_of_week')
        .order('start_time');
      setSlots((data as unknown as TimetableRow[]) || []);
      setLoading(false);
    }
    void load();
  }, [studentProfile?.section_id]);

  return (
    <div className="space-y-6 animate-fade-in-up">
      <PageHeader
        tag="SMART SCHEDULE"
        title="My Class Timetable"
        description="Color-coded weekly and daily schedule for your enrolled section."
        actions={
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setView('weekly')}
              className={view === 'weekly' ? 'btn-primary' : 'btn-secondary'}
            >
              Weekly Grid
            </button>
            <button
              type="button"
              onClick={() => setView('daily')}
              className={view === 'daily' ? 'btn-primary' : 'btn-secondary'}
            >
              Day / Calendar
            </button>
          </div>
        }
      />

      {loading ? (
        <SkeletonCard rows={5} />
      ) : slots.length === 0 ? (
        <EmptyState
          icon={Calendar}
          title="No classes scheduled yet"
          description="Your section timetable has not been published by an administrator yet."
        />
      ) : view === 'weekly' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {DAYS_OF_WEEK.map((day) => {
            const daySlots = slots.filter((s) => s.day_of_week === day.value);
            return (
              <div
                key={day.value}
                className={`glass-card rounded-2xl p-4 space-y-3 ${
                  day.value === todayDay ? 'glow-border-green' : ''
                }`}
              >
                <div className="flex items-center justify-between border-b border-[#242424] pb-2">
                  <h3 className="text-sm font-display font-semibold flex items-center gap-2">
                    {day.label}
                    {day.value === todayDay && <StatusBadge tone="green">Today</StatusBadge>}
                  </h3>
                  <span className="text-xs font-mono text-[#A0A0A0]">{daySlots.length} classes</span>
                </div>
                {daySlots.length === 0 ? (
                  <p className="text-xs text-[#A0A0A0] py-4 text-center">No lectures</p>
                ) : (
                  <div className="space-y-2.5">
                    {daySlots.map((slot) => (
                      <div
                        key={slot.id}
                        className={`rounded-xl border p-3 text-xs space-y-1.5 ${getSubjectColor(
                          slot.subject_id
                        )}`}
                      >
                        <div className="flex items-center justify-between font-mono">
                          <span className="flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {slot.start_time.slice(0, 5)} – {slot.end_time.slice(0, 5)}
                          </span>
                          <span className="flex items-center gap-1">
                            <MapPin className="h-3 w-3" /> {slot.classroom}
                          </span>
                        </div>
                        <p className="font-semibold text-white">
                          {slot.subjects?.code} — {slot.subjects?.name}
                        </p>
                        <p className="text-[#A0A0A0] flex items-center gap-1">
                          <User className="h-3 w-3" /> {slot.profiles?.full_name} • Sec{' '}
                          {slot.sections?.name}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {DAYS_OF_WEEK.map((d) => (
              <button
                key={d.value}
                type="button"
                onClick={() => setSelectedDay(d.value)}
                className={selectedDay === d.value ? 'btn-primary py-1.5 px-3 text-xs' : 'btn-secondary py-1.5 px-3 text-xs'}
              >
                {d.label}
              </button>
            ))}
          </div>
          <div className="space-y-3">
            {slots
              .filter((s) => s.day_of_week === selectedDay)
              .map((slot) => (
                <div
                  key={slot.id}
                  className="glass-card rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <StatusBadge tone="green">
                      {slot.start_time.slice(0, 5)} – {slot.end_time.slice(0, 5)}
                    </StatusBadge>
                    <h3 className="text-base font-display font-semibold">
                      {slot.subjects?.code} — {slot.subjects?.name}
                    </h3>
                    <p className="text-xs text-[#A0A0A0]">
                      Faculty: {slot.profiles?.full_name} • Section {slot.sections?.name}
                    </p>
                  </div>
                  <div className="text-xs font-mono px-3 py-1.5 rounded-lg bg-[#0B0B0B] border border-[#242424]">
                    Room {slot.classroom}
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}
    </div>
  );
}
