import { Loader2 } from 'lucide-react';
import { cn } from '../../lib/utils';

export function Spinner({ className }: { className?: string }) {
  return <Loader2 className={cn('h-5 w-5 animate-spin text-primary', className)} />;
}

export function LoadingState({ label = 'Loading…' }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-16 text-muted-foreground">
      <Spinner className="h-6 w-6" />
      <p className="text-sm">{label}</p>
    </div>
  );
}

interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}

export function EmptyState({ icon, title, description, action, className }: EmptyStateProps) {
  return (
    <div className={cn('flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-border bg-card/60 py-14 px-6 text-center', className)}>
      {icon && <div className="mb-1 text-muted-foreground/70">{icon}</div>}
      <h3 className="font-display text-base font-semibold text-foreground">{title}</h3>
      {description && <p className="max-w-sm text-sm text-muted-foreground">{description}</p>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}

export function NotConnectedState({ description }: { description?: string }) {
  return (
    <EmptyState
      icon={<span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-muted text-lg">📡</span>}
      title="Not connected to the backend"
      description={
        description ??
        'Tomato Live could not reach the Spring Boot API. Check VITE_API_BASE_URL and make sure the backend is running.'
      }
    />
  );
}
