import { useEffect, useState } from 'react';
import { Users } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { EmptyState, FilterBar, PageHeader, SkeletonTable, StatusBadge } from '@/components/ui';

interface AssignedStudent {
  user_id: string;
  student_code: string;
  year: number;
  cgpa: number;
  section_id: string | null;
  profiles: { full_name: string; email: string } | null;
  sections: { name: string } | null;
}

export function FacultyStudentsPage() {
  const { user } = useAuth();
  const [students, setStudents] = useState<AssignedStudent[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    if (!user?.id) return;
    async function load() {
      setLoading(true);
      const { data: fa } = await supabase
        .from('faculty_assignments')
        .select('section_id')
        .eq('faculty_id', user!.id)
        .eq('is_active', true);

      const sectionIds = Array.from(new Set((fa || []).map((x) => x.section_id)));
      if (sectionIds.length === 0) {
        setStudents([]);
        setLoading(false);
        return;
      }

      const { data } = await supabase
        .from('student_profiles')
        .select('user_id, student_code, year, cgpa, section_id, profiles!student_profiles_user_id_fkey(full_name, email), sections(name)')
        .in('section_id', sectionIds)
        .order('student_code');
      setStudents((data as unknown as AssignedStudent[]) || []);
      setLoading(false);
    }
    void load();
  }, [user]);

  const filtered = students.filter((s) => {
    const q = search.toLowerCase();
    return (
      s.student_code.toLowerCase().includes(q) ||
      (s.profiles?.full_name || '').toLowerCase().includes(q) ||
      (s.profiles?.email || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6 animate-fade-in-up">
      <PageHeader
        tag="STUDENT ROSTER"
        accent="blue"
        title="Assigned Students"
        description="Students enrolled in sections assigned to your courses."
      />

      <FilterBar search={search} onSearchChange={setSearch} placeholder="Search by name, email, or student ID..." />

      {loading ? (
        <SkeletonTable />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No assigned students found"
          description="Students enrolled in sections linked to your faculty assignments will appear here."
        />
      ) : (
        <div className="glass-card rounded-2xl overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#0B0B0B] border-b border-[#242424] font-mono text-[#A0A0A0]">
              <tr>
                <th className="p-3.5">Student ID</th>
                <th className="p-3.5">Name</th>
                <th className="p-3.5">Email</th>
                <th className="p-3.5">Section</th>
                <th className="p-3.5">Year</th>
                <th className="p-3.5 text-right">CGPA</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1A1A1A]">
              {filtered.map((s) => (
                <tr key={s.user_id} className="hover:bg-[#141414]/60">
                  <td className="p-3.5 font-mono text-[#39FF88]">{s.student_code}</td>
                  <td className="p-3.5 font-medium">{s.profiles?.full_name}</td>
                  <td className="p-3.5 text-[#A0A0A0]">{s.profiles?.email}</td>
                  <td className="p-3.5">
                    <StatusBadge tone="neutral">Sec {s.sections?.name || '—'}</StatusBadge>
                  </td>
                  <td className="p-3.5">Year {s.year}</td>
                  <td className="p-3.5 text-right font-mono">{Number(s.cgpa).toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
