import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BarChart3, Briefcase, CheckCircle2, ShieldCheck, Users } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { PageHeader, StatCard } from '@/components/ui';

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
        accent="amber"
        title="Campus Placement Command"
        description="Manage verified employer listings, configure role skill matrices, and monitor campus offers."
        actions={
          <Link to="/placement/jobs" className="btn-placement">
            <Briefcase className="h-4 w-4" /> Manage Jobs
          </Link>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard label="Active Jobs" value={stats.activeJobs} icon={Briefcase} tone="amber" loading={loading} />
        <StatCard label="Student Applications" value={stats.applications} icon={Users} tone="blue" loading={loading} />
        <StatCard label="Selected Offers" value={stats.selected} icon={CheckCircle2} tone="green" loading={loading} />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Link to="/placement/jobs" className="glass-card glow-border-amber rounded-2xl p-5 space-y-2 hover:-translate-y-0.5">
          <div className="h-9 w-9 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-300">
            <Briefcase className="h-4 w-4" />
          </div>
          <h2 className="text-sm font-display font-semibold text-white">Verified Job Listings</h2>
          <p className="text-xs text-[#A0A0A0]">Publish campus drives, deadlines, packages, and eligibility criteria.</p>
        </Link>

        <Link to="/placement/skills" className="glass-card rounded-2xl p-5 space-y-2 hover:-translate-y-0.5">
          <div className="h-9 w-9 rounded-xl bg-sky-400/10 border border-sky-400/30 flex items-center justify-center text-sky-300">
            <ShieldCheck className="h-4 w-4" />
          </div>
          <h2 className="text-sm font-display font-semibold text-white">Skill Requirements Matrix</h2>
          <p className="text-xs text-[#A0A0A0]">Define industry skill targets for the Student Skill Gap Analyzer.</p>
        </Link>

        <Link to="/placement/analytics" className="glass-card rounded-2xl p-5 space-y-2 hover:-translate-y-0.5">
          <div className="h-9 w-9 rounded-xl bg-[#39FF88]/10 border border-[#39FF88]/30 flex items-center justify-center text-[#39FF88]">
            <BarChart3 className="h-4 w-4" />
          </div>
          <h2 className="text-sm font-display font-semibold text-white">Placement Telemetry</h2>
          <p className="text-xs text-[#A0A0A0]">Inspect department enrollment and application funnel metrics.</p>
        </Link>
      </div>
    </div>
  );
}
