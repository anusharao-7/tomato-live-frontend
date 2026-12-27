import { cn } from '../../lib/utils';
import type { OrderStatus } from '../../services/types';

const FLOW: { key: OrderStatus; label: string }[] = [
  { key: 'PLACED', label: 'Order placed' },
  { key: 'CONFIRMED', label: 'Confirmed' },
  { key: 'PREPARING', label: 'Preparing' },
  { key: 'READY', label: 'Ready' },
  { key: 'DISPATCHED', label: 'Out for delivery' },
  { key: 'DELIVERED', label: 'Delivered' },
];

export function statusLabel(status: string | undefined): string {
  if (!status) return 'Unknown';
  return FLOW.find((step) => step.key === status)?.label ?? humanize(status);
}

function humanize(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1).toLowerCase().replace(/_/g, ' ');
}

interface OrderTimelineProps {
  status: string | undefined;
  compact?: boolean;
  className?: string;
}

export function OrderTimeline({ status, compact = false, className }: OrderTimelineProps) {
  if (status === 'CANCELLED') {
    return (
      <div className={cn('rounded-xl border border-destructive/25 bg-destructive/5 px-4 py-3 text-sm font-medium text-destructive', className)}>
        This order was cancelled.
      </div>
    );
  }

  const currentIndex = FLOW.findIndex((step) => step.key === status);

  return (
    <ol className={cn('relative flex', compact ? 'gap-1' : 'flex-col gap-0', className)}>
      {FLOW.map((step, index) => {
        const done = currentIndex >= 0 && index <= currentIndex;
        const active = index === currentIndex;
        return (
          <li
            key={step.key}
            className={cn(compact ? 'flex-1' : 'flex items-start gap-3')}
          >
            <div className={cn('flex', compact ? 'flex-col items-center gap-2' : 'flex-col items-center')}>
              <span
                className={cn(
                  'flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 text-[10px] font-bold transition-colors duration-300',
                  done
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-border bg-card text-muted-foreground',
                  active && 'shadow-[0_0_0_4px_hsl(11_84%_48%/0.15)]'
                )}
              >
                {done ? '✓' : index + 1}
              </span>
              {!compact && index < FLOW.length - 1 && (
                <span
                  className={cn(
                    'ml-[11px] block w-0.5 flex-1 rounded-full transition-colors duration-300',
                    index < currentIndex ? 'bg-primary' : 'bg-border'
                  )}
                  style={{ minHeight: 18 }}
                />
              )}
            </div>
            <span
              className={cn(
                'text-xs font-medium leading-tight',
                compact ? 'mt-1 text-center' : 'pt-1',
                done ? 'text-foreground' : 'text-muted-foreground'
              )}
            >
              {step.label}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

const BADGE_STYLES: Record<string, string> = {
  PLACED: 'bg-blue-50 text-blue-700 border-blue-200',
  CONFIRMED: 'bg-sky-50 text-sky-700 border-sky-200',
  PREPARING: 'bg-amber-50 text-amber-700 border-amber-200',
  READY: 'bg-violet-50 text-violet-700 border-violet-200',
  DISPATCHED: 'bg-orange-50 text-orange-700 border-orange-200',
  DELIVERED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  CANCELLED: 'bg-red-50 text-red-700 border-red-200',
};

export function StatusBadge({ status }: { status: string | undefined }) {
  if (!status) return null;
  const style = BADGE_STYLES[status] ?? 'bg-muted text-muted-foreground border-border';
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold',
        style
      )}
    >
      {status !== 'DELIVERED' && status !== 'CANCELLED' && (
        <span className="relative flex h-1.5 w-1.5">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-current opacity-60" />
          <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-current" />
        </span>
      )}
      {statusLabel(status)}
    </span>
  );
}
