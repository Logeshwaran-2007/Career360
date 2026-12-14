import { Layers } from 'lucide-react';
import { EmptyState, PageHeader, StatusBadge } from '@/components/ui';

interface ModuleViewProps {
  title: string;
  phase: string;
  description: string;
}

export function ModuleRoadmapView({ title, phase, description }: ModuleViewProps) {
  return (
    <div className="space-y-6 animate-fade-in-up">
      <PageHeader
        tag={phase}
        title={title}
        description={description}
        actions={<StatusBadge tone="amber">{phase} SCHEDULED</StatusBadge>}
      />
      <EmptyState
        icon={Layers}
        title={`${title} — Scheduled for ${phase}`}
        description="Portal navigation and route protection are wired and active. Full database-backed workflows for this module will be implemented in its dedicated phase."
      />
    </div>
  );
}
