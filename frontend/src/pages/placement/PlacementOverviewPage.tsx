import { useEffect, useState } from 'react';
import { Briefcase, CheckCircle2, Users } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { EmptyState, PageHeader, StatCard } from '@/components/ui';

export function PlacementOverviewPage() {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ activeJobs: 0, applications: 0, selected: 0 });

  useEffect(() => {
    async function load() {
      setLoading(true);
      const [jobsRes, appRes, selRes] = await Promise.all([
        supabase.from('jobs').select('id', { count: 'exact', head: true }).eq('is_active', true),
        supabase.from('job_applications').select('id', { count: 'exact', head: true }),
        supabase
          .from('job_applications')
          .select('id', { count: 'exact', head: true })
          .eq('status', 'Selected'),
      ]);
      setStats({
        activeJobs: jobsRes.count ?? 0,
        applications: appRes.count ?? 0,
        selected: selRes.count ?? 0,
      });
      setLoading(false);
    }
    void load();
  }, []);

  return (
    <div className="space-y-6 animate-fade-in-up">
      <PageHeader
        tag="PLACEMENT PORTAL"
        title="Campus Placement Command"
        description="Manage verified employer listings, track student readiness, and monitor offers."
      />
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard label="Active Jobs" value={stats.activeJobs} icon={Briefcase} tone="green" loading={loading} />
        <StatCard label="Student Applications" value={stats.applications} icon={Users} tone="neutral" loading={loading} />
        <StatCard label="Selected Offers" value={stats.selected} icon={CheckCircle2} tone="green" loading={loading} />
      </div>
      <EmptyState
        icon={Briefcase}
        title="Placement Publishing & Analytics Ready"
        description="Full job publishing CRUD and campus placement readiness analytics activate in Phases 4 and 6."
      />
    </div>
  );
}
