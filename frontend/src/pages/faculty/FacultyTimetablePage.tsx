import { useEffect, useState } from 'react';
import { Calendar, Clock, Coffee, MapPin } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { DAYS_OF_WEEK, getSubjectColor } from '@/services/academics';
import { EmptyState, PageHeader, SkeletonCard, StatusBadge } from '@/components/ui';
import type { TimetableRow } from '@/types/database';

const STANDARD_PERIODS = [
  { start: '09:00', end: '10:00' },
  { start: '10:00', end: '11:00' },
  { start: '11:00', end: '12:00' },
  { start: '13:00', end: '14:00' },
  { start: '14:00', end: '15:00' },
  { start: '15:00', end: '16:00' },
];

export function FacultyTimetablePage() {
  const { user } = useAuth();
  const [slots, setSlots] = useState<TimetableRow[]>([]);
  const [loading, setLoading] = useState(true);
  const todayDay = new Date().getDay() || 7;
  const [selectedDay, setSelectedDay] = useState(todayDay > 6 ? 1 : todayDay);

  useEffect(() => {
    if (!user?.id) return;
    async function load() {
      setLoading(true);
      const { data } = await supabase
        .from('timetables')
        .select('*, subjects(code, name), sections(name)')
        .eq('faculty_id', user!.id)
        .eq('is_active', true)
        .order('day_of_week')
        .order('start_time');
      setSlots((data as unknown as TimetableRow[]) || []);
      setLoading(false);
    }
    void load();
  }, [user]);

  const daySlots = slots.filter((s) => s.day_of_week === selectedDay);
  const freePeriods = STANDARD_PERIODS.filter(
    (p) =>
      !daySlots.some((s) => {
        const st = s.start_time.slice(0, 5);
        const en = s.end_time.slice(0, 5);
        return p.start < en && p.end > st;
      })
  );

  return (
    <div className="space-y-6 animate-fade-in-up">
      <PageHeader
        tag="FACULTY SCHEDULE"
        accent="blue"
        title="Teaching Timetable & Free Periods"
        description="Inspect your assigned daily lectures, classrooms, and open preparation slots."
      />

      {loading ? (
        <SkeletonCard rows={5} />
      ) : (
        <>
          <div className="flex flex-wrap gap-2">
            {DAYS_OF_WEEK.map((d) => (
              <button
                key={d.value}
                type="button"
                onClick={() => setSelectedDay(d.value)}
                className={
                  selectedDay === d.value
                    ? 'btn-primary py-1.5 px-3 text-xs'
                    : 'btn-secondary py-1.5 px-3 text-xs'
                }
              >
                {d.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <div className="lg:col-span-2 space-y-3">
              <h2 className="text-sm font-display font-semibold">
                {DAYS_OF_WEEK.find((d) => d.value === selectedDay)?.label} Lectures ({daySlots.length})
              </h2>
              {daySlots.length === 0 ? (
                <EmptyState
                  icon={Calendar}
                  title="No assigned lectures on this day"
                  description="All standard teaching periods are free for research, grading, and office hours."
                />
              ) : (
                daySlots.map((slot) => (
                  <div
                    key={slot.id}
                    className={`rounded-2xl border p-4 flex flex-wrap items-center justify-between gap-3 ${getSubjectColor(
                      slot.subject_id
                    )}`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-xs font-mono">
                        <Clock className="h-3.5 w-3.5" />
                        {slot.start_time.slice(0, 5)} – {slot.end_time.slice(0, 5)}
                      </div>
                      <h3 className="text-base font-display font-semibold text-white">
                        {slot.subjects?.code} — {slot.subjects?.name}
                      </h3>
                      <p className="text-xs text-[#A0A0A0]">Section {slot.sections?.name}</p>
                    </div>
                    <StatusBadge tone="neutral">
                      <MapPin className="h-3 w-3" /> Room {slot.classroom}
                    </StatusBadge>
                  </div>
                ))
              )}
            </div>

            <div className="glass-card rounded-2xl p-5 space-y-3 h-fit">
              <div className="flex items-center gap-2">
                <Coffee className="h-4 w-4 text-[#39FF88]" />
                <h2 className="text-sm font-display font-semibold">Free Periods</h2>
              </div>
              <div className="space-y-2">
                {freePeriods.map((p) => (
                  <div
                    key={p.start}
                    className="p-2.5 rounded-lg bg-[#0B0B0B] border border-[#242424] flex items-center justify-between text-xs font-mono"
                  >
                    <span className="text-[#39FF88]">
                      {p.start} – {p.end}
                    </span>
                    <span className="text-[#A0A0A0]">OPEN</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
